# Animation specification

## Implemented Phase 2

Seeded dispersed particles assemble into photograph-derived targets in 1.7 active seconds with per-point delay, cubic easing and entry fade. HTML and static fallback remain available during initialization.
Rest uses .002-unit seeded oscillations. Variable 1.6px points remain silver/white on black, with no bloom.
Mouse/touch repulsion uses radius .28 and strength .075, controlled by a damped spring (90 stiffness / 19 damping). Release, leave and touch cancellation restore the face. Native vertical scrolling remains available.
Hidden/offscreen rendering pauses. Reduced motion/failure uses the processed static image. Context loss disposes GPU resources. Shader compilation is asynchronous where supported.

## Planned Phase 3 (not implemented)

| Stage | Section                | Target                             |
| ----- | ---------------------- | ---------------------------------- |
| 1     | Hero                   | Actual-face portrait (implemented) |
| 2     | About                  | Face dispersal                     |
| 3     | Skills                 | Constellation                      |
| 4     | Work / open source     | Atmosphere                         |
| 5     | Experience / education | Wave                               |
| 6     | Contact                | SM                                 |

Targets must share normalized height 2, Y-up coordinates and stable particle counts. Phase 3 must lift the hero rendering surface into a persistent layout layer and provide reversible interpolation without scroll hijacking. GSAP remains optional; Lenis remains uninstalled. Project tilt and interactive constellation are later-phase work.
