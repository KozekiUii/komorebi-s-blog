import { describe, expect, it } from "vitest";
import { resolveAttachmentTarget } from "../../src/lib/markdown/attachments";

describe("Obsidian attachment targets", () => {
  it("creates a public URL for a nested attachment", () => {
    expect(resolveAttachmentTarget("linux/启动流程.png")).toEqual({
      relativePath: "linux/启动流程.png",
      publicUrl: "/attachments/linux/%E5%90%AF%E5%8A%A8%E6%B5%81%E7%A8%8B.png",
    });
  });

  it.each(["../secret.txt", "/root/file.png", "C:\\secret.png", ""]) (
    "rejects unsafe target %s",
    (target) => {
      expect(() => resolveAttachmentTarget(target)).toThrow();
    },
  );
});
