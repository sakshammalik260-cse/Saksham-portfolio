export interface PixelSource {
  width: number;
  height: number;
  data: ArrayLike<number>;
}

/** Normalized common coordinate system: image height = 2, +Y upwards. */
export interface ParticleCloud {
  count: number;
  positions: Float32Array;
  dispersed: Float32Array;
  tones: Float32Array;
  sizes: Float32Array;
  seeds: Float32Array;
}

export function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value += 0x6d2b79f5;
    let t = Math.imul(value ^ (value >>> 15), value | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function samplePortrait(
  source: PixelSource,
  count: number,
  seed: number,
): ParticleCloud {
  const { width, height, data } = source;
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width < 1 ||
    height < 1 ||
    data.length !== width * height * 4
  )
    throw new Error("Invalid portrait pixels");
  if (!Number.isInteger(count) || count < 1 || count > 100000)
    throw new Error("Invalid particle count");
  const pixels: number[] = [];
  const cumulative: number[] = [];
  const luminance = (i: number) =>
    ((data[i * 4] ?? 0) * 0.2126 +
      (data[i * 4 + 1] ?? 0) * 0.7152 +
      (data[i * 4 + 2] ?? 0) * 0.0722) /
    255;
  let total = 0;
  for (let i = 0; i < width * height; i++) {
    const alpha = (data[i * 4 + 3] ?? 0) / 255;
    if (alpha < 0.2) continue;
    const tone = luminance(i);
    const right = i % width < width - 1 ? luminance(i + 1) : tone;
    const below = i + width < width * height ? luminance(i + width) : tone;
    const edge = Math.min(1, Math.abs(tone - right) + Math.abs(tone - below));
    total += alpha * (0.22 + tone * 0.7 + edge * 0.8);
    pixels.push(i);
    cumulative.push(total);
  }
  if (!pixels.length) throw new Error("Portrait mask is empty");
  const random = seededRandom(seed);
  const result: ParticleCloud = {
    count,
    positions: new Float32Array(count * 3),
    dispersed: new Float32Array(count * 3),
    tones: new Float32Array(count * 2),
    sizes: new Float32Array(count),
    seeds: new Float32Array(count),
  };
  for (let n = 0; n < count; n++) {
    const pick = random() * total;
    let low = 0,
      high = cumulative.length - 1;
    while (low < high) {
      const mid = (low + high) >>> 1;
      if ((cumulative[mid] ?? 0) < pick) low = mid + 1;
      else high = mid;
    }
    const pixel = pixels[low]!;
    const tone = luminance(pixel);
    const x =
      ((((pixel % width) + random()) / width - 0.5) * 2 * width) / height;
    const y = (0.5 - (Math.floor(pixel / width) + random()) / height) * 2;
    result.positions.set(
      [x, y, (tone - 0.5) * 0.045 + (random() - 0.5) * 0.012],
      n * 3,
    );
    const angle = random() * Math.PI * 2;
    const spread = 0.35 + random() * 1.5;
    result.dispersed.set(
      [
        x + Math.cos(angle) * spread,
        y + Math.sin(angle) * spread,
        (random() - 0.5) * 1.1,
      ],
      n * 3,
    );
    result.tones.set([tone, (data[pixel * 4 + 3] ?? 0) / 255], n * 2);
    result.sizes[n] = 0.7 + random() * 0.6;
    result.seeds[n] = random();
  }
  return result;
}
