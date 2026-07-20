import { expect, test } from "@playwright/test";

test("static search finds published notes", async ({ page }) => {
  await page.goto("/search/");
  const input = page.getByRole("searchbox", { name: "搜索文章" });
  await input.fill("设备树");

  await expect(page.locator("#search-results strong").getByText("设备树入门", { exact: true })).toBeVisible();
});
