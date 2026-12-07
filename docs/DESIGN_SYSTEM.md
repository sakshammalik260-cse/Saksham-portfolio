# Design system ? V1.0

## Tokens

Tailwind 4 @theme in src/styles/globals.css is the source of truth.

| Token         | Value                     | Use                     |
| ------------- | ------------------------- | ----------------------- |
| black         | #000000                   | Background              |
| white         | #F5F5F5                   | Primary text / actions  |
| silver        | #C0C0C0                   | Secondary text          |
| graphite      | #161616                   | Reserved portrait field |
| rule          | #303030                   | Quiet separators        |
| gutter        | clamp(1.25rem, 5vw, 6rem) | Responsive page margins |
| section-space | clamp(4rem, 9vw, 9rem)    | Section rhythm          |

## Type

System Helvetica Neue / Helvetica / Arial provides an offline, zero-download sans foundation. Display name uses fluid clamp sizing, weight 500, tight tracking and .88 line height. Body uses at least 1rem, line height 1.8. Mono uses SFMono-Regular / Consolas / Liberation Mono for section indices and metadata. The temporary Phase 1 portrait reserve was replaced by the real-face monochrome particle portrait in Phase 2. Revisit a licensed self-hosted typeface only with a documented size budget.

## Layout and behavior

Maximum page width 1680px. Desktop hero is two columns; mobile stacks at 600px. At 900px the sectional index moves above content. Native anchor navigation and no scroll hijack. Minimum 44px navigation/action targets; white focus outlines. The disabled resume action includes a visible reason and an accessible description.

## Motion

Phase 3 adds native-scroll morphing through portrait, cloud, sphere, atmosphere, wave and SM. Decorative slots occupy the editorial column or a separate mobile row; a faint atmospheric underlay supports Work. Future supporting motion is restrained and subordinate to the four signature systems. Reduced-motion rules disable animation and transitions. No hover-only content or skill percentages. The portrait uses black, small silver/white points and a processed grayscale fallback. Palette, typography and public content are preserved. No clickable nodes or project tilt yet.
