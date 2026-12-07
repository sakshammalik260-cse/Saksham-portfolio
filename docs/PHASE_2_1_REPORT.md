# Phase 2.1 — Particle engine performance optimization

Implemented locally on 2026-12-07 against `898cb1a56252f54b1abb0ab6b820566702eb00b1`. No Phase 3, push or deployment. The mobile 90+ acceptance target remains **unmet consistently**: final runs scored **90, 86, 88**, median **88**. The engine optimization is delivered; this is not a claim that the performance target is complete.

## Comparable measurements

Production builds, serial fresh Chromium launches, Lighthouse 13.7.0, localhost, Windows, Node 26.13.0, Chromium 159, ANGLE Vulkan SwiftShader software rendering. Mobile uses Lighthouse's default simulated mobile CPU/network settings; desktop adds `--preset=desktop`. WebGL remains enabled in every audit. These are lab measurements, not physical-phone results. The separate DevTools profile uses actual CDP 4x CPU throttling and must not be confused with Lighthouse simulation.

| Metric                         | Fresh unchanged baseline | Final optimized runs              |
| ------------------------------ | ------------------------ | --------------------------------- |
| Mobile performance             | 71                       | 90 / 86 / 88; median 88           |
| Mobile TBT                     | 2889 ms                  | 423 / 563 / 487 ms; median 487 ms |
| Mobile LCP                     | 1215 ms                  | 1229 / 1210 / 1210 ms             |
| Desktop performance            | 97                       | 98 / 95; median 96.5              |
| Desktop TBT                    | 150 ms                   | 131 / 178 ms                      |
| Desktop LCP                    | 324 ms                   | 310 / 315 ms                      |
| CLS                            | 0                        | 0 throughout                      |
| Accessibility / best practices | 100 / 100                | 100 / 100 throughout              |
| SEO                            | 63                       | 63; preview remains noindex       |

The supplied prior scores were desktop 94/mobile 71. Fresh baseline desktop 97 illustrates run variability; it would be misleading to attribute all improvement over 94 to this change. Mobile median TBT fell approximately 83%. All five final audits are retained, including the lowest score.

Evidence: [machine-readable summary](evidence/phase21/performance-summary.json), [raw audits, Lighthouse traces/devtools logs and CPU profiles](evidence/phase21/performance-raw.zip). Extract the archive and load `.trace.json`/`.cpuprofile` in DevTools. Additional experiment reports remain locally in ignored `tmp/phase21`; they are not the final acceptance runs.

## Root cause and implemented changes

| Requested area              | Evidence and decision                                                                                                                                                                                                                                                                                                                                                                                                         |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. JavaScript bundle size   | Baseline main-document script ResourceTiming: 282246 encoded / 1029679 decoded bytes. Final: 144982 / 474208. Server-rendering the figure and fixed-size optimized WebP removes image-component hydration; only a small lifecycle controller hydrates. Three.js remains shipped in the worker, so these figures measure reduced UI-thread script footprint, **not total download reduction**. No production dependency added. |
| 2. Three.js initialization  | Baseline real-throttled UI-thread context/renderer measure 108 ms; Lighthouse trace also showed expensive native context creation. Offloading only sampling left visible-canvas setup blocking. Mobile/narrow devices now own the renderer and context in an OffscreenCanvas worker; desktop retains main-thread rendering. Unsupported/blocked workers retain the interactive main-thread engine.                            |
| 3. Shader compilation       | Baseline UI-thread measured compile 49.2 ms in the CDP profile. Preserve the existing `compileAsync` and exact shaders, but execute compilation in the mobile worker. Final worker compile measure 19.6 ms is a different execution domain and is not evidence of a faster shader algorithm.                                                                                                                                  |
| 4. Main-thread blocking     | Actual 4x CDP profile recorded baseline long tasks 412/274/260/194 ms (940 ms summed excess over 50 ms); final one 334 ms task (284 ms excess). Three setup, sampling and mobile frame rendering leave the UI thread. DOM status writes occur on transitions, metrics once per second. This window-based sum is not Lighthouse TBT.                                                                                           |
| 5. Particle buffers         | Preserve seeded sampler and buffers byte-for-byte in algorithm. Decode/sample directly in the rendering worker; avoid returning arrays to the main thread and creating a second renderer. Close ImageBitmap and release temporary decode canvas storage. Final worker sampling 25.2 ms; no cross-thread algorithm speed claim.                                                                                                |
| 6. Asset loading            | Same 21556-byte WebP fallback and 116842-byte PNG map. Static image is in server HTML, eager/high-priority, fixed dimensions. Fetch the map once and pass the Blob to the worker. Reuse that Blob if worker construction is blocked. No private original is public.                                                                                                                                                           |
| 7. Imports / initialization | Client controller dynamically imports the lightweight bridge; heavy Three/runtime dependencies load in the worker on supported mobile devices. Desktop/compatibility engine is separately dynamic. Reduced-motion users retain the established static behavior without requesting Three. Initialization starts normally; no idle timer, auditor detection or delayed audit-window gate.                                       |
| 8. Adaptive quality         | Original 84000/54000/36000/18000 tiers, 12000 floor and 1.75 DPR cap preserved. Worker uses the same adaptive policy and pointer physics. Preserve a lowered DPR across later resizes. No new quality reduction to obtain scores.                                                                                                                                                                                             |
| 9. Startup fallback         | Same portrait remains visible until an actual rendered frame; no empty canvas flash. No-JS/reduced-motion/failed WebGL keep meaningful static content. Worker timeout/failure disposes resources. Hidden/offscreen rendering pauses.                                                                                                                                                                                          |
| 10. GPU/resources           | One Points draw, same attributes and shader. Request `depth:false`, `stencil:false` and skip unused depth/stencil clears: the existing material already disabled depth test/write. Actual context attributes verified. Geometry/material/context, observers, listeners, RAF and worker terminate on cleanup. Worker dispose acknowledgement has a termination watchdog.                                                       |

