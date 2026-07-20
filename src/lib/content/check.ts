import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { articleFrontmatterSchema } from "./types";
import { resolveAttachmentTarget } from "../markdown/attachments";
import { createWikiIndex, resolveWikiReference } from "../markdown/wiki-links";

export interface ContentDiagnostic {
  level: "warning" | "error";
  file: string;
  message: string;
}

function markdownFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.mdx?$/.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name));
}

export function checkContent(root: string): ContentDiagnostic[] {
  const postsDirectory = path.join(root, "posts");
  const attachmentsDirectory = path.join(root, "attachments");
  const diagnostics: ContentDiagnostic[] = [];
  const parsed = markdownFiles(postsDirectory).map((file) => {
    const source = readFileSync(file, "utf8");
    const document = matter(source);
    const result = articleFrontmatterSchema.safeParse(document.data);
    if (!result.success) {
      diagnostics.push({ level: "error", file, message: result.error.message });
      return { file, content: document.content, data: null };
    }
    return { file, content: document.content, data: result.data };
  });

  const articles = parsed.flatMap((post) => (post.data ? [post.data] : []));
  const index = createWikiIndex(articles);
  const slugs = new Set<string>();
  for (const post of parsed) {
    if (!post.data) continue;
    if (slugs.has(post.data.slug)) {
      diagnostics.push({ level: "error", file: post.file, message: `Duplicate article slug: ${post.data.slug}` });
    }
    slugs.add(post.data.slug);
    inspectReferences(post.file, post.content, index, attachmentsDirectory, diagnostics);
  }
  return diagnostics;
}

function inspectReferences(
  file: string,
  content: string,
  index: ReturnType<typeof createWikiIndex>,
  attachmentsDirectory: string,
  diagnostics: ContentDiagnostic[],
): void {
  for (const match of content.matchAll(/(!)?\[\[([^\]]+)\]\](?!\()/g)) {
    if (match[1]) {
      inspectAttachment(file, match[2], attachmentsDirectory, diagnostics);
      continue;
    }
    const resolved = resolveWikiReference(match[2], index);
    if (resolved.kind !== "link") {
      diagnostics.push({
        level: resolved.kind === "draft" ? "warning" : "error",
        file,
        message: resolved.message,
      });
    }
  }
}

function inspectAttachment(
  file: string,
  reference: string,
  attachmentsDirectory: string,
  diagnostics: ContentDiagnostic[],
): void {
  try {
    const [target] = reference.split("|", 1);
    const resolved = resolveAttachmentTarget(target);
    if (!existsSync(path.join(attachmentsDirectory, resolved.relativePath))) {
      diagnostics.push({ level: "error", file, message: `Missing attachment: ${resolved.relativePath}` });
    }
  } catch (error) {
    diagnostics.push({ level: "error", file, message: (error as Error).message });
  }
}
