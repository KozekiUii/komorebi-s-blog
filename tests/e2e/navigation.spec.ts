import { expect, test } from "@playwright/test";

test("category, tag and archive pages share the same content source", async ({ page }) => {
  await page.goto("/categories/linux/");
  await expect(page.getByRole("heading", { name: "Linux" })).toBeVisible();
  await expect(page.getByRole("link", { name: /欢迎来到技术笔记/ })).toBeVisible();

  await page.goto("/tags/linux/");
  await expect(page.getByRole("heading", { name: "#linux" })).toBeVisible();

  await page.goto("/archive/");
  await expect(page.getByRole("heading", { name: "文章归档" })).toBeVisible();
});

test("unknown routes provide recovery actions", async ({ page }) => {
  const response = await page.goto("/not-a-real-page/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "返回首页" })).toBeVisible();
  await expect(page.getByRole("link", { name: "搜索文章" })).toBeVisible();
});