The final throttled worker profile reached its first-frame callback 270 ms after mount. It recorded decode 20.8 ms, native context 9.5 ms, Three constructor 12.6 ms, compile 19.6 ms. Worker measures carry `timeOrigin` when mirrored to the page, so their trace placement is aligned correctly. UI heap used at the profile snapshot fell from 10968964 to 4446292 bytes. **Worker heap is excluded**; this is not a total-process memory reduction claim.

The final worker engine chunk itself is 545281 bytes before compression, essentially the same size as the former 545415-byte main-thread engine chunk; worker bootstrap/runtime files add overhead. This change relocates expensive evaluation and rendering rather than removing Three.js from the overall application download. Bundle-size scope is included in the machine-readable summary.

GPU attribute arrays total 3360000 bytes at 84000 particles, 720000 at 18000; physical canvas sizes in capture were 576×587 desktop and 612×590 mobile. Worker inspection found one geometry/program. No texture is needed by the point shader. These are known buffer budgets, not measured full driver VRAM. OffscreenCanvas adds a worker isolate; real GPU/phone memory profiling remains outstanding.

## Experiments and remaining bottlenecks

Sampling/decode/preparation worker alone scored 78 (TBT ~990 ms), full worker renderer 84 (~620 ms), server-only figure/small controller 87 (~500 ms). Webpack scored 87 (~520 ms) without a reliable gain; default Turbopack is retained. CSS containment produced 88/85/89 and was removed; original design CSS remains unchanged.

