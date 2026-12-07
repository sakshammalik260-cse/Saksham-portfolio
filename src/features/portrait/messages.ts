import type { RuntimeMetrics } from "./runtime";

export interface ViewportSize {
  width: number;
  height: number;
  dpr: number;
}
export type PortraitCommand =
  | {
      type: "init";
      canvas: OffscreenCanvas;
      blob: Blob;
      count: number;
      seed: number;
      size: ViewportSize;
      visible: boolean;
    }
  | { type: "resize"; size: ViewportSize }
  | { type: "pointer"; x: number; y: number; active: boolean }
  | { type: "visible"; visible: boolean }
  | { type: "scroll"; progress: number }
  | { type: "dispose" };
export type PortraitEvent =
  | { type: "ready"; assembly: "assembling" | "complete" }
  | { type: "metrics"; metrics: RuntimeMetrics }
  | { type: "failure"; reason: string }
  | {
      type: "timings";
      timeOrigin: number;
      entries: { name: string; duration: number; startTime: number }[];
    }
  | { type: "disposed" };
