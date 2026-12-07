import { createHash } from "node:crypto";
import golden from "../fixtures/morph-targets.sha256.json";
import { describe, expect, it } from "vitest";
import {
  generateMorphTargets,
  constellationDirections,
} from "../../src/features/portrait/targets";
import {
  mapScrollToMorph,
  interpolatePoint,
  smoothMorph,
  clampProgress,
  frameCenterY,
} from "../../src/features/portrait/morph";

describe("morph target contract", () => {
  it("preserves exact Phase 3 coordinate bytes for every later target", () => {
    const targets = generateMorphTargets(golden.count, golden.seed);
    for (const key of Object.keys(targets) as (keyof typeof targets)[]) {
      expect(
        createHash("sha256")
          .update(Buffer.from(targets[key].buffer))
          .digest("hex"),
      ).toBe(golden.hashes[key]);
    }
  });
  it("generates deterministic, seed-specific, prefix-stable targets", () => {
    const small = generateMorphTargets(64, 260),
      large = generateMorphTargets(1000, 260);
    expect(small).toEqual(generateMorphTargets(64, 260));
    expect(small).not.toEqual(generateMorphTargets(64, 261));
    for (const key of Object.keys(small) as (keyof typeof small)[])
      expect(small[key]).toEqual(large[key].slice(0, 192));
  });
  it("keeps every coordinate finite and within the normalized field", () => {
    for (const target of Object.values(generateMorphTargets(18000, 260))) {
      expect(target.length).toBe(54000);
      expect(
        target.every(
          (value: number) => Number.isFinite(value) && Math.abs(value) <= 1,
        ),
      ).toBe(true);
    }
    for (const direction of constellationDirections)
      expect(Math.hypot(...direction)).toBeCloseTo(1);
    expect(() => generateMorphTargets(0, 260)).toThrow();
    expect(() => generateMorphTargets(100001, 260)).toThrow();
  });
  it("forms a spherical surface and covers both disconnected monogram letters", () => {
    const { constellation, monogram } = generateMorphTargets(1000, 260);
    let left = 0,
      right = 0;
    for (let i = 0; i < 1000; i++) {
      expect(Math.hypot(...constellation.slice(i * 3, i * 3 + 3))).toBeCloseTo(
        0.82,
        5,
      );
      if (monogram[i * 3]! < 0) left++;
      else right++;
    }
    expect(left).toBeGreaterThan(300);
    expect(right).toBeGreaterThan(300);
  });
});

describe("absolute scroll interpolation", () => {
  const frames = [
    { scroll: 0, stage: 0 },
    { scroll: 500, stage: 1 },
    { scroll: 1000, stage: 2 },
    { scroll: 1500, stage: 3 },
    { scroll: 2000, stage: 3 },
    { scroll: 2500, stage: 4 },
    { scroll: 3000, stage: 4 },
    { scroll: 3500, stage: 5 },
  ];
  it("maps every section, holds atmosphere/education, clamps overscroll", () => {
    expect(mapScrollToMorph(-100, frames).progress).toBe(0);
    expect(mapScrollToMorph(250, frames).progress).toBe(0.5);
    for (const frame of frames)
      expect(mapScrollToMorph(frame.scroll, frames).progress).toBe(frame.stage);
    expect(mapScrollToMorph(1700, frames).progress).toBe(3);
    expect(mapScrollToMorph(2700, frames).progress).toBe(4);
    expect(mapScrollToMorph(9999, frames).progress).toBe(5);
    expect(mapScrollToMorph(0, []).progress).toBe(0);
    expect(clampProgress(NaN)).toBe(0);
  });
  it("is reversible and stable after rapid jumps and exact boundaries", () => {
    const positions = [0, 100, 500, 750, 1200, 2499, 3000, 3500];
    const forward = positions.map(
      (scroll) => mapScrollToMorph(scroll, frames).progress,
    );
    const reverse = [...positions]
      .reverse()
      .map((scroll) => mapScrollToMorph(scroll, frames).progress)
      .reverse();
    expect(reverse).toEqual(forward);
    expect(mapScrollToMorph(100, frames)).toEqual(
      mapScrollToMorph(100, frames),
    );
    expect(interpolatePoint([0, 2, -1], [2, 0, 1], 0.5)).toEqual([1, 1, 0]);
    expect(interpolatePoint([0, 2, -1], [2, 0, 1], 1)).toEqual([2, 0, 1]);
    expect(smoothMorph(0.00001)).toBeLessThan(0.000001);
    expect(smoothMorph(0.99999)).toBeGreaterThan(0.999999);
  });
  it("keeps framing inside anchor-relative viewport bounds across long sections", () => {
    const a = { scroll: 500, y: 800 },
      b = { scroll: 3000, y: 3350 };
    for (let step = 0; step <= 100; step++) {
      const center = frameCenterY(a, b, step / 100, 500 + step * 25);
      expect(center).toBeGreaterThanOrEqual(300);
      expect(center).toBeLessThanOrEqual(350);
    }
    expect(frameCenterY(a, a, 0, 100)).toBe(700);
  });
});
