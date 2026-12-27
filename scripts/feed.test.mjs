import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { countVotes, pages, poll } from "./community.mjs";
import { renderMarkdown } from "../src/lib/markdown.ts";
import { beijingDay } from "../src/lib/date.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { parseFeed, members, readCache, sync, repos } from "./sync.mjs";
test("RSS keeps dated web articles and strips markup", async () => {
  const result = await parseFeed(
    `<rss version="2.0"><channel><item><title>A</title><pubDate>2026-12-12</pubDate><link>https://example.org/a</link><description><![CDATA[<b>text</b>]]></description></item><item><title>B</title><link>data:,invalid</link><pubDate>2026-12-12</pubDate></item></channel></rss>`,
    "a",
  );
  assert.equal(result.length, 1);
  assert.equal(result[0].summary, "text");
});
test("Atom entries", async () => {
  const [post] = await parseFeed(
    '<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>一</title><updated>2026-12-18T00:00:00Z</updated><link href="https://example.org/1"/></entry></feed>',
    "b",
  );
  assert.equal(post.author, "b");
});
test("member identifiers must be unique", () => {
  const m = {
    id: "a",
    name: "A",
    blog: "https://example.org",
    avatar: "/git.svg",
  };
  assert.equal(members.safeParse([m, m]).success, false);
});
test("one latest valid reaction per voter, ignore bots and other reactions", () => {
  const reactions = [
    { id: 4, user: { id: 22 }, content: "heart" },
    { id: 3, user: { id: 11 }, content: "heart" },
    { id: 2, user: { id: 11 }, content: "+1" },
    { id: 6, user: { id: 22 }, content: "rocket" },
    { id: 7, user: { id: 31, type: "Bot" }, content: "+1" },
  ];
  assert.deepEqual(countVotes(reactions), { tab: 0, space: 2 });
  assert.deepEqual(countVotes(reactions.filter((r) => r.id !== 3)), {
    tab: 1,
    space: 1,
  });
  assert.deepEqual(countVotes([]), { tab: 0, space: 0 });
});

