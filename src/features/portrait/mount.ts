import { chooseParticleCount, portraitConfig } from "./config";
import { pointerToWorld } from "./interaction";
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
  const surface = host.querySelector<HTMLElement>(".portrait-renderer");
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
  const send = (command: PortraitCommand) => {
    if (!disposed) worker.postMessage(command);
  };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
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
    }
    if (data.type === "metrics" && host.dataset.running === "true") {
      const m = data.metrics;
      host.dataset.fps = m.fps.toFixed(1);
      host.dataset.frames = String(m.frames);
      host.dataset.count = String(m.count);
      host.dataset.drawCalls = String(m.drawCalls);
      host.dataset.influence = m.influence.toFixed(3);
      host.dataset.bufferBytes = String(m.bufferBytes);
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
    const { width, height } = surface.getBoundingClientRect();
    return { width, height, dpr: devicePixelRatio || 1 };
  };
  const resizeObserver = new ResizeObserver(() =>
    send({ type: "resize", size: size() }),
  );
  const rect = surface.getBoundingClientRect();
  let visible = rect.bottom > 0 && rect.top < innerHeight;
  const reconcile = () => {
    if (disposed) return;
    const running = visible && !document.hidden;
    host.dataset.running = String(running);
    if (!running && host.dataset.status === "ready")
      host.dataset.status = "paused";
    if (running && host.dataset.status === "paused")
      host.dataset.status = "ready";
    send({ type: "visible", visible: running });
  };
  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      visible = Boolean(entries[0]?.isIntersecting);
      reconcile();
    },
    { threshold: 0.01 },
  );
  const listen = <K extends keyof HTMLElementEventMap>(
    name: K,
    handler: (event: HTMLElementEventMap[K]) => void,
  ) => {
    host.addEventListener(name, handler, { passive: true });
    removers.push(() => host.removeEventListener(name, handler));
  };
  const move = (event: PointerEvent) => {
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
  document.addEventListener("visibilitychange", reconcile);
  removers.push(() =>
    document.removeEventListener("visibilitychange", reconcile),
  );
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
    worker.postMessage(
      {
        type: "init",
        canvas: offscreen,
        blob,
        count,
        seed: portraitConfig.seed,
        size: size(),
        visible: visible && !document.hidden,
      } satisfies PortraitCommand,
      [offscreen],
    );
    resizeObserver.observe(surface);
    intersectionObserver.observe(surface);
    reconcile();
  } catch {
    fail("initialization");
  }
  return dispose;
}
