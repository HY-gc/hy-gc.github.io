import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { Post, authors } from "../lib/site";
export default function Feed({
  posts,
  people,
}: {
  posts: Post[];
  people: typeof authors;
}) {
  const [selected, set] = useState<string[]>([]);
  const [query, search] = useState("");
  const reduced = useReducedMotion();
  const shown = posts.filter(
    (p) =>
      (!selected.length || selected.includes(p.author)) &&
      [p.title, p.summary, p.tag]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  return (
    <>
      <div className="pills">
        <button aria-pressed={!selected.length} onClick={() => set([])}>
          全部
        </button>
        {people.map((p) => (
          <button
            key={p.id}
            title={p.bio}
            aria-pressed={selected.includes(p.id)}
            onClick={() =>
              set((prev) =>
                prev.includes(p.id)
                  ? prev.filter((x) => x !== p.id)
                  : [...prev, p.id],
              )
            }
          >
            <img
              src={p.avatar}
              alt=""
              onError={(e) => (e.currentTarget.src = "/git.svg")}
            />
            {p.name}
          </button>
        ))}
      </div>
      <div className="bar">
        <span aria-live="polite">{shown.length} 篇文章</span>
        <input
          type="search"
          placeholder="搜索标题、摘要或标签"
          aria-label="搜索文章"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </div>
      {shown.map((p) => {
        const author = people.find((a) => a.id === p.author)!;
        return (
          <motion.article
            className="post"
            key={p.link}
            layout={!reduced}
            initial={false}
          >
            <time>{p.date.slice(0, 10)}</time>
            <div>
              <a className="headline" href={p.link}>
                {p.title} {p.author === "club" ? "→" : "↗"}
              </a>
              <p>{p.summary}</p>
              <a
                className="by"
                href={
                  author.id === "club"
                    ? "/about/"
                    : "/members/" + author.id + "/"
                }
              >
                <img src={author.avatar} alt="" />
                {author.name}
              </a>
            </div>
            <span>{p.tag}</span>
          </motion.article>
        );
      })}
      {!shown.length && (
        <p className="py-12 text-neutral-400">
          没有匹配的文章，换个关键词或作者试试。
        </p>
      )}
    </>
  );
}
