# Phase 3.1 - Performance stabilization

Implemented on `feat/scroll-particle-morphing` against `4c039271362074edc7c5b964659893218e7ebb4c`. This is a local engineering and visual review candidate. Phase 4, push, merge and deployment are outside this change. The current local commit SHA is supplied with the delivery rather than embedded in its own commit.

## Outcome and acceptance

**Mobile startup acceptance remains open:** final median Lighthouse 87 and TBT 528 ms miss the requested 88 / below-477 ms gates. Desktop Lighthouse median is 98, CLS is zero, and startup GPU attribute bytes fall 54.5%. Cadence is promising in fresh processes but remains inconsistent in a shared software-renderer process. This is not a claim that every performance target passed.

The approved six forms, source portrait, target coordinates, density policy, animation, native reversible scrolling, mouse/touch controls, mobile worker ownership and accessible fallbacks remain. No stylesheet, content, sampling algorithm, interaction constants, dependency or public image changed. There is no auditor detection, audit-only rendering path, delayed-start gate or score-driven quality cut.

## Profiling and root causes

The exact pre-change production build was copied before editing and served separately on port 3001 from an ignored `git archive 4c03927` checkout; the candidate uses port 3000. Both use the same installed dependencies. Baseline source and build remain untouched. Profiling includes Lighthouse long-task/bootup diagnostics and saved browser traces, a separate actual 4x CDP CPU profile, and diagnostic-only hooks counting native WebGL submissions, drawing-buffer dimension assignments and worker messages. No profiler hooks ship in application code.

| Requested investigation                   | Evidence and decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Startup / main-thread blocking            | Fresh baseline actual 4x CDP profile recorded a 378 ms UI long task (328 ms excess over 50 ms). Main startup includes framework/module work; mobile renderer work already runs in a different thread. Lighthouse simulation and actual CDP throttling are distinct methods; their TBT/task totals are not interchangeable. Final trace evidence is detailed below.                                                                                                                    |
| JavaScript bundle growth                  | Phase 2.1 main-document ResourceTiming was 144,982 encoded / 474,208 decoded bytes; Phase 3 baseline is 147,270 / 479,538. Importing stage metadata from `targets.ts` pulled the generator into the light scroll bridge. Move metadata to `morph.ts`; generation remains in the heavy runtime/worker graph. This is a targeted import-boundary fix, not a framework rewrite or total-download removal of Three.                                                                       |
| Morph initialization                      | Baseline mobile worker target generation was 20 ms in the actual CDP profile, following sampling at 31.8 ms. These already occur off the UI thread. Keep deterministic CPU generation eager and byte-identical; no generation occurs in scroll handlers. Four pre-change target-array golden hashes now protect coordinates.                                                                                                                                                          |
| GPU uploads / later target initialization | Native probes found all nine attribute buffers uploaded on the first frame, even though only portrait/dispersed were visible. Three's geometry update iterates attached attributes. Bind only two adjacent position attributes plus tone/size/seed; later targets upload on first use and stay cached. This implements lazy GPU initialization while retaining immediate CPU availability during rapid/reverse scrolling. No speculative lazy CPU rewrite was benchmarked or shipped. |
| Shader compilation                        | Baseline worker compile measure was 22 ms. Both versions compile two shaders and link one program for the entire round trip. The candidate uses five active attributes instead of nine, retaining the original position, opacity, feathering, time and interaction mathematics. Pair changes do not recompile. Skip pointer radial calculations only when their contribution is exactly zero. Submission timing is not GPU completion timing.                                         |
| Worker startup / communication            | Baseline UI sends init, two redundant resize messages, initial zero scroll and visibility. Candidate sends init and visibility; unchanged size/progress is suppressed. Initial nonzero hash progress and latest startup state remain covered by tests. No per-frame arrays cross threads. Worker rendering/decode/sampling architecture is preserved.                                                                                                                                 |
| Unnecessary startup computation           | `setPixelRatio` internally calls `setSize`; the old path then called `setSize` again, and repeated observer messages reset the same backbuffer. Native probes recorded eight desktop / four mobile WebGL canvas dimension assignments. Cache effective size/DPR and call public `setDrawingBufferSize` once: two assignments on each device. Exposure still updates when adaptive count changes.                                                                                      |
| GPU memory / cleanup                      | Startup attribute residency falls from 88 to 40 bytes per particle; maximum residency after all forms stays 88. CPU arrays stay 88. Cached inactive attributes are explicitly included in geometry disposal. Native desktop tests verify every allocated VBO is deleted. These are measured buffer counts/known bytes, not full driver VRAM or process memory.                                                                                                                        |
| Off-screen forms                          | Inactive future position buffers are no longer attached/uploaded at startup. One shared surface still renders only the current pair. Keep existing scene-bounds/document visibility pause; later visible sections remain animated. Do not use the old hero-only offscreen pause on a page-wide scene.                                                                                                                                                                                 |
| Animation / scroll updates                | Read section geometry before style writes. Suppress identical scroll/progress, transform, size and visibility updates. Stop queued scroll RAF while hidden and reconcile on resume. Preserve native scrolling, absolute progress and original motion; no quantization or frame-rate cap.                                                                                                                                                                                              |
| Future budgets                            | See [PERFORMANCE_BUDGET.md](PERFORMANCE_BUDGET.md) for lab gates, rendering/resource limits, import/update constraints and visual acceptance. Structural regression checks are executable browser tests.                                                                                                                                                                                                                                                                              |

