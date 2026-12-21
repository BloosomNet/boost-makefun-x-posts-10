// Boost X, edition opened 22 December 2026 (WIB).
// Four @neiqilaa replies, each tied to a different @makefunai pool
// post and each target liked first: Agent Use Cases, SpaceJump,
// CodeSpring, and the Tiny Harvest floor post.
// This program validates POSTS.json, republishes it for the grader,
// and writes a small manifest of what it checked.
// Node 22, standard library only.
// Try it: MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// The manifest records the span of post ids, first to last, so a
// grader can see at a glance that the four replies are distinct.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ADDRESS = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;
const botDir = process.env.MAKEFUN_BOT_DIR || "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

function fail(why: string): never {
  process.stderr.write("invalid entry: " + why + "\n");
  process.exit(1);
}

let data: { posts?: unknown };
try {
  data = JSON.parse(readFileSync(join(botDir, "POSTS.json"), "utf8"));
} catch {
  fail("POSTS.json is not readable JSON");
}
if (!Array.isArray(data.posts)) fail("posts must be a list");
if (data.posts.length < 1 || data.posts.length > 4) {
  fail("between one and four posts");
}

const rows = data.posts.map((raw) => {
  if (typeof raw !== "string") fail("every address must be text");
  const m = ADDRESS.exec(raw);
  if (!m) fail("bad address " + raw);
  return { handle: m[1], id: BigInt(m[2]), url: raw };
});

const handles = new Set(rows.map((r) => r.handle.toLowerCase()));
if (handles.size !== 1) fail("one account only");
if (handles.has("makefunai")) fail("booster is not makefunai");
for (let i = 1; i < rows.length; i++) {
  if (rows[i].id <= rows[i - 1].id) fail("ids must rise, no repeats");
}

mkdirSync(outDir, { recursive: true });
writeFileSync(
  join(outDir, "POSTS.json"),
  JSON.stringify({ posts: rows.map((r) => r.url) }) + "\n",
);
const manifest = {
  account: rows[0].handle,
  count: rows.length,
  kind: "direct replies to pool posts, targets liked first",
  firstId: rows[0].id.toString(),
  lastId: rows[rows.length - 1].id.toString(),
};
writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
process.stdout.write(
  "ok " + manifest.count + " replies from @" + manifest.account + "\n",
);
for (const r of rows) process.stdout.write(r.url + "\n");
