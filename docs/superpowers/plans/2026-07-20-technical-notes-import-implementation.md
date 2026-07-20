# Technical Notes Import Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a safe, repeatable importer that publishes the approved Obsidian technical notes as attributed blog articles without exposing excluded Vault content.

**Architecture:** A typed import pipeline scans only configured source directories, normalizes metadata, rewrites Wiki and image references, and renders public copies into temporary output trees. A manifest preserves stable slugs and first-published dates; validated temporary output atomically replaces `posts/imported/` and `public/attachments/imported/`, while structured reports record attribution and unresolved references.

**Tech Stack:** TypeScript, Node.js filesystem APIs, Astro content collections, gray-matter, Zod, pinyin-pro, Vitest, Playwright, Pagefind, Git, EdgeOne Pages

---

## File Structure

Create focused import modules under `src/lib/import/`:

- `types.ts`: shared value types for candidates, metadata, diagnostics, manifest entries, and reports.
- `config.ts`: validated source-directory mapping, exclusion rules, and safe path resolution.
- `metadata.ts`: title, description, dates, tags, attribution, and stable slug generation.
- `assets.ts`: local/remote/missing image discovery, safe copy targets, and Markdown rewriting.
- `wiki.ts`: Wiki-link indexing and conversion to public Markdown links or plain text.
- `render.ts`: deterministic frontmatter and provenance block rendering.
- `manifest.ts`: load, validate, update, and serialize stable path-to-slug mappings.
- `pipeline.ts`: scan, transform, validate, stage, atomically publish, and implement check mode.

Create or modify these integration files:

- `import-notes.config.ts`: explicit public source mapping and exclusions.
- `scripts/import-notes.ts`: thin CLI wrapper for normal and `--check` execution.
- `scripts/sync-attachments.ts`: preserve generated imported assets while syncing manual attachments.
- `package.json` / `package-lock.json`: add `pinyin-pro` and import commands.
- `.gitignore`: allow only generated reports in addition to the existing blog whitelist.
- `README.md`: document initial import and daily publishing commands.

Tests and fixtures:

- `tests/unit/import-config.test.ts`
- `tests/unit/import-metadata.test.ts`
- `tests/unit/import-assets.test.ts`
- `tests/unit/import-wiki.test.ts`
- `tests/unit/import-manifest.test.ts`
- `tests/unit/import-pipeline.test.ts`
- `tests/unit/sync-attachments.test.ts`
- `tests/e2e/imported-article.spec.ts`
- `tests/fixtures/import-notes/`: a small fake Vault covering included, excluded, local-image, remote-image, missing-image, source-link, and Wiki-link cases.

Generated and committed output:

- `posts/imported/<category>/<slug>.md`
- `public/attachments/imported/<slug>/<asset-name>-<hash>.<ext>`
- `reports/import-manifest.json`
- `reports/import-report.json`
- `reports/import-report.md`

## Task 1: Lock Down the Public Source Boundary

**Files:**
- Create: `import-notes.config.ts`
- Create: `src/lib/import/types.ts`
- Create: `src/lib/import/config.ts`
- Create: `tests/unit/import-config.test.ts`
- Create: `tests/fixtures/import-notes/allowed/Linux note.md`
- Create: `tests/fixtures/import-notes/excluded/Private note.md`

- [ ] **Step 1: Write the failing configuration tests**

Test exact category mappings, explicit exclusions, empty-note exclusion, and path traversal rejection:

```ts
import { describe, expect, it } from "vitest";
import { createImportConfig, isPublishableNote } from "../../src/lib/import/config";

describe("technical note import boundary", () => {
  const config = createImportConfig("E:/Study/Obsidian Vault");

  it("maps only approved roots to public categories", () => {
    expect(config.sources.map(({ directory, category }) => [directory, category])).toEqual([
      ["Linux", "linux"],
      ["嵌入式", "embedded"],
      ["C++", "embedded"],
      ["CyberRT", "embedded"],
      ["rk3588vedio推流", "embedded"],
      ["深度学习", "ai"],
    ]);
  });

  it("rejects excluded and unsafe source paths", () => {
    expect(isPublishableNote("rk3588vedio推流/阶段4-优化Web与简历包装.md", 100, config)).toBe(false);
    expect(isPublishableNote("嵌入式/常用知识/未命名.md", 100, config)).toBe(false);
    expect(() => isPublishableNote("../求职/简历.md", 100, config)).toThrow(/escaped/i);
  });
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm test -- --run tests/unit/import-config.test.ts`

Expected: FAIL because `src/lib/import/config.ts` does not exist.

- [ ] **Step 3: Implement typed configuration and safe path checks**

Use these public interfaces:

```ts
export type ImportCategory = "linux" | "embedded" | "ai";

export interface ImportSource {
  directory: string;
  category: ImportCategory;
}

export interface ImportConfig {
  vaultRoot: string;
  sources: ImportSource[];
  excludedRelativePaths: Set<string>;
  excludedNames: Set<string>;
  minimumBytes: number;
}
```

`createImportConfig()` must resolve every configured directory below `vaultRoot`. `isPublishableNote()` must normalize separators, reject absolute paths and `..`, require `.md`, enforce the six source roots, and exclude files smaller than 30 bytes.

- [ ] **Step 4: Run the focused test**

Run: `npm test -- --run tests/unit/import-config.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit the boundary implementation**

```powershell
git add import-notes.config.ts src/lib/import/types.ts src/lib/import/config.ts tests/unit/import-config.test.ts tests/fixtures/import-notes
git commit -m "feat(import): define public note boundary"
```

## Task 2: Generate Stable Metadata and Attribution

**Files:**
- Create: `src/lib/import/metadata.ts`
- Create: `tests/unit/import-metadata.test.ts`
- Create: `tests/unit/import-manifest.test.ts`
- Modify: `src/lib/import/types.ts`
- Modify: `package.json`
- Modify: `package-lock.json`

- [ ] **Step 1: Install the transliteration dependency**

Run: `npm install pinyin-pro`

Expected: `package.json` and `package-lock.json` record `pinyin-pro`; audit reports no vulnerabilities.

- [ ] **Step 2: Write failing tests for metadata and provenance**

Cover frontmatter title precedence, H1 fallback, filename fallback, description extraction, original date reuse, default attribution, explicit source extraction, and deterministic slug reuse:

```ts
it("marks imported notes without a confirmed source as reposted study material", () => {
  const metadata = extractMetadata({
    relativePath: "Linux/内存管理.md",
    content: "# 内存管理\n\n页表用于映射虚拟地址。",
    modifiedAt: new Date("2026-07-01T00:00:00Z"),
    category: "linux",
  }, undefined);

  expect(metadata.title).toBe("内存管理");
  expect(metadata.provenance.kind).toBe("unconfirmed-repost");
  expect(metadata.slug).toMatch(/^linux-nei-cun-guan-li-[a-f0-9]{8}$/);
});

it("extracts an explicit original source", () => {
  const metadata = extractMetadata({
    relativePath: "CyberRT/对象池.md",
    content: "来源：https://example.com/cyberrt-pool",
    modifiedAt: new Date("2026-07-01T00:00:00Z"),
    category: "embedded",
  }, undefined);

  expect(metadata.provenance).toEqual({
    kind: "repost",
    urls: ["https://example.com/cyberrt-pool"],
  });
});
```

- [ ] **Step 3: Run the tests and verify they fail**

Run: `npm test -- --run tests/unit/import-metadata.test.ts tests/unit/import-manifest.test.ts`

Expected: FAIL because metadata and manifest behavior is not implemented.

- [ ] **Step 4: Implement metadata extraction and stable slug allocation**

Implement small functions with these signatures:

```ts
export function extractMetadata(
  candidate: ImportCandidate,
  existing?: ImportManifestEntry,
): ImportedMetadata;