The installed Three 0.187.0 source was inspected for attribute upload/disposal and resize behavior. Public API references: [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html), [BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html). No internal renderer API is called by the optimization.

Representative Lighthouse browser traces locate 79.9-90.6 ms of raw, unthrottled `EvaluateScript` work in the unchanged 229,526-byte framework chunk `2daevqw12taeb.js`; the comparable control is 81.5 ms. Full layout of the same 279 objects takes 68.9 ms in that control and 83.4 / 97.1 ms in the selected candidate traces. These nested trace events must not be summed, and they are not simulated TBT. The actual 4x profiles locate the main page long task at that chunk's evaluation/module microtasks (367.0 -> 335.3 ms); CPU self-samples also retain substantial Turbopack loader/framework work. This evidence supports targeted bridge/update savings but does not identify worker target generation as the UI bottleneck. Layout/browser scheduling variation remains; no speculative containment or framework rewrite is shipped.

## Comparable performance measurements

Windows, Node 26.13.0, Lighthouse 13.7.0 and Playwright Chromium 159, production Turbopack build, localhost, ANGLE/Vulkan SwiftShader. Lighthouse uses default simulated mobile throttling and the desktop preset. All functionality stays enabled. These are software-emulated lab measurements, not physical-phone, hardware-GPU, battery or field measurements.

The final protocol was selected before the series: five alternating before/after pairs per device, reversing pair order every other round, each audit in a fresh browser process, serially without competing rendering/tests/builds. All runs are retained; preliminary runs are labeled separately. Historical Phase 2.1 88 / 477 ms and Phase 3 84 / 632 ms are context, not substitutes for this fresh control. A fast isolated run does not pass a median gate.

| Final paired series | Phase 3 control                                                  | Phase 3.1 candidate                                              | Gate                                   |
| ------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------- |
| Mobile performance  | 88 / 85 / 82 / 89 / 87; **median 87**, range 82-89               | 83 / 88 / 87 / 86 / 87; **median 87**, range 83-88               | **Missed** (88 required; 90+ desired)  |
| Mobile TBT          | 493 / 593 / 718 / 457 / 537 ms; **median 537 ms**, range 457-718 | 681 / 486 / 517 / 554 / 528 ms; **median 528 ms**, range 486-681 | **Missed** (below 477 ms)              |
| Desktop performance | 91 / 100 / 97 / 99 / 97; **median 97**, range 91-100             | 97 / 98 / 96 / 98 / 99; **median 98**, range 96-99               | Passed (90+)                           |
| Desktop TBT         | **Median 140 ms**, range 69-240                                  | **Median 136 ms**, range 95-156                                  | Diagnostic; no separate requested gate |
| Mobile LCP          | **Median 1,208 ms**, range 1,133-1,228                           | **Median 1,208 ms**, range 1,132-1,221                           | Diagnostic                             |
| Desktop LCP         | **Median 308 ms**, range 306-311                                 | **Median 309 ms**, range 308-309                                 | Diagnostic                             |
| CLS                 | **0** in all runs                                                | **0** in all runs                                                | Passed (below 0.1)                     |

