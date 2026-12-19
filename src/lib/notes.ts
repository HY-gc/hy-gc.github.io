import { parse } from "yaml";
import { z } from "zod";
import members from "../../data/members.json";
const schema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  date: z.iso.date(),
  author: z
    .string()
    .default("club")
    .refine((id) => id === "club" || members.some((m) => m.id === id)),
  tag: z.string().default("随笔"),
  pinned: z.boolean().default(false),
  cover: z
    .string()
    .regex(/^\/[\w./-]+$/)
    .optional(),
});
const files = import.meta.glob("../posts/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;
export const notes = Object.entries(files).map(([path, text]) => {
  const slug = path.split("/").pop()!.slice(0, -3);
  const parts = text
    .replaceAll("\r\n", "\n")
    .match(/^---\n([\s\S]*?)\n---\n([\s\S]+)$/);
  if (!parts || !/^[a-z0-9-]+$/.test(slug))
    throw Error("Invalid Markdown: " + path);
  const meta = schema.parse(parse(parts[1]));
  return {
    ...meta,
    slug,
    body: parts[2],
    cover: meta.cover || "/cards/" + slug + ".png",
    minutes: Math.max(1, Math.ceil(parts[2].length / 400)),
  };
});