export function createInitialSlug(
  category: ImportCategory,
  title: string,
  relativePath: string,
): string;

export function extractProvenance(content: string): Provenance;
```

Rules:

- Strip Markdown and HTML before deriving a description; limit to 160 characters.
- Normalize the pinyin part to lowercase ASCII words.
- Compute the eight-character suffix from SHA-256 of the normalized source path.
- Reuse `existing.slug` and `existing.published` whenever a manifest entry exists.
- Only URLs on lines containing `来源`, `原文`, or `转载` count as confirmed source URLs.
- All other imported notes use `unconfirmed-repost`; never infer `original`.

- [ ] **Step 5: Run metadata tests**

Run: `npm test -- --run tests/unit/import-metadata.test.ts tests/unit/import-manifest.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit metadata behavior**

```powershell
git add package.json package-lock.json src/lib/import/types.ts src/lib/import/metadata.ts tests/unit/import-metadata.test.ts tests/unit/import-manifest.test.ts
git commit -m "feat(import): normalize note metadata and attribution"
```

## Task 3: Resolve and Rewrite Image References

**Files:**
- Create: `src/lib/import/assets.ts`
- Create: `tests/unit/import-assets.test.ts`
- Create: `tests/fixtures/import-notes/allowed/assets/local image.png`
- Modify: `src/lib/import/types.ts`

- [ ] **Step 1: Write failing image-resolution tests**

Cover:

- Standard Markdown image relative to the source note.
- Vault-root-relative Markdown image.
- Unique Obsidian `![[image.png]]` lookup.
- HTTPS remote image passthrough.
- HTTP remote image rejection or visible downgrade.
- Missing and ambiguous local references.
- Traversal attempts such as `![[../../求职/简历.png]]`.
- Stable content-hashed destination name.

Representative assertion:

```ts
it("copies only the referenced local image into the article asset directory", () => {
  const result = rewriteImages(markdown, context);

  expect(result.markdown).toContain(
    "![结构图](/attachments/imported/linux-nei-cun-a1b2c3d4/local-image-9f86d081.png)",
  );
  expect(result.assets).toHaveLength(1);
  expect(result.assets[0].sourcePath).toEndWith("allowed/assets/local image.png");
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm test -- --run tests/unit/import-assets.test.ts`

Expected: FAIL because `assets.ts` does not exist.

- [ ] **Step 3: Implement asset indexing and rewriting**

Use these result types:

```ts
export interface AssetCopy {
  sourcePath: string;
  destinationRelativePath: string;
  publicUrl: string;
}

export interface ImageRewriteResult {
  markdown: string;
  assets: AssetCopy[];
  diagnostics: ImportDiagnostic[];
  remoteUrls: string[];
}
```

Resolve in this order:

1. Source-note-relative path.
2. Vault-root-relative path within an approved source root.
3. Unique basename match within approved source roots for Obsidian embeds.

Use `realpathSync()` for existing files and verify the resolved path remains inside an approved root. Convert missing or ambiguous references to:

```markdown
> [原笔记图片缺失：原始引用]
```

Preserve HTTPS URLs. Do not download remote images in this version.

- [ ] **Step 4: Run image tests**