Sample standard deviation of mobile score/TBT is 2.8 points / 101.8 ms before and 1.9 points / 75.4 ms after; desktop is 3.5 / 67.0 ms before and 1.1 / 22.8 ms after. Accessibility / best practices / SEO remain 100 / 100 / 63. Preview noindex behavior is unchanged.

The mobile TBT difference is approximately 9 ms (1.7%), small relative to the observed ranges. This series does **not** demonstrate a reliable startup-TBT improvement or recovery of the Phase 2.1 gate. Resource/update optimizations are measurable independently, but overall mobile performance acceptance stays open. Desktop passes its Lighthouse gate; cadence is reported separately below.

Preliminary reproduction runs are also retained: unmodified Phase 3 mobile 81/82/83 (TBT 795/728/671 ms), desktop 91/97/95 (242/151/188 ms); first candidate mobile 90/88/82 (404/466/755 ms). That candidate median of 88/466 ms was not used to claim acceptance after the final paired series failed to reproduce it. No source changes occurred between that candidate and the final paired series.

Reproduce the audit with `CHROME_PATH` set to the pinned Playwright executable:

```powershell
pnpm.cmd dlx lighthouse@13.7.0 http://127.0.0.1:3000 --chrome-flags="--headless --enable-unsafe-swiftshader --use-angle=swiftshader" --only-categories=performance,accessibility,best-practices,seo --save-assets --output=json --output-path=tmp/phase31/after-mobile-1.json --quiet
```

Add `--preset=desktop` for desktop, use port 3001 for the archived control, and use distinct output names for every run. Audits must run separately from screenshot/native/CPU probes. Raw reports retain full settings, benchmark index and diagnostics.

## Resource and cadence evidence

Native probe startup uploads: desktop **7,392,000 -> 3,360,000 bytes**, mobile **1,584,000 -> 720,000 bytes**, nine -> five buffers (**54.5% fewer bytes**). First full forward/reverse traversal reaches nine uploads total; returning to cached forms adds none. No `bufferSubData` or per-frame buffer upload was observed. There remains one draw/geometry/material/program. Peak all-form attribute memory does not decrease.

Unthrottled native desktop buffer-data submission was approximately 6.9 ms before, 3.0 ms in the initial candidate probe and 2.4 ms in the final probe. That is synchronous CPU submission time from individual probes, not completed GPU execution or proof of a Lighthouse improvement. Worker timings cannot be compared with UI timings as algorithm speedups. Main heap probes exclude worker memory. Known attribute budgets exclude framebuffer/driver overhead.

Final actual 4x CDP profile recorded a **345 ms** UI long task (295 ms excess over 50 ms), versus baseline 378 / 328 ms. First-frame callback was **278.3 ms** after mount versus 304.3 ms. Final worker decode/sampling/targets/compile were **5.9 / 29 / 21.5 / 19.5 ms**; native context 10.4 ms and Three constructor 12.8 ms. These single profiles help locate work; they do not override the repeated Lighthouse result or establish an algorithm speedup.

Main-document script ResourceTiming fell **147,270 -> 146,143 encoded bytes**, **479,538 -> 477,095 decoded bytes** (about 1.1 KB / 2.4 KB). Worker dependencies are excluded: Three still downloads and executes in its owning context. The largest heavy engine chunk grew **546,643 -> 549,967 raw bytes** (3,324 / 0.61%) with cache/lifecycle code and the corrected import boundary; framework chunks remain unchanged. This is a UI-script reduction, not a claim of lower total download. Main heap snapshot was **4,464,848 bytes** before and **4,793,900 bytes** after. Worker heap/driver storage are excluded, and no total-memory saving is claimed.

