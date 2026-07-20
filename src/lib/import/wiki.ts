import path from "node:path";
import type { ImportDiagnostic } from "./types";

export interface ImportWikiTarget {
  title: string;
  slug: string;
}

export type ImportWikiIndex = Map<string, ImportWikiTarget[]>;

export interface WikiRewriteResult {
  markdown: string;
  diagnostics: ImportDiagnostic[];
}

export function createImportWikiIndex(targets: ImportWikiTarget[]): ImportWikiIndex {
  const index: ImportWikiIndex = new Map();
  for (const target of targets) {
    const matches = index.get(target.title) ?? [];
    matches.push(target);
    index.set(target.title, matches);
  }
  return index;
}

export function rewriteWikiLinks(
  markdown: string,
  index: ImportWikiIndex,
  sourcePath: string,
): WikiRewriteResult {
  const diagnostics: ImportDiagnostic[] = [];
  let inFence = false;
  const lines = markdown.split(/(\r?\n)/u);
  const rewritten = lines.map((line) => {
    if (inFence && /^##\s+关联笔记\s*$/u.test(line)) {
      inFence = false;
      return `\`\`\`\n\n${line}`;
    }
    const fence = line.match(/^(\s*)```(\S*)/u);
    if (fence && inFence && fence[2]) {
      return `${fence[1]}\`\`\`\n${line}`;
    }
    if (fence) {
      inFence = !inFence;
      return line;
    }
    if (inFence || /^\r?\n$/u.test(line)) return line;
    return rewriteOutsideInlineCode(line, index, sourcePath, diagnostics);
  });
  return { markdown: rewritten.join(""), diagnostics };
}

function rewriteOutsideInlineCode(
  line: string,
  index: ImportWikiIndex,
  sourcePath: string,
  diagnostics: ImportDiagnostic[],
): string {
  return line
    .split(/(`[^`]*`)/gu)
    .map((part) => part.startsWith("`")
      ? part
      : rewriteText(part, index, sourcePath, diagnostics))
    .join("");
}

function rewriteText(
  text: string,
  index: ImportWikiIndex,
  sourcePath: string,
  diagnostics: ImportDiagnostic[],
): string {
  return text.replace(/(^|[^!])\[\[([^\]]+)\]\](?!\()/gu, (_match, prefix: string, reference: string) => {
    const [rawTarget, rawAlias] = reference.split("|", 2);
    const [rawTitle, heading] = rawTarget.split("#", 2);
    const title = rawTitle.trim();
    const label = rawAlias?.trim() || path.posix.basename(title.replaceAll("\\", "/"));
    const matches = index.get(title) ?? [];
    if (matches.length === 1) {
      const fragment = heading?.trim() ? `#${encodeURIComponent(heading.trim())}` : "";
      return `${prefix}[${label}](/posts/${matches[0].slug}/${fragment})`;
    }
    diagnostics.push({
      code: matches.length > 1 ? "ambiguous-wiki-target" : "unpublished-wiki-target",
      sourcePath,
      reference: label,
      message: matches.length > 1
        ? "Multiple public notes match this Wiki title."
        : "Wiki target is not part of the public import.",
    });
    return `${prefix}${label}`;
  });
}
