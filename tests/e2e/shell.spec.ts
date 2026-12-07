import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("navigation, native anchors and responsive layout", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "SakshamMalik.",
  );
  for (const label of ["About", "Skills", "Work", "Experience", "Contact"]) {
    await page
      .getByRole("navigation", { name: "Main navigation" })
      .getByRole("link", { name: label, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`#${label.toLowerCase()}$`));
    await expect(page.locator(`#${label.toLowerCase()}`)).toBeInViewport();
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await expect(page.getByRole("button", { name: "Resume" })).toBeDisabled();
  expect(errors).toEqual([]);
});

test("keyboard access and automated accessibility", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test("content survives disabled JavaScript and reduced motion", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    reducedMotion: "reduce",
  });
  const page = await context.newPage();
  await page.goto(baseURL!);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.getByRole("link", { name: "View my work" }).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(
    page.getByRole("link", { name: "GitHub", exact: false }).last(),
  ).toBeVisible();
  await context.close();
});

test("private source assets are not served and headers are applied", async ({
  request,
}) => {
  for (const path of [
    "/assets/portrait.jpg",
    "/assets/resume.pdf",
    "/documents/resume.pdf",
  ]) {
    expect((await request.get(path)).status()).toBe(404);
  }
  const response = await request.get("/");
  expect(response.headers()["x-content-type-options"]).toBe("nosniff");
  expect(response.headers()["x-frame-options"]).toBe("DENY");
  expect(response.headers()["x-powered-by"]).toBeUndefined();
});
