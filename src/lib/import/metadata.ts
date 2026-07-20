import { createHash } from "node:crypto";
import path from "node:path";
import matter from "gray-matter";
import { pinyin } from "pinyin-pro";
import type {
  ImportCandidate,
  ImportCategory,
  ImportedMetadata,
  ImportManifestEntry,
  Provenance,
} from "./types";

const DESCRIPTION_LIMIT = 160;
const SOURCE_LABEL = /(?:来源|原文|转载)[^\n]*/gu;
const HTTPS_URL = /https:\/\/[^\s<>()"']+/gu;

export function extractMetadata(
  candidate: ImportCandidate,
  existing?: ImportManifestEntry,
): ImportedMetadata {
  const document = matter(candidate.content);
  const title = extractTitle(document.data.title, document.content, candidate.relativePath);
  const published = existing
    ? new Date(existing.published)
    : extractPublished(document.data.published, candidate.modifiedAt);
  const tags = extractTags(document.data.tags, candidate.category);
  const updated = existing && candidate.modifiedAt.getTime() !== published.getTime()
    ? candidate.modifiedAt
    : undefined;

  return {
    title,
    description: extractDescription(document.data.description, document.content),
    slug: existing?.slug ?? createInitialSlug(candidate.category, title, candidate.relativePath),
    published,
    updated,
    category: candidate.category,
    tags,
    provenance: extractProvenance(document.content),
  };
}

export function createInitialSlug(
  category: ImportCategory,
  title: string,
  relativePath: string,
): string {
  const words = pinyin(title, { toneType: "none", type: "array", nonZh: "consecutive" });
  const readable = words
    .join("-")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 72)
    .replace(/-$/g, "") || "note";
  const normalizedPath = relativePath.replaceAll("\\", "/").normalize("NFC").toLowerCase();
  const hash = createHash("sha256").update(normalizedPath).digest("hex").slice(0, 8);
  return `${category}-${readable}-${hash}`;
}

export function extractProvenance(content: string): Provenance {
  const urls = [...content.matchAll(SOURCE_LABEL)]
    .flatMap(([line]) => [...line.matchAll(HTTPS_URL)].map(([url]) => trimUrl(url)))
    .filter((url, index, all) => all.indexOf(url) === index)
    .sort();
  return urls.length > 0
    ? { kind: "repost", urls }
    : { kind: "unconfirmed-repost", urls: [] };
}

function extractTitle(rawTitle: unknown, content: string, relativePath: string): string {
  if (typeof rawTitle === "string" && rawTitle.trim()) return rawTitle.trim();
  const heading = content.match(/^#\s+(.+)$/mu)?.[1]?.trim();
  if (heading) return heading.replace(/\s+#+$/, "").trim();
  return path.posix.basename(relativePath.replaceAll("\\", "/"), path.extname(relativePath));
}

function extractDescription(raw: unknown, content: string): string {
  if (typeof raw === "string" && raw.trim()) return raw.trim().slice(0, DESCRIPTION_LIMIT);
  const paragraph = content
    .split(/\r?\n\s*\r?\n/u)
    .map(cleanParagraph)
    .find((value) => value.length > 0);
  return (paragraph || "技术学习笔记").slice(0, DESCRIPTION_LIMIT);
}

function cleanParagraph(value: string): string {
  const trimmed = value.trim();
  if (/^(?:#|```|>|!\[|来源[:：]|原文[:：]|转载[:：])/u.test(trimmed)) return "";
  return trimmed
    .replace(/!\[([^\]]*)\]\([^)]*\)/gu, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/gu, "$1")
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/gu, "$2$1")
    .replace(/[*_`~]/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
}

function extractPublished(raw: unknown, fallback: Date): Date {
  const value = raw instanceof Date ? raw : new Date(String(raw ?? ""));
  return Number.isNaN(value.getTime()) ? fallback : value;
}

function extractTags(raw: unknown, category: ImportCategory): string[] {
  const values = Array.isArray(raw) ? raw : typeof raw === "string" ? [raw] : [];
  return [...new Set([...values.map(String), category].map((tag) => tag.trim().toLowerCase()))]
    .filter(Boolean)
    .sort();
}

function trimUrl(value: string): string {
  return value.replace(/[，。；、,.!?;:]+$/u, "");
}
