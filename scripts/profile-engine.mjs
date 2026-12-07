import { chromium, devices, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const directory = process.env.PROFILE_DIR || "tmp/phase31";
const label = process.argv[2] || "probe";
await mkdir(directory, { recursive: true });

// Diagnostic-only hooks. Nothing is injected into the production bundle.
function installProbe() {
  if (globalThis.__engineProbe) return;
  const probe = (globalThis.__engineProbe = {
    calls: {},
    uploads: [],
    sizes: [],
    messages: {},
  });
  const kinds = new WeakMap();
  for (const Canvas of [
    globalThis.HTMLCanvasElement,
    globalThis.OffscreenCanvas,
  ].filter(Boolean)) {
    const original = Canvas.prototype.getContext;
    Canvas.prototype.getContext = function (type, ...args) {
      kinds.set(this, type);
      return Reflect.apply(original, this, [type, ...args]);
    };
    for (const name of ["width", "height"]) {
      const descriptor = Object.getOwnPropertyDescriptor(
        Canvas.prototype,
        name,
      );
      if (!descriptor?.set) continue;
      Object.defineProperty(Canvas.prototype, name, {
        ...descriptor,
        set(value) {
          const start = performance.now();
          descriptor.set.call(this, value);
          if (kinds.get(this) === "webgl2")
            probe.sizes.push({ name, value, ms: performance.now() - start });
        },
      });
    }
  }
  const prototype = globalThis.WebGL2RenderingContext?.prototype;
  if (prototype)
    for (const name of [
      "createBuffer",
      "deleteBuffer",
      "bufferData",
      "bufferSubData",
      "compileShader",
      "linkProgram",
      "shaderSource",
    ]) {
      const original = prototype[name];
      prototype[name] = function (...args) {
        const start = performance.now(),
          result = Reflect.apply(original, this, args);
        const entry = (probe.calls[name] ||= { count: 0, ms: 0 });
        entry.count++;
        entry.ms += performance.now() - start;
        if (name === "bufferData")
          probe.uploads.push({
            bytes:
              typeof args[1] === "number" ? args[1] : args[1]?.byteLength || 0,
            ms: performance.now() - start,
          });
        if (name === "shaderSource")
          entry.sourceBytes = (entry.sourceBytes || 0) + args[1].length;
        return result;
      };
    }
  if (typeof globalThis.Worker !== "undefined") {
    const original = Worker.prototype.postMessage;
    Worker.prototype.postMessage = function (message, ...args) {
      probe.messages[message.type] = (probe.messages[message.type] || 0) + 1;
      return Reflect.apply(original, this, [message, ...args]);
    };
  } else
    globalThis.addEventListener("message", (event) => {
      const type = event.data?.type;
      if (type) probe.messages[type] = (probe.messages[type] || 0) + 1;
    });
}

const browser = await chromium.launch();
const results = [];
try {
  for (const mobile of [false, true]) {
    const context = await browser.newContext(
      mobile
        ? { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } }
        : { viewport: { width: 1440, height: 1000 } },
    );
    const page = await context.newPage();
    await page.addInitScript(installProbe);
    let installation = Promise.resolve();
    page.on("worker", (worker) => {
      installation = worker.evaluate(installProbe);
    });
    await page.goto(process.env.PREVIEW_URL || "http://127.0.0.1:3000");
    const host = page.getByTestId("particle-portrait");
    await host.scrollIntoViewIfNeeded();
    await expect(host).toHaveAttribute("data-assembly", "complete", {
      timeout: 20000,
    });
    await installation;
    const worker = page.workers()[0];
    const read = async () => ({
      main: await page.evaluate(() => globalThis.__engineProbe),
      gpu: worker
        ? await worker.evaluate(() => globalThis.__engineProbe)
        : await page.evaluate(() => globalThis.__engineProbe),
      state: await host.evaluate((h) => ({ ...h.dataset })),
    });
    const startup = await read();
    for (const id of [
      "about",
      "skills",
      "work",
      "experience",
      "contact",
      "experience",
      "work",
      "skills",
      "about",
      "hero",
    ]) {
      await page.evaluate((id) => {
        if (id === "hero") {
          const r = document
            .querySelector(".portrait-anchor")
            .getBoundingClientRect();
          scrollTo(
            0,
            Math.max(0, r.top + scrollY + r.height / 2 - innerHeight / 2),
          );
        } else
          scrollTo(
            0,
            document.getElementById(id).getBoundingClientRect().top +
              scrollY -
              32,
          );
      }, id);
      await page.waitForTimeout(200);
    }
    const roundTrip = await read();
    for (let i = 0; i < 20; i++)
      await page.evaluate(() => dispatchEvent(new Event("scroll")));
    await page.waitForTimeout(100);
    const redundant = await read();
    results.push({
      device: mobile ? "mobile" : "desktop",
      startup,
      roundTrip,
      redundant,
    });
    await context.close();
  }
} finally {
  await browser.close();
}
await writeFile(
  `${directory}/${label}-engine.json`,
  JSON.stringify(
    {
      method:
        "Instrumented native WebGL submission calls, not GPU completion timers; sequential desktop/Pixel 7 Chromium. Worker hook must capture first uploads; startup createBuffer count records coverage.",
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
      startup: r.startup.gpu,
      roundTrip: r.roundTrip.gpu,
      mainMessages: r.redundant.main.messages,
    })),
    null,
    2,
  ),
);
