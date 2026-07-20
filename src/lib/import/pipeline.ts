import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import matter from "gray-matter";
import { articleFrontmatterSchema } from "../content/types";
import { buildAssetIndex, rewriteImages } from "./assets";
import { createImportConfig, isPublishableNote, normalizeRelativePath } from "./config";
import { parseManifest, serializeManifest } from "./manifest";
import { extractMetadata } from "./metadata";
import { outputsMatch, publishGenerated, safeRemove } from "./publish";
import { renderImportedArticle, renderReportMarkdown, serializeReport } from "./render";
import type {
  ImportCandidate,
  ImportManifest,
  ImportManifestEntry,
  ImportReport,
  ImportedArticleReport,
} from "./types";
import { createImportWikiIndex, rewriteWikiLinks } from "./wiki";

export interface ImportRunOptions {
  root: string;
  checkOnly?: boolean;
  failAfterRender?: boolean;
}

export interface ImportRunResult {
  articleCount: number;
  diagnosticCount: number;
  checkOnly: boolean;
}

export async function runImport(options: ImportRunOptions): Promise<ImportRunResult> {
  const root = path.resolve(options.root);
  const config = createImportConfig(root);
  const runRoot = path.join(root, ".import-notes-tmp", `run-${randomUUID()}`);
  const stage = path.join(runRoot, "stage");
  mkdirStage(stage);
  try {
    const candidates = scanCandidates(config);
    const existing = loadExistingManifest(root);
    const metadata = candidates.map((candidate) =>
      extractMetadata(candidate, existing.get(candidate.relativePath)));
    assertUniqueSlugs(metadata.map(({ slug }) => slug));
    const wikiIndex = createImportWikiIndex(metadata.map(({ title, slug }) => ({ title, slug })));
    const assetIndex = buildAssetIndex(config.sources.map(({ absolutePath }) => absolutePath));
    const articleReports: ImportedArticleReport[] = [];
    const entries: ImportManifestEntry[] = [];

    for (const [index, candidate] of candidates.entries()) {
      const article = transformCandidate(candidate, metadata[index], wikiIndex, assetIndex, config);
      writeArticle(stage, article.metadata.category, article.metadata.slug, article.markdown);
      copyAssets(stage, article.assets);
      articleReports.push(article.report);
      entries.push({
        sourcePath: candidate.relativePath,
        slug: article.metadata.slug,
        published: article.metadata.published.toISOString(),
        title: article.metadata.title,
      });
    }

    writeImportState(stage, entries, articleReports, latestModifiedAt(candidates));
    validateStage(stage);
    if (options.failAfterRender) throw new Error("Forced failure after render.");
    if (options.checkOnly) {
      if (!outputsMatch(root, stage)) throw new Error("Imported note output is out of date.");
    } else {
      publishGenerated(root, stage);
    }
    return {
      articleCount: candidates.length,
      diagnosticCount: articleReports.reduce((sum, article) => sum + article.diagnostics.length, 0),
      checkOnly: Boolean(options.checkOnly),
    };
  } finally {
    safeRemove(root, runRoot);
    removeTemporaryParentIfEmpty(root);
  }
}

