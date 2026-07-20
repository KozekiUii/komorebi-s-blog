import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { buildAssetIndex, rewriteImages } from "../../src/lib/import/assets";

const temporaryRoots: string[] = [];

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function fixture() {
  const root = mkdtempSync(path.join(tmpdir(), "blog-import-assets-"));
  temporaryRoots.push(root);
  const linux = path.join(root, "Linux");
  const assets = path.join(linux, "assets");
  mkdirSync(assets, { recursive: true });
  const note = path.join(linux, "内存.md");
  writeFileSync(note, "note");
  writeFileSync(path.join(assets, "local image.png"), "image-bytes");
  writeFileSync(path.join(assets, "legacy diagram.emf"), "large-office-image");
  return { root, linux, note };
}

describe("imported note images", () => {
  it("rewrites relative and Obsidian images to one hashed public asset", () => {
    const { root, linux, note } = fixture();
    const context = {
      vaultRoot: root,
      approvedRoots: [linux],
      sourcePath: note,
      sourceRelativePath: "Linux/内存.md",
      articleSlug: "linux-nei-cun-a1b2c3d4",
      assetIndex: buildAssetIndex([linux]),
    };
    const result = rewriteImages(
      "![结构图](assets/local image.png)\n\n![[local image.png|另一张图]]",
      context,
    );

    expect(result.assets).toHaveLength(1);
    expect(result.markdown).toMatch(
      /!\[结构图\]\(\/attachments\/imported\/linux-nei-cun-a1b2c3d4\/local-image-[a-f0-9]{8}\.png\)/,
    );
    expect(result.markdown).toContain("![另一张图](/attachments/imported/");
  });

  it("keeps HTTPS images and reports unsafe or missing images visibly", () => {
    const { root, linux, note } = fixture();
    const context = {
      vaultRoot: root,
      approvedRoots: [linux],
      sourcePath: note,
      sourceRelativePath: "Linux/内存.md",
      articleSlug: "linux-nei-cun-a1b2c3d4",
      assetIndex: buildAssetIndex([linux]),
    };
    const markdown = [
      "![](https://example.com/remote.png)",
      "![](http://example.com/unsafe.png)",
      "![[missing.png]]",
      "![[../../求职/简历.png]]",
    ].join("\n\n");
    const result = rewriteImages(markdown, context);

    expect(result.markdown).toContain("https://example.com/remote.png");
    expect(result.remoteUrls).toEqual(["https://example.com/remote.png"]);
    expect(result.markdown).toContain("[原笔记图片缺失：http://example.com/unsafe.png]");
    expect(result.markdown).toContain("[原笔记图片缺失：missing.png]");
    expect(result.diagnostics.map(({ code }) => code)).toEqual([
      "unsafe-remote-image",
      "missing-image",
      "unsafe-image-path",
    ]);
  });

  it("handles a multiline Markdown image title and unique basename fallback", () => {
    const { root, linux, note } = fixture();
    const result = rewriteImages(
      '![结构图](<local image.png> "第一行\n第二行")',
      {
        vaultRoot: root,
        approvedRoots: [linux],
        sourcePath: note,
        sourceRelativePath: "Linux/内存.md",
        articleSlug: "linux-nei-cun-a1b2c3d4",
        assetIndex: buildAssetIndex([linux]),
      },
    );

    expect(result.assets).toHaveLength(1);
    expect(result.markdown).toContain("![结构图](/attachments/imported/");
    expect(result.markdown).not.toContain("第一行");
  });

  it("does not publish image formats that browsers cannot render", () => {
    const { root, linux, note } = fixture();
    const result = rewriteImages("![[legacy diagram.emf]]", {
      vaultRoot: root,
      approvedRoots: [linux],
      sourcePath: note,
      sourceRelativePath: "Linux/内存.md",
      articleSlug: "linux-nei-cun-a1b2c3d4",
      assetIndex: buildAssetIndex([linux]),
    });

    expect(result.assets).toHaveLength(0);
    expect(result.markdown).toContain("[原笔记图片缺失：legacy diagram.emf]");
    expect(result.diagnostics[0]?.code).toBe("unsupported-image-format");
  });
});
