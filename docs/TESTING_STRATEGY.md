# Testing strategy

## Phase 3.1 additions

Keep all prior cases. Golden SHA-256 fixtures captured before optimization verify the four generated target arrays byte-for-byte. Browser tests verify five active attributes, initial versus all-form GPU buffer budgets, reverse-visit buffer reuse, unchanged-event suppression and release of cached inactive buffers. Native WebGL probes count actual submissions; known buffer storage is not full VRAM. Compare fixed-pose endpoint/midpoint screenshots against the exact Phase 3 build, with test-only uniform hooks applied to both versions. Lighthouse audits remain unmodified production behavior. Use the protocol and gates in PERFORMANCE_BUDGET.md; executed outcomes belong in PHASE_3_1_REPORT.md.

## Phase 1 implemented checks

- TypeScript strict/noUncheckedIndexedAccess and Next generated route types.
- ESLint Next Core Web Vitals + TypeScript, with Prettier conflict rules disabled.
- Prettier formatting verification.
- Vitest node-based URL validation: approved sources, hostile schemes, deceptive hosts, credentials, ports and malformed input.
- Playwright production-server suites on desktop Chromium and Pixel 7 emulation: anchor navigation, viewport overflow, disabled resume, browser errors, skip-link focus, axe WCAG checks, JavaScript-disabled content, reduced-motion context, private-asset 404s and response headers.
- Production build validates framework compilation and route generation.

Run commands in README. Actual outcomes are recorded in PROGRESS.md and PHASE_1_REPORT.md; a configured test is not a passed test. Axe does not prove full WCAG compliance. Chromium device emulation is not real-device coverage.

## Later-phase coverage

GitHub: timeout, pagination, rate limit, malformed payloads, cache/stale fallback and owned-versus-external attribution with deterministic fixtures. Particle engine: deterministic sampling, bounds/mask, spring/repulsion, morph continuity, device tiers, pointer/touch, cleanup and WebGL/context-loss fallbacks. Cases/archive: verified internal/external navigation and missing demo handling.

## Performance

Measure production output with Lighthouse where available; record environment, scores and limitations. Local browser timing is a smoke measurement, not field Core Web Vitals. Future visual phases require frame-time/device/battery investigation. Do not claim 60 FPS or a Lighthouse score without measured evidence. Manual keyboard, zoom, screen-reader and real-device checks remain necessary.

## Phase 2 coverage

Pillow checks deterministic processing, upright dimensions, grayscale, mask/landmark alpha and original preservation. Vitest covers seeded/prefix-stable sampling, finite/masked coordinates, rejected inputs, density tiers, spring settling and pointer mapping. Browser tests read actual rendered WebGL pixels, send trusted mobile touches, test native touch scrolling, reduced-motion changes, unsupported WebGL, image failure, context loss, pausing and disposal. Phase 1 checks remain intact. Capture script records screenshots and frame cadence; WebGL-enabled Lighthouse flags are required for animated-path measurements. Final actual outcomes and limitations are in PHASE_2_REPORT.md.

## Phase 2.1 coverage

All original cases are retained. Pixel assertions decode actual composited canvas PNGs rather than calling getContext on a transferred HTML canvas. Context-loss injection targets the owning worker GL context or main GL context. Additional cases verify device backend selection, buffer budgets, worker termination on preference change and interactive compatibility for unavailable/blocked workers. Test-only PNG decoding adds no production dependency. Profiling uses matched fresh browser contexts and serial audits; summaries distinguish Lighthouse simulation from real CDP 4x throttling, main heap from total memory, and submission cadence from GPU completion.

## Phase 3 coverage

Unit cases cover deterministic/prefix-stable targets, bounds, spherical radius, both monogram letters, absolute scroll mapping, repeated stages, clamping and reversibility. Browser tests exercise all six actual rendered targets forward/reverse, canvas/worker identity, rendered-progress acknowledgements, direct hash startup, rapid direction changes, resizing, native keyboard scrolling and reduced-motion observer teardown. Original shell, portrait interaction/touch, compatibility, failure/context-loss and cleanup cases remain. The old hero-offscreen pause case now tests hidden-page pause because the canvas persists throughout the page; document visibility is simulated explicitly in that fixture.

Run GPU/browser acceptance serially (`pnpm.cmd test:e2e --workers=1`) on this software-rendered host. A parallel run's trace showed adaptive count changing 84000 to 54600 during portrait pixel comparison under competing SwiftShader renderers; adaptation and pixel thresholds remain unchanged. New morph image assertions use viewport-clipped screenshots with opaque content masked, so oversized atmospheric surfaces cannot cause screenshot-driven viewport resizing. Rendering measurements and Lighthouse run separately without competing browsers. Video capture is visual evidence, not a frame-rate benchmark.

Phase 3 midpoint coverage compares screenshots with the actual particle layer shown/hidden, verifying that long narrow-layout copy cannot completely occlude the transition. Final outcomes and performance acceptance limits are in PHASE_3_REPORT.md.
