# Testing strategy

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
