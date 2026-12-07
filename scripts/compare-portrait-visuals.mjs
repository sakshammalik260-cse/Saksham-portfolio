import { chromium, devices, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { PNG } from "pngjs";

const directory = process.env.EVIDENCE_DIR || "docs/evidence/phase31";
await mkdir(directory, { recursive: true });
function freezePose() {
  const locations = new WeakMap(),
    proto = WebGL2RenderingContext.prototype;
  const get = proto.getUniformLocation,
    set = proto.uniform1f;
  proto.getUniformLocation = function (program, name) {
    const location = get.call(this, program, name);
    if (location) locations.set(location, name);
    return location;
  };
  globalThis.__frozenUniformHits = 0;
  proto.uniform1f = function (location, value) {
    const name = locations.get(location);
    if (name === "uTime") {
      value = 5;
      globalThis.__frozenUniformHits++;
    }
    if (name === "uAssembly") value = 1;
    if (name === "uInteraction") value = 0;
    return set.call(this, location, value);
  };
}
const browser = await chromium.launch(),
  results = [];
const stages = ["hero", "about", "skills", "work", "experience", "contact"];
try {
  for (const mobile of [false, true]) {
    const frames = new Map();
    for (const version of ["before", "after"]) {
      const context = await browser.newContext(
        mobile
          ? { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } }
          : { viewport: { width: 1440, height: 1000 } },
      );
      const page = await context.newPage();
      await page.addInitScript(freezePose);
      let installed = Promise.resolve();
      page.on("worker", (worker) => {
        installed = worker.evaluate(freezePose);
      });
      await page.goto(`http://127.0.0.1:${version === "before" ? 3001 : 3000}`);
      const host = page.getByTestId("particle-portrait");
      await host.scrollIntoViewIfNeeded();
      await expect(host).toHaveAttribute("data-assembly", "complete", {
        timeout: 20000,
      });
      await installed;
      const hits = page.workers()[0]
        ? await page.workers()[0].evaluate(() => globalThis.__frozenUniformHits)
        : await page.evaluate(() => globalThis.__frozenUniformHits);
      expect(hits).toBeGreaterThan(0);
      for (let phase = 0; phase <= 5; phase += 0.5) {
        await page.evaluate(
          ({ phase, stages }) => {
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
            const index = Math.floor(phase);
            const from =
              phase % 1
                ? index === 3
                  ? "open-source"
                  : index === 4
                    ? "education"
                    : stages[index]
                : stages[index];
            scrollTo(
              0,
              phase % 1 ? (at(from) + at(stages[index + 1])) / 2 : at(from),
            );
          },
          { phase, stages },
        );
        await expect
          .poll(async () =>
            Math.abs(
              Number(await host.getAttribute("data-rendered-progress")) - phase,
            ),
          )
          .toBeLessThan(0.02);
        const box = await page.locator(".portrait-renderer").boundingBox(),
          viewport = page.viewportSize();
        const x = Math.max(0, box.x),
          y = Math.max(0, box.y);
        const data = await page.screenshot({
          clip: {
            x,
            y,
            width: Math.min(viewport.width, box.x + box.width) - x,
            height: Math.min(viewport.height, box.y + box.height) - y,
          },
        });
        const name = `${mobile ? "mobile" : "desktop"}-${phase.toFixed(1)}`;
        await writeFile(`${directory}/${version}-${name}.png`, data);
        const png = PNG.sync.read(data);
        if (version === "before") frames.set(phase, png);
        else {
          const original = frames.get(phase);
          expect([png.width, png.height]).toEqual([
            original.width,
            original.height,
          ]);
          let sum = 0,
            changed = 0,
            max = 0;
          for (let i = 0; i < png.data.length; i += 4) {
            const delta = Math.abs(png.data[i] - original.data[i]);
            sum += delta;
            if (delta > 3) changed++;
            max = Math.max(max, delta);
          }
          results.push({
            device: mobile ? "mobile" : "desktop",
            progress: phase,
            width: png.width,
            height: png.height,
            luminanceMAE: sum / (png.width * png.height),
            changedOver3Fraction: changed / (png.width * png.height),
            maxDelta: max,
          });
        }
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
}
await writeFile(
  `${directory}/visual-comparison.json`,
  JSON.stringify(
    {
      method:
        "Same Chromium/SwiftShader, viewports/DPR/counts; diagnostic GL uniforms freeze time=5, assembly=1 and interaction=0 in both versions. Production code has no freeze hook. Cropped visible canvas region includes intentional HTML occlusion.",
      baseline: "4c03927",
      results,
    },
    null,
    2,
  ) + "\n",
);
console.log(JSON.stringify(results, null, 2));
