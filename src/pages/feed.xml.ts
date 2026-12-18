import rss from "@astrojs/rss";
import { posts } from "../lib/site";
import type { APIRoute } from "astro";
export const GET: APIRoute = ({ site }) =>
  rss({
    title: "HY-gc · 社员博客",
    description: "合肥一中 Git 社",
    site: site!,
    items: posts.map((p) => ({
      title: p.title,
      link: p.link,
      pubDate: new Date(p.date),
      description: p.summary,
    })),
  });
