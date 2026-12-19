const repo = "HY-gc/hy-gc.github.io";
export function countVotes(reactions) {
  const ballot = new Map();
  for (const r of [...reactions].sort((a, b) => a.id - b.id)) {
    if (
      r.user?.id &&
      r.user.type !== "Bot" &&
      ["+1", "heart"].includes(r.content)
    )
      ballot.set(r.user.id, r.content);
  }
  const tab = [...ballot.values()].filter((v) => v === "+1").length;
  return { tab, space: ballot.size - tab };
}
export async function pages(path, limit = 10) {
  const output = [];
  for (let i = 1; i <= limit; i++) {
    const headers = { Accept: "application/vnd.github+json" };
    if (typeof process !== "undefined" && process.env.GH_TOKEN)
      headers.Authorization = "Bearer " + process.env.GH_TOKEN;
    const res = await fetch(
      "https://api.github.com/" +
        path +
        (path.includes("?") ? "&" : "?") +
        "per_page=100&page=" +
        i,
      { headers, signal: AbortSignal.timeout(12000) },
    );
    if (!res.ok) throw Error("GitHub HTTP " + res.status);
    const items = await res.json();
    output.push(...items);
    if (items.length < 100 || !res.headers.get("link")?.includes('rel="next"'))
      return output;
  }
  throw Error("Pagination limit reached");
}
export async function poll(issue) {
  if (!issue) return null;
  const counts = countVotes(
    await pages("repos/" + repo + "/issues/" + issue + "/reactions", 50),
  );
  return { ...counts, issue, updated: new Date().toISOString() };
}
export async function events(name) {
  const path = "repos/HY-gc/" + encodeURIComponent(name) + "/";

  const [commits, pulls, releases] = await Promise.all([
    pages(path + "commits"),
    pages(path + "pulls?state=all"),
    pages(path + "releases"),
  ]);
  return [
    ...commits.map((c) => ({
      kind: "提交",
      date: c.commit.author.date,
      title: c.commit.message.split("\n")[0],
      actor: c.author?.login || c.commit.author.name,
      url: c.html_url,
    })),
    ...pulls.map((p) => ({
      kind: "PR",
      date: p.created_at,
      title: p.title || "#" + p.number,
      actor: p.user.login,
      url: p.html_url,
    })),
    ...releases
      .filter((r) => r.published_at && !r.draft)
      .map((r) => ({
        kind: "发布",
        date: r.published_at,
        title: r.name || r.tag_name,
        actor: r.author.login,
        url: r.html_url,
      })),
  ].map((e) => ({ ...e, repo: name }));
}
