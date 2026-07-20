# Personal Tech Blog Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and publish a free Astro-based technical notes blog authored in an independent Obsidian directory and deployed from GitHub to an EdgeOne free subdomain.

**Architecture:** Astro produces a fully static site from validated Markdown content stored under `posts/`. Focused content utilities normalize metadata and Obsidian links before page components consume them. Site-wide visual settings live in one typed configuration file, while EdgeOne builds the repository after a manual Git push.

**Tech Stack:** Astro, TypeScript, Vitest, Playwright, Pagefind, Remark/Rehype, KaTeX, Mermaid, GitHub, EdgeOne Makers

---

## File Map

- Root configuration: `package.json`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `site.config.ts`.
- Content: `posts/**`, `attachments/**`, `src/content.config.ts`.
- Content logic: `src/lib/content/*.ts`, `src/lib/markdown/*.ts`.
- UI: `src/layouts/*.astro`, `src/components/*.astro`, `src/pages/**`.
- Client behavior: `src/scripts/*.ts`.
- Styles: `src/styles/tokens.css`, `base.css`, `shell.css`, `article.css`.
- Tests: `tests/unit/**`, `tests/e2e/**`, `tests/fixtures/**`.
- Operations: `README.md`, `docs/deployment/edgeone.md`, `.gitignore`.

### Task 1: Scaffold the Astro project and quality commands

**Files:**
- Create: `package.json`, `astro.config.mjs`, `tsconfig.json`
- Create: `vitest.config.ts`, `playwright.config.ts`, `.gitignore`
- Test: `tests/unit/smoke.test.ts`

- [ ] Create the minimal package manifest, install the test runner, then write a failing smoke test that reads `package.json` and expects all required quality scripts.
- [ ] Run `npm test -- --run tests/unit/smoke.test.ts`; expect failure listing the missing scripts.
- [ ] Add Astro, TypeScript, Vitest, Playwright, Pagefind, RSS/Sitemap, Markdown, KaTeX and Mermaid dependencies plus `dev`, `test`, `check`, `build`, `preview`, and `test:e2e` scripts.
- [ ] Add minimal Astro, TypeScript, Vitest and Playwright configuration without generating a demo theme.
- [ ] Run `npm install`, then rerun the smoke test; expect success.
- [ ] Commit with `chore: scaffold astro blog`.

### Task 2: Add typed site and background configuration

**Files:**
- Create: `site.config.ts`
- Create: `src/lib/config.ts`
- Create: `public/backgrounds/blog-background.png`
- Test: `tests/unit/config.test.ts`

- [ ] Test valid configuration parsing, invalid opacity rejection, missing background fallback, and distinct desktop/mobile focal positions.
- [ ] Run the focused test and verify it fails before implementation.
- [ ] Define the site identity, optional GitHub link, canonical URL placeholder, background path, focal positions, overlay, panel opacity and blur settings.
- [ ] Copy `C:\Users\Komoribi\AppData\Local\Temp\codex-clipboard-e913e7bb-ab4b-4eb8-9251-4cd22fc24469.png` into `public/backgrounds/` without modifying the source; if the temporary file no longer exists, pause only this asset step and request that the user reattach it.
- [ ] Implement typed validation and safe gradient fallback values.
- [ ] Run the config tests and `npm run check`; expect success.
- [ ] Commit with `feat: add typed site appearance config`.

### Task 3: Define the article schema and content query boundary

**Files:**
- Create: `src/content.config.ts`
- Create: `src/lib/content/posts.ts`, `src/lib/content/types.ts`
- Create: `posts/linux/welcome.md`, `posts/embedded/device-tree-basics.md`, `posts/ai/local-model-notes.md`
- Test: `tests/unit/content-schema.test.ts`, `tests/unit/post-queries.test.ts`

- [ ] Test required frontmatter, unique lowercase slugs, allowed categories, date coercion, tag normalization, draft exclusion, ordering and related-post selection.
- [ ] Run the tests and verify schema/query failures.
- [ ] Implement the Astro collection loader and small query functions; keep draft filtering at the shared query boundary.
- [ ] Add three concise example posts that exercise code, headings, tags and draft behavior without pretending to be the user's real notes.
- [ ] Run focused tests, `npm run check`, and `npm run build`.
- [ ] Commit with `feat: add validated technical note content`.

### Task 4: Implement Obsidian syntax and content checks

**Files:**
- Create: `src/lib/markdown/wiki-links.ts`, `src/lib/markdown/attachments.ts`
- Create: `src/lib/content/check.ts`, `scripts/check-content.ts`
- Test: `tests/unit/wiki-links.test.ts`, `tests/unit/attachments.test.ts`, `tests/fixtures/content/**`

- [ ] Test resolved `[[Title]]`, aliased links, draft targets as plain text with warnings, missing/ambiguous targets as errors, `![[image.png]]`, missing attachments and repository-path traversal.
- [ ] Run focused tests and verify the expected failures.
- [ ] Implement pure parsers/resolvers first, then connect them to Remark processing and the content-check command.
- [ ] Ensure diagnostics include source file and unresolved target; never read outside `posts/` and `attachments/`.
- [ ] Run `npm run check:content`, unit tests and a production build.
- [ ] Commit with `feat: support safe obsidian links and embeds`.

