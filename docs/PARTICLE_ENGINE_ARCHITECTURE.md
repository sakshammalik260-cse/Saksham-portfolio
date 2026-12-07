# Particle engine architecture

## Phase 2.1 rendering ownership

The server renders the figure and its unchanged optimized WebP directly; a small client controller owns preferences and lifecycle. The image remains visible until an actual rendered frame is submitted. No delayed loader, interaction gate or audit-specific path is used.

The DOM bridge chooses ordinary device capabilities: coarse-pointer/narrow layouts use a dedicated OffscreenCanvas worker when supported. Desktop and unsupported/constructor-blocked worker environments use the main-thread compatibility renderer. An all-worker desktop experiment showed compositor overhead in this software-rendered environment, so desktop retains its original execution policy.

Both paths use the same DOM-independent PortraitRuntime, original GLSL, sampling function, seed, particle budgets, camera framing and spring parameters. The mobile worker owns image decoding, seeded buffer generation, WebGL context/Three initialization, compilation and its RAF loop. The main thread handles passive pointer messages, resize/intersection/visibility events and coarse status/metrics messages. It does not render frames or generate mobile particle buffers.

Worker commands are typed; latest size/pointer/visibility values are retained during asynchronous initialization. Shutdown disposes GPU objects, acknowledges disposal and closes the worker, with a 200ms termination watchdog. Reduced-motion changes, cancellation and context loss retain the existing recognizable static fallback. Timings carry the worker time origin so copied diagnostic measures align with actual stage timestamps.

No depth/stencil attachment is requested: the material already disables depth testing/writes. GPU content remains one Points object, one geometry, one program and one draw call. Vertex buffers remain exactly 40 bytes per initial particle: 3,360,000 desktop / 720,000 mobile. This is buffer storage, not total driver memory. The worker adds an isolate; reduced main-thread heap is not a claim of reduced total memory.

See PHASE_2_1_REPORT.md and evidence/phase21 for comparative traces, all audit runs, screenshots and remaining bottlenecks. Phase 3 is not implemented.

## Phase 2 foundation (retained)

One Three.js 0.187.0 WebGL2 Points object, BufferGeometry and custom GLSL material. React owns lifecycle only. No per-particle React updates, animation library, R3F reconciler or extra frame loop. R3F 9.8.2 was evaluated for React 19 compatibility; a direct renderer gives this single-object scene explicit ownership and fewer layers.

## Image preparation

Run python scripts/prepare_portrait.py with Pillow 12.3.0 (scripts/requirements-portrait.txt). Private input assets/portrait.jpg remains byte-for-byte unchanged. Transpose ROTATE_90 makes the 899 x 1599 source upright at 1599 x 899. All mask/crop coordinates live in scripts/portrait-mask.json.
A hand-traced silhouette isolates hair, ears, face and upper neck. A luminance threshold refines only a 25px outer hair rim against the wall. Eroded interior protection prevents forehead/feature removal. Feathering and neck fade remove clothing. Global grayscale/gamma 0.82 lifts tone without facial retouching, warping or generation.
Crop [610,0,1200,650], proportional resize to 472 x 520. Outputs: alpha PNG sampling map (116842 bytes), quality-88 WebP fallback (21556 bytes), processing metadata. The source clips part of the crown; missing hair is not invented. Derived output was visually inspected before GPU implementation.

## Sampling and future target contract

PixelSource carries dimensions and RGBA bytes. Reject alpha below .2. Weight each pixel by alpha*(.22 + .7*luminance + .8*edge), where edge is the clamped horizontal/vertical luminance difference. A cumulative distribution/binary search and seeded Mulberry32 (260) choose samples. Subpixel jitter removes grid patterns; nonzero dark-pixel weight retains hair.
ParticleCloud uses Float32Array buffers for positions, dispersed positions, tones (luminance/alpha), sizes and seeds. Height is normalized to 2, Y upwards, X corrected for aspect ratio, Z a small luminance/seeded variation. Prefix stability allows draw-range reduction without reshuffling. Future morph targets must preserve count and coordinate conventions; no scroll morphing is implemented.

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
See PHASE_2_REPORT.md and evidence/phase2 for measured results and screenshots. Software-rendered headless Chromium is not a physical mobile GPU. Full-page persistence remains Phase 3 work.
