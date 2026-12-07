# Progress

## 2026-12-07 — Phase 2.1

Mobile OffscreenCanvas rendering and a server-rendered fallback reduce startup blocking while preserving the source assets, shader, sampler, particle counts and design CSS. Desktop/compatibility retain interactive main-thread rendering. No Phase 3, push or deployment.

- Fresh baseline mobile 71 / desktop 97; final mobile 90/86/88 (median 88), desktop 98/95. Mobile 90+ is **not consistently achieved**.
- Mobile median TBT 487 ms versus 2889 ms baseline. Remaining framework/module bootstrap blocking and variable desktop software-rendering cadence are documented limitations.
- Final application checks/build PASS; 16 unit tests PASS; 25 browser tests PASS, 1 intentional skip; portrait-processing test and frozen/offline install PASS.
- Report, raw traces/profiles, all final audit results and inspected screenshots: [PHASE_2_1_REPORT.md](PHASE_2_1_REPORT.md). Stop after the validated local commit/report.

## 2026-12-07 ? Phase 2

Actual-photograph particle portrait implemented; stop after the Phase 2 report and local commit for visual approval. No Phase 3 work authorized.

- Reproducible orientation/crop/mask/grayscale assets; original SHA-256 unchanged.
- Deterministic typed-array sampling, GPU assembly/repulsion/reconstruction, one draw call.
- Adaptive density/DPR, mouse/touch, offscreen/visibility pause, disposal and static fallbacks.
- Source-specific image test, 16 unit tests, original Phase 1 browser checks and new WebGL pixel-readback/lifecycle tests.
- Final actual validation/performance evidence is recorded in PHASE_2_REPORT.md; Lighthouse mobile startup target remains an explicit measured limitation.
- No external content changes, resume publication, scroll morphing, push or deployment.

## Phase 1 baseline

Commit 9887129 established the Next.js/TypeScript/Tailwind foundation and editorial shell. Strict types/lint/format/build passed, 9 unit and 8 browser tests passed. Local Lighthouse: performance 97, accessibility 100, best practices 100, SEO 60 (noindex), LCP ~.8s, CLS 0. Baseline report remains in PHASE_1_REPORT.md.

Final validation: types/lint/format/build PASS; 16 unit tests PASS; processing test PASS; 19 browser tests PASS with 1 mobile-only desktop skip; offline lockfile install PASS. Desktop Lighthouse performance 94, mobile 71; accessibility/best practices 100 in both. Final capture: ~60 FPS at 84000/18000 particles under SwiftShader, not real-phone evidence.
