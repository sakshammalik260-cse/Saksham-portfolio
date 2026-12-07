# Particle engine architecture

**Status: planned. No renderer, shader, simulation or derived portrait ships in Phase 1.**

## Inputs

Original assets/portrait.jpg is 899 ? 1599 RGB with no EXIF orientation. Visual inspection shows sideways face orientation. Phase 2 must correct visible rotation, crop face intelligently, isolate background, preserve facial features, enhance grayscale contrast and sample luminance into coordinates. Never replace with a generic face. Retain originals and document transformations.

## Planned pipeline

Private source ? local approved processing ? derived masked image ? deterministic sampling ? typed position/luminance buffers ? client-only Three.js Points + custom shaders. CPU preparation is separate from GPU frame work. Begin with a small validated sample set, scale to tens of thousands on capable devices.

## Simulation and lifecycle

Pointer/touch repulsion, spring attraction, velocity damping and controlled procedural noise; no React state per particle. GPU-backed simulation or shader displacement must retain smooth recovery. Shared engine interpolates face, disperse, constellation, atmosphere, wave and monogram targets without scene recreation. Use seeded target generation for repeatable tests.

Cap DPR, adapt density to viewport and measured frame budget, suspend hidden/offscreen work, dispose buffers/materials/textures/listeners. Handle context loss and restore. Static derived image and accessible HTML are mandatory for reduced motion, low performance or unavailable WebGL.

## Future tests

Orientation/sample bounds, alpha-mask rejection, deterministic sampling, finite buffers, repulsion direction, spring stability, morph endpoints/reversibility, density tiers, pointer/touch, context loss and cleanup. None of these tests can pass before the engine exists.
