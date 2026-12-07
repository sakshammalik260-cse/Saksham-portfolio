import { PortraitRuntime } from "./runtime";
import { loadPortraitPixels, decodePortraitBlob } from "./load-pixels";
import { samplePortrait } from "./sampling";
import { chooseParticleCount, portraitConfig } from "./config";
import { pointerToWorld } from "./interaction";
import {
  observeParticleScroll,
  particleSurface,
  setSceneActive,
} from "./scroll";

/** Compatibility path when transferControlToOffscreen / Worker is unavailable. */
export async function mountPortrait(
  host: HTMLElement,
  signal: AbortSignal,
  blob?: Blob,
): Promise<() => void> {
  const surface = particleSurface();
  if (!surface || signal.aborted) return () => {};
  const pixels = blob
    ? await decodePortraitBlob(blob, signal)
    : await loadPortraitPixels(signal);
  if (signal.aborted) return () => {};
  performance.mark("portrait:sample-start");
  const cloud = samplePortrait(
    pixels,
    chooseParticleCount({
      width: innerWidth,
      coarsePointer: matchMedia("(pointer: coarse)").matches,
      cores: navigator.hardwareConcurrency || 4,
      memory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
    }),
    portraitConfig.seed,
  );
  performance.measure("portrait:sampling", "portrait:sample-start");
  const canvas = document.createElement("canvas");
  canvas.dataset.testid = "portrait-canvas";
  canvas.setAttribute("aria-hidden", "true");
  surface.appendChild(canvas);
  let runtime: PortraitRuntime;
  let disposed = false;
  const removers: (() => void)[] = [];
  let cleanupScroll = () => {};
  let visible = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cleanupScroll();
    setSceneActive(false);
    removers.forEach((remove) => remove());
    runtime?.dispose();
    canvas.remove();
    host.dataset.resources = "disposed";
    host.dataset.running = "false";
  };
  const fail = (reason: string) => {
    dispose();
    if (!signal.aborted) {
      host.dataset.status = "fallback";
      host.dataset.reason = reason;
    }
  };
  try {
    runtime = new PortraitRuntime(canvas, cloud, {
      ready: (assembly) => {
        host.dataset.status = visible && !document.hidden ? "ready" : "paused";
        host.dataset.assembly = assembly;
        setSceneActive(true);
      },
      metrics: (m) => {
        host.dataset.fps = m.fps.toFixed(1);
        host.dataset.frames = String(m.frames);
        host.dataset.count = String(m.count);
        host.dataset.drawCalls = String(m.drawCalls);
        host.dataset.influence = m.influence.toFixed(3);
        host.dataset.bufferBytes = String(m.bufferBytes);
        host.dataset.gpuBufferBytes = String(m.gpuBufferBytes);
        host.dataset.renderedProgress = m.progress.toFixed(4);
        host.dispatchEvent(new CustomEvent("portrait:metrics", { detail: m }));
      },
      failure: fail,
    });
  } catch {
    fail("webgl-unavailable");
    return dispose;
  }
  const listen = <K extends keyof HTMLElementEventMap>(
    name: K,
    handler: (event: HTMLElementEventMap[K]) => void,
  ) => {
    host.addEventListener(name, handler, { passive: true });
    removers.push(() => host.removeEventListener(name, handler));
  };
  const move = (event: PointerEvent) => {
    if (Number(host.dataset.progress || 0) > 0.01) return;
    const r = surface.getBoundingClientRect(),
      worldHeight = Math.max(2.2, (2.03 * r.height) / r.width);
    const [x, y] = pointerToWorld(
      event.clientX - r.left,
      event.clientY - r.top,
      r.width,
      r.height,
      worldHeight,
    );
    runtime.move(x, y, true);
    host.dataset.pointer = event.pointerType === "touch" ? "touch" : "mouse";
  };
  const leave = () => {
    runtime.move(0, 0, false);
    host.dataset.pointer = "rest";
  };
  listen("pointermove", move);
  listen("pointerdown", move);
  listen("pointerleave", leave);
  listen("pointercancel", leave);
  listen("pointerup", (event) => {
    if (event.pointerType !== "mouse") leave();
  });
  signal.addEventListener("abort", dispose, { once: true });
  removers.push(() => signal.removeEventListener("abort", dispose));
  host.dataset.count = String(cloud.count);
  host.dataset.resources = "allocated";
  host.dataset.preparation = "main";
  host.dataset.backend = "main";
  cleanupScroll = observeParticleScroll(host, surface, {
    scroll: (progress) => runtime.setScroll(progress),
    resize: (size) => runtime.resize(size.width, size.height, size.dpr),
    visible: (value) => {
      visible = value;
      runtime.setVisible(value);
      host.dataset.running = String(value);
      if (host.dataset.status === "ready" || host.dataset.status === "paused")
        host.dataset.status = value ? "ready" : "paused";
    },
  });
  try {
    await runtime.initialize();
  } catch {
    fail("initialization");
  }
  return dispose;
}
