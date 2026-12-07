import { chooseParticleCount, portraitConfig } from "./config";
import { pointerToWorld } from "./interaction";
import {
  observeParticleScroll,
  particleSurface,
  setSceneActive,
} from "./scroll";
import type { PortraitCommand, PortraitEvent, ViewportSize } from "./messages";

export async function mountPortrait(
  host: HTMLElement,
  signal: AbortSignal,
): Promise<() => void> {
  const mobile = matchMedia("(pointer: coarse)").matches || innerWidth < 600;
  if (
    !mobile ||
    typeof Worker === "undefined" ||
    typeof OffscreenCanvas === "undefined" ||
    !HTMLCanvasElement.prototype.transferControlToOffscreen
  ) {
    const { mountPortrait: legacy } = await import("./engine");
    return legacy(host, signal);
  }
  const surface = particleSurface();
  if (!surface || signal.aborted) return () => {};
  performance.mark("portrait:startup");
  const response = await fetch("/images/portrait/portrait-map.png", { signal });
  if (!response.ok) throw new Error("Portrait image unavailable");
  const blob = await response.blob();
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  canvas.dataset.testid = "portrait-canvas";
  let worker: Worker;
  try {
    worker = new Worker(new URL("./render.worker.ts", import.meta.url), {
      type: "module",
    });
  } catch {
    const { mountPortrait: legacy } = await import("./engine");
    return legacy(host, signal, blob);
  }
  let disposed = false;
  let firstFrame = false;
  let termination: ReturnType<typeof setTimeout> | undefined;
  const removers: (() => void)[] = [];
  let cleanupScroll = () => {};
  let visible = false;
  let previousSize: ViewportSize | undefined;
  let previousProgress = 0;
  const send = (command: PortraitCommand) => {
    if (!disposed) worker.postMessage(command);
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    cleanupScroll();
    setSceneActive(false);
    for (const remove of removers) remove();
    clearTimeout(startupTimeout);
    worker.postMessage({ type: "dispose" } satisfies PortraitCommand);
    termination = setTimeout(() => worker.terminate(), 200);
    canvas.remove();
    host.dataset.running = "false";
    host.dataset.resources = "disposed";
  };
  const fail = (reason: string) => {
    dispose();
    if (!signal.aborted) {
      host.dataset.status = "fallback";
      host.dataset.reason = reason;
    }
  };
  const startupTimeout = setTimeout(() => fail("initialization"), 12000);
  worker.onerror = (event) => {
    event.preventDefault();
    fail("initialization");
  };
  worker.onmessage = ({ data }: MessageEvent<PortraitEvent>) => {
    if (data.type === "disposed") {
      clearTimeout(termination);
      worker.terminate();
      return;
    }
    if (disposed) return;
    if (data.type === "ready") {
      if (!firstFrame) {
        performance.measure("portrait:first-frame", "portrait:startup");
        firstFrame = true;
        clearTimeout(startupTimeout);
      }
      host.dataset.status = visible && !document.hidden ? "ready" : "paused";
      host.dataset.assembly = data.assembly;
      setSceneActive(true);
    }
    if (data.type === "metrics" && host.dataset.running === "true") {
      const m = data.metrics;
      host.dataset.fps = m.fps.toFixed(1);
      host.dataset.frames = String(m.frames);
      host.dataset.count = String(m.count);
      host.dataset.drawCalls = String(m.drawCalls);
      host.dataset.influence = m.influence.toFixed(3);
      host.dataset.bufferBytes = String(m.bufferBytes);
      host.dataset.gpuBufferBytes = String(m.gpuBufferBytes);
      host.dataset.renderedProgress = m.progress.toFixed(4);
      host.dispatchEvent(new CustomEvent("portrait:metrics", { detail: m }));
    }
    if (data.type === "timings") clearTimeout(startupTimeout);
    if (data.type === "timings")
      for (const entry of data.entries)
        performance.measure("worker:" + entry.name, {
          start: Math.max(
            0,
            data.timeOrigin + entry.startTime - performance.timeOrigin,
          ),
          duration: entry.duration,
        });
    if (data.type === "failure") fail(data.reason);
  };
  const size = (): ViewportSize => {
    const { width, height } = host
      .querySelector<HTMLElement>(".portrait-anchor")!
      .getBoundingClientRect();
    return { width, height, dpr: devicePixelRatio || 1 };
  };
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
    send({ type: "pointer", x, y, active: true });
    host.dataset.pointer = event.pointerType === "touch" ? "touch" : "mouse";
  };
  const leave = () => {
    send({ type: "pointer", x: 0, y: 0, active: false });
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
  surface.appendChild(canvas);
  const count = chooseParticleCount({
    width: innerWidth,
    coarsePointer: matchMedia("(pointer: coarse)").matches,
    cores: navigator.hardwareConcurrency || 4,
    memory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory,
  });
  host.dataset.count = String(count);
  host.dataset.resources = "allocated";
  host.dataset.preparation = "worker";
  host.dataset.backend = "worker";
  try {
    const offscreen = canvas.transferControlToOffscreen();
    const initialSize = size();
    previousSize = initialSize;
    worker.postMessage(
      {
        type: "init",
        canvas: offscreen,
        blob,
        count,
        seed: portraitConfig.seed,
        size: initialSize,
        visible: visible && !document.hidden,
      } satisfies PortraitCommand,
      [offscreen],
    );
    cleanupScroll = observeParticleScroll(host, surface, {
      scroll: (progress) => {
        if (progress !== previousProgress) {
          previousProgress = progress;
          send({ type: "scroll", progress });
        }
      },
      resize: (size) => {
        if (
          !previousSize ||
          size.width !== previousSize.width ||
          size.height !== previousSize.height ||
          size.dpr !== previousSize.dpr
        ) {
          previousSize = size;
          send({ type: "resize", size });
        }
      },
      visible: (value) => {
        visible = value;
        host.dataset.running = String(value);
        if (firstFrame) host.dataset.status = value ? "ready" : "paused";
        send({ type: "visible", visible: value });
      },
    });
  } catch {
    fail("initialization");
  }
  return dispose;
}
