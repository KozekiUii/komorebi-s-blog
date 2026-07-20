import { describe, expect, it } from "vitest";
import { extractMetadata, extractProvenance } from "../../src/lib/import/metadata";
import type { ImportCandidate, ImportManifestEntry } from "../../src/lib/import/types";

function candidate(content: string): ImportCandidate {
  return {
    relativePath: "Linux/内存管理.md",
    absolutePath: "E:/Study/Obsidian Vault/Linux/内存管理.md",
    content,
    modifiedAt: new Date("2026-07-01T00:00:00Z"),
    category: "linux",
  };
}

describe("imported note metadata", () => {
  it("uses frontmatter, produces a stable ASCII slug, and defaults to repost", () => {
    const metadata = extractMetadata(
      candidate("---\ntitle: Linux 内存管理\ntags: [kernel, memory]\n---\n\n页表用于映射虚拟地址。"),
    );

    expect(metadata.title).toBe("Linux 内存管理");
    expect(metadata.description).toBe("页表用于映射虚拟地址。");
    expect(metadata.slug).toMatch(/^linux-linux-nei-cun-guan-li-[a-f0-9]{8}$/);
    expect(metadata.tags).toEqual(["kernel", "linux", "memory"]);
    expect(metadata.provenance).toEqual({ kind: "unconfirmed-repost", urls: [] });
  });

  it("extracts only explicit source links", () => {
    const content = [
      "参考图片：https://images.example.com/a.png",
      "原文：https://example.com/linux-memory",
      "来源: https://example.org/source",
    ].join("\n");

    expect(extractProvenance(content)).toEqual({
      kind: "repost",
      urls: ["https://example.com/linux-memory", "https://example.org/source"],
    });
  });

  it("reuses the existing slug and publication date", () => {
    const existing: ImportManifestEntry = {
      sourcePath: "Linux/内存管理.md",
      slug: "linux-stable-url-a1b2c3d4",
      published: "2025-01-02T00:00:00.000Z",
      title: "旧标题",
    };

    const metadata = extractMetadata(candidate("# 新标题\n\n正文"), existing);

    expect(metadata.slug).toBe(existing.slug);
    expect(metadata.published.toISOString()).toBe(existing.published);
    expect(metadata.updated?.toISOString()).toBe("2026-07-01T00:00:00.000Z");
  });
});
