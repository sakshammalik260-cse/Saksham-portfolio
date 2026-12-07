# Saksham Portfolio

**FROM PARTICLES TO PURPOSE ? V1.0**

A cinematic monochrome developer portfolio for Saksham Malik. Phase 3 extends the photograph-based GPU portrait into native-scroll synchronized cloud, constellation, atmosphere, wave and SM forms. Hero interaction, adaptive quality, mobile OffscreenCanvas rendering and static fallbacks remain. Clickable skill nodes, interactive project cards, live GitHub integration and an approved downloadable resume are **not implemented**.

Current engineering report, screenshots, performance evidence and limitations: [Phase 3.1 report](docs/PHASE_3_1_REPORT.md). The [Phase 3 report](docs/PHASE_3_REPORT.md) records the original feature implementation. Future phases follow the [performance budget](docs/PERFORMANCE_BUDGET.md).

## Local development

Use Node 24 LTS (recommended) or the audited Node 26 runtime, and pnpm 10.34.9.

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev
```

Open http://127.0.0.1:3000. The .cmd suffix avoids the host's PowerShell script restrictions; on other platforms use pnpm.

## Validation

```powershell
pnpm.cmd typecheck
pnpm.cmd lint
pnpm.cmd format:check
pnpm.cmd test
pnpm.cmd build
pnpm.cmd exec playwright install chromium
pnpm.cmd test:e2e
```

Browser tests start their own production server; port 3000 must be free. Reports: playwright-report/ and test-results/ (ignored). No external network is required by the app. Formatting: pnpm.cmd format.

## Architecture

- src/app: routes, metadata and root layout.
- src/components/layout, ui, sections: semantic presentation.
- src/content and src/types: portfolio data and typed contracts.
- src/lib: small shared utilities.
- Reserved component boundaries for particles, constellation and projects; reserved features/github and features/portfolio, hooks and shaders.
- src/styles: Tailwind 4 theme tokens and responsive editorial styling.
- public/images, projects, documents: approved derived public assets only.
- assets: private original inputs, ignored by Git and never served.
- scripts: local tooling; tests: unit and browser suites; docs: architecture and evidence.

Read [Phase 2.1 performance report](docs/PHASE_2_1_REPORT.md), [Phase 2 report](docs/PHASE_2_REPORT.md), [Phase 1 report](docs/PHASE_1_REPORT.md), [progress](docs/PROGRESS.md) and [decisions](docs/DECISION_LOG.md).

## Environment and privacy

.env.example contains optional server-only configuration for a future GitHub adapter and an approved site origin. No token or domain is needed in Phase 1. Do not prefix tokens with NEXT_PUBLIC_.

Original portrait and resume remain outside public. Resume download is disabled pending an approved update. The current shell has no GitHub statistics or unverified PR claims. Preview metadata disables indexing. Production canonical URLs, sitemap, social images and structured data await an approved domain and reviewed content.

No deployment or push was performed. The foundation and dependency lockfile are included in a local commit as requested by the brief.

## Portrait tooling

Derived public assets are committed; the running app does not need the private original. With the original available, install scripts/requirements-portrait.txt and run python scripts/prepare_portrait.py, then python scripts/test_portrait.py. The original is never overwritten.
With a production server running, node scripts/capture-portrait.mjs captures desktop/mobile states and frame cadence under docs/evidence/phase2. See the Phase 2 report for measurements, Lighthouse commands and software-rendering limitations.

## Performance profiling

Run node scripts/profile-portrait.mjs LABEL against the production preview to save a real 4x-CPU CDP profile, browser trace and summary in ignored tmp/phase21. Set EVIDENCE_DIR to docs/evidence/phase21 when using capture-portrait.mjs. Main-thread Resource Timing bytes exclude worker subresources; full audit network evidence is reported separately. See Phase 2.1 report for exact Lighthouse settings, all results, hardware/emulation limits and target status.

Phase 3 evidence: `node scripts/capture-morph.mjs --video`. Browser acceptance on this software-rendered host: `pnpm.cmd test:e2e --workers=1`.
