import rss from "@astrojs/rss";
import { getCollection } from "astro:content";
import type { APIRoute } from "astro";
import { siteConfig } from "../../site.config";
import { getPublishedPosts } from "../lib/content/posts";

export const GET: APIRoute = async () => {
  if (!siteConfig.siteUrl) {
    return new Response("RSS will be enabled after the EdgeOne URL is configured.", {
      status: 404,
    });
  }
  const posts = getPublishedPosts(await getCollection("posts"));
  return rss({
    title: siteConfig.title,
    description: siteConfig.description,
    site: siteConfig.siteUrl,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.published,
      link: `/posts/${post.data.slug}/`,
    })),
  });
};
