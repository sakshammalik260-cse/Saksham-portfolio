export interface SpringValue {
  position: number;
  velocity: number;
}

/** Semi-implicit Euler with bounded substeps; stable after tab suspension. */
export function stepSpring(
  state: SpringValue,
  target: number,
  dt: number,
  stiffness: number,
  damping: number,
): SpringValue {
  const duration = Math.max(0, Math.min(dt, 0.05));
  const steps = Math.max(1, Math.ceil(duration / (1 / 120)));
  const h = duration / steps;
  let { position, velocity } = state;
  for (let i = 0; i < steps; i++) {
    velocity += ((target - position) * stiffness - velocity * damping) * h;
    position += velocity * h;
  }
  return { position, velocity };
}

export function repulsionFalloff(distance: number, radius: number): number {
  const t = Math.max(0, Math.min(1, 1 - distance / radius));
  return t * t * (3 - 2 * t);
}

export function pointerToWorld(
  x: number,
  y: number,
  width: number,
  height: number,
  worldHeight: number,
): [number, number] {
  return [
    ((x / width - 0.5) * worldHeight * width) / height,
    (0.5 - y / height) * worldHeight,
  ];
}
