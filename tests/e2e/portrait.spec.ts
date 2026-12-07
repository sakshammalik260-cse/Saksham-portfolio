import { expect, test } from "@playwright/test";

async function readFrame(page: import("@playwright/test").Page) {
  return page.locator('[data-testid="portrait-canvas"]').evaluate(
    (canvas: HTMLCanvasElement) =>
      new Promise<number[]>((resolve) => {
        requestAnimationFrame(() => {
          const gl = canvas.getContext("webgl2")!;
          const pixels = new Uint8Array(canvas.width * canvas.height * 4);
          gl.readPixels(
            0,
            0,
            canvas.width,
            canvas.height,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            pixels,
          );
          const bins = new Float64Array(32 * 32),
            counts = new Float64Array(32 * 32);
          for (let y = 0; y < canvas.height; y += 2)
            for (let x = 0; x < canvas.width; x += 2) {
              const bin =
                Math.min(31, Math.floor((y / canvas.height) * 32)) * 32 +
                Math.min(31, Math.floor((x / canvas.width) * 32));
              bins[bin]! += pixels[(y * canvas.width + x) * 4]!;
              counts[bin]!++;
            }
          resolve(Array.from(bins, (sum, i) => sum / Math.max(1, counts[i]!)));
        });
      }),
  );
}
function difference(a: number[], b: number[]) {
  return a.reduce((sum, v, i) => sum + Math.abs(v - b[i]!), 0) / a.length;
}

test("real WebGL particles react and reconstruct", async ({
  page,
  isMobile,
}) => {
  await page.goto("/");
  const portrait = page.getByTestId("particle-portrait");
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toHaveAttribute("data-status", "ready", {
    timeout: 20000,
  });
  await expect(portrait).toHaveAttribute("data-assembly", "complete");
  const initial = await readFrame(page);
  expect(initial.reduce((a, b) => a + b, 0)).toBeGreaterThan(100);
  const box = await page.locator(".portrait-renderer").boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width * 0.52,
    y = box!.y + box!.height * 0.54;
  if (isMobile) {
    const session = await page.context().newCDPSession(page);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await expect(portrait).toHaveAttribute("data-pointer", "touch");
    await expect
      .poll(async () => Number(await portrait.getAttribute("data-influence")))
      .toBeGreaterThan(0.9);
    const active = await readFrame(page);
    expect(difference(initial, active)).toBeGreaterThan(0.12);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect(portrait).toHaveAttribute("data-pointer", "rest");
  } else {
    await page.mouse.move(x, y);
    await expect(portrait).toHaveAttribute("data-pointer", "mouse");
    await expect
      .poll(async () => Number(await portrait.getAttribute("data-influence")))
      .toBeGreaterThan(0.9);
    const active = await readFrame(page);
    expect(difference(initial, active)).toBeGreaterThan(0.12);
    await page.mouse.move(0, 0);
  }
  await expect
    .poll(async () => Number(await portrait.getAttribute("data-influence")))
    .toBeLessThan(0.01);
  const restored = await readFrame(page);
  expect(difference(initial, restored)).toBeLessThan(1.5);
  await expect(portrait).toHaveAttribute("data-draw-calls", "1");
});

test("reduced motion keeps the static image and disposes rendering on preference changes", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const portrait = page.getByTestId("particle-portrait");
  await expect(portrait).toHaveAttribute("data-reason", "reduced-motion");
  await expect(
    portrait.getByRole("img", {
      name: "Monochrome portrait of Saksham Malik.",
    }),
  ).toBeVisible();
  await expect(page.getByTestId("portrait-canvas")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toHaveAttribute("data-status", "ready", {
    timeout: 20000,
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByTestId("portrait-canvas")).toHaveCount(0);
  await expect(portrait).toHaveAttribute("data-resources", "disposed");
});

test("unsupported WebGL shows the fallback", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (
        this: HTMLCanvasElement,
        type: string,
        ...args: unknown[]
      ) {
        return type.startsWith("webgl")
          ? null
          : Reflect.apply(original, this, [type, ...args]);
      },
    });
  });
  await page.goto("/");
  const portrait = page.getByTestId("particle-portrait");
  await expect(portrait).toHaveAttribute("data-reason", "webgl-unavailable", {
    timeout: 15000,
  });
  await expect(page.getByTestId("portrait-canvas")).toHaveCount(0);
  await expect(portrait.getByRole("img")).toHaveCSS("opacity", "1");
});

test("context-loss teardown and offscreen animation pause", async ({
  page,
}) => {
  await page.goto("/");
  const portrait = page.getByTestId("particle-portrait");
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toHaveAttribute("data-status", "ready", {
    timeout: 20000,
  });
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await expect(portrait).toHaveAttribute("data-running", "false");
  const stopped = await portrait.getAttribute("data-frames");
  await page.waitForTimeout(400);
  expect(await portrait.getAttribute("data-frames")).toBe(stopped);
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toHaveAttribute("data-running", "true");
  await page
    .getByTestId("portrait-canvas")
    .evaluate((canvas: HTMLCanvasElement) => {
      canvas
        .getContext("webgl2")!
        .getExtension("WEBGL_lose_context")!
        .loseContext();
    });
  await expect(portrait).toHaveAttribute("data-reason", "context-loss");
  await expect(page.getByTestId("portrait-canvas")).toHaveCount(0);
  await expect(portrait).toHaveAttribute("data-resources", "disposed");
  await expect(portrait.getByRole("img")).toHaveCSS("opacity", "1");
});

test("asset load failure remains usable", async ({ page }) => {
  await page.route("**/portrait-map.png", (route) => route.abort());
  await page.goto("/");
  const portrait = page.getByTestId("particle-portrait");
  await expect(portrait).toHaveAttribute("data-reason", "initialization", {
    timeout: 15000,
  });
  await expect(portrait.getByRole("img")).toBeVisible();
  await expect(page.getByRole("link", { name: "View my work" })).toBeVisible();
});

test("native touch scrolling is not captured by the portrait", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "Actual touch events use the emulated mobile device");
  await page.goto("/");
  const portrait = page.getByTestId("particle-portrait");
  await portrait.scrollIntoViewIfNeeded();
  await expect(portrait).toHaveAttribute("data-status", "ready", {
    timeout: 20000,
  });
  await expect(portrait).toHaveCSS("touch-action", "pan-y");
  const box = await portrait.boundingBox();
  const session = await page.context().newCDPSession(page);
  const x = box!.x + box!.width / 2,
    y = box!.y + box!.height * 0.75;
  const before = await page.evaluate(() => scrollY);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y }],
  });
  for (let step = 1; step <= 5; step++) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x, y: y - step * 35 }],
    });
  }
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await expect
    .poll(() => page.evaluate(() => scrollY))
    .toBeGreaterThan(before + 40);
});
