import { defineConfig } from "astro/config";
import { fileURLToPath } from "node:url";
import { unified } from "@astrojs/markdown-remark";
import sitemap from "@astrojs/sitemap";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { siteConfig } from "./site.config";
import {
  loadWikiIndex,
  remarkObsidian,
} from "./src/lib/markdown/wiki-links";

const wikiIndex = loadWikiIndex(fileURLToPath(new URL("./posts", import.meta.url)));

export default defineConfig({
  output: "static",
  site: siteConfig.siteUrl,
  integrations: siteConfig.siteUrl ? [sitemap()] : [],
  markdown: {
    processor: unified({
      remarkPlugins: [remarkGfm, remarkMath, [remarkObsidian, wikiIndex]],
      rehypePlugins: [rehypeKatex],
    }),
    shikiConfig: { theme: "github-dark-high-contrast" },
  },
});