Run: `npm test -- --run tests/unit/import-assets.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit attachment processing**

```powershell
git add src/lib/import/assets.ts src/lib/import/types.ts tests/unit/import-assets.test.ts tests/fixtures/import-notes
git commit -m "feat(import): rewrite referenced note images"
```

## Task 4: Convert Public and Private Wiki Links

**Files:**
- Create: `src/lib/import/wiki.ts`
- Create: `tests/unit/import-wiki.test.ts`
- Modify: `src/lib/import/types.ts`

- [ ] **Step 1: Write failing Wiki-link tests**

```ts
it("links a unique public target and hides a private target path", () => {
  const index = createImportWikiIndex([
    { title: "设备树入门", slug: "embedded-she-bei-shu-a1b2c3d4" },
  ]);

  const result = rewriteWikiLinks(
    "阅读 [[设备树入门|设备树]] 和 [[求职/个人简历|个人简历]]。",
    index,
  );

  expect(result.markdown).toBe(
    "阅读 [设备树](/posts/embedded-she-bei-shu-a1b2c3d4/) 和 个人简历。",
  );
  expect(result.diagnostics).toContainEqual(
    expect.objectContaining({ code: "unpublished-wiki-target" }),
  );
});
```

Also test duplicate titles, aliases, headings, embeds already handled by the image stage, fenced code, and inline code. Rewriting must not touch Wiki-looking text inside code.

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm test -- --run tests/unit/import-wiki.test.ts`

Expected: FAIL because `wiki.ts` does not exist.

- [ ] **Step 3: Implement Wiki indexing and rewriting**

Use a two-pass import:

1. Allocate metadata and slugs for every candidate.
2. Build a title-to-public-target index, then rewrite article bodies.

Unique targets become normal Markdown links. Missing, private, or ambiguous targets become alias text or target title only, and produce diagnostics without exposing the source directory path.

- [ ] **Step 4: Run Wiki tests**

Run: `npm test -- --run tests/unit/import-wiki.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit Wiki conversion**

```powershell
git add src/lib/import/wiki.ts src/lib/import/types.ts tests/unit/import-wiki.test.ts
git commit -m "feat(import): convert public Obsidian wiki links"
```

## Task 5: Render Articles, Manifest, and Reports

**Files:**
- Create: `src/lib/import/render.ts`
- Create: `src/lib/import/manifest.ts`
- Create: `tests/unit/import-manifest.test.ts`
- Modify: `src/lib/import/types.ts`
- Modify: `tests/unit/import-metadata.test.ts`

- [ ] **Step 1: Extend failing tests for deterministic rendering**

Assert complete generated frontmatter, the generated-file comment, attribution block, stable JSON ordering, and report totals:

```ts
it("renders a valid attributed blog article", () => {
  const output = renderImportedArticle(metadata, "## 正文\n\n内容");

  expect(output).toContain("slug: linux-nei-cun-guan-li-a1b2c3d4");
  expect(output).toContain("draft: false");
  expect(output).toContain("<!-- Generated by npm run import:notes. -->");
  expect(output).toContain("学习资料转载整理，原始来源暂未确认");
});
```

- [ ] **Step 2: Run the tests and verify they fail**

Run: `npm test -- --run tests/unit/import-manifest.test.ts tests/unit/import-metadata.test.ts`

Expected: FAIL on missing render and serialization functions.

- [ ] **Step 3: Implement deterministic renderers**

Render frontmatter through `gray-matter.stringify()`. Sort tags, manifest entries, diagnostics, remote URLs, and report article records before serialization. JSON files end with one newline. The Markdown report contains:

- Total candidates and generated articles.
- Count by category.
- Confirmed and unconfirmed repost counts.
- Local, remote, missing, and ambiguous image counts.
- Unresolved Wiki-link counts.
- Per-article diagnostics grouped by source path.

- [ ] **Step 4: Run renderer and manifest tests**

Run: `npm test -- --run tests/unit/import-manifest.test.ts tests/unit/import-metadata.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit deterministic outputs**

```powershell
git add src/lib/import/render.ts src/lib/import/manifest.ts src/lib/import/types.ts tests/unit/import-manifest.test.ts tests/unit/import-metadata.test.ts
git commit -m "feat(import): render attributed articles and reports"
```

## Task 6: Build an Atomic Import Pipeline and CLI

**Files:**
- Create: `src/lib/import/pipeline.ts`
- Create: `scripts/import-notes.ts`
- Create: `tests/unit/import-pipeline.test.ts`
- Modify: `package.json`
- Modify: `.gitignore`

