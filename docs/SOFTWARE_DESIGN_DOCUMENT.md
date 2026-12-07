# Software design document

## Implemented

Next.js App Router with Server Components. Root layout owns navigation/footer and global theme. Home composes a hero and small content sections. Typed source content is independent of presentation. Phase 2.1 uses a server-rendered portrait figure/fallback and small client lifecycle controller. A lazy typed bridge selects mobile OffscreenCanvas worker rendering or desktop/compatibility main-thread rendering, both using the same Three.js runtime. No backend/database. Only approved derived local image assets are fetched. See PARTICLE_ENGINE_ARCHITECTURE.md and PHASE_2_1_REPORT.md for ownership, cleanup and measured limitations.

## Boundaries

| Area                            | Responsibility                              |
| ------------------------------- | ------------------------------------------- |
| app                             | Routes, document metadata, error navigation |
| components/layout, ui, sections | Semantic layout and presentation            |
| content, types                  | Data and contracts                          |
| lib                             | Pure reusable helpers                       |
| styles                          | Tokens and responsive rules                 |
| tests                           | Behavior and safety validation              |
| public                          | Approved distributable assets               |
| assets                          | Private originals                           |

Implemented modules: components/particles, features/portrait and shaders/portrait.ts. Reserved directories remain for constellation, projects, GitHub/portfolio features and hooks. Extract components when their behavior grows rather than filling empty architecture.

## Rendering boundary

Phase 2 has one lazy-loaded hero scene with deterministic pixel sampling, shader displacement and explicit disposal. Phase 3 now mounts one persistent fixed home-page canvas, moving it between server-reserved visual slots with native absolute scroll. Independent simulation buffers and target generators feed rendering; scroll orchestration supplies normalized reversible phase progress. Server content remains complete underneath. No frame-level React updates.

## Planned GitHub adapter

Server-only REST/GraphQL, schema checks, pagination, public-only filtering, separate owned/external contributions, request timeout, cache and stale validated snapshot. Rate-limit responses must honor retry/reset metadata and avoid repeated requests. Fetch failure must say unavailable, never zero. Tokens never enter serialized props or client bundles. GitHub source strings are text and URLs require a strict scheme/host allowlist; expand the current utility deliberately for verified demo hosts.

## Security / deployment

Implemented: no powered-by header; nosniff, frame deny, strict-origin referrer and disabled camera/microphone/geolocation. No secrets, forms or raw external HTML. Full CSP and HSTS require deployment-origin evaluation; do not claim them implemented. Vercel-compatible build, but no hosting configured. Preview is noindex. Production metadata and canonical require approved SITE_URL.