Final traces still contain a substantial framework/module initialization task on the UI thread (roughly 400–500 ms under Lighthouse's simulation). Moving Three work does not remove Next/React bootstrap or make total worker JavaScript disappear. The baseline also includes framework startup, followed by engine initialization and sampling. Achieving consistent 90+ needs further measured work on that remaining bootstrap cost and physical-device validation. No framework version change, score-specific functionality suppression, reduced portrait density or Phase 3 work was introduced.

Cadence results require care under software WebGL:

- Sequential A/B/A/B in one browser process: both versions median 60 FPS, ranges about 59–60, all 84000 particles ([data](evidence/phase21/cadence-ab.json)).
- Fresh browser process per round: baseline median 51.1 (49.2–54.1), optimized 48.1 (42.3–57.1) ([data](evidence/phase21/cadence-ab-fresh.json)). This leaves possible desktop cadence regression unresolved under these variable conditions; no universal speedup or hardware-60-FPS claim.
- Final standalone capture: desktop 52–56 FPS, mobile ~60 at unchanged 84000/18000 counts, one draw, no console errors ([data](evidence/phase21/render-metrics.json)). Earlier lower-cadence capture is also [retained](evidence/phase21/render-metrics-load-sensitive.json).

An early all-worker desktop capture around 44–45 FPS motivated conservative desktop main-thread ownership. Later A/B variability prevents treating that capture as proof that workers inherently reduce desktop performance.

## Appearance and interaction evidence

Source photograph, both derived images, shaders, sampler, interaction constants, configuration and design CSS are unchanged. Assembly still uses 1.7 active seconds; pointer repulsion, spring reconstruction, touch scrolling, pause/resume and reduced motion remain covered by behavioral tests. Screenshots were visually inspected for recognizable facial features, framing and monochrome styling.

| View    | Rest                                            | Active displacement                               | Reconstruction                                           | Static fallback                                               |
| ------- | ----------------------------------------------- | ------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------- |
| Desktop | [Screenshot](evidence/phase21/desktop-rest.png) | [Screenshot](evidence/phase21/desktop-active.png) | [Screenshot](evidence/phase21/desktop-reconstructed.png) | [Reduced motion](evidence/phase21/desktop-reduced-motion.png) |
| Mobile  | [Screenshot](evidence/phase21/mobile-rest.png)  | [Screenshot](evidence/phase21/mobile-active.png)  | [Screenshot](evidence/phase21/mobile-reconstructed.png)  | [Reduced motion](evidence/phase21/mobile-reduced-motion.png)  |

Also: [desktop no JavaScript](evidence/phase21/desktop-no-javascript.png), [320px fallback](evidence/phase21/narrow-fallback.png), [desktop portrait crop](evidence/phase21/desktop-portrait.png), [mobile portrait crop](evidence/phase21/mobile-portrait.png). Before/after crop dimensions match. Downsampled 64×64 luminance MAE is 0.122 desktop/0.198 mobile on a 0–255 scale ([comparison](evidence/phase21/visual-comparison.json)); this supports tonal/layout similarity, not a biometric identity metric or exact animation-frame equality.

## Validation and reproduction

Final application validation: strict typecheck, ESLint, formatting, production build PASS; **16 unit tests PASS**, **25 browser tests PASS, 1 intentional desktop skip of a mobile-only case**, **1 portrait-processing test PASS**, frozen/offline install PASS. All original behavioral cases retained. Browser coverage now reads actual canvas screenshots (including transferred canvases), injects context loss in the owning execution context, and checks worker teardown, backend selection, unsupported workers and blocked worker construction. `pngjs` and its types are development-only dependencies.

Commands:

```powershell
pnpm.cmd check
pnpm.cmd build
pnpm.cmd test:e2e
python scripts/test_portrait.py
pnpm.cmd install --frozen-lockfile --offline
node scripts/profile-portrait.mjs optimized
$env:EVIDENCE_DIR='docs/evidence/phase21'
node scripts/capture-portrait.mjs
node scripts/compare-cadence.mjs
node scripts/compare-cadence.mjs --fresh-browser
```

For A/B scripts, run baseline production snapshot `git archive 898cb1a` on port 3001 and optimized production server on 3000. Run them serially. The ignored local baseline snapshot uses a node_modules junction; do not recursively delete it through that junction.

Lighthouse command (set `CHROME_PATH` to installed Chromium; repeat separately per label, adding `--preset=desktop` for desktop):

```powershell
pnpm.cmd dlx lighthouse@13.7.0 http://127.0.0.1:3000 --chrome-flags="--headless --enable-unsafe-swiftshader --use-angle=swiftshader" --only-categories=performance,accessibility,best-practices,seo --save-assets --output=json --output-path=tmp/phase21/optimized-mobile-1.json --quiet
```

Implementation lives in server `particle-portrait.tsx`, client `portrait-controller.tsx`, typed `mount.ts`/`messages.ts`, `render.worker.ts`, shared `runtime.ts`, and compatibility `engine.ts`/`load-pixels.ts`. Tooling lives in profile/capture/compare scripts; architecture, decisions, test strategy and progress are updated. No public content, production dependency version, image source or Phase 3 module changed. The final local commit SHA is provided in the delivery message and `git log -1`; it cannot be embedded in its own committed report.
