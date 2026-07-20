import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { syncManualAttachments } from "../../src/lib/markdown/sync-attachments";

const temporaryRoots: string[] = [];

afterEach(() => {
  for (const root of temporaryRoots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("manual attachment synchronization", () => {
  it("preserves imported assets while replacing stale manual assets", () => {
    const root = mkdtempSync(path.join(tmpdir(), "blog-attachment-sync-"));
    temporaryRoots.push(root);
    mkdirSync(path.join(root, "attachments"), { recursive: true });
    mkdirSync(path.join(root, "public", "attachments", "imported", "article"), { recursive: true });
    writeFileSync(path.join(root, "attachments", "manual.png"), "manual");
    writeFileSync(path.join(root, "public", "attachments", "stale.png"), "stale");
    writeFileSync(
      path.join(root, "public", "attachments", "imported", "article", "kept.png"),
      "kept",
    );

    syncManualAttachments(root);

    expect(existsSync(path.join(root, "public", "attachments", "manual.png"))).toBe(true);
    expect(existsSync(path.join(root, "public", "attachments", "stale.png"))).toBe(false);
    expect(existsSync(
      path.join(root, "public", "attachments", "imported", "article", "kept.png"),
    )).toBe(true);
  });

  it("rejects a manual imported directory collision", () => {
    const root = mkdtempSync(path.join(tmpdir(), "blog-attachment-sync-"));
    temporaryRoots.push(root);
    mkdirSync(path.join(root, "attachments", "imported"), { recursive: true });

    expect(() => syncManualAttachments(root)).toThrow(/reserved/i);
  });
});
