import {
  mapScrollToMorph,
  smoothMorph,
  frameCenterY,
  morphStages,
} from "./morph";
import type { ViewportSize } from "./messages";

interface Frame {
  scroll: number;
  stage: number;
  x: number;
  y: number;
  width: number;
}
interface SceneCallbacks {
  scroll: (progress: number) => void;
  resize: (size: ViewportSize) => void;
  visible: (visible: boolean) => void;
}

export function particleSurface() {
  return document.getElementById("particle-surface");
}
export function setSceneActive(active: boolean) {
  const layer = document.getElementById("particle-layer");
  if (layer) layer.dataset.active = String(active);
}

/** Only the fixed composited surface moves; no GL backbuffer resize on scroll. */
export function observeParticleScroll(
  host: HTMLElement,
  surface: HTMLElement,
  callbacks: SceneCallbacks,
) {
  const anchor = host.querySelector<HTMLElement>(".portrait-anchor")!;
  const slots = Array.from(
    document.querySelectorAll<HTMLElement>("[data-particle-stage]"),
  );
  let frames: Frame[] = [],
    width = 1,
    height = 1,
    raf = 0,
    dirty = true,
    disposed = false,
    lastScroll: number | undefined,
    lastHidden: boolean | undefined,
    lastTransform = "";
  let previousProgress = -1,
    previousVisible: boolean | undefined;
  const measure = () => {
    const r = anchor.getBoundingClientRect();
    const maxScroll = Math.max(
      0,
      document.documentElement.scrollHeight - innerHeight,
    );
    const sizeChanged = width !== r.width || height !== r.height;
    width = r.width;
    height = r.height;
    frames = [
      {
        scroll: Math.max(0, r.top + scrollY + r.height / 2 - innerHeight / 2),
        stage: 0,
        x: r.left + r.width / 2,
        y: r.top + scrollY + r.height / 2,
        width,
      },
    ];
    for (const slot of slots) {
      const rect = slot.getBoundingClientRect(),
        section = slot.closest("section")!.getBoundingClientRect();
      const stage = Number(slot.dataset.particleStage);
      frames.push({
        scroll: Math.min(
          maxScroll,
          Math.max(
            frames[frames.length - 1]!.scroll + 1,
            section.top + scrollY - 32,
          ),
        ),
        stage,
        x: stage === 3 ? innerWidth / 2 : rect.left + rect.width / 2,
        y: rect.top + scrollY + rect.height / 2,
        width:
          stage === 3
            ? innerWidth * 0.9
            : Math.min(rect.width, (rect.height * width) / height),
      });
    }
    // Read all layout first, then perform writes without forcing another layout.
    if (sizeChanged) {
      surface.style.width = `${width}px`;
      surface.style.height = `${height}px`;
    }
    callbacks.resize({ width, height, dpr: devicePixelRatio || 1 });
    dirty = false;
  };
  const update = () => {
    raf = 0;
    if (disposed) return;
    if (!dirty && lastScroll === scrollY && lastHidden === document.hidden)
      return;
    lastScroll = scrollY;
    lastHidden = document.hidden;
    if (dirty) measure();
    const mapped = mapScrollToMorph(scrollY, frames),
      a = frames[mapped.from]!,
      b = frames[mapped.to]!;
    const t = smoothMorph(mapped.fraction),
      scale = (a.width + (b.width - a.width) * t) / width;
    const x = a.x + (b.x - a.x) * t - (width * scale) / 2,
      y = frameCenterY(a, b, mapped.fraction, scrollY) - (height * scale) / 2;
    const transform = `translate3d(${x}px,${y}px,0) scale(${scale})`;
    if (transform !== lastTransform) {
      surface.style.transform = transform;
      lastTransform = transform;
    }
    if (previousProgress !== mapped.progress) {
      previousProgress = mapped.progress;
      host.dataset.progress = mapped.progress.toFixed(4);
      host.dataset.stage = morphStages[Math.round(mapped.progress)];
      callbacks.scroll(mapped.progress);
    }
    const visible =
      !document.hidden && y + height * scale > 0 && y < innerHeight;
    if (visible !== previousVisible) {
      previousVisible = visible;
      callbacks.visible(visible);
    }
  };
  const schedule = () => {
    if (!raf && !disposed && !document.hidden)
      raf = requestAnimationFrame(update);
  };
  const resize = () => {
    dirty = true;
    schedule();
  };
  // Visibility must reconcile even while a browser suspends requestAnimationFrame.
  const visibility = () => {
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
      lastHidden = true;
      if (previousVisible !== false) {
        previousVisible = false;
        callbacks.visible(false);
      }
    } else {
      lastHidden = true;
      schedule();
    }
  };
  const observer = new ResizeObserver(resize);
  observer.observe(document.getElementById("main")!);
  observer.observe(anchor);
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", visibility);
  update();
  return () => {
    disposed = true;
    cancelAnimationFrame(raf);
    observer.disconnect();
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", visibility);
    setSceneActive(false);
  };
}
