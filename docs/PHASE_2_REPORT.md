# Phase 2 engineering report

Date: 2026-12-07 (Asia/Calcutta). Baseline commit: 9887129.
**Interactive particle portrait implemented; stop for visual approval.**
Preview: http://127.0.0.1:3000. A local commit is created after final validation; its SHA is supplied in the delivery message and git log. Nothing is pushed or publicly deployed.

## Completed features

- Actual photograph corrected, isolated and converted into reproducible grayscale/alpha assets.
- Deterministic luminance/edge-weighted particle generation, per-point size/opacity/depth and seeded dispersed targets.
- GPU point rendering, cinematic assembly, subtle idle motion, mouse/touch repulsion and spring-smoothed reconstruction.
- Responsive hero integration with original typography/actions and unchanged unrelated sections.
- Adaptive count and DPR, visibility pause, bounded timestep, cleanup and context-loss fallback.
- Recognizable static image for reduced motion, no JS, unsupported WebGL2, initialization/image/render failure or sustained poor frame rate.
- Version-pinned Three.js, unit/image/browser tests, screenshot tooling and measured performance evidence.
- No scroll morphing, project cards, constellation, GitHub integration, updated resume or new public claims.

## Source image and derivation

Original assets/portrait.jpg remains private and byte-identical, SHA-256 7c55d6b47c861cf3344ae79dc5e719f160b2b7264d6df2a1f2d386580f852e30.
The 899 x 1599 source has no EXIF orientation. A 90-degree counterclockwise transpose produces upright 1599 x 899 pixels. scripts/portrait-mask.json contains inspectable source-space silhouette/crop coordinates. Processing uses a hand-traced mask, outer hair-rim luminance refinement with protected interior, slight feather, neck fade, grayscale and global gamma .82.
No facial generation, warping, retouching or synthetic hair reconstruction. The source already clips the crown; that limitation remains. Face proportions, eyes, eyebrows, nose, mouth and jaw remain derived directly from source pixels. Wall, appliance and clothing are removed. Initial halo/collar and a threshold forehead defect were identified visually and corrected before implementation.
Output is 472 x 520 RGBA: portrait-map.png 116842 bytes; portrait-fallback.webp 21556 bytes. The static fallback is a processed photo, while the main effect is individually rendered real-time particles.

## Architecture and mathematics

React lifecycle component -> lazy engine import -> local pixel-map decode -> seeded typed arrays -> one Three.js BufferGeometry/Points/ShaderMaterial draw call.
R3F 9.8.2 was evaluated against React 19. Direct Three.js 0.187.0 with matching types was selected for explicit ownership of one point cloud and fewer lifecycle layers. No extra reconciler, GSAP, Lenis or per-particle React state.
Seeded Mulberry32 samples an alpha/luminance/edge-weighted cumulative distribution. Alpha <.2 is excluded. Height is normalized to 2, +Y upwards, X corrected for image aspect ratio. Prefix-compatible typed buffers separate source targets from rendering; future targets can reuse count/coordinate conventions. Full-page persistent morph orchestration remains Phase 3 work.
GLSL assembles dispersed positions with seeded delay/cubic ease-out; fragment output uses small feathered silver/white dots and luminance alpha. No bloom, connecting lines or video.
Pointer coordinates and influence use a bounded damped spring, with stiffness 90, damping 19, dt <=.05s and substeps <=1/120s. Per-vertex repulsion is radial with smooth falloff, radius .28 and maximum displacement .075 world units. Leaving/releasing/cancelling springs influence back to zero. This is an analytic shader displacement field controlled by springs, not a stateful per-particle physics simulation.
Other tunables: point size 1.6 CSS px, idle amplitude .002, assembly 1.7 active seconds, DPR ceiling 1.75. Parameters live in config.ts.

## Particle budgets and measured frame cadence

| Profile                    | Configured particles |
| -------------------------- | -------------------: |
| High desktop               |                84000 |
| Standard desktop           |                54000 |
| Limited CPU/memory desktop |                36000 |
| Touch / narrow viewport    |                18000 |
| Adaptive floor             |                12000 |

Two consecutive sub-35 FPS windows after warmup reduce draw range by 35% and DPR by .25. At the floor, sustained sub-20 FPS uses the static fallback. No upgrade oscillation or resampling on each frame.
Final sequential measurements use headless Chromium 159 with ANGLE/Vulkan SwiftShader software rendering on this Windows machine. Desktop viewport 1440 x 1000; mobile is Pixel 7 emulation at 390 x 844, not a real phone.
The capture waits for assembly, then records 6.5 seconds of engine RAF cadence. Desktop: 84000 particles, approximately 60 FPS. Mobile emulation: 18000 particles, approximately 60 FPS. Both recorded one draw call and zero page errors. Browser DPR 2.625 is capped to 1.75 for mobile rendering. Raw per-window measurements, startup timings and renderer identity are in evidence/phase2/render-metrics.json.
This measures callback/render submission cadence, not GPU timer-query completion or real-device thermal/battery behavior. Earlier desktop captures ranged 57?60 FPS; do not generalize the final short capture to every device.

