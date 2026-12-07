export const portraitConfig = {
  seed: 260,
  radius: 0.28,
  repulsion: 0.075,
  spring: 90,
  damping: 19,
  pointSize: 1.6,
  idleAmplitude: 0.002,
  assemblyDuration: 1.7,
  maxDpr: 1.75,
  minParticles: 12000,
} as const;

export interface DeviceProfile {
  width: number;
  coarsePointer: boolean;
  cores: number;
  memory?: number;
}

export function chooseParticleCount(device: DeviceProfile): number {
  if (device.coarsePointer || device.width < 600) return 18000;
  if (device.cores <= 4 || (device.memory !== undefined && device.memory <= 4))
    return 36000;
  if (device.cores >= 12 && device.width >= 1000) return 84000;
  return 54000;
}

export function lowerParticleCount(count: number): number {
  return Math.max(portraitConfig.minParticles, Math.floor(count * 0.65));
}