- [ ] **Step 1: Write failing pipeline tests using a temporary Vault**

Tests must use `mkdtempSync()` and operate only below that temporary directory. Cover successful generation, stale article removal, rollback after a forced failure, and `--check` drift detection.

```ts
it("keeps the previous public output when staged validation fails", async () => {
  const root = createFixtureVault();
  writeFileSync(path.join(root, "posts/imported/linux/existing.md"), "previous");

  await expect(runImport({ root, failAfterRender: true })).rejects.toThrow();

  expect(readFileSync(path.join(root, "posts/imported/linux/existing.md"), "utf8"))
    .toBe("previous");
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm test -- --run tests/unit/import-pipeline.test.ts`

Expected: FAIL because the pipeline and CLI do not exist.

- [ ] **Step 3: Implement the staged pipeline**

The pipeline must:

1. Resolve and validate the repository root.
2. Load the previous manifest if present.
3. Scan only configured source roots.
4. Allocate metadata for all candidates.
5. Rewrite images and Wiki links.
6. Render under a temporary directory created inside the repository.
7. Validate generated frontmatter with `articleFrontmatterSchema` and verify every planned asset exists.
8. Move current generated outputs to a bounded backup path.
9. Rename staged output into place.
10. Restore the backup if publishing fails, then remove only validated task-owned temporary paths.

Keep destructive operations scoped to these exact task-owned paths:

- `posts/imported/`
- `public/attachments/imported/`
- `reports/import-manifest.json`
- `reports/import-report.json`
- `reports/import-report.md`
- a uniquely named temporary directory below `.import-notes-tmp/`

Never remove or move a source-note directory.

- [ ] **Step 4: Add CLI commands and report whitelist**

Add:

```json
{
  "scripts": {
    "import:notes": "tsx scripts/import-notes.ts",
    "check:imports": "tsx scripts/import-notes.ts --check",
    "verify": "npm run test -- --run && npm run check:imports && npm run check && npm run build && npm run test:e2e"
  }
}
```

Update `.gitignore` to unignore `/reports/` and only these files:

```gitignore
!/reports/
/reports/*
!/reports/import-manifest.json
!/reports/import-report.json
!/reports/import-report.md
```

Ignore `.import-notes-tmp/`.

- [ ] **Step 5: Run pipeline tests**

Run: `npm test -- --run tests/unit/import-pipeline.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit the pipeline**

```powershell
git add .gitignore package.json scripts/import-notes.ts src/lib/import/pipeline.ts tests/unit/import-pipeline.test.ts
git commit -m "feat(import): add atomic note import command"
```

## Task 7: Preserve Imported Assets During Existing Attachment Sync

**Files:**
- Modify: `scripts/sync-attachments.ts`
- Create: `tests/unit/sync-attachments.test.ts`
- Create: `src/lib/markdown/sync-attachments.ts`

- [ ] **Step 1: Write a failing regression test**

The test creates:

- `attachments/manual.png`
- `public/attachments/stale.png`
- `public/attachments/imported/article/kept.png`

After synchronization, `manual.png` and `imported/article/kept.png` must exist while `stale.png` must not.

- [ ] **Step 2: Run the test and verify it fails**

Run: `npm test -- --run tests/unit/sync-attachments.test.ts`

Expected: FAIL because the current script deletes `public/attachments/imported/`.

- [ ] **Step 3: Extract and implement a testable synchronizer**

Expose:

```ts
export function syncManualAttachments(root: string): void;
```

The function validates `root`, preserves only the `imported` child, removes other stale public attachment entries, then copies manual attachments. Reject a manual source folder named `attachments/imported` to prevent collision with generated output.

Keep `scripts/sync-attachments.ts` as a thin call using `process.cwd()`.

- [ ] **Step 4: Run sync and existing attachment tests**

Run: `npm test -- --run tests/unit/sync-attachments.test.ts tests/unit/attachments.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit the regression fix**

