# Particle engine architecture

## Phase 3.1 stabilization

The six-form experience below is retained. Phase 3.1 binds only the adjacent target pair as `position` / `aTarget`, plus tone/size/seed: five active attributes in one geometry/program/draw. All deterministic CPU arrays are still generated once in the owning renderer context. Later target VBOs upload on their first visit; reverse visits reuse them without compilation or buffer writes. The startup GPU footprint returns to 40 bytes per particle; maximum residency after all forms remains 88. CPU attribute storage remains 88 throughout. These counts exclude full driver/framebuffer/isolate memory.

Target `BufferAttribute`s remain cached independently of the active geometry names. Before disposal, every owned attribute is attached to the geometry so Three releases inactive cached VBOs too; all CPU references are then cleared. Runtime metrics distinguish retained CPU `bufferBytes` from uploaded `gpuBufferBytes`.

Resize uses one `setDrawingBufferSize` only when logical size or effective DPR changes. Scroll layout reads precede writes; unchanged progress/transforms/control messages are suppressed. Hidden-page scheduling stops and resume reconciles current state. Stage metadata lives in the light `morph.ts` module, keeping the generator out of the main worker bridge bundle. No sampling, target mathematics, density, DPR policy, scene layout or interaction tuning changed. See PHASE_3_1_REPORT.md and PERFORMANCE_BUDGET.md for evidence and gates.

## Phase 3 persistent morph scene

The home Server Component mounts one aria-hidden fixed layer and keeps the original hero figure as a stable layout/static-image anchor. Section asides reserve visual slots before initialization, avoiding layout shifts. Main content remains independent HTML. At large widths slots occupy the editorial column; narrow layouts allocate a separate row. Work/Open source permit a faint atmospheric underlay; desktop content panels are opaque, while narrow-layout copy uses a 78% black underlay so intermediate forms remain visible without compromising contrast.

`targets.ts` generates deterministic, prefix-stable constellation/atmosphere/wave/SM position arrays once in the renderer's owning execution context. Portrait positions and original dispersed buffer remain from the unchanged photo sampler. All use normalized Y-up coordinates. The scroll cloud scales the original dispersed positions to a bounded field; the original unscaled buffer still drives initial portrait assembly. SM is sampled from vector strokes, with cubic Bezier S and polyline M weighted by arc length. There is no font, image or external asset request. Exported sphere directions prepare a geometric contract for Phase 4; there are no interactive nodes.

`morph.ts` owns absolute scroll mapping and cubic smoothstep. `scroll.ts` observes passive native scrolling, caches section/slot geometry on resize, coalesces scroll events to one RAF, and sends scalar progress. Repeated atmosphere/wave keyframes hold those forms across Open source/Education. The final keyframe is bounded by native maximum scroll. Framing uses composited translation/uniform scaling of a constant-size canvas; only viewport/layout resize updates the GL backbuffer. No wheel/touch interception, scroll position writes or React frame state occurs in production.

