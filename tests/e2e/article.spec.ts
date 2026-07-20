import { expect, test } from "@playwright/test";

test("article page renders technical reading features", async ({ page }) => {
  await page.goto("/posts/local-model-notes/");

  await expect(page.getByRole("heading", { name: "本地模型部署备忘" })).toBeVisible();
  await expect(page.locator(".katex")).toBeVisible();
  await expect(page.getByRole("navigation", { name: "文章目录" })).toBeVisible();
  await expect(page.locator("[data-reading-progress]")).toHaveCount(1);
});

test("code blocks expose an accessible copy action", async ({ page }) => {
  await page.goto("/posts/device-tree-basics/");

  const button = page.locator(".code-copy").first();
  await expect(button).toBeVisible();
  await button.click();
  await expect(button).toHaveText("已复制");
});

test("Mermaid diagrams render as accessible SVG content", async ({ page }) => {
  await page.goto("/posts/welcome/");

  const diagram = page.locator(".mermaid-diagram svg");
  await expect(diagram).toBeVisible();
  await expect(diagram).toContainText("Obsidian 写作");
});