function scanCandidates(config: ReturnType<typeof createImportConfig>): ImportCandidate[] {
  const candidates: ImportCandidate[] = [];
  for (const source of config.sources) {
    if (!existsSync(source.absolutePath)) continue;
    for (const entry of readdirSync(source.absolutePath, { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.toLowerCase().endsWith(".md")) continue;
      const absolutePath = path.join(entry.parentPath, entry.name);
      const stats = statSync(absolutePath);
      const relativePath = normalizeRelativePath(path.relative(config.vaultRoot, absolutePath));
      if (!isPublishableNote(relativePath, stats.size, config)) continue;
      candidates.push({
        relativePath,
        absolutePath,
        content: readFileSync(absolutePath, "utf8").replace(/^\uFEFF/u, ""),
        modifiedAt: stats.mtime,
        category: source.category,
      });
    }
  }
  return candidates.sort((left, right) => left.relativePath.localeCompare(right.relativePath, "zh-CN"));
}

function transformCandidate(
  candidate: ImportCandidate,
  metadata: ReturnType<typeof extractMetadata>,
  wikiIndex: ReturnType<typeof createImportWikiIndex>,
  assetIndex: ReturnType<typeof buildAssetIndex>,
  config: ReturnType<typeof createImportConfig>,
) {
  const sourceBody = matter(candidate.content).content;
  const images = rewriteImages(sourceBody, {
    vaultRoot: config.vaultRoot,
    approvedRoots: config.sources.map(({ absolutePath }) => absolutePath),
    sourcePath: candidate.absolutePath,
    sourceRelativePath: candidate.relativePath,
    articleSlug: metadata.slug,
    assetIndex,
  });
  const wiki = rewriteWikiLinks(images.markdown, wikiIndex, candidate.relativePath);
  const diagnostics = [...images.diagnostics, ...wiki.diagnostics];
  return {
    metadata,
    markdown: renderImportedArticle(metadata, wiki.markdown),
    assets: images.assets,
    report: {
      sourcePath: candidate.relativePath,
      slug: metadata.slug,
      category: metadata.category,
      provenance: metadata.provenance,
      localAssets: images.assets.length,
      remoteUrls: images.remoteUrls,
      diagnostics,
    } satisfies ImportedArticleReport,
  };
}

function writeArticle(stage: string, category: string, slug: string, content: string): void {
  const destination = path.join(stage, "posts", "imported", category, `${slug}.md`);
  mkdirSync(path.dirname(destination), { recursive: true });
  writeFileSync(destination, content);
}

function copyAssets(stage: string, assets: ReturnType<typeof rewriteImages>["assets"]): void {
  for (const asset of assets) {
    const destination = path.join(
      stage,
      "public",
      "attachments",
      "imported",
      asset.destinationRelativePath,
    );
    mkdirSync(path.dirname(destination), { recursive: true });
    if (!existsSync(destination)) copyFileSync(asset.sourcePath, destination);
  }
}

function writeImportState(
  stage: string,
  entries: ImportManifestEntry[],
  articles: ImportedArticleReport[],
  generatedAt: string,
): void {
  const manifest: ImportManifest = { version: 1, entries };
  const report: ImportReport = { version: 1, generatedAt, articles };
  const reports = path.join(stage, "reports");
  writeFileSync(path.join(reports, "import-manifest.json"), serializeManifest(manifest));
  writeFileSync(path.join(reports, "import-report.json"), serializeReport(report));
  writeFileSync(path.join(reports, "import-report.md"), renderReportMarkdown(report));
}

function loadExistingManifest(root: string): Map<string, ImportManifestEntry> {
  const file = path.join(root, "reports", "import-manifest.json");
  if (!existsSync(file)) return new Map();
  return new Map(parseManifest(readFileSync(file, "utf8")).entries.map((entry) => [entry.sourcePath, entry]));
}

function validateStage(stage: string): void {
  const posts = path.join(stage, "posts", "imported");
  for (const entry of readdirSync(posts, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const file = path.join(entry.parentPath, entry.name);
    const parsed = matter(readFileSync(file, "utf8"));
    const result = articleFrontmatterSchema.safeParse(parsed.data);
    if (!result.success) {
      const relative = path.relative(stage, file);
      throw new Error(`Invalid generated frontmatter in ${relative}: ${result.error.message}`);
    }
  }
}

function mkdirStage(stage: string): void {
  for (const relative of ["posts/imported", "public/attachments/imported", "reports"]) {
    mkdirSync(path.join(stage, relative), { recursive: true });
  }
}

function latestModifiedAt(candidates: ImportCandidate[]): string {
  const latest = candidates.reduce((value, candidate) =>
    Math.max(value, candidate.modifiedAt.getTime()), 0);
  return new Date(latest).toISOString();
}

function assertUniqueSlugs(slugs: string[]): void {
  if (new Set(slugs).size !== slugs.length) throw new Error("Generated imported note slugs are not unique.");
}

function removeTemporaryParentIfEmpty(root: string): void {
  const parent = path.join(root, ".import-notes-tmp");
  if (existsSync(parent) && readdirSync(parent).length === 0) safeRemove(root, parent);
}
