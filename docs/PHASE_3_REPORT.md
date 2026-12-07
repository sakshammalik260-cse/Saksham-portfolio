# Phase 3 — Scroll-driven particle morphing

Implemented on `feat/scroll-particle-morphing`, verified at stable `e22e4789728c0a088b2b56e298e4325dea7e91b9` before editing. Preview: http://127.0.0.1:3000. This phase stops at a validated local commit for engineering and visual approval. The mobile performance gate remains open (final median 84 versus baseline 88). Nothing is pushed, merged or deployed.

## Implemented experience

One continuous canvas transforms through PORTRAIT → DISPERSED → CONSTELLATION → ATMOSPHERE → WAVE → MONOGRAM. About receives the bounded flowing cloud; Skills the spherical field; Work/Open source the restrained atmospheric background; Experience/Education the wave; Contact a vector-sampled SM. There are no clickable skill nodes, project tilt cards, GitHub integration or resume changes.

The original photo sampler, source/derived images, hero tone/size response, 1.7-second assembly, spring parameters and mouse/touch interaction are preserved. Interaction influence fades with departure from the hero. Silver/white particles remain on black with no bloom or new palette. The sphere exposes stable geometric directions for future technology nodes; Phase 4 behavior is not implemented.

Desktop visuals occupy the editorial column, with atmosphere extending behind Work. Narrow layouts reserve an independent visual row. Desktop content panels and a dark, translucent narrow-layout underlay protect readability while keeping intermediate forms visible. Slots exist in server HTML before initialization, so enhancement does not move content. Reduced motion, disabled JavaScript and failed rendering retain the static hero portrait and all portfolio HTML; other sections keep their content and reserved visual space, rather than displaying fake animated substitutes.

## Architecture and interpolation

The existing `PortraitRuntime` is extended. Mobile/narrow devices retain OffscreenCanvas worker rendering, including decode, sampling, target generation, WebGL/Three initialization, compilation and RAF. Desktop and unavailable/blocked-worker compatibility paths retain the same runtime on the main thread. The small React controller remains lifecycle-only.

- `targets.ts`: deterministic, seeded/prefix-stable arrays for sphere, atmospheric volume, sinusoidal ribbon and SM strokes. Existing portrait/dispersed arrays are reused. Coordinates are Y-up, normalized to the photo's height of 2. The scroll cloud bounds the old dispersed positions while initial assembly retains their original extent.
- `morph.ts`: pure absolute-scroll mapping, clamping, cubic easing and viewport-relative framing mathematics.
- `scroll.ts`: passive native scroll, cached section geometry, coalesced RAF updates, responsive framing and page/scene visibility. No production scroll-position writes, wheel interception, scroll capture or per-particle React updates.
- `runtime.ts` / GLSL: six static positions, one geometry/material/Points object, nine vertex attributes, one draw call. Only uniforms change per rendered frame.
- Typed `scroll` messages contain one numeric progress value. Latest scroll/resize/visibility/pointer values survive asynchronous worker startup. No complete particle buffers cross threads per frame.

For neighboring anchors `(sA,kA)` and `(sB,kB)`, native scroll `s` gives `t=clamp((s-sA)/(sB-sA),0,1)` and progress `k=kA+(kB-kA)t`. Adjacent GPU targets mix as `p=(1-e)A+eB`, where `e=t²(3−2t)`. This has zero endpoint slope and no accumulated timeline state, so scrolling backward follows the same targets. Small time-dependent cloud/sphere/wave motion continues independently; reversing scroll does not rewind wall time.

The portrait holds until its center can be seen. Later anchors follow section starts minus 32px. Open source holds atmosphere and education holds wave. Contact is clamped to the native maximum scroll, allowing the monogram to complete even when the final section is shorter than the viewport. Between anchors, framing interpolates their viewport-relative centers, preventing long sections from bowing the canvas offscreen. Width/position change via compositor transforms; scrolling never reallocates the GPU backbuffer. Actual viewport/layout resize recomputes bounds and framing. A desktop-to-narrow resize keeps the existing canvas/backend to preserve continuity; the existing adaptive policy still applies.

