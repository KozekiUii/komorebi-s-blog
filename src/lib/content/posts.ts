import type { ArticleRecord } from "./types";

function effectiveDate(post: ArticleRecord): number {
  return (post.data.updated ?? post.data.published).getTime();
}

export function assertUniqueSlugs(posts: ArticleRecord[]): void {
  const seen = new Set<string>();

  for (const post of posts) {
    if (seen.has(post.data.slug)) {
      throw new Error(`Duplicate article slug: ${post.data.slug}`);
    }
    seen.add(post.data.slug);
  }
}

export function getPublishedPosts<T extends ArticleRecord>(posts: T[]): T[] {
  assertUniqueSlugs(posts);
  return posts
    .filter((post) => !post.data.draft)
    .sort((left, right) => effectiveDate(right) - effectiveDate(left));
}

function relationScore(current: ArticleRecord, candidate: ArticleRecord): number {
  const sharedTags = candidate.data.tags.filter((tag) =>
    current.data.tags.includes(tag),
  ).length;
  const categoryScore = candidate.data.category === current.data.category ? 2 : 0;
  return categoryScore + sharedTags;
}

export function getRelatedPosts<T extends ArticleRecord>(
  current: T,
  posts: T[],
  limit = 3,
): T[] {
  return getPublishedPosts(posts)
    .filter((post) => post.data.slug !== current.data.slug)
    .sort((left, right) => {
      const score = relationScore(current, right) - relationScore(current, left);
      return score || effectiveDate(right) - effectiveDate(left);
    })
    .slice(0, limit);
}