```powershell
git add scripts/sync-attachments.ts src/lib/markdown/sync-attachments.ts tests/unit/sync-attachments.test.ts
git commit -m "fix(import): preserve generated note attachments"
```

## Task 8: Execute and Audit the Real Vault Import

**Files:**
- Generate: `posts/imported/**/*.md`
- Generate: `public/attachments/imported/**/*`
- Generate: `reports/import-manifest.json`
- Generate: `reports/import-report.json`
- Generate: `reports/import-report.md`
- Modify only if a general bug is discovered: `src/lib/import/*.ts`, relevant tests

- [ ] **Step 1: Run the importer against the real Vault**

Run: `npm run import:notes`

Expected initial summary:

- About 141 generated articles.
- Six configured source roots only.
- About 365 unique local assets and 356 remote URLs.
- Missing/ambiguous references reported without a fatal error.

If totals differ, inspect `reports/import-report.md`. Fix general importer behavior with a failing fixture test before changing implementation. Do not add one-off source content edits merely to make counts match.

- [ ] **Step 2: Verify excluded paths never entered generated content**

Run:

```powershell
rg -n "小林coding图解系统|100TAI项目|求职[/\\]|科研[/\\]|日记[/\\]|阶段4-优化Web与简历包装" posts/imported public/attachments/imported reports
if ($LASTEXITCODE -eq 1) { Write-Output "No excluded paths found."; $global:LASTEXITCODE = 0 }
```

Expected: no private source paths in generated articles or public reports. A report may contain the configured exclusion rule names only if the design intentionally lists them; it must not contain excluded file contents.

- [ ] **Step 3: Scan generated output for credential and contact patterns**

Run targeted searches for common secrets and private contact fields:

```powershell
rg -n -i "api[_-]?key|secret|token|password|passwd|手机号|身份证|邮箱|住址" posts/imported reports
```

Expected: no credentials or private identity data. Review technical uses such as protocol tokens manually before deciding they are safe.

- [ ] **Step 4: Verify file size and repository limits**

Run:

```powershell
Get-ChildItem -LiteralPath public/attachments/imported -Recurse -File |
  Sort-Object Length -Descending |
  Select-Object -First 20 FullName,@{Name='MB';Expression={[math]::Round($_.Length / 1MB, 2)}}
```

Expected: no individual file approaches GitHub's 100 MB hard limit; total imported attachments remain close to the planned 47.8 MB.

- [ ] **Step 5: Run content and drift checks**

Run:

```powershell
npm run check:imports
npm run check:content
```

Expected: both commands exit 0.

- [ ] **Step 6: Stage only controlled generated outputs and inspect them**

```powershell
git add posts/imported public/attachments/imported reports
git status --short
git diff --cached --name-only
```

Expected: only generated blog articles, imported assets, and the three report files are staged. Unstage and investigate immediately if any original Vault directory appears.

- [ ] **Step 7: Commit the first imported batch**

```powershell
git commit -m "docs: import public technical notes"
```

## Task 9: Verify Search, Article Rendering, RSS, and Sitemap at Scale

**Files:**
- Create: `tests/e2e/imported-article.spec.ts`
- Modify only if tests expose a scale issue: `src/pages/index.astro`, `src/pages/categories/[category].astro`, `src/components/PostList.astro`, relevant CSS

- [ ] **Step 1: Write failing browser tests for an imported article**

Select stable slugs from the generated manifest rather than hard-coding a guessed slug. Test:

- An imported Linux article opens.
- The attribution notice is visible.
- A local imported image loads with `naturalWidth > 0`.
- A missing image shows the visible fallback text.
- Search for `mmap` or another confirmed generated term returns an imported article.
- Category pages do not overflow horizontally on desktop or mobile.

Representative browser assertion:

