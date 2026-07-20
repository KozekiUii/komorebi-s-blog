import { z } from "zod";

const focalPositionSchema = z
  .object({
    desktop: z.string().min(1).default("center 44%"),
    mobile: z.string().min(1).default("58% center"),
  })
  .prefault({});

const backgroundSchema = z
  .object({
    image: z.string().default(""),
    position: focalPositionSchema,
    overlayColor: z.string().default("8 18 26"),
    overlayOpacity: z.number().min(0).max(1).default(0.5),
    panelOpacity: z.number().min(0).max(1).default(0.84),
    blurPx: z.number().min(0).max(40).default(18),
    fallback: z
      .string()
      .default("linear-gradient(145deg, #102f31 0%, #17152c 55%, #301c35 100%)"),
  })
  .prefault({});

const siteConfigSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  author: z.string().min(1),
  siteUrl: z.url().optional(),
  githubUrl: z.url().optional(),
  background: backgroundSchema,
});

export type SiteConfig = z.infer<typeof siteConfigSchema>;
export type SiteConfigInput = z.input<typeof siteConfigSchema>;

export function parseSiteConfig(input: SiteConfigInput): SiteConfig {
  return siteConfigSchema.parse(input);
}
