import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  renameSync,
  existsSync,
} from "node:fs";
import { events, poll } from "./community.mjs";
import Parser from "rss-parser";
import { z } from "zod";
export const web = z.url({ protocol: /^https?$/ });
export const members = z
  .array(
    z.object({
      id: z
        .string()
        .regex(/^[a-z0-9-]+$/)
        .refine((x) => x !== "club"),
      name: z.string().trim().min(1),
      avatar: web.or(z.string().regex(/^\/[\w./-]+$/)),
      blog: web,
      github: z
        .string()
        .regex(/^[a-zA-Z0-9-]+$/)
        .optional(),
      siteLabel: z.string().default("个人网站"),
      accent: z
        .string()
        .regex(/^#[0-9a-f]{6}$/i)
        .default("#a0b2cf"),
      interests: z.array(z.string()).default([]),
      works: z
        .array(
          z.object({ name: z.string(), description: z.string(), url: web }),
        )
        .default([]),
      links: z.array(z.object({ label: z.string(), url: web })).default([]),
      rss: web.optional(),
      bio: z.string().default(""),
    }),
  )
  .refine((ms) => new Set(ms.map((m) => m.id)).size === ms.length);
export const read = (file, fallback) =>
  existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : fallback;
const parser = new Parser();
export async function parseFeed(xml, id) {
  const feed = await parser.parseString(xml);
  return feed.items
    .flatMap((item) => {
      const url = web.safeParse(item.link),
        date = Date.parse(item.isoDate || item.pubDate || "");
      if (!url.success || !item.title || !Number.isFinite(date)) return [];
      return [
        {
          author: id,
          title: item.title.trim(),
          link: url.data,
          date: new Date(date).toISOString(),
          summary: (item.contentSnippet || "")
            .replace(/\s+/g, " ")
            .slice(0, 140),
          tag:
            typeof item.categories?.[0] === "string"
              ? item.categories[0]
              : "RSS",
          minutes: item["content:encodedSnippet"]
            ? Math.max(
                1,
                Math.ceil(item["content:encodedSnippet"].length / 400),
              )
            : undefined,
          cover: item.enclosure?.type?.startsWith("image/")
            ? web.safeParse(item.enclosure.url).data
            : undefined,
        },
      ];
    })
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 60);
}
async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw Error(String(response.status));
  return response;
}
export async function sync() {
  const people = members.parse(read("data/members.json", []));
  mkdirSync(".cache", { recursive: true });
  const file = ".cache/site.json",
    old = read(file, { feeds: {}, projects: [] });
  const feeds = {};
  for (const m of people.filter((m) => m.rss)) {
    try {
      const items = await parseFeed(await (await get(m.rss)).text(), m.id);
      if (!items.length) throw Error("No dated entries");
      feeds[m.id] = { source: m.rss, items };
    } catch (e) {
      console.warn(m.id, e.message);
      if (old.feeds[m.id]?.source === m.rss) feeds[m.id] = old.feeds[m.id];
    }
  }
  let projects = old.projects;
  try {
    const repos = await (
      await get(
        "https://api.github.com/orgs/HY-gc/repos?per_page=100&sort=pushed",
      )
    ).json();
    projects = repos
      .filter((r) => !r.fork)
      .map((r) => ({
        name: r.name,
        description: r.description,
        stars: r.stargazers_count,
        language: r.language,
      }));
  } catch (e) {
    console.warn("GitHub", e.message);
  }
  const issue = read("data/poll.json", {}).issue;
  let vote = old.vote?.issue === issue ? old.vote : null;
  try {
    vote = await poll(issue);
  } catch (e) {
    console.warn("poll", e.message);
  }
  const activity = {};
  for (const project of projects) {
    try {
      activity[project.name] = await events(project.name);
    } catch (e) {
      console.warn(project.name, e.message);
      activity[project.name] = old.activity?.[project.name] || [];
    }
  }
  writeFileSync(
    file + ".tmp",
    JSON.stringify({ feeds, projects, activity, vote }),
  );
  renameSync(file + ".tmp", file);
}
if (import.meta.main) await sync();
