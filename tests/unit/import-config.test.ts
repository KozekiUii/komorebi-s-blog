import { describe, expect, it } from "vitest";
import {
  createImportConfig,
  isPublishableNote,
  resolveSourcePath,
} from "../../src/lib/import/config";

describe("technical note import boundary", () => {
  const config = createImportConfig("E:/Study/Obsidian Vault");

  it("maps only approved roots to public categories", () => {
    expect(config.sources.map(({ directory, category }) => [directory, category])).toEqual([
      ["Linux", "linux"],
      ["嵌入式", "embedded"],
      ["C++", "embedded"],
      ["CyberRT", "embedded"],
      ["rk3588vedio推流", "embedded"],
      ["深度学习", "ai"],
    ]);
  });

  it("rejects excluded, empty, and unsupported notes", () => {
    expect(isPublishableNote("rk3588vedio推流/PLAN.md", 100, config)).toBe(false);
    expect(isPublishableNote("rk3588vedio推流/阶段4-优化Web与简历包装.md", 100, config)).toBe(false);
    expect(isPublishableNote("嵌入式/常用知识/未命名.md", 100, config)).toBe(false);
    expect(isPublishableNote("Linux/空白.md", 10, config)).toBe(false);
    expect(isPublishableNote("求职/简历.md", 100, config)).toBe(false);
  });

  it("rejects paths that escape the Vault", () => {
    expect(() => resolveSourcePath("../求职/简历.md", config)).toThrow(/escaped/i);
    expect(() => resolveSourcePath("C:/Windows/system.ini", config)).toThrow(/absolute/i);
  });
});
