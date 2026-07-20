import { z } from "zod";

export const categories = ["linux", "embedded", "ai"] as const;

export const categoryLabels: Record<(typeof categories)[number], string> = {
  linux: "Linux",
  embedded: "嵌入式",
  ai: "AI",
};

const tagsSchema = z
  .array(z.string())
  .default([])
  .transform((tags) => [
    ...new Set(tags.map((tag) => tag.trim().toLowerCase()).filter(Boolean)),
  ]);

export const articleFrontmatterSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  published: z.coerce.date(),
  updated: z.coerce.date().optional(),
  category: z.enum(categories),
  tags: tagsSchema,
  draft: z.boolean(),
});

export type ArticleData = z.infer<typeof articleFrontmatterSchema>;

export interface ArticleRecord {
  id: string;
  data: ArticleData;
}