Wave and atmosphere edges are feathered. The shader skips unused form-motion calculations in the hero branch. No GSAP/Lenis dependency was justified for this absolute mapping; native browser scrolling and anchor behavior remain intact.

## Resources and lifecycle

Four additional static vec3 attributes add 48 bytes per initial particle to the prior 40: **88 bytes**, or **7,392,000 bytes desktop / 1,584,000 bytes mobile** at 84,000/18,000 particles. These are attribute-array/buffer budgets, not total GPU driver or process memory. CPU arrays and corresponding GPU attributes both exist. Reducing draw range does not release initial allocation. Counts, 12,000 floor, DPR cap 1.75 and downgrade thresholds are unchanged.

Rendering pauses when the persistent surface is outside the viewport or the document is hidden. The old hero-only offscreen pause no longer applies to a page-wide scene. Cleanup removes scroll/resize/visibility/pointer listeners, disconnects layout observers, cancels scheduled RAF, disposes geometry/material/context and terminates the worker with acknowledgement/watchdog. Context loss and startup/render failures hide the global layer and restore the static portrait.

## Executed validation

Strict TypeScript, ESLint, formatting and production build **PASS**. **22 unit tests PASS; 33 production browser tests PASS, one intentional desktop skip of the mobile-only touch case; 1 portrait-processing test PASS; frozen/offline dependency installation PASS.** Browser acceptance used one worker, with all original cases retained.

All original Phase 1 and portrait cases remain. The former hero-offscreen pause fixture now explicitly simulates hidden-page visibility, preserving pause/resume/context-loss/cleanup assertions under the new persistence contract. New browser coverage checks actual rendered pixels at all six targets forward/reverse, stable canvas/worker identity, rendered-progress acknowledgements, direct hash startup, rapid direction changes, cross-breakpoint resizing, keyboard scrolling and reduced-motion observer teardown. Trusted mobile touch/native scroll checks remain unchanged.

GPU acceptance runs serially on this host. An earlier parallel run triggered adaptation from 84,000 to 54,600 during the original portrait image comparison; trace snapshots established the density change. Serial execution passed that original assertion without weakening its threshold or disabling adaptation. A first long multi-stage test also exceeded the default 30-second budget; its explicit budget now covers all eleven forward/reverse visits. Final morph pixel checks mask opaque HTML and clip to the viewport, avoiding screenshot-induced viewport resizing for oversized atmosphere.

## Performance comparison and investigation

Windows, Node 26.13.0, pinned Next/React/Three versions unchanged. Production server, Lighthouse 13.7.0, fresh Chromium 159 processes, ANGLE/Vulkan SwiftShader, serial audits, identical localhost mobile/default simulation and desktop preset. These are emulated/software-rendered lab results, not physical-phone or hardware-GPU measurements. WebGL and all morph functionality remain enabled for audits; there is no auditor detection or delayed measurement gate.

| Metric                               | Fresh stable baseline | Final Phase 3 runs                    |
| ------------------------------------ | --------------------- | ------------------------------------- |
| Mobile performance                   | 88                    | 85 / 81 / 84; median **84**           |
| Mobile TBT                           | 477 ms                | 595 / 785 / 632 ms; median **632 ms** |
| Mobile LCP                           | 1210 ms               | 1208 / 1208 / 1132 ms                 |
| Desktop performance                  | 94                    | 94 / 98                               |
| Desktop TBT                          | 198 ms                | 198 / 131 ms                          |
| Desktop LCP                          | 308 ms                | 310 / 306 ms                          |
| CLS                                  | 0                     | 0 in every audit                      |
| Accessibility / best practices / SEO | 100 / 100 / 63        | 100 / 100 / 63 throughout             |

**Mobile 90+ remains unmet and startup regressed:** final median is four points below the fresh baseline; median TBT is about 32% higher. Desktop meets 90+ in both final lab audits. This is a feature-complete engineering/visual review candidate, **not a passed performance acceptance gate**. No score-specific suppression is used. All runs and diagnostic breakdowns are in [performance-summary.json](evidence/phase3/performance-summary.json); raw reports, baseline/final Lighthouse traces and CPU profiles are in [performance-raw.zip](evidence/phase3/performance-raw.zip).