The original Phase 3 implementation attached nine attributes, within the [OpenGL ES 3.0 minimum of 16 attribute slots](https://registry.khronos.org/OpenGL/specs/es/3.0/GLSL_ES_Specification_3.00.pdf#page=90); Phase 3.1 uses the active pair described above. One geometry/material/Points draw remains. The shader mixes adjacent targets with `t*t*(3-2*t)` and uniform progress 0–5; no CPU particle interpolation, buffer upload or inter-thread buffer transfer occurs each frame. Tone/opacity blends preserve hero shading and restrain other forms. Assembly, bounded spring pointer controls, adaptive density/DPR and async compilation remain.

Retained CPU and maximum all-form GPU attribute storage is 88 bytes per initial particle (40 original + 48 morph): 7,392,000 bytes at 84,000 / 1,584,000 at 18,000. Phase 3.1 defers later GPU allocation as described above. This excludes renderer/driver/isolate memory. Reducing draw range does not free attribute allocation. Target generation is timed separately. All arrays belong to their renderer; mobile retains OffscreenCanvas worker ownership, desktop/compatibility retain main-thread rendering. Worker `scroll` commands retain latest progress during asynchronous startup. One-second metrics acknowledge rendered progress without per-frame DOM messages.

Visibility now follows the persistent scene bounds and document visibility rather than the old hero IntersectionObserver. Cleanup removes scroll/resize/visibility listeners, cancels the coalesced RAF, disconnects layout observers, disposes all geometry/material/context resources and terminates the worker. Reduced motion and failures hide the global layer and retain the original server-rendered photograph. See PHASE_3_REPORT.md for executed checks, visual evidence and measured limitations; historical reports below describe their original phase.

## Phase 2.1 rendering ownership

The server renders the figure and its unchanged optimized WebP directly; a small client controller owns preferences and lifecycle. The image remains visible until an actual rendered frame is submitted. No delayed loader, interaction gate or audit-specific path is used.

The DOM bridge chooses ordinary device capabilities: coarse-pointer/narrow layouts use a dedicated OffscreenCanvas worker when supported. Desktop and unsupported/constructor-blocked worker environments use the main-thread compatibility renderer. An all-worker desktop experiment showed compositor overhead in this software-rendered environment, so desktop retains its original execution policy.

Both paths use the same DOM-independent PortraitRuntime, original GLSL, sampling function, seed, particle budgets, camera framing and spring parameters. The mobile worker owns image decoding, seeded buffer generation, WebGL context/Three initialization, compilation and its RAF loop, consistent with [OffscreenCanvas worker rendering](https://developer.mozilla.org/en-US/docs/Web/API/OffscreenCanvas). The main thread handles passive pointer messages, resize/intersection/visibility events and coarse status/metrics messages. It does not render frames or generate mobile particle buffers.

Worker commands are typed; latest size/pointer/visibility values are retained during asynchronous initialization. Shutdown disposes GPU objects, acknowledges disposal and closes the worker, with a 200ms termination watchdog. Reduced-motion changes, cancellation and context loss retain the existing recognizable static fallback. Timings carry the worker time origin so copied diagnostic measures align with actual stage timestamps.

No depth/stencil attachment is requested: the material already disables depth testing/writes. GPU content remains one Points object, one geometry, one program and one draw call. At Phase 2.1, vertex buffers used exactly 40 bytes per initial particle: 3,360,000 desktop / 720,000 mobile. This is buffer storage, not total driver memory. The worker adds an isolate; reduced main-thread heap is not a claim of reduced total memory.

See PHASE_2_1_REPORT.md and evidence/phase21 for historical comparative traces, audit runs, screenshots and startup bottlenecks.

## Phase 2 foundation (retained)

One Three.js 0.187.0 WebGL2 Points object, BufferGeometry and custom GLSL material. React owns lifecycle only. No per-particle React updates, animation library, R3F reconciler or extra frame loop. R3F 9.8.2 was evaluated for React 19 compatibility; a direct renderer gives this single-object scene explicit ownership and fewer layers.

## Image preparation

Run python scripts/prepare_portrait.py with Pillow 12.3.0 (scripts/requirements-portrait.txt). Private input assets/portrait.jpg remains byte-for-byte unchanged. Transpose ROTATE_90 makes the 899 x 1599 source upright at 1599 x 899. All mask/crop coordinates live in scripts/portrait-mask.json.
A hand-traced silhouette isolates hair, ears, face and upper neck. A luminance threshold refines only a 25px outer hair rim against the wall. Eroded interior protection prevents forehead/feature removal. Feathering and neck fade remove clothing. Global grayscale/gamma 0.82 lifts tone without facial retouching, warping or generation.
Crop [610,0,1200,650], proportional resize to 472 x 520. Outputs: alpha PNG sampling map (116842 bytes), quality-88 WebP fallback (21556 bytes), processing metadata. The source clips part of the crown; missing hair is not invented. Derived output was visually inspected before GPU implementation.

## Sampling and future target contract

PixelSource carries dimensions and RGBA bytes. Reject alpha below .2. Weight each pixel by alpha*(.22 + .7*luminance + .8*edge), where edge is the clamped horizontal/vertical luminance difference. A cumulative distribution/binary search and seeded Mulberry32 (260) choose samples. Subpixel jitter removes grid patterns; nonzero dark-pixel weight retains hair.
ParticleCloud uses Float32Array buffers for positions, dispersed positions, tones (luminance/alpha), sizes and seeds. Height is normalized to 2, Y upwards, X corrected for aspect ratio, Z a small luminance/seeded variation. Prefix stability allows draw-range reduction without reshuffling. Phase 3 targets preserve these count/coordinate conventions.

## Interaction mathematics

Parameters in config.ts: radius .28, maximum repulsion .075 world units, spring stiffness 90, damping 19, point size 1.6 CSS px before variation, idle amplitude .002, assembly 1.7 active seconds, DPR cap 1.75.
Pointer coordinates and influence follow a damped spring: v += (k*(target-x)-damping*v)*dt; x += v*dt. Cap dt at .05s and integrate in substeps <=1/120s. Each vertex computes radial repulsion with 1-smoothstep(0,radius,distance). Displacement is bounded by strength times spring influence. Release/leave/cancel targets zero influence and smoothly reconstructs rest positions.
This is a shader displacement field with spring-smoothed controls, not a persistent per-particle N-body simulation. Seeded sine/cosine phases supply tiny idle motion.

## GPU architecture

Vertex shader mixes dispersed/portrait positions using seeded delays and cubic ease-out, then adds repulsion/idle displacement. Fragment shader draws small feathered circles with luminance opacity and silver/white colors. Additive blending, no depth writes, bloom, texture lookup or lines. One draw call.
Orthographic framing preserves proportions. Await renderer.compileAsync to use parallel shader preparation when supported. Performance entries separately measure context creation, sampling and compilation.

## Quality and lifecycle

Configured counts: 84000 high desktop, 54000 standard, 36000 limited CPU/memory, 18000 touch/narrow. After warmup, two consecutive <35 FPS windows reduce draw range by 35% and DPR by .25; floor 12000 / DPR 1. Sustained <20 FPS at the floor falls back to the image. No oscillating upgrades.
IntersectionObserver/document visibility cancel RAF offscreen/hidden and reset timestamps on resume. ResizeObserver updates frustum/DPR/exposure. Passive Pointer Events and touch-action pan-y preserve native vertical scrolling, with no pointer capture.
Abort/generation guards handle late imports, fetches and unmount. Cleanup cancels RAF, disconnects observers, removes listeners, disposes geometry/material/renderer, loses context and removes canvas. Context loss uses static fallback for that mount without retry loops.

## Accessibility

Static processed image and descriptive alt text ship in server HTML. Canvas is decorative and aria-hidden. Reduced motion skips the heavy engine; live preference changes dispose it. Unsupported WebGL2, initialization/render/image failures, context loss and sustained poor rendering retain the fallback. No-JS HTML remains complete.
See PHASE_2_REPORT.md and evidence/phase2 for historical measured results and screenshots. Software-rendered headless Chromium is not a physical mobile GPU. Full-page persistence is implemented in Phase 3 as described above.
