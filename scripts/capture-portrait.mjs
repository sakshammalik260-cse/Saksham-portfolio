import { chromium, devices, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const origin = process.env.PREVIEW_URL || "http://127.0.0.1:3000";
const directory = process.env.EVIDENCE_DIR || "docs/evidence/phase2";
await mkdir(directory, { recursive: true });
const browser = await chromium.launch();
const results = [];
for (const mobile of [false, true]) {
  const name = mobile ? "mobile" : "desktop";
  const context = await browser.newContext(
    mobile
      ? {
          ...devices["Pixel 7"],
          viewport: { width: 390, height: 844 },
        }
      : { viewport: { width: 1440, height: 1000 } },
  );
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(origin, { waitUntil: "networkidle" });
  const portrait = page.getByTestId("particle-portrait");
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toHaveAttribute("data-status", "ready", {
    timeout: 20000,
  });
  await expect(portrait).toHaveAttribute("data-assembly", "complete");
  const worker = page.workers()[0];
  const gpu = worker
    ? await worker.evaluate(() => {
        const runtime = globalThis.portrait,
          gl = runtime.gl;
        const debug = gl.getExtension("WEBGL_debug_renderer_info");
        return {
          renderer: debug
            ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
            : gl.getParameter(gl.RENDERER),
          vendor: debug
            ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL)
            : gl.getParameter(gl.VENDOR),
          contextAttributes: gl.getContextAttributes(),
          width: runtime.canvas.width,
          height: runtime.canvas.height,
          bufferBytes: runtime.bufferBytes,
          gpuBufferBytes: runtime.gpuBufferBytes,
          geometries: runtime.renderer.info.memory.geometries,
          programs: runtime.renderer.info.programs?.length,
        };
      })
    : await page.getByTestId("portrait-canvas").evaluate((canvas) => {
        const gl = canvas.getContext("webgl2"),
          debug = gl.getExtension("WEBGL_debug_renderer_info");
        return {
          renderer: debug
            ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
            : gl.getParameter(gl.RENDERER),
          vendor: debug
            ? gl.getParameter(debug.UNMASKED_VENDOR_WEBGL)
            : gl.getParameter(gl.VENDOR),
          contextAttributes: gl.getContextAttributes(),
          bufferBytes: Number(
            document.querySelector('[data-testid="particle-portrait"]').dataset
              .bufferBytes,
          ),
          gpuBufferBytes: Number(
            document.querySelector('[data-testid="particle-portrait"]').dataset
              .gpuBufferBytes,
          ),
          width: canvas.width,
          height: canvas.height,
        };
      });
  const metrics = await portrait.evaluate(
    (element) =>
      new Promise((resolve) => {
        const samples = [];
        const record = (event) => samples.push(event.detail);
        element.addEventListener("portrait:metrics", record);
        setTimeout(() => {
          element.removeEventListener("portrait:metrics", record);
          resolve(samples);
        }, 6500);
      }),
  );
  await page.screenshot({ path: `${directory}/${name}-rest.png` });
  await portrait.screenshot({ path: `${directory}/${name}-portrait.png` });
  const box = await page.locator(".portrait-renderer").boundingBox();
  const x = box.x + box.width * 0.52,
    y = box.y + box.height * 0.54;
  let cdp;
  if (mobile) {
    cdp = await context.newCDPSession(page);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
  } else await page.mouse.move(x, y);
  await expect
    .poll(async () => Number(await portrait.getAttribute("data-influence")))
    .toBeGreaterThan(0.9);
  await page.screenshot({ path: `${directory}/${name}-active.png` });
  if (mobile)
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  else await page.mouse.move(0, 0);
  await expect
    .poll(async () => Number(await portrait.getAttribute("data-influence")))
    .toBeLessThan(0.01);
  await page.screenshot({ path: `${directory}/${name}-reconstructed.png` });
  const count = Number(await portrait.getAttribute("data-count"));
  const dpr = await page.evaluate(() => devicePixelRatio);
  const startup = await page.evaluate(() =>
    performance
      .getEntriesByType("measure")
      .map((entry) => ({ name: entry.name, duration: entry.duration })),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByTestId("portrait-canvas")).toHaveCount(0);
  await page.screenshot({ path: `${directory}/${name}-reduced-motion.png` });
  results.push({
    name,
    viewport: page.viewportSize(),
    dpr,
    count,
    gpu,
    startup,
    metrics,
    errors,
  });
  await context.close();
}
const noJs = await browser.newContext({
  javaScriptEnabled: false,
  viewport: { width: 1440, height: 1000 },
});
const noJsPage = await noJs.newPage();
await noJsPage.goto(origin, { waitUntil: "networkidle" });
await expect(
  noJsPage.getByRole("img", { name: "Monochrome portrait of Saksham Malik." }),
).toBeVisible();
await expect(noJsPage.getByTestId("portrait-canvas")).toHaveCount(0);
await noJsPage.screenshot({ path: directory + "/desktop-no-javascript.png" });
await noJsPage.setViewportSize({ width: 320, height: 740 });
if (
  await noJsPage.evaluate(
    () => document.documentElement.scrollWidth > innerWidth,
  )
)
  throw new Error("Narrow hero overflow");
await noJsPage.getByTestId("particle-portrait").scrollIntoViewIfNeeded();
await noJsPage.screenshot({ path: directory + "/narrow-fallback.png" });
await noJs.close();
await browser.close();
await writeFile(
  `${directory}/render-metrics.json`,
  JSON.stringify(
    {
      measuredAt: new Date().toISOString(),
      origin,
      methodology:
        "Headless Chromium; sequential desktop/Pixel 7 emulation; 6.5 seconds after assembly; engine rAF cadence, not GPU timer queries or physical mobile hardware.",
      results,
    },
    null,
    2,
  ) + "\n",
);
console.log(JSON.stringify(results, null, 2));
