import { describe, expect, it } from "vitest";
import {
  createWikiIndex,
  resolveWikiReference,
} from "../../src/lib/markdown/wiki-links";

const index = createWikiIndex([
  { title: "设备树入门", slug: "device-tree-basics", draft: false },
  { title: "草稿文章", slug: "draft-note", draft: true },
]);

describe("Obsidian wiki links", () => {
  it("resolves a published article", () => {
    expect(resolveWikiReference("设备树入门", index)).toEqual({
      kind: "link",
      label: "设备树入门",
      href: "/posts/device-tree-basics/",
    });
  });

  it("uses an alias as the visible label", () => {
    expect(resolveWikiReference("设备树入门|DTS", index)).toMatchObject({
      kind: "link",
      label: "DTS",
    });
  });

  it("renders draft targets as plain text with a warning", () => {
    expect(resolveWikiReference("草稿文章", index)).toEqual({
      kind: "draft",
      label: "草稿文章",
      message: "Wiki link points to draft: 草稿文章",
    });
  });

  it("reports missing and ambiguous targets", () => {
    expect(resolveWikiReference("不存在", index).kind).toBe("error");
    const ambiguous = createWikiIndex([
      { title: "同名", slug: "first", draft: false },
      { title: "同名", slug: "second", draft: false },
    ]);
    expect(resolveWikiReference("同名", ambiguous)).toMatchObject({
      kind: "error",
      message: "Ambiguous wiki link: 同名",
    });
  });
});
