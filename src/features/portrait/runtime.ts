import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  OrthographicCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from "three";
import { portraitConfig as config, lowerParticleCount } from "./config";
import { stepSpring, type SpringValue } from "./interaction";
import type { ParticleCloud } from "./sampling";
import { generateMorphTargets } from "./targets";
import { clampProgress } from "./morph";
import {
  portraitFragmentShader,
  portraitVertexShader,
} from "@/shaders/portrait";

export interface RuntimeMetrics {
  fps: number;
  count: number;
  frames: number;
  drawCalls: number;
  influence: number;
  bufferBytes: number;
  width: number;
  height: number;
  progress: number;
  gpuBufferBytes: number;
}
export interface RuntimeCallbacks {
  ready: (assembly: "assembling" | "complete") => void;
  metrics: (metrics: RuntimeMetrics) => void;
  failure: (reason: string) => void;
}

/** DOM-independent renderer; the exact same code runs in a worker or compatibility path. */
export class PortraitRuntime {
  readonly gl: WebGL2RenderingContext;
  readonly renderer: WebGLRenderer;
  private readonly ownedAttributes = new Set<BufferAttribute>();
  private readonly uploadedAttributes = new Set<BufferAttribute>();
  private readonly targetAttributes = new Map<number, BufferAttribute>();
  private boundFrom = -1;
  private boundTo = -1;
  get bufferBytes() {
    return [...this.ownedAttributes].reduce(
      (sum, attribute) => sum + attribute.array.byteLength,
      0,
    );
  }
  get gpuBufferBytes() {
    return [...this.uploadedAttributes].reduce(
      (sum, attribute) => sum + attribute.array.byteLength,
      0,
    );
  }
  private readonly geometry = new BufferGeometry();
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
  private readonly material: ShaderMaterial;
  private readonly uniforms = {
    uTime: { value: 0 },
    uAssembly: { value: 0 },
    uMorph: { value: 0 },
    uFrom: { value: 0 },
    uTo: { value: 1 },
    uPointer: { value: new Vector2(4, 4) },
    uInteraction: { value: 0 },
    uRadius: { value: config.radius },
    uRepulsion: { value: config.repulsion },
    uPointSize: { value: config.pointSize },
    uDpr: { value: 1 },
    uIdle: { value: config.idleAmplitude },
    uOpacity: { value: 1 },
  };
  private count: number;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private dprLimit: number = config.maxDpr;
  private disposed = false;
  private initialized = false;
  private visible = false;
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private frames = 0;
  private windowStart = 0;
  private windowFrames = 0;
  private slowWindows = 0;
  private assembly: "assembling" | "complete" | undefined;
  private pointer = { x: 0, y: 0, active: false, initialized: false };
  private xSpring: SpringValue = { position: 0, velocity: 0 };
  private ySpring: SpringValue = { position: 0, velocity: 0 };
  private influence: SpringValue = { position: 0, velocity: 0 };

