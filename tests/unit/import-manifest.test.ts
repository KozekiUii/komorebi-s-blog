import { describe, expect, it } from "vitest";
import { createInitialSlug } from "../../src/lib/import/metadata";

describe("import slug allocation", () => {
  it("is deterministic and changes when the source path changes", () => {
    const first = createInitialSlug("linux", "内存管理", "Linux/内存管理.md");
    const repeated = createInitialSlug("linux", "内存管理", "Linux/内存管理.md");
    const moved = createInitialSlug("linux", "内存管理", "Linux/内核/内存管理.md");

    expect(first).toBe(repeated);
    expect(moved).not.toBe(first);
  });
});
