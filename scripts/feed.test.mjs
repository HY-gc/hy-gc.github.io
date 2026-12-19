import test from "node:test";
import assert from "node:assert/strict";
import { parseFeed, members } from "./sync.mjs";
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
import { countVotes } from "./community.mjs";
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
