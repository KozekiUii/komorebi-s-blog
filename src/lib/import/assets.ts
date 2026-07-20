import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import type { ImportDiagnostic } from "./types";

const BROWSER_IMAGE_EXTENSIONS = new Set([
  ".avif",
  ".gif",
  ".jpeg",
  ".jpg",
  ".png",
  ".svg",
  ".webp",
]);

export type AssetIndex = Map<string, string[]>;

export interface AssetCopy {
  sourcePath: string;
  destinationRelativePath: string;
  publicUrl: string;
}

export interface ImageRewriteContext {
  vaultRoot: string;
  approvedRoots: string[];
  sourcePath: string;
  sourceRelativePath: string;
  articleSlug: string;
  assetIndex: AssetIndex;
}

export interface ImageRewriteResult {
  markdown: string;
  assets: AssetCopy[];
  diagnostics: ImportDiagnostic[];
  remoteUrls: string[];
}

interface RewriteState {
  assets: Map<string, AssetCopy>;
  diagnostics: ImportDiagnostic[];
  remoteUrls: Set<string>;
}

export function buildAssetIndex(approvedRoots: string[]): AssetIndex {
  const index: AssetIndex = new Map();
  for (const root of approvedRoots) {
    if (!existsSync(root)) continue;
    for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile()) continue;
      const absolutePath = path.join(entry.parentPath, entry.name);
      const matches = index.get(entry.name) ?? [];
      matches.push(absolutePath);
      index.set(entry.name, matches);
    }
  }
  return index;
}

export function rewriteImages(
  markdown: string,
  context: ImageRewriteContext,
): ImageRewriteResult {
  const state: RewriteState = {
    assets: new Map(),
    diagnostics: [],
    remoteUrls: new Set(),
  };
  const standard = markdown.replace(
    /!\[([^\]]*)\]\(([\s\S]*?)\)/gu,
    (_match, alt: string, inner: string) =>
      rewriteReference(parseMarkdownImageTarget(inner), alt, false, context, state),
  );
  const rewritten = standard.replace(
    /!\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/gu,
    (_match, target: string, alt?: string) => rewriteReference(target, alt ?? target, true, context, state),
  );
  return {
    markdown: rewritten,
    assets: [...state.assets.values()],
    diagnostics: state.diagnostics,
    remoteUrls: [...state.remoteUrls].sort(),
  };
}

function rewriteReference(
  rawTarget: string,
  rawAlt: string,
  obsidian: boolean,
  context: ImageRewriteContext,
  state: RewriteState,
): string {
  const target = decodeTarget(rawTarget);
  const alt = rawAlt.trim();
  if (target.startsWith("https://")) {
    state.remoteUrls.add(target);
    return `![${alt}](${target})`;
  }
  if (/^[a-z]+:/iu.test(target)) {
    addDiagnostic(state, context, "unsafe-remote-image", target, "Only HTTPS images are allowed.");
    return missingImage(target);
  }
  if (hasUnsafeSegment(target)) {
    addDiagnostic(state, context, "unsafe-image-path", target, "Image path escaped an approved root.");
    return missingImage(target);
  }
  const resolved = resolveLocalImage(target, obsidian, context);
  if (resolved.kind !== "resolved") {
    addDiagnostic(state, context, resolved.code, target, resolved.message);
    return missingImage(target);
  }
  if (!BROWSER_IMAGE_EXTENSIONS.has(path.extname(resolved.path).toLowerCase())) {
    addDiagnostic(
      state,
      context,
      "unsupported-image-format",
      target,
      "Image format is not supported by the browser publishing pipeline.",
    );
    return missingImage(target);
  }
  const asset = createAssetCopy(resolved.path, context.articleSlug);
  state.assets.set(asset.sourcePath, asset);
  return `![${alt}](${asset.publicUrl})`;
}

function resolveLocalImage(
  target: string,
  obsidian: boolean,
  context: ImageRewriteContext,
): { kind: "resolved"; path: string } | { kind: "error"; code: string; message: string } {
  const directCandidates = [
    path.resolve(path.dirname(context.sourcePath), target),
    path.resolve(context.vaultRoot, target),
  ];
  for (const candidate of directCandidates) {
    if (!existsSync(candidate)) continue;
    const resolved = realpathSync(candidate);
    if (isApproved(resolved, context.approvedRoots)) return { kind: "resolved", path: resolved };
    return { kind: "error", code: "unsafe-image-path", message: "Image is outside approved roots." };
  }
  const matches = context.assetIndex.get(path.basename(target)) ?? [];
  if (matches.length === 1) return { kind: "resolved", path: realpathSync(matches[0]) };
  if (matches.length > 1) {
    return {
      kind: "error",
      code: "ambiguous-image",
      message: obsidian
        ? "Multiple images match this Obsidian reference."
        : "Multiple images match this Markdown reference.",
    };
  }
  return { kind: "error", code: "missing-image", message: "Referenced image was not found." };
}

function createAssetCopy(sourcePath: string, slug: string): AssetCopy {
  const extension = path.extname(sourcePath).toLowerCase();
  const stem = path.basename(sourcePath, extension)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "asset";
  const hash = createHash("sha256").update(readFileSync(sourcePath)).digest("hex").slice(0, 8);
  const filename = `${stem}-${hash}${extension}`;
  const destinationRelativePath = path.posix.join(slug, filename);
  return {
    sourcePath,
    destinationRelativePath,
    publicUrl: `/attachments/imported/${destinationRelativePath}`,
  };
}

function isApproved(candidate: string, approvedRoots: string[]): boolean {
  return approvedRoots.some((root) => {
    const relation = path.relative(realpathSync(root), candidate);
    return !relation.startsWith("..") && !path.isAbsolute(relation);
  });
}

function decodeTarget(value: string): string {
  const trimmed = value.trim().replace(/^<|>$/g, "");
  try {
    return decodeURIComponent(trimmed);
  } catch {
    return trimmed;
  }
}

function parseMarkdownImageTarget(inner: string): string {
  const trimmed = inner.trim();
  const bracketed = trimmed.match(/^<([^>]+)>(?:\s+["'][\s\S]*["'])?$/u);
  if (bracketed) return bracketed[1];
  const titled = trimmed.match(/^(\S+)\s+(["'])[\s\S]*\2$/u);
  return titled?.[1] ?? trimmed;
}

function hasUnsafeSegment(target: string): boolean {
  return path.isAbsolute(target)
    || /^[a-zA-Z]:[\\/]/.test(target)
    || target.replaceAll("\\", "/").split("/").some((part) => part === "..");
}

function addDiagnostic(
  state: RewriteState,
  context: ImageRewriteContext,
  code: string,
  reference: string,
  message: string,
): void {
  state.diagnostics.push({ code, sourcePath: context.sourceRelativePath, reference, message });
}

function missingImage(reference: string): string {
  return `> [原笔记图片缺失：${reference}]`;
}