```ts
test("imported notes expose attribution and working local assets", async ({ page }) => {
  await page.goto(importedFixture.href);
  await expect(page.getByText(/转载整理/).first()).toBeVisible();
  const image = page.locator('img[src^="/attachments/imported/"]').first();
  await expect(image).toBeVisible();
  expect(await image.evaluate((node) => node.naturalWidth)).toBeGreaterThan(0);
});
```

- [ ] **Step 2: Run the new E2E test and verify any missing acceptance behavior fails**

Run: `npx playwright test tests/e2e/imported-article.spec.ts --project=chromium`

Expected: initial failures identify real integration gaps, not missing test data.

- [ ] **Step 3: Make the smallest required integration fixes**

If listing scale is the only issue, limit the homepage to recent posts and group archive/category lists without introducing client-side infinite scroll. Do not redesign the approved visual system.

- [ ] **Step 4: Rebuild the Pagefind index and run both browsers**

Run:

```powershell
npm run build
npx playwright test tests/e2e/imported-article.spec.ts
```

Expected: imported articles are indexed and tests pass in Chromium and Firefox.

- [ ] **Step 5: Verify generated production metadata**

Run:

```powershell
Test-Path -LiteralPath dist/rss.xml
Test-Path -LiteralPath dist/sitemap-index.xml
Select-String -LiteralPath dist/rss.xml -Pattern "/posts/"
```

Expected: both files exist and RSS contains imported article URLs.

- [ ] **Step 6: Commit scale and browser coverage**

```powershell
git add tests/e2e/imported-article.spec.ts src
git commit -m "test(import): verify published technical notes"
```

If no production source file changed, stage only the test.

## Task 10: Document, Fully Verify, and Publish

**Files:**
- Modify: `README.md`
- Modify: `docs/deployment/edgeone.md`

- [ ] **Step 1: Document the import workflow**

Add:

- Included and excluded source roots.
- Meaning of generated files.
- Attribution behavior.
- `npm run import:notes` and `npm run check:imports`.
- How to read and fix the import report.
- The controlled `git add` command.
- Warning not to run `git add .` from the complete Vault.

- [ ] **Step 2: Run the complete verification gate**

Run: `npm run verify`

Expected:

- All unit tests pass.
- Astro reports zero errors.
- Content check passes.
- Static build succeeds and Pagefind indexes the imported articles.
- All Chromium and Firefox tests pass.

The existing deprecated `document.execCommand` fallback may remain as an Astro hint; do not describe it as a warning or error.

- [ ] **Step 3: Verify deterministic import after the full build**

Run:

```powershell
npm run check:imports
git diff --check
git status --short
```

Expected: check mode exits 0; only intentional documentation or test changes remain.

- [ ] **Step 4: Commit documentation**

```powershell
git add README.md docs/deployment/edgeone.md
git commit -m "docs: explain technical note publishing"
```

- [ ] **Step 5: Perform final staged-path privacy audit**

Run:

```powershell
git status --short
git log --oneline -10
git ls-files | rg "^(小林coding图解系统|100TAI项目|求职|科研|日记|\.obsidian)/"
if ($LASTEXITCODE -eq 1) { Write-Output "No private paths are tracked."; $global:LASTEXITCODE = 0 }
```

Expected: working tree is clean and the final command returns no tracked private paths.

- [ ] **Step 6: Push and verify EdgeOne deployment**

Run: `git push`

Expected: `codex/personal-tech-blog` updates successfully. After EdgeOne finishes, verify:

```powershell
$site = 'https://komorebi-s-blog-dpfeoudxcxe7.edgeone.dev'
Invoke-WebRequest "$site/" -Method Head
Invoke-WebRequest "$site/rss.xml" -Method Head
Invoke-WebRequest "$site/sitemap-index.xml" -Method Head
```

Expected: all three return HTTP 200, and one sampled imported article opens successfully.
