import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

interface ReportArticle {
  slug: string;
  localAssets: number;
  diagnostics: { code: string }[];
}

interface ImportReport {
  articles: ReportArticle[];
}

const report = JSON.parse(
  readFileSync(new URL("../../reports/import-report.json", import.meta.url), "utf8"),
) as ImportReport;
const localAssetArticle = report.articles.find(({ localAssets }) => localAssets > 0);
const missingAssetArticle = report.articles.find(({ diagnostics }) =>
  diagnostics.some(({ code }) => code === "missing-image"));

test("imported notes expose attribution and working local assets", async ({ page }) => {
  expect(localAssetArticle).toBeDefined();
  await page.goto(`/posts/${localAssetArticle!.slug}/`);

  await expect(page.getByText(/转载整理/).first()).toBeVisible();
  const image = page.locator('img[src^="/attachments/imported/"]').first();
  await expect(image).toBeVisible();
  expect(
    await image.evaluate((node) => (node as HTMLImageElement).naturalWidth),
  ).toBeGreaterThan(0);
});

test("missing source images degrade to a visible note", async ({ page }) => {
  expect(missingAssetArticle).toBeDefined();
  await page.goto(`/posts/${missingAssetArticle!.slug}/`);

  await expect(page.getByText(/原笔记图片缺失/).first()).toBeVisible();
});

test("search indexes imported technical notes", async ({ page }) => {
  await page.goto("/search/");
  await page.getByRole("searchbox", { name: "搜索文章" }).fill("mmap");

  await expect(page.locator("#search-results a").first()).toBeVisible();
});
