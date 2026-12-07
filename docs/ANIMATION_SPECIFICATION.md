# Animation specification

## Implemented Phase 2

Seeded dispersed particles assemble into photograph-derived targets in 1.7 active seconds with per-point delay, cubic easing and entry fade. HTML and static fallback remain available during initialization.
Rest uses .002-unit seeded oscillations. Variable 1.6px points remain silver/white on black, with no bloom.
Mouse/touch repulsion uses radius .28 and strength .075, controlled by a damped spring (90 stiffness / 19 damping). Release, leave and touch cancellation restore the face. Native vertical scrolling remains available.
Hidden/offscreen rendering pauses. Reduced motion/failure uses the processed static image. Context loss disposes GPU resources. Shader compilation is asynchronous where supported.

## Implemented Phase 3

| Stage | Section                | Target                             |
| ----- | ---------------------- | ---------------------------------- |
| 1     | Hero                   | Actual-face portrait (implemented) |
| 2     | About                  | Face dispersal                     |
| 3     | Skills                 | Constellation                      |
| 4     | Work / open source     | Atmosphere                         |
| 5     | Experience / education | Wave                               |
| 6     | Contact                | SM                                 |

Targets share normalized height 2, Y-up coordinates and stable particle indices. One persistent fixed canvas follows reserved decorative slots: the original hero rectangle, the left editorial column on wide screens, and a separate visual row on narrow screens. Atmosphere expands softly behind Work/Open source. The GPU backbuffer retains the hero dimensions while the compositor moves/scales it. Content panels protect text contrast (78% black underlay on narrow layouts preserves intermediate visibility); no canvas replacement or per-scroll backbuffer allocation.

Native absolute scroll selects neighboring section anchors. Local interpolation is `s(t)=t*t*(3-2*t)` and `p=(1-s)*targetA+s*targetB` in GLSL. Hero remains at progress 0 until its portrait is centered; section starts minus 32px define later anchors. Contact's anchor is clamped to maximum native scroll, ensuring the monogram can finish on short sections. Open source holds atmosphere; education holds wave. The same mapping applies in reverse without accumulated animation state or scrub delay. Surface framing uses the same easing independently of particle target mixing.

The cloud uses bounded existing dispersed positions, sphere uses seeded points on radius .82, atmosphere a restrained volume, wave a seeded sinusoidal ribbon, and SM uses arc-length sampled vector strokes with slight stroke thickness. Small time-dependent flow/rotation/wave offsets are blended continuously; no large dispersion, bloom, lines or motion-heavy camera. Portrait spring controls and initial assembly are retained, with interaction fading out during departure from the hero.

Passive scroll events are coalesced to at most one requestAnimationFrame callback. Cached geometry is remeasured on resize/layout changes. Only scalar progress and interaction/visibility/resize messages cross the mobile worker boundary. No GSAP/Lenis dependency is required; native anchors, keyboard and touch retain browser behavior. No clickable technology nodes, project tilt or later-phase systems are implemented. Reduced motion removes the global layer and retains the static hero image and complete HTML.
