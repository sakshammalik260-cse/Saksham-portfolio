export const morphStages = [
  "PORTRAIT",
  "DISPERSED",
  "CONSTELLATION",
  "ATMOSPHERE",
  "WAVE",
  "MONOGRAM",
] as const;
export type MorphStage = (typeof morphStages)[number];

export const clampProgress = (value: number) =>
  Number.isFinite(value) ? Math.max(0, Math.min(5, value)) : 0;
export const smoothMorph = (t: number) => {
  const v = Math.max(0, Math.min(1, t));
  return v * v * (3 - 2 * v);
};
export interface ScrollKeyframe {
  scroll: number;
  stage: number;
}

/** Absolute native-scroll mapping: no accumulated velocity, hence reversible. */
export function mapScrollToMorph(
  scroll: number,
  frames: readonly ScrollKeyframe[],
) {
  if (!frames.length || scroll <= frames[0]!.scroll)
    return { progress: frames[0]?.stage ?? 0, from: 0, to: 0, fraction: 0 };
  for (let i = 1; i < frames.length; i++) {
    const a = frames[i - 1]!,
      b = frames[i]!;
    if (scroll <= b.scroll) {
      const fraction = Math.max(
        0,
        Math.min(1, (scroll - a.scroll) / Math.max(1, b.scroll - a.scroll)),
      );
      return {
        progress: clampProgress(a.stage + (b.stage - a.stage) * fraction),
        from: i - 1,
        to: i,
        fraction,
      };
    }
  }
  const last = frames.length - 1;
  return {
    progress: clampProgress(frames[last]!.stage),
    from: last,
    to: last,
    fraction: 0,
  };
}

export function interpolatePoint(
  a: readonly number[],
  b: readonly number[],
  fraction: number,
) {
  const t = smoothMorph(fraction);
  return a.map((value, i) => value + (b[i]! - value) * t);
}

/** Interpolate anchor-relative viewport centers, avoiding offscreen bowing
 * when neighboring sections have very different document heights. */
export function frameCenterY(
  a: { scroll: number; y: number },
  b: { scroll: number; y: number },
  fraction: number,
  scroll: number,
) {
  if (a === b) return a.y - scroll;
  const from = a.y - a.scroll,
    to = b.y - b.scroll;
  return from + (to - from) * smoothMorph(fraction);
}
