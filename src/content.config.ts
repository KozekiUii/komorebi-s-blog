import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { articleFrontmatterSchema } from "./lib/content/types";

const posts = defineCollection({
  loader: glob({ base: "./posts", pattern: "**/*.{md,mdx}" }),
  schema: articleFrontmatterSchema,
});

export const collections = { posts };