## Lighthouse and Phase 1 comparison

Lighthouse 13.7.0, localhost production build, headless Chromium; animated audits explicitly enable WebGL through SwiftShader.

| Metric              | Phase 1 mobile baseline | Phase 2 mobile simulation | Phase 2 desktop preset |
| ------------------- | ----------------------: | ------------------------: | ---------------------: |
| Performance         |                      97 |                        71 |                     94 |
| Accessibility       |                     100 |                       100 |                    100 |
| Best practices      |                     100 |                       100 |                    100 |
| SEO                 |                      60 |                        63 |                     63 |
| LCP                 |                    ~.8s |                     ~1.2s |                   ~.3s |
| Total blocking time |                  ~205ms |                   ~2310ms |                 ~200ms |
| CLS                 |                       0 |                         0 |                      0 |

The desktop 90+ performance target is met in this local audit. **Mobile 90+ is not met.** WebGL context/renderer preparation and additional JavaScript introduce startup blocking under Lighthouse's simulated 4x CPU slowdown. Steady-state FPS does not excuse this regression.
Initial inherited --disable-gpu measurement tested fallback (85 performance), so it is not used as an animated-path result. First WebGL-enabled synchronous-preparation run scored 70 with ~3110ms TBT; asynchronous compilation reduced it to ~2310ms, final mobile score 71. Startup instrumentation confirms that context creation, sampling and compilation are distinct costs. Native WebGL/driver costs vary sharply between software/headless and hardware-backed browsers.
SEO remains intentionally below the future target because preview noindex/domain-dependent SEO are deferred. No field INP, physical mobile GPU or production network performance is claimed. Phase 1 used --disable-gpu and had no WebGL, so the comparison is a useful local regression indicator, not a controlled cross-device benchmark.
Recommended follow-up before production release: profile hardware-backed mobile startup; consider worker/OffscreenCanvas ownership or staged preparation based on actual traces. Do not silently remove the real effect, hide work beyond the audit window, or claim the mobile target passed.

## Lifecycle, access and fallbacks

The fallback image is server-rendered with descriptive alt text; the canvas is aria-hidden and does not take keyboard focus. Reduced-motion preference changes abort/tear down rendering and display the fallback; the initial reduced-motion path does not import Three.js.
Passive Pointer Events, no pointer capture and touch-action pan-y preserve native vertical scrolling. Intersection/document visibility pause RAF. ResizeObserver keeps framing stable. Async generation guards and AbortController protect late import/fetch completion. Cleanup cancels RAF, disconnects observers, removes listeners, disposes geometry/material/renderer, releases context and removes canvas.
A context loss uses the fallback for the current mount; automatic restoration is deliberately not attempted. Static image and all existing HTML remain usable without JavaScript.

## Actual validation

| Check                                                           | Actual final result                                                  |
| --------------------------------------------------------------- | -------------------------------------------------------------------- |
| Strict TypeScript / Next route types                            | PASS                                                                 |
| ESLint (zero allowed warnings)                                  | PASS                                                                 |
| Prettier formatting                                             | PASS                                                                 |
| Vitest                                                          | PASS ? 16 tests, including original 9                                |
| Source-specific Pillow processing test                          | PASS ? 1 test with preservation/mask/reproducibility assertions      |
| Production build (latest async engine)                          | PASS                                                                 |
| Production Playwright suite                                     | PASS ? 19 tests; 1 intentional desktop skip of mobile-only scrolling |
| Original Phase 1 E2E cases                                      | All 8 PASS, unchanged                                                |
| Default axe scan                                                | Zero reported violations at tested desktop/mobile viewports          |
| Real WebGL interaction / reconstruction                         | PASS by pixel readback on desktop and mobile                         |
| Trusted mobile touch / native scrolling                         | PASS                                                                 |
| Reduced motion / WebGL unavailable / map failure / context loss | PASS                                                                 |
| Offscreen pause / disposal                                      | PASS                                                                 |
| No-JS image and 320px fallback capture assertions               | PASS                                                                 |
| Frozen lockfile offline installation                            | PASS                                                                 |
| Original portrait SHA-256                                       | MATCH                                                                |
| Screenshot inspection                                           | Completed for all requested desktop/mobile states                    |
| Lighthouse mobile performance target >=90                       | NOT MET ? 71                                                         |
| Lighthouse desktop performance target >=90                      | MET in local audit ? 94                                              |

