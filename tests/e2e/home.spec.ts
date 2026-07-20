import { expect, test } from "@playwright/test";

test("homepage exposes the approved information architecture", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator(".content-panel").getByRole("heading", { name: "最近更新" })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "主导航" });
  await expect(navigation).toContainText("Linux");
  await expect(navigation).toContainText("嵌入式");
  await expect(navigation).toContainText("AI");
  await expect(page.locator("html")).toHaveCSS(
    "--background-position-desktop",
    "center 44%",
  );
});

test("homepage does not overflow on a mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect(dimensions.content).toBeLessThanOrEqual(dimensions.viewport);
});