const next = { headers: { link: '<https://api.github.com/next>; rel="next"' } };
test("pagination keeps fetched pages and reports truncation", async (t) => {
  const warn = t.mock.fn();
  t.mock.method(globalThis, "fetch", async (url) => {
    const n = new URL(url).searchParams.get("page");
    assert.match(url, /state=all&per_page=100/);
    return Response.json(Array(100).fill(n), next);
  });
  const items = await pages("pulls?state=all", 2, warn);
  assert.equal(items.length, 200);
  assert.equal(items.at(-1), "2");
  assert.deepEqual(warn.mock.calls[0].arguments, ["pulls?state=all", 200]);
});
test("poll counts latest valid votes across pages and skips unset issue", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async (url) => {
    assert.match(url, /issues\/2\/reactions/);
    return url.endsWith("page=1")
      ? Response.json(
          Array.from({ length: 100 }, (_, i) => ({
            id: i,
            user: { id: i + 1 },
            content: "+1",
          })),
          next,
        )
      : Response.json([{ id: 101, user: { id: 2 }, content: "heart" }]);
  });
  assert.equal(await poll(null), null);
  const vote = await poll(2);
  assert.equal(request.mock.callCount(), 2);
  assert.deepEqual([vote.tab, vote.space, vote.partial], [99, 1, false]);
});
function workspace(t) {
  const cwd = process.cwd();
  const dir = mkdtempSync(join(tmpdir(), "hygc-"));
  t.after(() => {
    process.chdir(cwd);
    rmSync(dir, { recursive: true, force: true });
  });
  process.chdir(dir);
  mkdirSync(".cache");
  mkdirSync("data");
  t.mock.method(console, "warn", () => {});
}
test("cache recovers from invalid JSON and malformed sections", (t) => {
  workspace(t);
  const empty = { activity: {}, feeds: {}, projects: [], vote: null };
  assert.deepEqual(readCache(), empty);
  writeFileSync(".cache/site.json", "{");
  assert.deepEqual(readCache(), empty);
  writeFileSync(
    ".cache/site.json",
    JSON.stringify({
      activity: { repo: [{ date: "bad" }] },
      feeds: null,
      vote: { tab: -1 },
      projects: {},
    }),
  );
  assert.deepEqual(readCache(), { ...empty, activity: { repo: [] } });
});
function seedRepositoryCache() {
  const projects = [
    { name: "example", language: null, description: null, stars: 1 },
  ];
  const activity = {
    example: [
      {
        date: "2026-12-01T00:00:00Z",
        kind: "PR",
        actor: "A",
        repo: "example",
        url: "https://example.org/",
        title: "A",
      },
    ],
  };
  writeFileSync(".cache/site.json", JSON.stringify({ projects, activity }));
  return { projects, activity };
}
const fork = {
  name: "fork",
  description: null,
  language: null,
  fork: true,
  stargazers_count: 0,
};
const invalidRepo = {
  ...fork,
  name: "example",
  fork: false,
  stargazers_count: -1,
};
for (const [label, response] of [
  ["only forks pass validation", [fork, invalidRepo]],
  ["all repositories fail validation", [invalidRepo]],
]) {
  test("sync warns and preserves both caches when " + label, async (t) => {
    workspace(t);
    const cached = seedRepositoryCache();
    const request = t.mock.method(globalThis, "fetch", async (url) =>
      Response.json(url.includes("/orgs/") ? response : []),
    );
    await sync();
    assert.deepEqual(readCache(), { ...cached, feeds: {}, vote: null });
    assert.equal(request.mock.callCount(), 1);
    assert.ok(
      console.warn.mock.calls.some((call) =>
        call.arguments
          .join(" ")
          .includes("keeping cached projects and activity"),
      ),
    );
  });
}
for (const [label, response] of [
  ["only valid forks", [fork]],
  ["an empty list", []],
]) {
  test("sync clears projects and activity for " + label, async (t) => {
    workspace(t);
    seedRepositoryCache();
    t.mock.method(globalThis, "fetch", async () => Response.json(response));
    await sync();
    assert.deepEqual(readCache(), {
      projects: [],
      activity: {},
      feeds: {},
      vote: null,
    });
    assert.equal(console.warn.mock.callCount(), 0);
  });
}
test("sync retains cached activity on HTTP error", async (t) => {
  workspace(t);
  const { projects, activity } = seedRepositoryCache();
  assert.equal(
    repos.safeParse([{ ...projects[0], fork: false, stargazers_count: 1 }])
      .success,
    true,
  );
  t.mock.method(globalThis, "fetch", async (url) =>
    url.includes("/orgs/")
      ? Response.json([{ ...projects[0], fork: false, stargazers_count: 1 }])
      : new Response(null, { status: 503 }),
  );
  await sync();
  assert.deepEqual(readCache(), { projects, activity, feeds: {}, vote: null });
});
test("Markdown TOC uses inline labels and preserves rendered formatting", () => {
  const { headings, html } = renderMarkdown(
    "# Skip\n## **粗体** [链接](https://example.org) `code` $x$\n### **重复**\n#### Skip",
  );
  assert.deepEqual(headings, [
    { id: "section-1", title: "粗体 链接 code x" },
    { id: "section-2", title: "重复" },
  ]);
  assert.match(html, /<h2 id="section-1"><strong>粗体<\/strong>/);
});
test("Beijing calendar day and archive year cross UTC midnight", () => {
  assert.equal(beijingDay("2025-12-31T15:59:59Z"), "2025-12-31");
  assert.equal(beijingDay("2025-12-31T16:00:00Z"), "2026-01-01");
  assert.equal(beijingDay("2025-12-31"), "2025-12-31");
});
test("sync warns and retains capped commits alongside other activity", async (t) => {
  workspace(t);
  const date = "2026-12-01T00:00:00Z";
  const url = "https://example.org/";
  t.mock.method(globalThis, "fetch", async (path) => {
    if (path.includes("/orgs/"))
      return Response.json([
        {
          name: "repo",
          description: null,
          language: null,
          fork: false,
          stargazers_count: 0,
        },
      ]);
    if (path.includes("/commits"))
      return Response.json(
        Array(100).fill({
          commit: { author: { name: "A", date }, message: "Commit" },
          html_url: url,
        }),
        next,
      );
    if (path.includes("/pulls"))
      return Response.json([
        { created_at: date, title: "PR", user: { login: "A" }, html_url: url },
      ]);
    return Response.json([]);
  });
  await sync();
  const { activity } = readCache();
  assert.equal(activity.repo.length, 1001);
  assert.equal(activity.repo.at(-1).kind, "PR");
  assert.match(
    console.warn.mock.calls[0].arguments.join(" "),
    /pagination limit.*repo\/commits.*1000/,
  );
});
test("sync validates all repository pages, skips bad items and filters forks", async (t) => {
  workspace(t);
  const seen = [];
  const repo = (n) => ({
    name: "repo-" + n,
    description: null,
    language: "JS",
    fork: false,
    stargazers_count: n,
  });
  t.mock.method(globalThis, "fetch", async (path) => {
    const url = new URL(path);
    if (url.pathname !== "/orgs/HY-gc/repos") return Response.json([]);
    seen.push(url.searchParams.get("page"));
    assert.equal(url.searchParams.get("sort"), "pushed");
    assert.equal(url.searchParams.get("per_page"), "100");
    if (seen.length === 1)
      return Response.json(
        Array.from({ length: 100 }, (_, i) => repo(i)),
        next,
      );
    return Response.json([
      repo(100),
      { ...repo(101), fork: true },
      { ...repo(102), stargazers_count: -1 },
      repo(103),
    ]);
  });
  await sync();
  const { projects, activity } = readCache();
  assert.deepEqual(seen, ["1", "2"]);
  assert.equal(projects.length, 102);
  assert.deepEqual(
    projects.slice(-2).map((p) => p.stars),
    [100, 103],
  );
  assert.deepEqual(activity["repo-103"], []);
  assert.match(
    console.warn.mock.calls[0].arguments.join(" "),
    /GitHub repository 102 stargazers_count/,
  );
});
test("cache keeps valid siblings of malformed projects, articles and events", (t) => {
  workspace(t);
  const url = "https://example.org/";
  const date = "2026-01-01T00:00:00Z";
  const project = { name: "repo", language: null, description: null, stars: 1 };
  const post = {
    author: "a",
    title: "Post",
    link: url,
    date,
    summary: "",
    tag: "RSS",
  };
  const event = {
    kind: "PR",
    actor: "A",
    title: "Change",
    date,
    repo: "repo",
    url,
  };
  writeFileSync(
    ".cache/site.json",
    JSON.stringify({
      projects: [null, project],
      feeds: {
        a: { source: url, items: [post, { ...post, date: "bad" }] },
        b: null,
      },
      activity: { repo: [{ ...event, url: "bad" }, event] },
    }),
  );
  const cache = readCache();
  assert.deepEqual(cache.projects, [project]);
  assert.deepEqual(cache.feeds.a.items, [post]);
  assert.deepEqual(cache.activity.repo, [event]);
  const warnings = console.warn.mock.calls
    .map((call) => call.arguments.join(" "))
    .join("\n");
  for (const label of ["cached project", "feed item", "activity event"])
    assert.ok(warnings.includes(label));
});
test("TOC skips empty image labels without consuming section numbers", () => {
  const { html, headings } = renderMarkdown(
    "## ![](/image.png)\n### ![图示](/figure.png)\n## ![ ](/image.png)\n### 正文",
  );
  assert.deepEqual(headings, [
    { id: "section-1", title: "图示" },
    { id: "section-2", title: "正文" },
  ]);
  assert.match(html, /<h2><img/);
  assert.match(html, /<h3 id="section-2">正文/);
});
