# Phase 3.1 evidence

See [engineering report](../../PHASE_3_1_REPORT.md) for interpretation and missed gates. All captures use local production builds and software-rendered Chromium; none establish physical hardware performance.

- `performance-summary.json`: all 29 Lighthouse results, complete settings/environment, diagnostic breakdowns, final paired medians/ranges/sample standard deviations, before/final actual 4x CDP profiles and native submission probes.
- `performance-raw.zip`: all 29 complete Lighthouse reports; representative paired mobile traces/devtools logs (control round 3, candidate rounds 1 and 2); before/final actual CDP trace, CPU profile and summary; before/intermediate/final native buffer probes. All local raw timelines remain under ignored `tmp/phase31`.
- `cadence-ab.json` and `cadence-ab-fresh.json`: both shared-process and fresh-process A/B/A/B results, including the shared-process candidate slowdown/adaptation. Do not discard that outcome when reading the favorable fresh-process result.
- `visual-comparison.json`, `before-*` and `after-*`: matched six endpoints and five midpoints per viewport, with diagnostic-only time/assembly/interaction uniform freezing applied to both builds. All 44 crops are retained. `forms-overview.png` is a labeled thumbnail overview; use originals for detail.
- `render-metrics.json`, `desktop-01-*` through `desktop-06-*`, corresponding mobile files and `*-transition-*`: live all-stage cadence and viewport screenshots.
- `interaction-metrics.json`, `*-rest.png`, `*-active.png`, `*-reconstructed.png`, `*-portrait.png`, `*-reduced-motion.png`, `desktop-no-javascript.png`, `narrow-fallback.png`: live interaction and static fallback evidence. Reduced-motion stage captures may replace the identical-name hero fallback capture with the same final static hero state.

Baseline is `4c039271362074edc7c5b964659893218e7ebb4c`, separately served on port 3001 from an exact archived source/production-build snapshot. Candidate is port 3000. The actual baseline CDP profile was recorded on port 3000 before edits. Raw profiles include automation evaluation/layout work as well as page work; the report uses page Long Tasks observations separately and does not sum nested trace events.

## Reproduction tools

Run one browser tool at a time, outside Lighthouse/tests/builds:

```powershell
$env:EVIDENCE_DIR='docs/evidence/phase31'
$env:BASELINE_SHA='4c03927'
node scripts/compare-cadence.mjs
node scripts/compare-cadence.mjs --fresh-browser
node scripts/compare-portrait-visuals.mjs
$env:PROFILE_DIR='tmp/phase31'
node scripts/profile-engine.mjs final
node scripts/profile-portrait.mjs final
```

`PREVIEW_URL` selects the native probe's origin; use port 3001 for its baseline. The actual CDP profiler targets port 3000. Capture tools support `EVIDENCE_DIR`; archive/rename the portrait capture's `render-metrics.json` as `interaction-metrics.json` before running `capture-morph.mjs`, which uses the same output filename. Reproduction can produce different lab timings; preserve each run rather than overwriting an unfavorable result. Lighthouse flags/protocol and resource budgets are in the report and PERFORMANCE_BUDGET.md.
