import path from "node:path";
import { importNotesConfig } from "../../../import-notes.config";
import type { ImportCategory, ImportConfig } from "./types";

interface RawImportConfig {
  sources: readonly { directory: string; category: ImportCategory }[];
  excludedRelativePaths: readonly string[];
  excludedNames: readonly string[];
  minimumBytes: number;
}

export function createImportConfig(
  vaultRoot: string,
  raw: RawImportConfig = importNotesConfig,
): ImportConfig {
  const root = path.resolve(vaultRoot);
  const sources = raw.sources.map((source) => ({
    ...source,
    absolutePath: resolveBelowRoot(source.directory, root),
  }));
  return {
    vaultRoot: root,
    sources,
    excludedRelativePaths: new Set(raw.excludedRelativePaths.map(normalizeRelativePath)),
    excludedNames: new Set(raw.excludedNames),
    minimumBytes: raw.minimumBytes,
  };
}

export function isPublishableNote(
  relativePath: string,
  sizeBytes: number,
  config: ImportConfig,
): boolean {
  const normalized = normalizeRelativePath(relativePath);
  resolveSourcePath(normalized, config);
  if (!normalized.toLowerCase().endsWith(".md") || sizeBytes < config.minimumBytes) {
    return false;
  }
  if (config.excludedRelativePaths.has(normalized)) return false;
  if (config.excludedNames.has(path.posix.basename(normalized))) return false;
  return config.sources.some(({ directory }) =>
    normalized === directory || normalized.startsWith(`${directory}/`),
  );
}

export function resolveSourcePath(relativePath: string, config: ImportConfig): string {
  if (path.isAbsolute(relativePath) || /^[a-zA-Z]:[\\/]/.test(relativePath)) {
    throw new Error(`Absolute source path is not allowed: ${relativePath}`);
  }
  return resolveBelowRoot(normalizeRelativePath(relativePath), config.vaultRoot);
}

export function normalizeRelativePath(value: string): string {
  return value.replaceAll("\\", "/").replace(/^\.\//, "");
}

function resolveBelowRoot(relativePath: string, root: string): string {
  const resolved = path.resolve(root, relativePath);
  const relation = path.relative(root, resolved);
  if (!relation || (!relation.startsWith("..") && !path.isAbsolute(relation))) {
    return resolved;
  }
  throw new Error(`Source path escaped the Vault: ${relativePath}`);
}
