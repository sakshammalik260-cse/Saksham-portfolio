import { chromium, devices } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
const label = process.argv[2] || "profile";
const directory = process.env.PROFILE_DIR || "tmp/phase21";
await mkdir(directory, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
  ...devices["Pixel 7"],
  viewport: { width: 390, height: 844 },
});
const page = await context.newPage();
await page.addInitScript(() => {
  globalThis.__portraitLongTasks = [];
  new PerformanceObserver((list) =>
    globalThis.__portraitLongTasks.push(
      ...list
        .getEntries()
        .map((e) => ({ start: e.startTime, duration: e.duration })),
    ),
  ).observe({ type: "longtask", buffered: true });
});
const cdp = await context.newCDPSession(page);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
await cdp.send("Profiler.enable");
await cdp.send("Profiler.setSamplingInterval", { interval: 1000 });
await cdp.send("Profiler.start");
await cdp.send("Tracing.start", {
  categories:
    "devtools.timeline,v8.execute,blink.user_timing,disabled-by-default-devtools.timeline",
  transferMode: "ReturnAsStream",
});
await page.goto("http://127.0.0.1:3000", { waitUntil: "networkidle" });
await page.getByTestId("particle-portrait").scrollIntoViewIfNeeded();
await page.waitForTimeout(6500);
const { profile } = await cdp.send("Profiler.stop");
const traceReady = new Promise((resolve) =>
  cdp.once("Tracing.tracingComplete", resolve),
);
await cdp.send("Tracing.end");
const { stream } = await traceReady;
let trace = "";
for (;;) {
  const chunk = await cdp.send("IO.read", { handle: stream });
  trace += chunk.data;
  if (chunk.eof) break;
}
await cdp.send("IO.close", { handle: stream });
const snapshot = await page.evaluate(() => ({
  measures: performance
    .getEntriesByType("measure")
    .map((e) => ({ name: e.name, duration: e.duration })),
  longTasks: globalThis.__portraitLongTasks,
  resources: performance.getEntriesByType("resource").map((e) => ({
    url: e.name,
    encoded: e.encodedBodySize,
    decoded: e.decodedBodySize,
    duration: e.duration,
  })),
  status: {
    ...document.querySelector('[data-testid="particle-portrait"]').dataset,
  },
}));
const memory = await cdp.send("Runtime.getHeapUsage");
const byId = new Map(profile.nodes.map((n) => [n.id, n]));
const times = new Map();
profile.samples.forEach((id, i) =>
  times.set(id, (times.get(id) || 0) + (profile.timeDeltas[i] || 0)),
);
const top = [...times]
  .map(([id, us]) => ({ ms: us / 1000, ...byId.get(id).callFrame }))
  .sort((a, b) => b.ms - a.ms)
  .slice(0, 30);
const summary = {
  label,
  method:
    "Real 4x CDP CPU throttling; localhost; mobile emulation; software WebGL; includes 6.5s rendering",
  snapshot,
  memory,
  top,
};
await writeFile(
  directory + "/" + label + ".cpuprofile",
  JSON.stringify(profile),
);
await writeFile(directory + "/" + label + ".trace.json", trace);
await writeFile(
  directory + "/" + label + ".summary.json",
  JSON.stringify(summary, null, 2),
);
console.log(
  JSON.stringify(
    {
      measures: snapshot.measures,
      longTasks: snapshot.longTasks,
      scriptBytes: snapshot.resources
        .filter((x) => x.url.includes(".js"))
        .reduce(
          (r, e) => ({
            encoded: r.encoded + e.encoded,
            decoded: r.decoded + e.decoded,
          }),
          { encoded: 0, decoded: 0 },
        ),
      memory,
      top: top.slice(0, 15),
    },
    null,
    2,
  ),
);
await browser.close();
