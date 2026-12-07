import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const fresh = process.argv.includes("--fresh-browser");
const sharedBrowser = fresh ? undefined : await chromium.launch();
const rounds = [];
try {
  for (const label of ["baseline", "optimized", "baseline", "optimized"]) {
    const origin =
      label === "baseline" ? "http://127.0.0.1:3001" : "http://127.0.0.1:3000";
    const browser = sharedBrowser || (await chromium.launch());
    const context = await browser.newContext({
      viewport: { width: 1440, height: 1000 },
    });
    try {
      const page = await context.newPage();
      await page.goto(origin, { waitUntil: "networkidle" });
      const portrait = page.getByTestId("particle-portrait");
      await portrait.scrollIntoViewIfNeeded();
      await expect(portrait).toHaveAttribute("data-assembly", "complete", {
        timeout: 20000,
      });
      const samples = await portrait.evaluate(
        (element) =>
          new Promise((resolve) => {
            const samples = [];
            const record = (event) => samples.push(event.detail);
            element.addEventListener("portrait:metrics", record);
            setTimeout(() => {
              element.removeEventListener("portrait:metrics", record);
              resolve(samples);
            }, 5500);
          }),
      );
      rounds.push({ label, origin, samples });
    } finally {
      await context.close();
      if (fresh) await browser.close();
    }
  }
} finally {
  await sharedBrowser?.close();
}
await mkdir("docs/evidence/phase21", { recursive: true });
await writeFile(
  fresh
    ? "docs/evidence/phase21/cadence-ab-fresh.json"
    : "docs/evidence/phase21/cadence-ab.json",
  JSON.stringify(
    {
      measuredAt: new Date().toISOString(),
      method: `Sequential A/B/A/B; ${fresh ? "fresh Chromium process per round" : "one Chromium process"}; same 1440x1000 viewport; 5.5s after assembly; no concurrent renderers. Baseline is git archive 898cb1a.`,
      rounds,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  JSON.stringify(
    rounds.map((r) => ({
      label: r.label,
      counts: [...new Set(r.samples.map((s) => s.count))],
      fps: r.samples.map((s) => Number(s.fps.toFixed(1))),
    })),
    null,
    2,
  ),
);
