import { seededRandom } from "./sampling";

export const morphStages = [
  "PORTRAIT",
  "DISPERSED",
  "CONSTELLATION",
  "ATMOSPHERE",
  "WAVE",
  "MONOGRAM",
] as const;
export type MorphStage = (typeof morphStages)[number];
export interface MorphTargets {
  constellation: Float32Array;
  atmosphere: Float32Array;
  wave: Float32Array;
  monogram: Float32Array;
}

// Normalized Y-up coordinates, shared with the photograph. Phase 4 can use
// these stable spherical directions without making any nodes interactive yet.
export const constellationDirections = Array.from({ length: 12 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 12;
  const r = Math.sqrt(1 - y * y),
    angle = i * 2.399963229728653;
  return [r * Math.cos(angle), y, r * Math.sin(angle)] as const;
});

type Point = readonly [number, number];
const sCurves: readonly (readonly [Point, Point, Point, Point])[] = [
  [
    [-0.18, 0.5],
    [-0.43, 0.76],
    [-0.84, 0.55],
    [-0.8, 0.25],
  ],
  [
    [-0.8, 0.25],
    [-0.78, -0.02],
    [-0.2, 0.02],
    [-0.18, -0.26],
  ],
  [
    [-0.18, -0.26],
    [-0.1, -0.65],
    [-0.58, -0.78],
    [-0.82, -0.5],
  ],
];
const mStroke: readonly Point[] = [
  [0.06, -0.64],
  [0.06, 0.64],
  [0.45, -0.06],
  [0.84, 0.64],
  [0.84, -0.64],
];

/** Vector stroke samples, no font/image fetch and no access to private assets. */
export function generateMorphTargets(
  count: number,
  seed: number,
): MorphTargets {
  if (!Number.isInteger(count) || count < 1 || count > 100000)
    throw new Error("Invalid target count");
  const targets: MorphTargets = {
    constellation: new Float32Array(count * 3),
    atmosphere: new Float32Array(count * 3),
    wave: new Float32Array(count * 3),
    monogram: new Float32Array(count * 3),
  };
  const random = seededRandom(seed ^ 0x534d);
  // Arc-length lookup keeps both letters evenly covered. Built once per cloud.
  const stroke: Point[] = [];
  for (const [a, b, c, d] of sCurves) {
    for (let j = 0; j < 40; j++) {
      const t = j / 39,
        v = 1 - t;
      stroke.push([
        v * v * v * a[0] +
          3 * v * v * t * b[0] +
          3 * v * t * t * c[0] +
          t * t * t * d[0],
        v * v * v * a[1] +
          3 * v * v * t * b[1] +
          3 * v * t * t * c[1] +
          t * t * t * d[1],
      ]);
    }
  }
  const segments: { a: Point; b: Point; end: number }[] = [];
  let length = 0;
  for (const line of [stroke, mStroke])
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]!,
        b = line[i]!;
      length += Math.hypot(b[0] - a[0], b[1] - a[1]);
      segments.push({ a, b, end: length });
    }
  for (let i = 0; i < count; i++) {
    const offset = i * 3;
    const y = random() * 2 - 1,
      angle = random() * Math.PI * 2,
      radius = 0.82;
    const ring = Math.sqrt(1 - y * y) * radius;
    targets.constellation.set(
      [Math.cos(angle) * ring, y * radius, Math.sin(angle) * ring],
      offset,
    );
    targets.atmosphere.set(
      [
        (random() * 2 - 1) * 0.95,
        (random() * 2 - 1) * 0.85,
        (random() * 2 - 1) * 0.3,
      ],
      offset,
    );
    const x = random() * 1.9 - 0.95,
      z = random() * 0.8 - 0.4;
    targets.wave.set(
      [x, Math.sin(x * 3 + z * 2) * 0.22 + (random() - 0.5) * 0.12, z],
      offset,
    );
    const distance = random() * length;
    let low = 0,
      high = segments.length - 1;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if (segments[mid]!.end < distance) low = mid + 1;
      else high = mid;
    }
    const segment = segments[low]!,
      start = low ? segments[low - 1]!.end : 0;
    const t = (distance - start) / (segment.end - start),
      jitterX = (random() - 0.5) * 0.055,
      jitterY = (random() - 0.5) * 0.055;
    targets.monogram.set(
      [
        segment.a[0] + (segment.b[0] - segment.a[0]) * t + jitterX,
        segment.a[1] + (segment.b[1] - segment.a[1]) * t + jitterY,
        (random() - 0.5) * 0.035,
      ],
      offset,
    );
  }
  return targets;
}
