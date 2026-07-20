import { describe, expect, it } from "vitest";
import { parseSiteConfig } from "../../src/lib/config";

const identity = {
  title: "Komoribi Notes",
  description: "Linux、嵌入式与 AI 技术笔记",
  author: "Komoribi",
};

describe("site configuration", () => {
  it("applies safe appearance defaults", () => {
    const config = parseSiteConfig(identity);

    expect(config.background.image).toBe("");
    expect(config.background.fallback).toContain("linear-gradient");
    expect(config.background.position.desktop).not.toBe(
      config.background.position.mobile,
    );
  });

  it("rejects opacity outside the supported range", () => {
    expect(() =>
      parseSiteConfig({
        ...identity,
        background: { overlayOpacity: 1.1 },
      }),
    ).toThrow();
  });

  it("accepts a complete custom background", () => {
    const config = parseSiteConfig({
      ...identity,
      background: {
        image: "/backgrounds/blog-background.png",
        position: { desktop: "center 42%", mobile: "58% center" },
        overlayOpacity: 0.48,
        panelOpacity: 0.84,
        blurPx: 18,
      },
    });

    expect(config.background.image).toBe("/backgrounds/blog-background.png");
    expect(config.background.blurPx).toBe(18);
  });
});
