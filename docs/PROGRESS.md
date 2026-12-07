# Progress

## 2026-12-08 - Phase 3.1

Stabilization against 4c03927 preserves all six finalized forms, native reversible scrolling, portrait interaction, mobile worker architecture and fallback/design behavior. Native profiling supports five initial VBO uploads instead of nine (54.5% fewer bytes), cached later target uploads, atomic effective-size resize, a lighter stage-metadata import and unchanged-update suppression. CPU target generation stays eager and byte-identical; maximum all-form attribute residency is unchanged. Structural budgets and golden target fixtures are added.

Final five-pair mobile Lighthouse median is 87 / TBT 528 ms versus fresh Phase 3 control 87 / 537 ms. The requested 88 / below-477 ms gates remain **open**; the small TBT difference is within substantial variation. Desktop median is 98 versus 97. Full validation, cadence, screenshots, traces and limitations are in PHASE_3_1_REPORT.md; future constraints are in PERFORMANCE_BUDGET.md. Stop at the validated local commit for engineering and visual approval. No Phase 4, push, merge or deployment.

## 2026-12-08 ? Phase 3

Authorized on feat/scroll-particle-morphing from stable e22e478. One persistent particle canvas follows native scroll through portrait, bounded cloud, spherical constellation, atmosphere, wave and SM. Photo sampling/interaction, mobile worker ownership, adaptive quality and static fallback remain. Open source holds atmosphere; education holds wave. No Phase 4 nodes, tilt cards, GitHub integration, resume update, push, merge or deployment.

Final validation: types/lint/format/build PASS, 22 unit tests PASS, 33 browser tests PASS with 1 intentional skip, portrait-processing test and frozen/offline install PASS. Final Lighthouse: mobile 85/81/84 (median 84 versus fresh 88), desktop 94/98; CLS 0. Mobile startup performance acceptance remains open. All-stage screenshots, recordings, matched cadence results and regression investigation are recorded in PHASE_3_REPORT.md. Stop after its validated local commit for engineering and visual approval.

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
