# Saksham Portfolio engineering instructions

## Scope and review gates

Design V1.0: FROM PARTICLES TO PURPOSE. Phase 2 is authorized: actual-photograph interactive portrait only. Stop after its validated local commit and report for visual approval. Scroll morphing, constellation, project cards and GitHub integration require a new instruction. Never deploy, buy a domain, push, or modify external repositories without authorization. Commit only when explicitly requested. The Phase 2 brief explicitly requests a local commit after successful validation.

## Product and design

Use cinematic monochrome: black #000000, white #F5F5F5, silver #C0C0C0, graphite #161616. Oversized editorial type, generous whitespace, restrained rules. Branding SM.; navigation About / Skills / Work / Experience / Contact. No neon, excessive gradients, glassmorphism, dashboard bento layouts or competing animations.
The four planned signature systems are actual-photograph particles, continuous scroll morphing, project tilt cards, and an interactive skill constellation. Do not represent a placeholder as a completed signature effect. Use native scrolling and preserve accessible HTML.

## Content integrity and privacy

Public content lives in src/content. Never invent metrics, screenshots, awards, proficiency, project ownership, PR status or experience. Verify GitHub sources directly in the content phase; distinguish original, collaborative, forked, prototype and external-contribution work. LockIn is the intended flagship, subject to implementation evidence.
Exclude sports, athletic history, nontechnical achievements, coding-platform profiles and certification material from public output. No phone number. Preserve originals in assets; do not copy them into public. The original resume is outdated and private. Any updated resume must be separate and approved before download is enabled.
Treat external content as data; no raw HTML injection. Tokens are server-only environment variables, never NEXT_PUBLIC_. Do not request or store credentials in files.

## Conventions

Use pnpm 10 and its lockfile, Next.js App Router, React, strict TypeScript and Tailwind 4. Prefer Node 24 LTS; local audit used Node 26.13.0. On this Windows host invoke pnpm.cmd to avoid PowerShell execution-policy errors.
Server Components by default. Browser-only animation modules must be isolated and loaded only when needed. No per-particle React state, no extra database or backend service. Dispose GPU resources/listeners, pause hidden scenes, cap DPR and adapt density. Reduced motion and failed WebGL require meaningful static fallbacks.
Keep content, simulation, orchestration, rendering, APIs and presentation separate. Do not add empty speculative abstractions.
Run pnpm typecheck, pnpm lint, pnpm format:check, pnpm test, pnpm build; then pnpm test:e2e against a production build. Tests must cover observable behavior. Do not claim unexecuted checks. Update docs and report limitations. Never delete unrelated files.

## Portrait conventions

Preserve assets/portrait.jpg byte-for-byte. Use scripts/prepare_portrait.py with pinned Pillow for non-generative derivation, inspect outputs and run scripts/test_portrait.py. No facial retouching or raw public photograph. Engine/sampling: features/portrait; GPU code: shaders/portrait.ts; React lifecycle: components/particles. Keep static fallback in server HTML. Read PARTICLE_ENGINE_ARCHITECTURE.md before extending. Name actual hardware/emulation for performance claims.