Browser tests use actual WebGL readPixels binned luminance to verify a nonblank point cloud, interaction changes and reconstruction rather than relying solely on event handlers. CDP sends trusted mobile touch events; the native-scroll assertion checks actual scrollY movement. Other cases cover reduced-motion lifecycle, unavailable WebGL, failed map fetch, offscreen pause, context loss and disposal.
All original Phase 1 browser tests are preserved unchanged. The desktop invocation of the mobile-only touch-scroll test is intentionally skipped; it passes in the mobile project. Axe is an automated check, not proof of complete WCAG conformance.
Pillow processing test verifies upright dimensions, source hash preservation, repeatable bytes, grayscale, transparent background and opaque facial landmarks. Capture tooling additionally verifies visible no-JS fallback and a 320px overflow check.
No Safari, Firefox, real-phone, heap/thermal/battery or assistive-technology testing was performed. Adaptive downgrade thresholds are unit-tested/configured; throttled-device field behavior remains unmeasured.

## Screenshot evidence

All states below were captured from the actual production browser and visually inspected. Cropped portrait images are also provided for facial-detail review.

| State            | Desktop                                            | Mobile                                            |
| ---------------- | -------------------------------------------------- | ------------------------------------------------- |
| Resting          | [View](evidence/phase2/desktop-rest.png)           | [View](evidence/phase2/mobile-rest.png)           |
| Active repulsion | [View](evidence/phase2/desktop-active.png)         | [View](evidence/phase2/mobile-active.png)         |
| Reconstructed    | [View](evidence/phase2/desktop-reconstructed.png)  | [View](evidence/phase2/mobile-reconstructed.png)  |
| Reduced motion   | [View](evidence/phase2/desktop-reduced-motion.png) | [View](evidence/phase2/mobile-reduced-motion.png) |
| Portrait detail  | [View](evidence/phase2/desktop-portrait.png)       | [View](evidence/phase2/mobile-portrait.png)       |

Additional evidence: [no-JS desktop](evidence/phase2/desktop-no-javascript.png), [320px fallback](evidence/phase2/narrow-fallback.png).
The face is visibly recognizable, background-free and composed of discrete dots; repulsion is local and reconstructs. Final subjective visual approval belongs to the user.

## Commands and artifacts

Audit: Git status/log, source SHA-256, actual-photo inspection, package registry engines/peers and official Three/R3F docs.
Setup: pnpm.cmd add -E three@0.187.0; pnpm.cmd add -D -E @types/three@0.187.0.
Images: python scripts/prepare_portrait.py; python scripts/test_portrait.py.
Validation: pnpm.cmd check; pnpm.cmd build; pnpm.cmd test:e2e; pnpm.cmd install --frozen-lockfile --offline.
Evidence: pnpm.cmd start; node scripts/capture-portrait.mjs.
Lighthouse: set CHROME_PATH to the installed full Chromium executable, then pnpm.cmd dlx lighthouse@13.7.0 http://127.0.0.1:3000 --chrome-flags="--headless --enable-unsafe-swiftshader --use-angle=swiftshader" --only-categories=performance,accessibility,best-practices,seo --output=json. Add --preset=desktop for desktop. Raw reports are ignored in tmp/phase2; sanitized summary is tracked with evidence.

## Files created and changed

Created:

- scripts/prepare_portrait.py, portrait-mask.json, requirements-portrait.txt, test_portrait.py, capture-portrait.mjs.
- public/images/portrait/portrait-map.png, portrait-fallback.webp, processing.json.
- src/features/portrait/config.ts, sampling.ts, interaction.ts, load-pixels.ts, engine.ts.
- src/components/particles/particle-portrait.tsx and src/shaders/portrait.ts.
- tests/unit/portrait.test.ts and tests/e2e/portrait.spec.ts.
- docs/PHASE_2_REPORT.md and docs/evidence/phase2 images/JSON.

Modified:

- Hero replaces only the reserved portrait area; globals.css updates only portrait presentation.
- package.json/pnpm-lock.yaml add pinned Three.js/runtime types; Playwright workers capped at two to limit GPU contention.
- .gitignore/.prettierignore exclude Python caches and generated metadata formatting.
- AGENTS.md, README and architecture/design/content/testing/roadmap/progress/decision documents align with Phase 2.
  Original assets, unrelated sections and original Phase 1 tests are preserved.

## Known limitations and next gate

Mobile lab startup performance remains below target; performance hardening is required before calling this production-ready. The current fallback uses a hand-traced mask specific to the supplied photograph. The source crown is clipped. Software-rendering/emulated-device evidence cannot establish physical-device performance. Reduced-motion/failure shows a processed static photo, not an animated substitute.
The renderer remains mounted in the hero and pauses offscreen; lifting it to a full-page persistent layer is future Phase 3 work. No later-phase signature effect was started. Existing ESLint 9 compatibility exception remains.
Stop after the local commit and this report for visual approval. No push or deployment.
