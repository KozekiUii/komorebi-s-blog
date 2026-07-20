import { describe, expect, it } from "vitest";
import packageJson from "../../package.json";

describe("project quality scripts", () => {
  it("defines the development and verification commands", () => {
    expect(Object.keys(packageJson.scripts)).toEqual(
      expect.arrayContaining([
        "dev",
        "test",
        "check",
        "check:content",
        "build",
        "preview",
        "test:e2e",
        "verify",
      ]),
    );
  });
});