### Task 5: Build the visual shell and responsive homepage

**Files:**
- Create: `src/layouts/BaseLayout.astro`
- Create: `src/components/SiteHeader.astro`, `ProfilePanel.astro`, `PostList.astro`, `TagPanel.astro`, `MobileMenu.astro`
- Create: `src/styles/tokens.css`, `base.css`, `shell.css`
- Create: `src/pages/index.astro`
- Test: `tests/e2e/home.spec.ts`

- [ ] Write Playwright assertions for navigation, recent-post order, category links, background/fallback variables, keyboard focus and no horizontal overflow at desktop/tablet/mobile widths.
- [ ] Run the home test and verify it fails because the page does not exist.
- [ ] Implement the approved dark glass layout using config-driven CSS variables and a compact article list.
- [ ] Add a single-column mobile layout with an accessible menu and background focal-position override.
- [ ] Run unit tests, build, then the focused Playwright test; capture desktop and mobile screenshots for visual inspection.
- [ ] Commit with `feat: build responsive glass blog homepage`.

### Task 6: Build article rendering and reading features

**Files:**
- Create: `src/layouts/ArticleLayout.astro`
- Create: `src/components/ArticleMeta.astro`, `TableOfContents.astro`, `RelatedPosts.astro`
- Create: `src/scripts/code-copy.ts`, `reading-progress.ts`, `mermaid.ts`, `lightbox.ts`
- Create: `src/styles/article.css`
- Create: `src/pages/posts/[slug].astro`
- Test: `tests/e2e/article.spec.ts`

- [ ] Test article metadata, heading anchors/TOC, code copy, KaTeX, Mermaid, image enlargement, reading progress, adjacent/related navigation and reduced-motion behavior.
- [ ] Run the article test and verify it fails.
- [ ] Implement static article routes and build-time Markdown rendering; load client scripts only on article pages.
- [ ] Keep controls keyboard accessible and ensure content remains readable when scripts are disabled.
- [ ] Run unit tests, check, build and the focused article test in Chromium and Firefox.
- [ ] Commit with `feat: add technical article reading experience`.

### Task 7: Add taxonomy, archive and auxiliary pages

**Files:**
- Create: `src/pages/categories/[category].astro`, `src/pages/tags/[tag].astro`
- Create: `src/pages/archive.astro`, `src/pages/about.astro`, `src/pages/404.astro`
- Create: `src/pages/rss.xml.ts`
- Test: `tests/e2e/navigation.spec.ts`

- [ ] Test category/tag filtering, chronological archive grouping, empty states, About content, 404 recovery links and valid RSS output.
- [ ] Run focused tests and verify missing routes fail.
- [ ] Implement pages using shared content queries and the existing shell; do not duplicate filtering logic.
- [ ] Configure Sitemap and canonical metadata to remain disabled until a real EdgeOne URL is supplied.
- [ ] Run tests, check and build; inspect generated RSS/Sitemap behavior.
- [ ] Commit with `feat: add blog navigation and feeds`.

### Task 8: Add static full-text search

**Files:**
- Create: `src/pages/search.astro`
- Create: `src/scripts/search.ts`
- Modify: `package.json`
- Test: `tests/e2e/search.spec.ts`

- [ ] Test keyboard search, Linux/embedded/AI matches, no-result state, draft exclusion and usable behavior when the search index fails to load.
- [ ] Run the test and verify failure before the search page exists.
- [ ] Generate a Pagefind index after Astro build and implement a progressively enhanced search UI.
- [ ] Keep the initial page lightweight and avoid loading original attachment images into the index.
- [ ] Run a clean build followed by the focused search test against the production preview.
- [ ] Commit with `feat: add private static blog search`.

### Task 9: Complete documentation and repository checks

**Files:**
- Create: `README.md`, `docs/deployment/edgeone.md`
- Modify: `.gitignore`, `package.json`
- Test: `tests/unit/documentation.test.ts`

- [ ] Test that README documents Obsidian opening, frontmatter, background replacement, preview/check/build/publish commands, and image-license warning.
- [ ] Document EdgeOne Git import, build command, output directory, free subdomain, HTTPS, canonical URL second deployment and rollback.
- [ ] Add a single `npm run verify` command for content checks, unit tests, Astro check, production build and E2E tests.
- [ ] Run documentation test and `npm run verify` from a clean install.
- [ ] Commit with `docs: add authoring and edgeone deployment guide`.

### Task 10: Final review, deployment and live verification

**Files:**
- Modify only files required by review findings.

- [ ] Review the complete diff for spec compliance, security, accessibility, file-size limits and unrelated changes.
- [ ] Run `npm ci` and `npm run verify`; record real command results.
- [ ] Inspect final desktop/mobile screenshots and correct only confirmed visual defects.
- [ ] Push the repository to the user's GitHub remote after credentials/remote are available.
- [ ] At the user-authenticated EdgeOne checkpoint, connect the repository, apply the documented build settings and deploy.
- [ ] Record the assigned free URL in `site.config.ts`, push a second deployment, then verify HTTPS, canonical metadata, RSS, Sitemap, 404 and representative article/search routes live.
- [ ] Commit any deployment-only configuration with `chore: configure edgeone site url`.
- [ ] Report the live URL, verification evidence, remaining copyright warning for the temporary background, and exact publishing workflow.
