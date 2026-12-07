import { chromium, devices, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const directory = process.env.EVIDENCE_DIR || "docs/evidence/phase3";
await mkdir(directory, { recursive: true });
const browser = await chromium.launch();
const stages = [
  ["hero", "01-portrait", 0],
  ["about", "02-dispersed", 1],
  ["skills", "03-constellation", 2],
  ["work", "04-atmosphere", 3],
  ["experience", "05-wave", 4],
  ["contact", "06-monogram", 5],
];
const results = [];
try {
  for (const mobile of [false, true]) {
    const device = mobile ? "mobile" : "desktop";
    const context = await browser.newContext(
      mobile
        ? { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } }
        : { viewport: { width: 1440, height: 1000 } },
    );
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(process.env.PREVIEW_URL || "http://127.0.0.1:3000");
    const host = page.getByTestId("particle-portrait");
    await host.scrollIntoViewIfNeeded();
    await expect(host).toHaveAttribute("data-status", "ready", {
      timeout: 20000,
    });
    await expect(host).toHaveAttribute("data-assembly", "complete");
    const gpu = await (page.workers()[0]
      ? page.workers()[0].evaluate(() => {
          const runtime = globalThis.portrait,
            gl = runtime.gl,
            extension = gl.getExtension("WEBGL_debug_renderer_info");
          return {
            renderer: extension
              ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
              : gl.getParameter(gl.RENDERER),
            attributes: gl.getContextAttributes(),
            maxVertexAttributes: gl.getParameter(gl.MAX_VERTEX_ATTRIBS),
            geometries: runtime.renderer.info.memory.geometries,
            programs: runtime.renderer.info.programs.length,
          };
        })
      : page.getByTestId("portrait-canvas").evaluate((canvas) => {
          const gl = canvas.getContext("webgl2"),
            extension = gl.getExtension("WEBGL_debug_renderer_info");
          return {
            renderer: extension
              ? gl.getParameter(extension.UNMASKED_RENDERER_WEBGL)
              : gl.getParameter(gl.RENDERER),
            attributes: gl.getContextAttributes(),
            maxVertexAttributes: gl.getParameter(gl.MAX_VERTEX_ATTRIBS),
          };
        }));
    const initialCanvas = await page
      .getByTestId("portrait-canvas")
      .evaluate((c) => {
        c.dataset.captureIdentity = "original";
        return true;
      });
    for (const [id, label, stage] of stages) {
      await page.evaluate((id) => {
        if (id === "hero") {
          const r = document
            .querySelector(".portrait-anchor")
            .getBoundingClientRect();
          window.scrollTo(
            0,
            Math.max(0, r.top + scrollY + r.height / 2 - innerHeight / 2),
          );
        } else {
          window.scrollTo(
            0,
            document.getElementById(id).getBoundingClientRect().top +
              scrollY -
              32,
          );
        }
      }, id);
      await expect(host).toHaveAttribute(
        "data-stage",
        [
          "PORTRAIT",
          "DISPERSED",
          "CONSTELLATION",
          "ATMOSPHERE",
          "WAVE",
          "MONOGRAM",
        ][stage],
      );
      await expect
        .poll(async () =>
          Math.abs(
            Number(await host.getAttribute("data-rendered-progress")) - stage,
          ),
        )
        .toBeLessThan(0.02);
      const metrics = [];
      const listener = (m) => metrics.push(m);
      await page.exposeFunction(
        `capture_${label.replaceAll("-", "_")}`,
        listener,
      );
      const callback = `capture_${label.replaceAll("-", "_")}`;
      await host.evaluate((element, callback) => {
        element.__capture = (e) => window[callback](e.detail);
        element.addEventListener("portrait:metrics", element.__capture);
      }, callback);
      await page.waitForTimeout(3200);
      await host.evaluate((element) =>
        element.removeEventListener("portrait:metrics", element.__capture),
      );
      await page.screenshot({ path: `${directory}/${device}-${label}.png` });
      const box = await page.locator(".portrait-renderer").boundingBox();
      const viewport = page.viewportSize();
      const x = Math.max(0, box.x),
        y = Math.max(0, box.y);
      await page.screenshot({
        path: `${directory}/${device}-${label}-detail.png`,
        clip: {
          x,
          y,
          width: Math.min(viewport.width, box.x + box.width) - x,
          height: Math.min(viewport.height, box.y + box.height) - y,
        },
      });
      const state = await host.evaluate((h) => ({ ...h.dataset }));
      expect(
        await page
          .getByTestId("portrait-canvas")
          .getAttribute("data-capture-identity"),
      ).toBe("original");
      results.push({
        device,
        stage: label,
        viewport: page.viewportSize(),
        state,
        metrics,
        errors: [...errors],
        sameCanvas: initialCanvas,
        gpu,
      });
      if (stage < 5) {
        const fromId =
          stage === 3 ? "open-source" : stage === 4 ? "education" : id;
        const nextId = stages[stage + 1][0];
        await page.evaluate(
          ({ fromId, nextId }) => {
            const max = document.documentElement.scrollHeight - innerHeight;
            const at = (id) => {
              if (id === "hero") {
                const r = document
                  .querySelector(".portrait-anchor")
                  .getBoundingClientRect();
                return Math.max(
                  0,
                  r.top + scrollY + r.height / 2 - innerHeight / 2,
                );
              }
              return Math.min(
                max,
                document.getElementById(id).getBoundingClientRect().top +
                  scrollY -
                  32,
              );
            };
            scrollTo(0, (at(fromId) + at(nextId)) / 2);
          },
          { fromId, nextId },
        );
        await expect
          .poll(async () =>
            Math.abs(
              Number(await host.getAttribute("data-rendered-progress")) -
                (stage + 0.5),
            ),
          )
          .toBeLessThan(0.02);
        await page.screenshot({
          path: `${directory}/${device}-transition-${stage + 1}.png`,
        });
      }
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await host.scrollIntoViewIfNeeded();
    await expect(page.getByTestId("portrait-canvas")).toHaveCount(0);
    await page.screenshot({
      path: `${directory}/${device}-reduced-motion.png`,
    });
    await context.close();
    if (process.argv.includes("--video")) {
      const videoContext = await browser.newContext({
        viewport: { width: mobile ? 390 : 1440, height: mobile ? 844 : 1000 },
        ...(mobile ? { isMobile: true, hasTouch: true } : {}),
        recordVideo: {
          dir: "tmp/phase3/video",
          size: { width: mobile ? 390 : 960, height: mobile ? 844 : 667 },
        },
      });
      const demo = await videoContext.newPage();
      await demo.goto("http://127.0.0.1:3000");
      await demo.getByTestId("particle-portrait").scrollIntoViewIfNeeded();
      await expect(demo.getByTestId("particle-portrait")).toHaveAttribute(
        "data-assembly",
        "complete",
        { timeout: 20000 },
      );
      const max = await demo.evaluate(
        () => document.documentElement.scrollHeight - innerHeight,
      );
      for (const reverse of [false, true])
        for (let step = 0; step <= 180; step++) {
          await demo.evaluate(
            (y) => scrollTo(0, y),
            max * (reverse ? 1 - step / 180 : step / 180),
          );
          await demo.waitForTimeout(50);
        }
      const video = demo.video();
      await videoContext.close();
      await video.saveAs(`${directory}/${device}-scroll-through.webm`);
    }
  }
} finally {
  await browser.close();
}
await writeFile(
  `${directory}/render-metrics.json`,
  JSON.stringify(
    {
      method:
        "Sequential production Chromium/SwiftShader; 3.2s per stage, rAF cadence not GPU completion; Pixel 7 emulation is not physical hardware.",
      results,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  JSON.stringify(
    results.map((r) => ({
      device: r.device,
      stage: r.stage,
      fps: r.metrics.map((m) => Math.round(m.fps)),
      count: r.state.count,
      backend: r.state.backend,
      errors: r.errors,
    })),
    null,
    2,
  ),
);
