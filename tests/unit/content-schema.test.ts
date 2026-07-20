import { describe, expect, it } from "vitest";
import { articleFrontmatterSchema } from "../../src/lib/content/types";

const validArticle = {
  title: "Linux 启动流程",
  description: "从 Bootloader 到 userspace",
  slug: "linux-boot-process",
  published: "2026-07-20",
  category: "linux",
  draft: false,
};

describe("article frontmatter", () => {
  it("coerces dates and normalizes tags", () => {
    const result = articleFrontmatterSchema.parse({
      ...validArticle,
      tags: [" Kernel ", "boot", "kernel"],
    });

    expect(result.published).toBeInstanceOf(Date);
    expect(result.tags).toEqual(["kernel", "boot"]);
  });

  it.each(["Linux Boot", "UPPERCASE", "path/segment", "中文"])(
    "rejects invalid slug %s",
    (slug) => {
      expect(
        articleFrontmatterSchema.safeParse({ ...validArticle, slug }).success,
      ).toBe(false);
    },
  );

  it("rejects unsupported categories", () => {
    const result = articleFrontmatterSchema.safeParse({
      ...validArticle,
      category: "frontend",
    });

    expect(result.success).toBe(false);
  });
});
