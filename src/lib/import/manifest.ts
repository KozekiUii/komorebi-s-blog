import { z } from "zod";
import type { ImportManifest } from "./types";

const manifestEntrySchema = z.object({
  sourcePath: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  published: z.iso.datetime(),
  title: z.string().min(1),
});

const manifestSchema = z.object({
  version: z.literal(1),
  entries: z.array(manifestEntrySchema),
});

export function parseManifest(source: string): ImportManifest {
  return manifestSchema.parse(JSON.parse(source));
}

export function serializeManifest(manifest: ImportManifest): string {
  const stable: ImportManifest = {
    version: 1,
    entries: [...manifest.entries].sort((left, right) =>
      left.sourcePath.localeCompare(right.sourcePath, "zh-CN")),
  };
  return `${JSON.stringify(stable, null, 2)}\n`;
}
