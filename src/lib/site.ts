import { members, readCache } from "../../scripts/sync.mjs";
import config from "../../data/members.json";
import { notes } from "./notes";
import fallback from "../../data/projects.json";
export type Post = {
  author: string;
  title: string;
  link: string;
  date: string;
  summary: string;
  tag: string;
  cover?: string;
  minutes?: number;
  pinned?: boolean;
};
export const cache = readCache();
export const projects = cache.projects.length ? cache.projects : fallback;
export const people = members.parse(config);
export const club = {
  id: "club",
  name: "HY-gc",
  avatar: "/identity/hy-gc-ember.svg",
  blog: "https://github.com/HY-gc",
  bio: "社团编辑部",
};
export const authors = [club, ...people];
const local = notes.map((n) => ({
  author: n.author,
  title: n.title,
  date: n.date,
  tag: n.tag,
  link: "/blog/" + n.slug + "/",
  summary: n.summary,
  cover: n.cover,
  pinned: n.pinned,
  minutes: n.minutes,
}));
const remote = people.flatMap((m) => {
  const feed = cache.feeds[m.id];
  return m.rss && feed?.source === m.rss
    ? feed.items.filter((p) => p.author === m.id)
    : [];
});
export const posts: Post[] = Array.from(
  new Map([...local, ...remote].map((p) => [p.link, p])).values(),
).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
