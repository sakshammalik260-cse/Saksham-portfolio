"use client";

import { useEffect } from "react";

export function PortraitController() {
  useEffect(() => {
    const element = document.getElementById("particle-portrait");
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
        const localSignal = controller.signal;
        const { mountPortrait } = await import("@/features/portrait/mount");
        if (cancelled || current !== generation) return;
        const cleanup = await mountPortrait(element, localSignal);
        if (cancelled || current !== generation) cleanup();
        else destroy = cleanup;
      } catch {
        if (!cancelled && current === generation) {
          controller?.abort();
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

  return null;
}