  constructor(
    readonly canvas: HTMLCanvasElement | OffscreenCanvas,
    cloud: ParticleCloud,
    private callbacks: RuntimeCallbacks,
  ) {
    performance.mark("portrait:init");
    const gl = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    }) as WebGL2RenderingContext | null;
    if (!gl) throw new Error("webgl-unavailable");
    this.gl = gl;
    performance.mark("portrait:native-ready");
    performance.measure("portrait:native-context", "portrait:init");
    this.renderer = new WebGLRenderer({
      canvas,
      context: gl,
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
    });
    performance.measure("portrait:three-constructor", "portrait:native-ready");
    performance.measure("portrait:context", "portrait:init");
    this.count = cloud.count;
    performance.mark("portrait:targets-start");
    const targets = generateMorphTargets(cloud.count, config.seed);
    performance.measure("portrait:targets", "portrait:targets-start");
    const own = (array: Float32Array, itemSize: number) => {
      const attribute = new BufferAttribute(array, itemSize);
      attribute.onUpload(() => this.uploadedAttributes.add(attribute));
      this.ownedAttributes.add(attribute);
      return attribute;
    };
    [
      cloud.positions,
      cloud.dispersed,
      targets.constellation,
      targets.atmosphere,
      targets.wave,
      targets.monogram,
    ].forEach((array, index) =>
      this.targetAttributes.set(index, own(array, 3)),
    );
    this.geometry.setAttribute("aTone", own(cloud.tones, 2));
    this.geometry.setAttribute("aSize", own(cloud.sizes, 1));
    this.geometry.setAttribute("aSeed", own(cloud.seeds, 1));
    this.bindTargets(0, 1);
    this.geometry.setDrawRange(0, this.count);
    this.material = new ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: portraitVertexShader,
      fragmentShader: portraitFragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    });
    const points = new Points(this.geometry, this.material);
    points.frustumCulled = false;
    this.scene.add(points);
    this.camera.position.z = 3;
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.autoClearDepth = false;
    this.renderer.autoClearStencil = false;
    canvas.addEventListener("webglcontextlost", this.contextLost);
  }

  async initialize() {
    let failed = false;
    this.renderer.debug.onShaderError = () => {
      failed = true;
    };
    performance.mark("portrait:compile-start");
    await this.renderer.compileAsync(this.scene, this.camera);
    performance.measure("portrait:compile", "portrait:compile-start");
    if (this.disposed) return;
    if (failed) {
      this.fail("initialization");
      return;
    }
    this.initialized = true;
    this.reconcile();
  }

  resize(width: number, height: number, dpr: number) {
    if (this.disposed || width <= 0 || height <= 0) return;
    const nextDpr = Math.min(dpr, this.dprLimit);
    if (
      this.width !== width ||
      this.height !== height ||
      this.dpr !== nextDpr
    ) {
      this.width = width;
      this.height = height;
      this.dpr = nextDpr;
      const worldHeight = Math.max(2.2, (2.03 * height) / width);
      this.camera.left = (-worldHeight * width) / height / 2;
      this.camera.right = -this.camera.left;
      this.camera.top = worldHeight / 2;
      this.camera.bottom = -this.camera.top;
      this.camera.updateProjectionMatrix();
      this.renderer.setDrawingBufferSize(width, height, this.dpr);
      this.uniforms.uDpr.value = this.dpr;
    }
    this.uniforms.uOpacity.value = Math.max(
      0.6,
      Math.min(2.1, (((width * height) / 300000) * 54000) / this.count),
    );
  }

  move(x: number, y: number, active: boolean) {
    if (!active) {
      this.pointer.active = false;
      return;
    }
    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.active = active;
    if (active && !this.pointer.initialized) {
      this.xSpring = { position: x, velocity: 0 };
      this.ySpring = { position: y, velocity: 0 };
      this.pointer.initialized = true;
    }
  }

  private bindTargets(from: number, to: number) {
    if (from === this.boundFrom && to === this.boundTo) return;
    this.geometry.setAttribute("position", this.targetAttributes.get(from)!);
    this.geometry.setAttribute("aTarget", this.targetAttributes.get(to)!);
    this.uniforms.uFrom.value = from;
    this.uniforms.uTo.value = to;
    this.boundFrom = from;
    this.boundTo = to;
  }

  setScroll(progress: number) {
    const bounded = clampProgress(progress);
    const from = Math.min(4, Math.floor(bounded));
    this.bindTargets(from, from + 1);
    this.uniforms.uMorph.value = bounded;
    if (progress > 0.01) this.pointer.active = false;
  }

  setVisible(visible: boolean) {
    if (visible === this.visible) return;
    this.visible = visible;
    if (!visible) this.pointer.active = false;
    this.reconcile();
  }

  private reconcile() {
    cancelAnimationFrame(this.frameId);
    this.lastTime = 0;
    this.windowStart = 0;
    this.windowFrames = 0;
    if (this.visible && this.initialized && !this.disposed)
      this.frameId = requestAnimationFrame(this.animate);
  }

  private animate = (now: number) => {
    if (this.disposed || !this.visible) return;
    const dt = this.lastTime
      ? Math.min((now - this.lastTime) / 1000, 0.05)
      : 1 / 60;
    this.lastTime = now;
    this.elapsed += dt;
    this.xSpring = stepSpring(
      this.xSpring,
      this.pointer.x,
      dt,
      config.spring,
      config.damping,
    );
    this.ySpring = stepSpring(
      this.ySpring,
      this.pointer.y,
      dt,
      config.spring,
      config.damping,
    );
    this.influence = stepSpring(
      this.influence,
      this.pointer.active ? 1 : 0,
      dt,
      config.spring,
      config.damping,
    );
    this.uniforms.uPointer.value.set(
      this.xSpring.position,
      this.ySpring.position,
    );
    this.uniforms.uInteraction.value = Math.max(
      0,
      Math.min(1, this.influence.position),
    );
    this.uniforms.uAssembly.value = Math.min(
      1,
      this.elapsed / config.assemblyDuration,
    );
    this.uniforms.uTime.value = this.elapsed;
    try {
      this.renderer.render(this.scene, this.camera);
    } catch {
      this.fail("render");
      return;
    }
    const assembly =
      this.uniforms.uAssembly.value === 1 ? "complete" : "assembling";
    if (assembly !== this.assembly) {
      this.assembly = assembly;
      this.callbacks.ready(assembly);
    }
    this.frames++;
    this.windowFrames++;
    if (!this.windowStart) this.windowStart = now;
    if (now - this.windowStart >= 1000) {
      const fps = (this.windowFrames * 1000) / (now - this.windowStart);
      this.callbacks.metrics({
        fps,
        count: this.count,
        frames: this.frames,
        drawCalls: this.renderer.info.render.calls,
        influence: this.influence.position,
        bufferBytes: this.bufferBytes,
        gpuBufferBytes: this.gpuBufferBytes,
        width: this.canvas.width,
        height: this.canvas.height,
        progress: this.uniforms.uMorph.value,
      });
      this.slowWindows =
        this.elapsed > 3 && fps < 35 ? this.slowWindows + 1 : 0;
      if (this.slowWindows >= 2) {
        if (this.count <= config.minParticles && fps < 20) {
          this.fail("performance");
          return;
        }
        this.count = lowerParticleCount(this.count);
        this.geometry.setDrawRange(0, this.count);
        this.dprLimit = Math.max(1, this.dpr - 0.25);
        this.resize(this.width, this.height, this.dprLimit);
        this.slowWindows = 0;
      }
      this.windowStart = now;
      this.windowFrames = 0;
    }
    this.frameId = requestAnimationFrame(this.animate);
  };

  private contextLost = (event: Event) => {
    event.preventDefault();
    this.fail("context-loss");
  };
  private fail(reason: string) {
    this.dispose();
    this.callbacks.failure(reason);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.canvas.removeEventListener("webglcontextlost", this.contextLost);
    // Three disposes the attributes present on the geometry. Include cached,
    // inactive targets too, then release their CPU references after disposal.
    let index = 0;
    for (const attribute of this.ownedAttributes)
      this.geometry.setAttribute(`owned${index++}`, attribute);
    this.geometry.dispose();
    for (const name of Object.keys(this.geometry.attributes))
      this.geometry.deleteAttribute(name);
    this.targetAttributes.clear();
    this.ownedAttributes.clear();
    this.uploadedAttributes.clear();
    this.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
