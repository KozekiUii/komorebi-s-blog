import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface EdgeOneConfig {
  nodeVersion: string;
}

describe("EdgeOne deployment configuration", () => {
  it("uses a preinstalled Node version supported by Astro 7", () => {
    const raw = readFileSync(new URL("../../edgeone.json", import.meta.url), "utf8");
    const config = JSON.parse(raw) as EdgeOneConfig;

    expect(config.nodeVersion).toBe("22.17.1");
  });
});
