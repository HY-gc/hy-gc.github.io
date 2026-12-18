import { members, read } from "../../scripts/sync.mjs";
import config from "../../data/members.json";
import notes from "../../data/notes.json";
import fallback from "../../data/projects.json";
export type Post = {
  author: string;
  title: string;
  link: string;
  date: string;
  summary: string;
  tag: string;
};
type Cache = {
  projects: typeof fallback;
  feeds: Record<string, { source: string; items: Post[] }>;
};
const cache: Cache = read(".cache/site.json", { projects: [], feeds: {} });
export const projects = cache.projects.length ? cache.projects : fallback;
export const people = members.parse(config);
export const club = {
  id: "club",
  name: "HY-gc",
  avatar: "/git.svg",
  blog: "https://github.com/HY-gc",
  bio: "社团编辑部",
};
export const authors = [club, ...people];
const local = notes.map((n) => ({
  author: "club",
  title: n.title,
  date: n.date,
  tag: n.tag,
  link: "/blog/" + n.slug + "/",
  summary: n.body[0],
}));
const remote = people.flatMap((m) =>
  m.rss && cache.feeds[m.id]?.source === m.rss ? cache.feeds[m.id].items : [],
);
export const posts: Post[] = Array.from(
  new Map([...local, ...remote].map((p) => [p.link, p])).values(),
).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
