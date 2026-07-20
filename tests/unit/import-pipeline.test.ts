import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runImport } from "../../src/lib/import/pipeline";

const temporaryRoots: string[] = [];

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

function fixtureRoot(): string {
  const root = mkdtempSync(path.join(tmpdir(), "blog-import-pipeline-"));
  temporaryRoots.push(root);
  const linux = path.join(root, "Linux");
  mkdirSync(path.join(linux, "assets"), { recursive: true });
  writeFileSync(path.join(linux, "assets", "diagram.png"), "diagram");
  writeFileSync(
    path.join(linux, "内存.md"),
    "# 内存管理\n\n页表用于映射地址。\n\n![[diagram.png]]",
  );
  return root;
}

describe("atomic technical note import", () => {
  it("generates articles, assets, manifest, and reports", async () => {
    const root = fixtureRoot();

    const result = await runImport({ root });

    expect(result.articleCount).toBe(1);
    expect(existsSync(path.join(root, "posts", "imported", "linux"))).toBe(true);
    expect(existsSync(path.join(root, "public", "attachments", "imported"))).toBe(true);
    expect(existsSync(path.join(root, "reports", "import-manifest.json"))).toBe(true);
    expect(readFileSync(path.join(root, "reports", "import-report.md"), "utf8"))
      .toContain("生成文章：1");
  });

  it("keeps previous output when generation fails before publish", async () => {
    const root = fixtureRoot();
    const existing = path.join(root, "posts", "imported", "linux", "existing.md");
    mkdirSync(path.dirname(existing), { recursive: true });
    writeFileSync(existing, "previous");

    await expect(runImport({ root, failAfterRender: true })).rejects.toThrow(/forced/i);

    expect(readFileSync(existing, "utf8")).toBe("previous");
  });

  it("detects drift in check mode without changing output", async () => {
    const root = fixtureRoot();
    await runImport({ root });
    await expect(runImport({ root, checkOnly: true })).resolves.toMatchObject({ articleCount: 1 });
    writeFileSync(path.join(root, "Linux", "内存.md"), "# 已修改\n\n新的正文内容。");

    await expect(runImport({ root, checkOnly: true })).rejects.toThrow(/out of date/i);
  });
});
