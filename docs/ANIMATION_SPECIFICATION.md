# Animation specification

**Phase 1: no signature or supporting animation runtime installed.**

## Planned continuous journey

| Stage | Section                | Target                                |
| ----- | ---------------------- | ------------------------------------- |
| 1     | Hero                   | Actual-face particles assemble        |
| 2     | About                  | Face disperses smoothly               |
| 3     | Skills                 | Categorized interactive constellation |
| 4     | Work / open source     | Restrained atmosphere                 |
| 5     | Experience / education | Flowing wave                          |
| 6     | Contact                | SM monogram                           |

Use one persistent particle system with reversible scroll-normalized interpolation. Preserve native wheel, touch, keyboard and anchor scrolling. GSAP ScrollTrigger may orchestrate phase values; Lenis is optional and must justify its performance/accessibility cost. Never recreate the canvas on section entry.

## Other signatures

Project cards: small perspective tilt and layered depth only on fine hover pointers; no interaction-dependent content; disable tilt on touch and reduced motion. Skill constellation: labeled categories, related connections, drag rotation, selectable nodes, keyboard controls and information panel; conventional skill list always available.

## Motion and fallback contract

Reduced motion produces meaningful static derived visuals. Unsupported/failed WebGL and poor frame budget fall back without hiding content. Clamp displacement and time steps; pause hidden tabs. Mobile interaction cannot capture scroll unintentionally. Animation timings and density thresholds must follow device measurements in their implementation phases.
