# Particle performance budget

Established in Phase 3.1 against `4c03927`. These budgets preserve the approved experience; they do not authorize reducing portrait quality or disabling functionality for an audit.

## Measurement protocol

Use a production build, pinned dependencies and the same Lighthouse/Chromium versions, viewport, throttling and WebGL settings for both versions. Run serially without competing renderers. Record at least three fresh-process audits per device; prefer five alternating before/after pairs when variability is material. Retain every run, median and range. Report historical baselines separately from a fresh control. Do not repeat selectively until a score passes.

Mobile median performance must be **at least 88**, with **90+** the desired margin; median TBT must be **below 477 ms**. Desktop median performance must be **90+**; CLS must be **below 0.1** on both profiles. Compare desktop cadence with matched A/B rounds and unchanged density, not an isolated FPS snapshot. These are lab gates, not field Core Web Vitals or physical-device results. Physical phone/GPU validation remains necessary before hardware performance claims.

## Rendering and memory

| Resource                         | Budget                                                                                             |
| -------------------------------- | -------------------------------------------------------------------------------------------------- |
| Render ownership                 | One canvas, renderer, geometry, material/program and Points draw                                   |
| Active vertex attributes         | Five: two adjacent positions, tone, size and seed                                                  |
| Initial GPU uploads              | Five buffers, 40 bytes per initial particle: 3,360,000 bytes at 84,000; 720,000 at 18,000          |
| All-form GPU residency           | At most nine buffers, 88 bytes per initial particle: 7,392,000 / 1,584,000 bytes                   |
| Retained CPU attribute arrays    | 88 bytes per initial particle; no duplicate full cloud across threads                              |
| Repeated frames / reverse visits | No buffer uploads, target generation or shader compilation; reuse cached buffers                   |
| Cleanup                          | Release active and cached inactive buffers, material/context, RAF, observers, listeners and worker |

These numbers cover known attribute storage, not total driver VRAM, framebuffer allocation, worker heap or process memory. Buffer counts must include every form visit, not only the initial portrait. Keep the existing 84,000 / 54,000 / 36,000 / 18,000 tiers, 12,000 adaptive floor and 1.75 DPR cap unless a separately evidenced design change is authorized. Adaptation remains device/cadence based, never auditor based.

## Startup and updates

- Keep Three, sampling, target generation, compilation and rendering in the mobile worker when supported. Preserve interactive compatibility rendering and server HTML/static fallbacks.
- Keep the main-document script footprint within 150 KB encoded / 480 KB decoded in the existing ResourceTiming probe. This excludes worker dependencies and is not a total-network budget. Investigate growth in either the main bridge or heavy engine chunk before accepting it.
- Keep deterministic target generation outside scroll/pointer handlers. Defer later GPU uploads until a pair is needed; retain CPU targets to avoid cold generation during rapid/reverse scrolling.
- Perform layout reads before writes. Coalesce native scroll into one RAF; send only changed progress. Do not mutate an unchanged transform or resend unchanged viewport dimensions.
- Resize the drawing buffer only when logical size or effective DPR changes. No backbuffer allocation on scrolling. Pause rendering and scheduled scroll updates while hidden; reconcile on resume.
- Keep worker messages scalar controls, with startup assets transferred once and diagnostics at approximately 1 Hz. No per-frame particle arrays or React particle state.

## Visual and behavioral gates

All six forms, assembly timing, time-dependent motion, pointer/touch response, reversible native scrolling, layout and accessible fallbacks remain required. Preserve source/derived image hashes and target-array golden hashes. Run the existing behavioral suite and matched endpoint/midpoint screenshots; a score alone cannot approve a visual change. Instrumentation belongs in profiling/test tools, not production audit detection.

Future changes must record budget impact, comparable traces, all audit runs and limitations in their phase report. A missed gate stays explicit; it is not waived by a successful build or a favorable individual run.
