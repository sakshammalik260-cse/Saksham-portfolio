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
import {
  portraitConfig as config,
  chooseParticleCount,
  lowerParticleCount,
} from "./config";
import { loadPortraitPixels } from "./load-pixels";
import { pointerToWorld, stepSpring, type SpringValue } from "./interaction";
import { samplePortrait } from "./sampling";
import {
  portraitFragmentShader,
  portraitVertexShader,
} from "@/shaders/portrait";

/** One draw call. React owns mounting only; all frame work is in uniforms/GLSL. */
export async function mountPortrait(
  host: HTMLElement,
  signal: AbortSignal,
): Promise<() => void> {
  performance.mark("portrait:init");
  const surface = host.querySelector<HTMLElement>(".portrait-renderer");
  if (!surface || signal.aborted) return () => {};
  let renderer: WebGLRenderer;
  const canvas = document.createElement("canvas");
  try {
    const context = canvas.getContext("webgl2", {
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
    if (!context) {
      host.dataset.reason = "webgl-unavailable";
      return () => {};
    }
    renderer = new WebGLRenderer({
      canvas,
      context,
      alpha: true,
      antialias: false,
      powerPreference: "low-power",
    });
  } catch {
    host.dataset.reason = "webgl-unavailable";
    return () => {};
  }

  performance.measure("portrait:context", "portrait:init");
  let disposed = false;
  let frameId = 0;
  let geometry: BufferGeometry | undefined;
  let material: ShaderMaterial | undefined;
  let resizeObserver: ResizeObserver | undefined;
  let intersectionObserver: IntersectionObserver | undefined;
  const removers: (() => void)[] = [];
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.testid = "portrait-canvas";
  surface.appendChild(canvas);
  const listen = <K extends keyof HTMLElementEventMap>(
    target: HTMLElement,
    name: K,
    handler: (event: HTMLElementEventMap[K]) => void,
  ) => {
    target.addEventListener(name, handler, { passive: true });
    removers.push(() => target.removeEventListener(name, handler));
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frameId);
    resizeObserver?.disconnect();
    intersectionObserver?.disconnect();
    for (const remove of removers) remove();
    geometry?.dispose();
    material?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    host.dataset.running = "false";
    host.dataset.resources = "disposed";
  };
  signal.addEventListener("abort", dispose, { once: true });
  removers.push(() => signal.removeEventListener("abort", dispose));
  const fail = (reason: string) => {
    dispose();
    if (!signal.aborted) {
      host.dataset.status = "fallback";
      host.dataset.reason = reason;
    }
  };

  try {
    const pixels = await loadPortraitPixels(signal);
    if (disposed || signal.aborted) {
      dispose();
      return dispose;
    }
    const memory = (navigator as Navigator & { deviceMemory?: number })
      .deviceMemory;
    let count = chooseParticleCount({
      width: innerWidth,
      coarsePointer: matchMedia("(pointer: coarse)").matches,
      cores: navigator.hardwareConcurrency || 4,
      memory,
    });
    performance.mark("portrait:sample-start");
    const cloud = samplePortrait(pixels, count, config.seed);
    performance.measure("portrait:sampling", "portrait:sample-start");
    geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(cloud.positions, 3));
    geometry.setAttribute(
      "aDispersed",
      new BufferAttribute(cloud.dispersed, 3),
    );
    geometry.setAttribute("aTone", new BufferAttribute(cloud.tones, 2));
    geometry.setAttribute("aSize", new BufferAttribute(cloud.sizes, 1));
    geometry.setAttribute("aSeed", new BufferAttribute(cloud.seeds, 1));
    geometry.setDrawRange(0, count);
    const uniforms = {
      uTime: { value: 0 },
      uAssembly: { value: 0 },
      uPointer: { value: new Vector2(4, 4) },
      uInteraction: { value: 0 },
      uRadius: { value: config.radius },
      uRepulsion: { value: config.repulsion },
      uPointSize: { value: config.pointSize },
      uDpr: { value: 1 },
      uIdle: { value: config.idleAmplitude },
      uOpacity: { value: 1 },
    };
    material = new ShaderMaterial({
      uniforms,
      vertexShader: portraitVertexShader,
      fragmentShader: portraitFragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    });
    const scene = new Scene();
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);
    const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 3;
    renderer.setClearColor(0x000000, 0);
    let worldHeight = 2.3;
    let dpr = Math.min(devicePixelRatio || 1, config.maxDpr);
    const resize = () => {
      const { width, height } = surface.getBoundingClientRect();
      if (width <= 0 || height <= 0 || disposed) return;
      worldHeight = Math.max(2.2, (2.03 * height) / width);
      camera.left = (-worldHeight * width) / height / 2;
      camera.right = -camera.left;
      camera.top = worldHeight / 2;
      camera.bottom = -camera.top;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(dpr);
      renderer.setSize(width, height, false);
      uniforms.uDpr.value = dpr;
      uniforms.uOpacity.value = Math.max(
        0.6,
        Math.min(2.1, (((width * height) / 300000) * 54000) / count),
      );
    };
    resize();
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(surface);

    const pointer = { x: 0, y: 0, active: false, initialized: false };
    let xSpring: SpringValue = { position: 0, velocity: 0 };
    let ySpring: SpringValue = { position: 0, velocity: 0 };
    let influence: SpringValue = { position: 0, velocity: 0 };
    const move = (event: PointerEvent) => {
      const rect = surface.getBoundingClientRect();
      const [x, y] = pointerToWorld(
        event.clientX - rect.left,
        event.clientY - rect.top,
        rect.width,
        rect.height,
        worldHeight,
      );
      pointer.x = x;
      pointer.y = y;
      pointer.active = true;
      if (!pointer.initialized) {
        xSpring = { position: x, velocity: 0 };
        ySpring = { position: y, velocity: 0 };
        pointer.initialized = true;
      }
      host.dataset.pointer = event.pointerType === "touch" ? "touch" : "mouse";
    };
    const leave = () => {
      pointer.active = false;
      host.dataset.pointer = "rest";
    };
    listen(host, "pointermove", move);
    listen(host, "pointerdown", move);
    listen(host, "pointerleave", leave);
    listen(host, "pointercancel", leave);
    listen(host, "pointerup", (event) => {
      if (event.pointerType !== "mouse") leave();
    });

    let visible =
      surface.getBoundingClientRect().bottom > 0 &&
      surface.getBoundingClientRect().top < innerHeight;
    let lastTime = 0,
      elapsed = 0,
      frames = 0,
      windowStart = 0,
      windowFrames = 0,
      slowWindows = 0;
    let shaderFailed = false;
    renderer.debug.onShaderError = () => {
      shaderFailed = true;
    };
    performance.mark("portrait:compile-start");
    await renderer.compileAsync(scene, camera);
    performance.measure("portrait:compile", "portrait:compile-start");
    if (disposed || signal.aborted) return dispose;
    if (shaderFailed) throw new Error("Portrait shader compilation failed");

    const animate = (now: number) => {
      if (disposed) return;
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 1 / 60;
      lastTime = now;
      elapsed += dt;
      xSpring = stepSpring(
        xSpring,
        pointer.x,
        dt,
        config.spring,
        config.damping,
      );
      ySpring = stepSpring(
        ySpring,
        pointer.y,
        dt,
        config.spring,
        config.damping,
      );
      influence = stepSpring(
        influence,
        pointer.active ? 1 : 0,
        dt,
        config.spring,
        config.damping,
      );
      uniforms.uPointer.value.set(xSpring.position, ySpring.position);
      uniforms.uInteraction.value = Math.max(
        0,
        Math.min(1, influence.position),
      );
      uniforms.uAssembly.value = Math.min(1, elapsed / config.assemblyDuration);
      uniforms.uTime.value = elapsed;
      try {
        renderer.render(scene, camera);
      } catch {
        fail("render");
        return;
      }
      host.dataset.status = "ready";
      host.dataset.assembly =
        uniforms.uAssembly.value === 1 ? "complete" : "assembling";
      frames++;
      windowFrames++;
      if (!windowStart) windowStart = now;
      if (now - windowStart >= 1000) {
        const fps = (windowFrames * 1000) / (now - windowStart);
        host.dataset.fps = fps.toFixed(1);
        host.dataset.frames = String(frames);
        host.dataset.count = String(count);
        host.dataset.drawCalls = String(renderer.info.render.calls);
        host.dataset.influence = influence.position.toFixed(3);
        host.dispatchEvent(
          new CustomEvent("portrait:metrics", {
            detail: {
              fps,
              count,
              frames,
              drawCalls: renderer.info.render.calls,
            },
          }),
        );
        // Ignore assembly/compilation warmup. Downgrade only on sustained pressure.
        slowWindows = elapsed > 3 && fps < 35 ? slowWindows + 1 : 0;
        if (slowWindows >= 2) {
          if (count <= config.minParticles && fps < 20) {
            fail("performance");
            return;
          }
          count = lowerParticleCount(count);
          geometry!.setDrawRange(0, count);
          dpr = Math.max(1, dpr - 0.25);
          resize();
          slowWindows = 0;
        }
        windowStart = now;
        windowFrames = 0;
      }
      frameId = requestAnimationFrame(animate);
    };
    const reconcile = () => {
      if (disposed) return;
      cancelAnimationFrame(frameId);
      const running = visible && !document.hidden;
      host.dataset.running = String(running);
      lastTime = 0;
      windowStart = 0;
      windowFrames = 0;
      if (running) frameId = requestAnimationFrame(animate);
      else {
        leave();
        if (host.dataset.status === "ready") host.dataset.status = "paused";
      }
    };
    intersectionObserver = new IntersectionObserver(
      (entries) => {
        visible = Boolean(entries[0]?.isIntersecting);
        reconcile();
      },
      { threshold: 0.01 },
    );
    intersectionObserver.observe(surface);
    document.addEventListener("visibilitychange", reconcile);
    removers.push(() =>
      document.removeEventListener("visibilitychange", reconcile),
    );
    const contextLost = (event: Event) => {
      event.preventDefault();
      fail("context-loss");
    };
    canvas.addEventListener("webglcontextlost", contextLost);
    removers.push(() =>
      canvas.removeEventListener("webglcontextlost", contextLost),
    );
    host.dataset.resources = "allocated";
    host.dataset.count = String(count);
    reconcile();
    return dispose;
  } catch (error) {
    fail(
      error instanceof DOMException && error.name === "AbortError"
        ? "cancelled"
        : "initialization",
    );
    return dispose;
  }
}
