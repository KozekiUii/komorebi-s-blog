import { describe, expect, it } from "vitest";
import { createImportWikiIndex, rewriteWikiLinks } from "../../src/lib/import/wiki";

describe("imported Wiki links", () => {
  it("links a unique public target and hides a private target path", () => {
    const index = createImportWikiIndex([
      { title: "设备树入门", slug: "embedded-she-bei-shu-a1b2c3d4" },
    ]);
    const result = rewriteWikiLinks(
      "阅读 [[设备树入门|设备树]] 和 [[求职/个人简历|个人简历]]。",
      index,
      "Linux/入口.md",
    );

    expect(result.markdown).toBe(
      "阅读 [设备树](/posts/embedded-she-bei-shu-a1b2c3d4/) 和 个人简历。",
    );
    expect(result.diagnostics).toContainEqual(
      expect.objectContaining({
        code: "unpublished-wiki-target",
        reference: "个人简历",
      }),
    );
  });

  it("does not rewrite fenced or inline code and reports ambiguous titles", () => {
    const index = createImportWikiIndex([
      { title: "中断", slug: "embedded-interrupt-one-a1b2c3d4" },
      { title: "中断", slug: "embedded-interrupt-two-a1b2c3d5" },
    ]);
    const source = "`[[中断]]`\n\n```text\n[[中断]]\n```\n\n正文 [[中断]]";
    const result = rewriteWikiLinks(source, index, "嵌入式/中断.md");

    expect(result.markdown).toContain("`[[中断]]`");
    expect(result.markdown).toContain("```text\n[[中断]]\n```");
    expect(result.markdown).toContain("正文 中断");
    expect(result.diagnostics.map(({ code }) => code)).toEqual(["ambiguous-wiki-target"]);
  });

  it("repairs a new language fence opened before the previous fence closes", () => {
    const index = createImportWikiIndex([
      { title: "设备树", slug: "embedded-device-tree-a1b2c3d4" },
    ]);
    const source = "```cpp\nint value;\n```python\nprint('ok')\n```\n\n## 关联笔记\n\n[[设备树]]";
    const result = rewriteWikiLinks(source, index, "C++/示例.md");

    expect(result.markdown).toContain("int value;\n```\n```python");
    expect(result.markdown).toContain("[设备树](/posts/embedded-device-tree-a1b2c3d4/)");
  });

  it("closes a malformed fence before the standard related-notes section", () => {
    const index = createImportWikiIndex([
      { title: "设备树", slug: "embedded-device-tree-a1b2c3d4" },
    ]);
    const source = "```text\nexample\n\n## 关联笔记\n\n[[设备树]]";
    const result = rewriteWikiLinks(source, index, "Linux/示例.md");

    expect(result.markdown).toContain("example\n\n```\n\n## 关联笔记");
    expect(result.markdown).toContain("[设备树](/posts/embedded-device-tree-a1b2c3d4/)");
  });

  it("preserves bracketed Markdown footnote links", () => {
    const result = rewriteWikiLinks(
      "调用规则见 [[2]](#ftn2)。",
      createImportWikiIndex([]),
      "Linux/章节.md",
    );

    expect(result.markdown).toBe("调用规则见 [[2]](#ftn2)。");
    expect(result.diagnostics).toEqual([]);
  });
});
