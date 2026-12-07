import { test, expect, type Page } from "@playwright/test";
import { PNG } from "pngjs";

async function seek(page: Page, id: string) {
  await page.evaluate((id) => {
    if (id === "hero") {
      const r = document
        .querySelector(".portrait-anchor")!
        .getBoundingClientRect();
      scrollTo(
        0,
        Math.max(0, r.top + scrollY + r.height / 2 - innerHeight / 2),
      );
    } else
      scrollTo(
        0,
        document.getElementById(id)!.getBoundingClientRect().top + scrollY - 32,
      );
  }, id);
}
async function frame(page: Page) {
  const box = (await page.getByTestId("portrait-canvas").boundingBox())!;
  const viewport = page.viewportSize()!,
    x = Math.max(0, box.x),
    y = Math.max(0, box.y);
  const png = PNG.sync.read(
    await page.screenshot({
      clip: {
        x,
        y,
        width: Math.min(viewport.width, box.x + box.width) - x,
        height: Math.min(viewport.height, box.y + box.height) - y,
      },
      mask: [
        page.locator(
          ".section-body, .section-label, .hero-copy, .hero-kicker, .hero-bottom",
        ),
      ],
      maskColor: "#000000",
    }),
  );
  const bins = new Float64Array(256),
    counts = new Float64Array(256);
  for (let y = 0; y < png.height; y += 3)
    for (let x = 0; x < png.width; x += 3) {
      const i =
        Math.min(15, Math.floor((y / png.height) * 16)) * 16 +
        Math.min(15, Math.floor((x / png.width) * 16));
      bins[i]! += png.data[(y * png.width + x) * 4]!;
      counts[i]!++;
    }
  return Array.from(bins, (v, i) => v / Math.max(1, counts[i]!));
}
const difference = (a: number[], b: number[]) =>
  a.reduce((sum, value, i) => sum + Math.abs(value - b[i]!), 0) / a.length;
const stages = ["hero", "about", "skills", "work", "experience", "contact"];

test("mid-transition particles remain visible through long content", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/#skills");
  const host = page.getByTestId("particle-portrait");
  await expect(host).toHaveAttribute("data-assembly", "complete", {
    timeout: 20000,
  });
  await page.evaluate(() => {
    const at = (id: string) =>
      document.getElementById(id)!.getBoundingClientRect().top + scrollY - 32;
    scrollTo(0, (at("skills") + at("work")) / 2);
  });
  await expect
    .poll(async () =>
      Math.abs(Number(await host.getAttribute("data-rendered-progress")) - 2.5),
    )
    .toBeLessThan(0.02);
  const shown = PNG.sync.read(await page.screenshot());
  await page
    .locator("#particle-layer")
    .evaluate((layer) => (layer.style.opacity = "0"));
  const hidden = PNG.sync.read(await page.screenshot());
  await page
    .locator("#particle-layer")
    .evaluate((layer) => (layer.style.opacity = ""));
  let changed = 0;
  for (let i = 0; i < shown.data.length; i += 4)
    if (Math.abs(shown.data[i]! - hidden.data[i]!) > 3) changed++;
  expect(changed).toBeGreaterThan(100);
});

test("all six rendered morphs reverse without replacing canvas or worker", async ({
  page,
  isMobile,
}) => {
  test.setTimeout(90000);
  await page.goto("/");
  const host = page.getByTestId("particle-portrait");
  await host.scrollIntoViewIfNeeded();
  await expect(host).toHaveAttribute("data-assembly", "complete", {
    timeout: 20000,
  });
  const canvas = page.getByTestId("portrait-canvas");
  await canvas.evaluate((c) => (c.dataset.identity = "same"));
  const worker = page.workers()[0],
    captures: number[][] = [];
  for (let i = 0; i < stages.length; i++) {
    await seek(page, stages[i]!);
    await expect
      .poll(async () =>
        Math.abs(Number(await host.getAttribute("data-rendered-progress")) - i),
      )
      .toBeLessThan(0.02);
    const rendered = await frame(page);
    expect(rendered.reduce((a, b) => a + b, 0)).toBeGreaterThan(10);
    if (i) expect(difference(rendered, captures[i - 1]!)).toBeGreaterThan(0.05);
    captures.push(rendered);
    await expect(canvas).toHaveAttribute("data-identity", "same");
    expect(page.workers()).toHaveLength(isMobile ? 1 : 0);
    if (worker) expect(page.workers()[0]).toBe(worker);
    await expect(host).toHaveAttribute("data-draw-calls", "1");
  }
  for (let i = 4; i >= 0; i--) {
    await seek(page, stages[i]!);
    await expect
      .poll(async () =>
        Math.abs(Number(await host.getAttribute("data-rendered-progress")) - i),
      )
      .toBeLessThan(0.02);
    if (i === 0 || i === 3 || i === 5)
      expect(difference(await frame(page), captures[i]!)).toBeLessThan(2);
  }
});

test("direct anchors, rapid direction changes and resize synchronize the persistent scene", async ({
  page,
}) => {
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/#skills");
  const host = page.getByTestId("particle-portrait");
  await expect(host).toHaveAttribute("data-stage", "CONSTELLATION", {
    timeout: 20000,
  });
  await expect(host).toHaveAttribute("data-assembly", "complete");
  await expect
    .poll(async () => Number(await host.getAttribute("data-rendered-progress")))
    .toBeGreaterThan(1.8);
  const canvas = page.getByTestId("portrait-canvas");
  await canvas.evaluate((c) => (c.dataset.identity = "survived"));
  for (const id of ["contact", "about", "experience", "hero", "contact"])
    await seek(page, id);
  await expect(host).toHaveAttribute("data-stage", "MONOGRAM");
  await expect
    .poll(async () => Number(await host.getAttribute("data-rendered-progress")))
    .toBeCloseTo(5, 1);
  const current = page.viewportSize()!;
  await page.setViewportSize({
    width: current.width > 900 ? 540 : 320,
    height: current.height - 50,
  });
  await seek(page, "skills");
  await expect
    .poll(async () =>
      Math.abs(Number(await host.getAttribute("data-rendered-progress")) - 2),
    )
    .toBeLessThan(0.03);
  await expect(canvas).toHaveAttribute("data-identity", "survived");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.keyboard.press("Control+End");
  await expect(host).toHaveAttribute("data-stage", "MONOGRAM");
  await page.keyboard.press("Control+Home");
  await expect(host).toHaveAttribute("data-stage", "PORTRAIT");
  expect(errors).toEqual([]);
});

test("reduced motion removes global rendering and scroll observers while content stays usable", async ({
  page,
}) => {
  await page.goto("/#contact");
  const host = page.getByTestId("particle-portrait");
  await expect(host).toHaveAttribute("data-status", "ready", {
    timeout: 20000,
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByTestId("portrait-canvas")).toHaveCount(0);
  await expect.poll(() => page.workers().length).toBe(0);
  await expect(page.locator("#particle-layer")).toHaveAttribute(
    "data-active",
    "false",
  );
  const stopped = await host.getAttribute("data-progress");
  await seek(page, "about");
  await page.waitForTimeout(100);
  expect(await host.getAttribute("data-progress")).toBe(stopped);
  await expect(page.locator("#about .body-copy")).toBeVisible();
  await expect(host.getByRole("img")).toHaveCSS("opacity", "1");
});
