"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

export function ParticlePortrait() {
  const host = useRef<HTMLElement>(null);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let cancelled = false;
    let destroy: (() => void) | undefined;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    let generation = 0;
    let controller: AbortController | undefined;
    const run = async () => {
      const current = ++generation;
      controller?.abort();
      destroy?.();
      destroy = undefined;
      controller = new AbortController();
      element.dataset.status = "fallback";
      delete element.dataset.reason;
      if (media.matches) {
        element.dataset.reason = "reduced-motion";
        return;
      }
      try {
        // Heavy Three.js chunk is never requested by reduced-motion users.
        const { mountPortrait } = await import("@/features/portrait/engine");
        if (cancelled || current !== generation) return;
        const cleanup = await mountPortrait(element, controller.signal);
        if (cancelled || current !== generation) cleanup();
        else destroy = cleanup;
      } catch {
        if (!cancelled && current === generation) {
          element.dataset.status = "fallback";
          element.dataset.reason = "initialization";
        }
      }
    };
    void run();
    media.addEventListener("change", run);
    return () => {
      cancelled = true;
      generation++;
      controller?.abort();
      media.removeEventListener("change", run);
      destroy?.();
    };
  }, []);

  return (
    <figure
      ref={host}
      className="portrait-space"
      data-testid="particle-portrait"
      data-status="fallback"
    >
      <span className="corner corner-tl" aria-hidden="true" />
      <span className="corner corner-tr" aria-hidden="true" />
      <span className="corner corner-bl" aria-hidden="true" />
      <span className="corner corner-br" aria-hidden="true" />
      <span className="portrait-index mono" aria-hidden="true">
        FIG. 01 / HUMAN, THEN DIGITAL
      </span>
      <div className="portrait-renderer" aria-hidden="true" />
      <Image
        className="portrait-fallback"
        src="/images/portrait/portrait-fallback.webp"
        alt="Monochrome portrait of Saksham Malik."
        width={472}
        height={520}
        sizes="(max-width: 600px) 90vw, 42vw"
        priority
        unoptimized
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
