import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  renameSync,
  existsSync,
} from "node:fs";
import { events, pages, poll } from "./community.mjs";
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
const name = z.string().regex(/^[a-zA-Z0-9_.-]+$/);
const project = z.object({
  name,
  description: z.string().nullable(),
  language: z.string().nullable(),
  stars: z.int().nonnegative(),
});
export const repos = z.array(
  project.omit({ stars: true }).extend({
    stargazers_count: project.shape.stars,
    fork: z.boolean(),
  }),
);
function validItems(schema, label) {
  return z.array(z.unknown()).transform((items) =>
    items.flatMap((item, index) => {
      const result = schema.safeParse(item);
      if (result.success) return [result.data];
      const issue = result.error.issues[0];
      console.warn(
        "Skipping invalid",
        label,
        index,
        issue.path.join("."),
        issue.message,
      );
      return [];
    }),
  );
}
const repositoryList = validItems(repos.element, "GitHub repository");
const timestamp = z.iso.datetime({ offset: true });
const feed = z.object({
  source: web,
  items: validItems(
    z.object({
      author: z.string(),
      title: z.string(),
      link: web,
      date: timestamp,
      summary: z.string(),
      tag: z.string(),
      minutes: z.int().positive().optional(),
      cover: web.optional(),
    }),
    "feed item",
  ),
});
const event = z.object({
  kind: z.string(),
  title: z.string(),
  actor: z.string(),
  date: timestamp,
  repo: name,
  url: web,
});
const cache = z.object({
  projects: validItems(project, "cached project").catch([]),
  feeds: z
    .record(
      z.string(),
      feed.nullable().catch(() => {
        console.warn("Skipping invalid cached feed");
        return null;
      }),
    )
    .catch({}),
  activity: z
    .record(z.string(), validItems(event, "activity event").catch([]))
    .catch({}),
  vote: z
    .object({
      issue: z.int().positive(),
      tab: z.int().nonnegative(),
      space: z.int().nonnegative(),
      updated: timestamp,
      partial: z.boolean().default(false),
    })
    .catch(null),
});
export function readCache(file = ".cache/site.json") {
  try {
    return cache.parse(read(file, {}));
  } catch (error) {
    console.warn("Ignoring invalid cache", file, error.message);
    return cache.parse({});
  }
}
function warnLimit(path, count) {
  console.warn(
    "GitHub pagination limit reached",
    path,
    "keeping first",
    count,
    "items",
  );
}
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
    old = readCache(file);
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
  let keepCachedActivity = false;
  try {
    const response = await pages("orgs/HY-gc/repos?sort=pushed", Infinity);
    const valid = repositoryList.parse(response);
    const originals = valid.filter((r) => !r.fork);
    if (valid.length < response.length && !originals.length) {
      keepCachedActivity = true;
      console.warn(
        "GitHub: no valid non-fork repositories after validation errors, keeping cached projects and activity",
      );
    } else {
      projects = originals.map((r) => ({
        name: r.name,
        description: r.description,
        stars: r.stargazers_count,
        language: r.language,
      }));
    }
  } catch (e) {
    console.warn("GitHub", e.message);
  }
  const issue = read("data/poll.json", {}).issue;
  let vote = old.vote?.issue === issue ? old.vote : null;
  try {
    vote = await poll(issue, warnLimit);
  } catch (e) {
    console.warn("poll", e.message);
  }
  const activity = keepCachedActivity ? old.activity : {};
  if (!keepCachedActivity) {
    for (const project of projects) {
      try {
        activity[project.name] = await events(project.name, warnLimit);
      } catch (e) {
        console.warn(project.name, e.message);
        activity[project.name] = old.activity?.[project.name] || [];
      }
    }
  }
  writeFileSync(
    file + ".tmp",
    JSON.stringify({ feeds, projects, activity, vote }),
  );
  renameSync(file + ".tmp", file);
}
if (import.meta.main) await sync();