Matched desktop cadence retains both outcomes. In one shared Chromium process, control median **57.1 FPS** versus candidate **32.1 FPS**; candidate adaptation reduced some samples from 84,000 to 54,600 particles. That series does not establish restored cadence at equal density. Fresh Chromium processes per round produced control median **53.1 FPS** versus candidate **59.5 FPS**, with 84,000 particles throughout; candidate samples ranged 55.1-60. These conflicting software-renderer outcomes leave shared-process cadence stability unresolved. No universal hardware-60-FPS or reliable overall cadence speedup is claimed. Both A/B/A/B datasets are retained: [shared process](evidence/phase31/cadence-ab.json), [fresh processes](evidence/phase31/cadence-ab-fresh.json).

The final independent all-stage capture has desktop median **59.0 FPS**, range **53.1-60.0**, and mobile median **60.0**, range **59.99-60.01**. Every form retains 84,000 / 18,000 particles, one draw call and zero page errors. These are RAF submission-cadence samples, not GPU completion timers: [all stages](evidence/phase31/render-metrics.json), [live portrait interaction](evidence/phase31/interaction-metrics.json).

The supplied historical desktop baselines are approximately 60 FPS for Phase 2.1 and 56.6 for Phase 3. The final standalone capture is comparable to that earlier cadence, but the conflicting paired results prevent treating it as a stable hardware recovery.

## Visual and behavioral preservation

The fixed-pose comparison captures all six endpoints and five transition midpoints on both viewports against the archived original build. Test-only GL hooks freeze time at 5 seconds, assembly at 1 and interaction at zero in both versions; production has no freeze hook. Crops use the visible viewport intersection so the screenshot does not resize an oversized atmosphere canvas. Deliberate HTML occlusion remains in the comparison. Dynamic assembly, pointer/touch response, forward/reverse traversal and rapid direction changes are separately covered by unmodified behavioral tests.

All 22 matched crops were captured successfully. **20 are pixel-identical**; the two monogram endpoint crops differ only at a few rasterization values: desktop luminance MAE 0.000050 / maximum channel delta 2; mobile MAE 0.000027 / maximum delta 4 on a 0-255 scale. Mobile fraction of pixels differing by more than 3 is 0.00000244. This supports preservation at the sampled poses, not a biometric or every-frame equivalence claim. Full per-crop data: [visual-comparison.json](evidence/phase31/visual-comparison.json).

| Form          | Desktop candidate                                    | Mobile candidate                                    |
| ------------- | ---------------------------------------------------- | --------------------------------------------------- |
| Portrait      | [Screenshot](evidence/phase31/after-desktop-0.0.png) | [Screenshot](evidence/phase31/after-mobile-0.0.png) |
| Dispersed     | [Screenshot](evidence/phase31/after-desktop-1.0.png) | [Screenshot](evidence/phase31/after-mobile-1.0.png) |
| Constellation | [Screenshot](evidence/phase31/after-desktop-2.0.png) | [Screenshot](evidence/phase31/after-mobile-2.0.png) |
| Atmosphere    | [Screenshot](evidence/phase31/after-desktop-3.0.png) | [Screenshot](evidence/phase31/after-mobile-3.0.png) |
| Wave          | [Screenshot](evidence/phase31/after-desktop-4.0.png) | [Screenshot](evidence/phase31/after-mobile-4.0.png) |
| Monogram      | [Screenshot](evidence/phase31/after-desktop-5.0.png) | [Screenshot](evidence/phase31/after-mobile-5.0.png) |

Five transition-midpoint crops per device and their `before-*` counterparts are in the same evidence directory. Viewport stage/transition screenshots and live interaction/fallback captures are also retained separately from the frozen comparison. Visual inspection of the [form overview](evidence/phase31/forms-overview.png), hero portraits, page layout and long-content midpoint found the finalized appearance preserved. See [desktop active interaction](evidence/phase31/desktop-active.png), [mobile active interaction](evidence/phase31/mobile-active.png), [reconstruction](evidence/phase31/mobile-reconstructed.png), [reduced motion](evidence/phase31/mobile-reduced-motion.png) and [no JavaScript](evidence/phase31/desktop-no-javascript.png).

