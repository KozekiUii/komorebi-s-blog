import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkContent } from "../../src/lib/content/check";

const temporaryRoots: string[] = [];

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("content reference checks", () => {
  it("does not treat a Markdown footnote-style link label as an Obsidian Wiki link", () => {
    const root = mkdtempSync(path.join(tmpdir(), "blog-content-check-"));
    temporaryRoots.push(root);
    mkdirSync(path.join(root, "posts"), { recursive: true });
    writeFileSync(path.join(root, "posts", "footnote.md"), [
      "---",
      "title: Footnote",
      "description: Footnote example",
      "slug: footnote",
      "published: 2026-07-20",
      "category: linux",
      "tags: []",
      "draft: false",
      "---",
      "Reference [[2]](#ftn2).",
    ].join("\n"));

    expect(checkContent(root)).toEqual([]);
  });
});
