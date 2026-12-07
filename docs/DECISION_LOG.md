# Decision log

## 2026-12-08 - Phase 3.1 stabilization

User authorized performance work against 4c03927, retaining the finalized experience and stopping at a validated local commit. Native profiling found nine initial VBO uploads and redundant backbuffer dimension assignments. Use an active adjacent target pair with cached buffers and one effective-size resize, retaining one renderer/program/draw. Restore cached inactive attributes before geometry disposal so their VBOs are released. Keep CPU targets eager: generation already runs in the mobile worker, and there is no evidence justifying moving cold generation into scroll-time work. This is a deliberate distinction between deferred GPU residency and deferred CPU generation.

Move stage metadata out of the generator dependency graph; suppress unchanged control/style updates and hidden-page RAF. No dependency, density, timing, target coordinates or design change. Five paired mobile audits remain below the requested performance gate despite structural savings; do not substitute an isolated passing run or historical baseline. Full evidence, remaining bottlenecks and acceptance status are in PHASE_3_1_REPORT.md. PERFORMANCE_BUDGET.md makes the resource and lab gates explicit for future phases.

## Phase 3 — native-scroll morphing

User explicitly authorized Phase 3 after stable e22e478, superseding the old stop gate. Existing feat/scroll-particle-morphing branch verified at that exact stable HEAD before edits. Extend the common runtime; retain worker/main ownership, photo sampler, original assets and quality tiers. No GSAP/Lenis is needed for absolute section interpolation; passive native scroll preserves keyboard, anchors and touch behavior without another dependency or frame loop.

Choose one constant-backbuffer fixed layer and reserved visual slots, rather than reallocating a full-screen GPU canvas while scrolling. GPU mixes six static targets; DOM sends scalar progress. Reserve slots in server HTML so enhancement does not shift content. Repeat atmosphere/wave for the extra existing sections; clamp Contact to the native page bottom. Context/page visibility replaces hero-only visibility because the scene now persists beyond the hero. Preserve the original lifecycle/context-loss test with this updated pause contract.

## 2026-12-07 ? Scope

Honor the final explicit Phase 1-only instruction. Defer animations, live integration, content research and resume creation. Hand-initialize Next.js to preserve the existing Git directory and private assets, avoiding scaffold overwrite prompts and starter branding.

## Toolchain

Registry and official docs checked. Next 16.5.0 / React 19.3.1; Tailwind 4.3.5 PostCSS integration; TypeScript 5.9.3 because eslint-config-next declares TypeScript <6.1 (registry latest was 7.0.2); Vitest 4.1.12 and Playwright 1.65.2. Installed pnpm 10.34.9 is retained. Use exact dependency versions and a lockfile.
Node 26.13.0 is installed and satisfies the chosen tools. Recommend Node 24 LTS; Node 24 has not been tested on this machine.
ESLint 10 was evaluated after the registry marked 9 out of support, but Next's bundled React/import/accessibility plugins reject 10 in peer requirements. Retain ESLint 9.39.5 as a compatibility exception and track migration with a compatible plugin release. No peer overrides.
No Three.js, R3F, GSAP or Lenis installed yet; choose versions at the phase they are actually needed.

## Design / content

System fonts avoid remote font dependence and blocking requests. Static editorial reserve for future portrait; no fake face. Functional HTML navigation and skill list work without JS. Explicitly unavailable resume action; no outdated public PDF. The public work section links only to the supplied profile until repositories are inspected.

## Security / deployment

Private assets ignored and kept outside public. Safe HTTPS social/source link helper with explicit host allowlist. Security response headers established. Preview noindex; domain-dependent SEO and deployment configuration deferred. No server/API route/database needed in this phase.

## Evidence sources

- https://nextjs.org/docs/app/getting-started/installation
- https://nextjs.org/docs/app/guides/upgrading/version-16
- https://tailwindcss.com/docs/installation/framework-guides/nextjs
- https://v4.vitest.dev/guide/migration
- npm registry package metadata and installed peer resolution.

Network/tooling installs required sandbox escalation. Local PDF tooling is isolated in ignored .tools/pdf; intermediate page rendering lives in ignored tmp/pdfs. No source asset overwritten.

## 2026-12-07 ? Phase 2

User authorized the real-face portrait only and a local validated commit, stopping for visual approval. Used reproducible Pillow processing/hand-traced mask, no generated or retouched face. Three.js 0.187.0 and matching types pinned after registry checks. R3F 9.8.2 compatibility evaluated; direct Three.js chosen for explicit ownership of one Points object.
After visual review, point coverage increased and repulsion reduced. Startup Lighthouse exposed native WebGL/context/shader preparation costs despite near-60 FPS steady state. Switched to compileAsync and added startup timing instrumentation. The inherited --disable-gpu audit tested fallback; animated audits use WebGL-enabled SwiftShader flags. Mobile lab startup target is not claimed achieved.
Official references: https://threejs.org/docs/pages/WebGLRenderer, https://threejs.org/docs/pages/ShaderMaterial, https://r3f.docs.pmnd.rs/getting-started/installation. Phase 1 ESLint compatibility exception remains.

## 2026-12-07 ? Phase 2.1 performance work

Fresh baseline reproduced mobile 71 (TBT ~2890ms) and desktop 97, alongside published Phase 2 values 71/94. CPU and browser traces identified UI-thread context/renderer setup, module initialization and particle sampling. A short-lived preparation worker improved mobile to 78 but retained native visible-canvas startup blocking. Full worker rendering improved the intermediate mobile result to 84; server-only figure/image markup and a small client controller reached 87. Exact appearance inputs are unchanged.
An all-worker desktop capture showed ~44?45 FPS under SwiftShader, so worker rendering is confined to the existing coarse/narrow device category. Desktop and worker-unavailable/blocked environments retain interactive main-thread rendering using the same runtime. Removed unused depth storage/clears. Offscreen section containment and Webpack were evaluated; neither showed reliable gain and neither is retained. Default Turbopack and original design CSS are preserved.
Later desktop A/B runs showed environment-sensitive cadence: median 60 for both in one browser process, but 51.1 baseline versus 48.1 optimized with fresh processes. The early all-worker result does not establish an inherent worker penalty. All timing domains, baseline freshness, rejected experiments, repeated final results and target status are documented in PHASE_2_1_REPORT.md. No auditor-specific detection or delayed startup gate.

Visual midpoint review found opaque narrow-layout content could hide a complete transition. Use a 78% black content underlay below 900px and verify the rendered layer remains visible at the long Skills-to-Work midpoint. Feather wave/atmosphere boundaries and interpolate viewport-relative framing to avoid long-section bowing. Keep an explicit original portrait shader branch, skipping unrelated form-opacity math in the hero.
