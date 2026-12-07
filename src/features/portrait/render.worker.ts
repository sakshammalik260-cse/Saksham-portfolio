import { PortraitRuntime } from "./runtime";
import { samplePortrait } from "./sampling";
import type { PortraitCommand, PortraitEvent, ViewportSize } from "./messages";

const scope = globalThis as unknown as {
  portrait?: PortraitRuntime;
  onmessage: ((event: MessageEvent<PortraitCommand>) => void) | null;
  postMessage: (event: PortraitEvent) => void;
  close: () => void;
};
let disposed = false;
let latestSize: ViewportSize | undefined;
let latestVisible: boolean | undefined;
let latestProgress = 0;
let latestPointer: { x: number; y: number; active: boolean } | undefined;
scope.onmessage = async ({ data }) => {
  if (data.type === "dispose") {
    disposed = true;
    scope.portrait?.dispose();
    scope.postMessage({ type: "disposed" });
    scope.close();
    return;
  }
  if (data.type === "init") {
    latestSize ??= data.size;
    latestVisible ??= data.visible;
    try {
      performance.mark("portrait:decode-start");
      const bitmap = await createImageBitmap(data.blob);
      let pixels: ImageData;
      try {
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Image decoding unavailable");
        context.drawImage(bitmap, 0, 0);
        pixels = context.getImageData(0, 0, bitmap.width, bitmap.height);
        canvas.width = canvas.height = 1;
      } finally {
        bitmap.close();
      }
      performance.measure("portrait:decode", "portrait:decode-start");
      if (disposed) return;
      performance.mark("portrait:sample-start");
      const cloud = samplePortrait(pixels, data.count, data.seed);
      performance.measure("portrait:sampling", "portrait:sample-start");
      const portrait = new PortraitRuntime(data.canvas, cloud, {
        ready: (assembly) => scope.postMessage({ type: "ready", assembly }),
        metrics: (metrics) => scope.postMessage({ type: "metrics", metrics }),
        failure: (reason) => scope.postMessage({ type: "failure", reason }),
      });
      scope.portrait = portrait;
      portrait.resize(latestSize.width, latestSize.height, latestSize.dpr);
      portrait.setVisible(latestVisible);
      portrait.setScroll(latestProgress);
      if (latestPointer)
        portrait.move(latestPointer.x, latestPointer.y, latestPointer.active);
      await portrait.initialize();
      if (disposed) return;
      scope.postMessage({
        type: "timings",
        timeOrigin: performance.timeOrigin,
        entries: performance.getEntriesByType("measure").map((entry) => ({
          name: entry.name,
          duration: entry.duration,
          startTime: entry.startTime,
        })),
      });
    } catch (error) {
      scope.portrait?.dispose();
      scope.postMessage({
        type: "failure",
        reason:
          error instanceof Error && error.message === "webgl-unavailable"
            ? "webgl-unavailable"
            : "initialization",
      });
    }
    return;
  }
  if (data.type === "resize") latestSize = data.size;
  if (data.type === "visible") latestVisible = data.visible;
  if (data.type === "scroll") latestProgress = data.progress;
  if (data.type === "pointer") latestPointer = data;
  const portrait = scope.portrait;
  if (!portrait) return;
  if (data.type === "resize")
    portrait.resize(data.size.width, data.size.height, data.size.dpr);
  if (data.type === "pointer") portrait.move(data.x, data.y, data.active);
  if (data.type === "visible") portrait.setVisible(data.visible);
  if (data.type === "scroll") portrait.setScroll(data.progress);
};