The private source and both approved derived-image hashes are unchanged. The 1,024-particle seed-260 fixture stores pre-change SHA-256 hashes of raw Float32 target arrays; all four match after optimization. Target generation and sampling mathematics are unchanged, rather than relying only on screenshot resemblance.

## Validation

| Check                                            | Result                                                                                 |
| ------------------------------------------------ | -------------------------------------------------------------------------------------- |
| `pnpm.cmd typecheck`                             | PASS                                                                                   |
| `pnpm.cmd lint`                                  | PASS, zero warnings                                                                    |
| `pnpm.cmd format:check`                          | PASS                                                                                   |
| `pnpm.cmd test`                                  | PASS, 23 unit cases                                                                    |
| `pnpm.cmd build`                                 | PASS, production static route build                                                    |
| `pnpm.cmd test:e2e --workers=1`                  | PASS, 35 cases; one intentional desktop skip for the mobile-only touch case            |
| `python scripts/test_portrait.py`                | PASS, one processing/reproducibility case                                              |
| `pnpm.cmd install --frozen-lockfile --offline`   | PASS, lockfile unchanged                                                               |
| Matched visual / native probes and live captures | PASS; 22 fixed-pose pairs, all six forms, interaction/fallback capture, no page errors |

All existing unit/browser tests were retained. New cases verify byte-identical target prefixes, real active attributes, startup/peak residency, cached reverse visits, unchanged-event suppression and cleanup. Existing tests still exercise native trusted touch scrolling, mouse displacement/reconstruction, direct hashes, rapid direction changes, responsive layout, worker unavailable/blocked compatibility, context loss, reduced motion, accessibility and static fallbacks. The production browser suite ran serially after the final application build, separately from performance measurements. Final source/image integrity and `git diff --check` were also checked.

Machine-readable metrics, all 29 preliminary/final Lighthouse reports, representative browser traces and before/final actual CDP profiles are indexed in [evidence/phase31/README.md](evidence/phase31/README.md). The final paired series includes ten audits per device (five control plus five candidate); no failed-score run is omitted. Full local trace captures remain in ignored `tmp/phase31`; the committed archive selects representative traces to avoid duplicating every large timeline.

## Changed files

- `src/features/portrait/runtime.ts`, `src/shaders/portrait.ts`: active pair, cached lazy GPU residency, unchanged form math, atomic resize and complete disposal.
- `src/features/portrait/morph.ts`, `targets.ts`, `scroll.ts`: light stage metadata boundary, read-before-write and changed-state scheduling.
- `src/features/portrait/mount.ts`, `engine.ts`: suppress redundant worker controls; expose uploaded buffer bytes on both paths.
- `tests/unit/morph.test.ts`, `tests/fixtures/morph-targets.sha256.json`, `tests/e2e/morph.spec.ts`: golden target arrays and real GPU/update/lifecycle budgets.
- `scripts/profile-engine.mjs`, `scripts/compare-portrait-visuals.mjs`: diagnostic native calls and matched screenshots; no application dependency. `capture-portrait.mjs` now reads the persistent scene's host metadata instead of assuming the canvas is still inside its Phase 2 figure; the old selector failed during evidence capture and was corrected before rerunning.
- `AGENTS.md`, `.prettierignore`, `README.md`, architecture, progress, decisions, roadmap, testing strategy, this report and `PERFORMANCE_BUDGET.md`: current scope, evidence and future constraints.
- `docs/evidence/phase31`: audit summaries, raw diagnostic archive, cadence and visual evidence. Prior phase reports/evidence remain historical and unchanged.

## Remaining limitations and review boundary

Startup still includes substantial Next/React/bootstrap and browser/driver work. Small main-bridge savings and fewer GPU uploads do not remove that cost; no causal attribution to target generation is justified merely by a TBT score. Full renderer/driver memory, worker heap totals, physical-device GPU timing, sustained thermal/battery behavior and field responsiveness remain unmeasured. Automated accessibility checks do not establish complete assistive-technology coverage.

Keep the actual measured acceptance status above. This change stops at its validated local commit for engineering and visual approval. Phase 4 is not implemented; nothing is pushed, merged or deployed.