The original Phase 2.1 published results were mobile median 88, desktop 95–98, median mobile TBT 487 ms and CLS 0. The fresh pre-change audit reproduced mobile 88/TBT 477 ms and desktop 94/TBT 198 ms. Keep those fresh values distinct from the older score range.

The first Phase 3 series, before the last framing/edge refinement, scored mobile 88/83/84 (TBT 472/704/645 ms), desktop 92/94 (225/199 ms), all CLS 0. It is retained as intermediate evidence rather than omitted. Its lower mobile results prompted inspection of Lighthouse long tasks/bootup breakdown and a separate real 4x CDP CPU profile. The unchanged framework chunk remained dominant; new mobile bridge code added about 5.2 KB decoded, rather than pulling Three onto the UI thread. The profile recorded one 318 ms UI task versus the earlier Phase 2.1 profile's 334 ms. Worker target generation was 16.3 ms and shader compilation 23.8 ms. Different threads/throttling methods are not interchangeable speed measurements. Framework startup and layout/paint variability remain a limitation; steady frame cadence does not establish that the startup target passed.

Final actual 4x CDP profile: first-frame callback 377.8 ms after mount; worker sampling 31.8 ms, target generation 23.4 ms, native context 8.9 ms, Three constructor 16 ms and compile 23 ms. The UI thread recorded 65/370 ms long tasks (335 ms summed excess over 50 ms, versus 284 ms in the prior Phase 2.1 profile). Main-document script ResourceTiming was 147270 encoded / 479538 decoded bytes versus Phase 2.1 profile 144982 / 474208. These exclude worker dependencies; this is not total download accounting. Main heap snapshot was 4636000 bytes, excluding worker memory. No algorithm speedup is inferred from differently throttled execution contexts.

The final all-stage capture recorded approximately **51?57 FPS desktop / 59?60 FPS mobile**, at unchanged 84000 / 18000 counts, one draw call and zero page errors. Prior captures recorded 50?60 / 58?60 and 43?52 / ~60; both intermediate JSON files are retained. Additional geometry/vertex work and software-renderer variability require care; no desktop hardware-60-FPS claim is made.

The regression was investigated rather than attributed solely to score noise: Lighthouse long-task/bootup breakdowns and actual CPU profiles identify framework/module initialization as a major UI task; substantial unattributed browser/driver work also appears in the worst audits. Target generation/GL/compilation remain in the mobile worker. The larger page composition, extra geometry/shader work and transparency/compositing add cost; their exact individual contribution has not been isolated. The scalar scroll bridge adds roughly 5.3 KB decoded main-document JavaScript. Resolving the startup regression and validating on physical devices remain necessary before performance acceptance. Visual continuity was preserved rather than hiding the scene, lowering portrait density or introducing an audit-time delay.

Matched A/B/A/B against an exact git-archive build of stable e22e478, serial 1440?1000 contexts, 5.5 seconds after assembly, all 84000 particles:

- One browser process: baseline median 58.0 FPS (53.1?60.0), Phase 3 median 56.0 (52.0?58.0), about 3.4% lower ([data](evidence/phase3/cadence-ab.json)).
- Fresh browser per round: baseline median 60.0 (58.0?60.0), Phase 3 median 56.6 (53.0?58.0), about 5.7% lower ([data](evidence/phase3/cadence-ab-fresh.json)).

This indicates a modest desktop software-rendering cost, rather than proving all standalone-capture variation is noise. Additional static attributes/vertex work are a plausible cost; precise GPU attribution needs hardware profiling/timer queries. Target counts were not reduced to hide the difference. The original portrait branch skips unrelated motion/opacity calculations. Desktop hardware-60-FPS acceptance remains unverified. The baseline snapshot is retained in ignored tmp/phase3-baseline-e22 with shared pinned dependencies, served on port 3001 only for the comparison.

No field INP, physical-device thermal/battery behavior, Safari/Firefox or full driver VRAM measurements are claimed. Automated axe/keyboard checks do not establish full manual screen-reader conformance. Desktop 60 FPS on capable hardware and mobile Lighthouse 90+ remain acceptance goals requiring appropriate evidence, not guarantees established by these software lab runs.

## Visual evidence

