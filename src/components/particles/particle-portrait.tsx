import { PortraitController } from "./portrait-controller";

export function ParticlePortrait() {
  return (
    <figure
      id="particle-portrait"
      className="portrait-space"
      data-testid="particle-portrait"
      data-status="fallback"
    >
      <PortraitController />
      <span className="corner corner-tl" aria-hidden="true" />
      <span className="corner corner-tr" aria-hidden="true" />
      <span className="corner corner-bl" aria-hidden="true" />
      <span className="corner corner-br" aria-hidden="true" />
      <span className="portrait-index mono" aria-hidden="true">
        FIG. 01 / HUMAN, THEN DIGITAL
      </span>
      <div className="portrait-renderer" aria-hidden="true" />
      {/* Optimized fixed WebP is already 21KB; no client image loader is required. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className="portrait-fallback"
        src="/images/portrait/portrait-fallback.webp"
        alt="Monochrome portrait of Saksham Malik."
        width={472}
        height={520}
        sizes="(max-width: 600px) 90vw, 42vw"
        fetchPriority="high"
        decoding="async"
      />
      <figcaption className="portrait-caption mono">
        FROM A SINGLE PHOTOGRAPH
        <span className="portrait-instruction">
          <span className="pointer-instruction">MOVE TO EXPLORE</span>
          <span className="touch-instruction">TOUCH TO EXPLORE</span>
        </span>
      </figcaption>
    </figure>
  );
}
