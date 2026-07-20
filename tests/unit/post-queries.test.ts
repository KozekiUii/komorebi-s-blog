import { describe, expect, it } from "vitest";
import {
  assertUniqueSlugs,
  getPublishedPosts,
  getRelatedPosts,
} from "../../src/lib/content/posts";
import type { ArticleRecord } from "../../src/lib/content/types";

function article(
  slug: string,
  category: ArticleRecord["data"]["category"],
  updated: string,
  options: { draft?: boolean; tags?: string[] } = {},
): ArticleRecord {
  return {
    id: `${slug}.md`,
    data: {
      title: slug,
      description: slug,
      slug,
      published: new Date("2026-01-01"),
      updated: new Date(updated),
      category,
      tags: options.tags ?? [],
      draft: options.draft ?? false,
    },
  };
}

describe("post queries", () => {
  const posts = [
    article("old-linux", "linux", "2026-02-01", { tags: ["kernel"] }),
    article("new-linux", "linux", "2026-04-01", { tags: ["kernel"] }),
    article("embedded-note", "embedded", "2026-03-01", { tags: ["driver"] }),
    article("draft-note", "ai", "2026-05-01", { draft: true }),
  ];

  it("filters drafts and orders by the latest date", () => {
    expect(getPublishedPosts(posts).map((post) => post.data.slug)).toEqual([
      "new-linux",
      "embedded-note",
      "old-linux",
    ]);
  });

  it("prefers shared category and tags for related posts", () => {
    expect(getRelatedPosts(posts[0], posts, 2)[0].data.slug).toBe("new-linux");
  });

  it("rejects duplicate slugs", () => {
    expect(() => assertUniqueSlugs([posts[0], posts[0]])).toThrow(
      /old-linux/,
    );
  });
});