Final endpoint and intermediate captures were inspected for face/SM recognition, framing, edges and readable content. A mobile midpoint inspection found fully opaque content could hide the entire field; narrow-layout panels now retain 22% of the underlying particle light. Even a white particle is dimmed below #393939 behind ordinary copy. A rendered-layer difference test verifies the midpoint stays visible. Hero controls and some editorial rules intentionally occlude particles; that is content protection, not canvas replacement. Subjective visual approval remains with the user.

| Stage            | Desktop                                              | Mobile                                              |
| ---------------- | ---------------------------------------------------- | --------------------------------------------------- |
| 01 Portrait      | [View](evidence/phase3/desktop-01-portrait.png)      | [View](evidence/phase3/mobile-01-portrait.png)      |
| 02 Dispersed     | [View](evidence/phase3/desktop-02-dispersed.png)     | [View](evidence/phase3/mobile-02-dispersed.png)     |
| 03 Constellation | [View](evidence/phase3/desktop-03-constellation.png) | [View](evidence/phase3/mobile-03-constellation.png) |
| 04 Atmosphere    | [View](evidence/phase3/desktop-04-atmosphere.png)    | [View](evidence/phase3/mobile-04-atmosphere.png)    |
| 05 Wave          | [View](evidence/phase3/desktop-05-wave.png)          | [View](evidence/phase3/mobile-05-wave.png)          |
| 06 SM            | [View](evidence/phase3/desktop-06-monogram.png)      | [View](evidence/phase3/mobile-06-monogram.png)      |

[Desktop scroll-through](evidence/phase3/desktop-scroll-through.webm) · [Mobile scroll-through](evidence/phase3/mobile-scroll-through.webm). Recordings show forward/reverse native page scrolling and are visual evidence, not FPS benchmarks. Detail crops, five intermediate-transition captures per device and reduced-motion captures are in the same evidence directory. The original private photo and both derived asset SHA-256 values match the stable baseline; no private original is served or copied into evidence. Captures show only the local portfolio and its already-approved public content.

## Files and reproduction

Created: `features/portrait/{targets,morph,scroll}.ts`, unit/browser morph suites, `scripts/capture-morph.mjs`, this report and Phase 3 visual/performance evidence.

Modified: home server page, portrait figure anchor, section visual slots, shared runtime/shader, typed messages, worker and both DOM adapters, scoped global layout styles, the existing pause fixture, profiling/cadence script output-directory and baseline-label options, and engineering documentation/README/AGENTS. No dependency/version/lockfile, private source, derived image, public content, photo sampler, physics/config or later-phase feature changed.

```powershell
pnpm.cmd check
pnpm.cmd build
pnpm.cmd test:e2e --workers=1
python scripts/test_portrait.py
pnpm.cmd install --frozen-lockfile --offline
pnpm.cmd start
node scripts/capture-morph.mjs --video
$env:PROFILE_DIR='tmp/phase3'
node scripts/profile-portrait.mjs final
```

Lighthouse: set `CHROME_PATH` to Chromium and run serially (add `--preset=desktop` for desktop):

```powershell
pnpm.cmd dlx lighthouse@13.7.0 http://127.0.0.1:3000 --chrome-flags="--headless --enable-unsafe-swiftshader --use-angle=swiftshader" --only-categories=performance,accessibility,best-practices,seo --save-assets --output=json --output-path=tmp/phase3/final-mobile-1.json --quiet
```

The evidence summary and raw archive retain every fresh baseline/intermediate/final audit report, baseline/final Lighthouse traces and all three CPU profiles. Additional intermediate Lighthouse traces remain locally in ignored tmp/phase3. The pre-continuity series scored mobile 87/89/84 and desktop 95/95; it precedes the final underlay/hero-branch corrections and is not substituted for the lower final series. Reference documentation: [OffscreenCanvas worker rendering](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas), [worker RAF](https://developer.mozilla.org/en-US/docs/Web/API/DedicatedWorkerGlobalScope/requestAnimationFrame), [ES 3.0 attribute limits](https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf#page=90). Final local SHA is supplied in the delivery message and `git log -1`, rather than embedded in its own commit. Stop here for engineering and visual approval; no Phase 4, push, merge or deployment.
