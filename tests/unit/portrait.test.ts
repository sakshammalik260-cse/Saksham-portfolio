import { describe, expect, it } from "vitest";
import {
  samplePortrait,
  seededRandom,
} from "../../src/features/portrait/sampling";
import {
  chooseParticleCount,
  lowerParticleCount,
} from "../../src/features/portrait/config";
import {
  pointerToWorld,
  repulsionFalloff,
  stepSpring,
} from "../../src/features/portrait/interaction";

const image = {
  width: 2,
  height: 2,
  data: new Uint8ClampedArray([
    0, 0, 0, 0, 200, 200, 200, 255, 90, 90, 90, 255, 255, 255, 255, 0,
  ]),
};

describe("photograph sampling", () => {
  it("is deterministic, seeded and prefix-compatible for draw-range changes", () => {
    const small = samplePortrait(image, 100, 260);
    const large = samplePortrait(image, 1000, 260);
    expect(small).toEqual(samplePortrait(image, 100, 260));
    expect(small.positions).toEqual(large.positions.slice(0, 300));
    expect(small.positions).not.toEqual(
      samplePortrait(image, 100, 261).positions,
    );
    expect(seededRandom(260)()).toBeGreaterThanOrEqual(0);
  });
  it("rejects transparent pixels and produces finite normalized coordinates", () => {
    const cloud = samplePortrait(image, 2000, 260);
    expect(
      [
        ...cloud.positions,
        ...cloud.dispersed,
        ...cloud.tones,
        ...cloud.sizes,
        ...cloud.seeds,
      ].every(Number.isFinite),
    ).toBe(true);
    for (let n = 0; n < cloud.count; n++) {
      const x = cloud.positions[n * 3]!,
        y = cloud.positions[n * 3 + 1]!;
      expect(Math.abs(x)).toBeLessThanOrEqual(1);
      expect(Math.abs(y)).toBeLessThanOrEqual(1);
      expect((x >= 0 && y >= 0) || (x <= 0 && y <= 0)).toBe(true);
      expect(cloud.tones[n * 2 + 1]).toBe(1);
      expect(Math.abs(cloud.positions[n * 3 + 2]!)).toBeLessThan(0.04);
    }
  });
  it("rejects malformed, empty and unbounded inputs", () => {
    expect(() => samplePortrait({ ...image, width: 3 }, 10, 1)).toThrow();
    expect(() =>
      samplePortrait({ ...image, data: new Uint8Array(16) }, 10, 1),
    ).toThrow(/empty/);
    expect(() => samplePortrait(image, 100001, 1)).toThrow();
    expect(() => samplePortrait(image, 0, 1)).toThrow();
  });
});

describe("quality budget", () => {
  it("selects bounded mobile, standard and high density tiers", () => {
    expect(
      chooseParticleCount({ width: 390, coarsePointer: true, cores: 8 }),
    ).toBe(18000);
    expect(
      chooseParticleCount({ width: 1440, coarsePointer: false, cores: 4 }),
    ).toBe(36000);
    expect(
      chooseParticleCount({ width: 1440, coarsePointer: false, cores: 8 }),
    ).toBe(54000);
    expect(
      chooseParticleCount({ width: 1440, coarsePointer: false, cores: 16 }),
    ).toBe(84000);
    expect(
      chooseParticleCount({
        width: 1440,
        coarsePointer: false,
        cores: 16,
        memory: 4,
      }),
    ).toBe(36000);
    expect(lowerParticleCount(84000)).toBeLessThan(84000);
    expect(lowerParticleCount(12000)).toBe(12000);
  });
});

describe("bounded spring interaction", () => {
  it("falls off continuously and is zero outside the interaction radius", () => {
    expect(repulsionFalloff(0, 0.3)).toBe(1);
    expect(repulsionFalloff(0.15, 0.3)).toBeCloseTo(0.5);
    expect(repulsionFalloff(0.3, 0.3)).toBe(0);
    expect(repulsionFalloff(3, 0.3)).toBe(0);
  });
  it("returns to the rest position and damps velocity after release", () => {
    let state = { position: 1, velocity: 3 };
    for (let frame = 0; frame < 240; frame++)
      state = stepSpring(state, 0, 1 / 60, 90, 19);
    expect(Math.abs(state.position)).toBeLessThan(0.0001);
    expect(Math.abs(state.velocity)).toBeLessThan(0.0001);
  });
  it("bounds elapsed time after suspension and maps touch/mouse consistently", () => {
    expect(stepSpring({ position: 0, velocity: 0 }, 1, 200, 90, 19)).toEqual(
      stepSpring({ position: 0, velocity: 0 }, 1, 0.05, 90, 19),
    );
    expect(pointerToWorld(200, 100, 400, 200, 2)).toEqual([0, 0]);
    expect(pointerToWorld(0, 0, 400, 200, 2)).toEqual([-2, 1]);
  });
});
