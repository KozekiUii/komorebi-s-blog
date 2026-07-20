import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { resolveAttachmentTarget } from "./attachments";

export interface WikiArticle {
  title: string;
  slug: string;
  draft: boolean;
}

export type WikiIndex = Map<string, WikiArticle[]>;

export type WikiResolution =
  | { kind: "link"; label: string; href: string }
  | { kind: "draft" | "error"; label: string; message: string };

export function createWikiIndex(articles: WikiArticle[]): WikiIndex {
  const index: WikiIndex = new Map();
  for (const article of articles) {
    const matches = index.get(article.title) ?? [];
    matches.push(article);
    index.set(article.title, matches);
  }
  return index;
}

export function loadWikiIndex(postsDirectory: string): WikiIndex {
  const entries = readdirSync(postsDirectory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.mdx?$/.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name));
  const articles = entries.map((file) => {
    const { data } = matter(readFileSync(file, "utf8"));
    return {
      title: String(data.title ?? ""),
      slug: String(data.slug ?? ""),
      draft: Boolean(data.draft),
    };
  });
  return createWikiIndex(articles);
}

export function resolveWikiReference(
  reference: string,
  index: WikiIndex,
): WikiResolution {
  const [rawTarget, rawAlias] = reference.split("|", 2);
  const target = rawTarget.trim();
  const label = rawAlias?.trim() || target;
  const matches = index.get(target) ?? [];

  if (matches.length === 0) {
    return { kind: "error", label, message: `Missing wiki link: ${target}` };
  }
  if (matches.length > 1) {
    return { kind: "error", label, message: `Ambiguous wiki link: ${target}` };
  }
  if (matches[0].draft) {
    return { kind: "draft", label, message: `Wiki link points to draft: ${target}` };
  }
  return { kind: "link", label, href: `/posts/${matches[0].slug}/` };
}

interface MarkdownNode {
  type: string;
  value?: string;
  url?: string;
  alt?: string;
  children?: MarkdownNode[];
}

interface VFileLike {
  message: (reason: string) => void;
}

export function remarkObsidian(index: WikiIndex) {
  return function transformer(tree: MarkdownNode, file: VFileLike): void {
    transformChildren(tree, index, file);
  };
}

function transformChildren(
  node: MarkdownNode,
  index: WikiIndex,
  file: VFileLike,
): void {
  if (!node.children || node.type === "code" || node.type === "inlineCode") return;

  node.children = node.children.flatMap((child) => {
    if (child.type !== "text" || !child.value?.includes("[[")) {
      transformChildren(child, index, file);
      return child;
    }
    return transformText(child.value, index, file);
  });
}

function transformText(
  value: string,
  index: WikiIndex,
  file: VFileLike,
): MarkdownNode[] {
  const nodes: MarkdownNode[] = [];
  const pattern = /(!)?\[\[([^\]]+)\]\]/g;
  let cursor = 0;

  for (const match of value.matchAll(pattern)) {
    const offset = match.index ?? 0;
    if (offset > cursor) nodes.push({ type: "text", value: value.slice(cursor, offset) });
    nodes.push(match[1] ? imageNode(match[2]) : wikiNode(match[2], index, file));
    cursor = offset + match[0].length;
  }
  if (cursor < value.length) nodes.push({ type: "text", value: value.slice(cursor) });
  return nodes;
}

function imageNode(reference: string): MarkdownNode {
  const [target, alt] = reference.split("|", 2);
  const attachment = resolveAttachmentTarget(target);
  return { type: "image", url: attachment.publicUrl, alt: alt?.trim() || target };
}

function wikiNode(
  reference: string,
  index: WikiIndex,
  file: VFileLike,
): MarkdownNode {
  const resolution = resolveWikiReference(reference, index);
  if (resolution.kind !== "link") {
    file.message(resolution.message);
    return { type: "text", value: resolution.label };
  }
  return {
    type: "link",
    url: resolution.href,
    children: [{ type: "text", value: resolution.label }],
  };
}
