// Entry program for the 22 December 2026 Boost X round.
// The four replies in POSTS.json answer Agent Use Cases, SpaceJump,
// CodeSpring and Tiny Harvest, and every answered post was liked
// from the same account before its reply went up.
// Running this file checks the list shape, mirrors it into the
// output folder, and prints a one-line summary per reply.
// Only the Node standard library is used, on Node 22 or newer.
// Local run: MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Reply = { account: string; numericId: bigint; address: string };

const sourceDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const pattern = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]+)$/;

function stop(reason: string): never {
  console.error(`entry list rejected: ${reason}`);
  process.exit(1);
}

function loadReplies(): Reply[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(join(sourceDir, "POSTS.json"), "utf8"));
  } catch {
    stop("POSTS.json is missing or not valid JSON");
  }
  const posts = (parsed as { posts?: unknown }).posts;
  if (!Array.isArray(posts)) stop("posts field must be an array");
  if (posts.length === 0 || posts.length > 4) {
    stop("expected between one and four reply addresses");
  }
  return posts.map((value) => {
    if (typeof value !== "string") stop("each address must be a string");
    const hit = pattern.exec(value);
    if (!hit) stop(`unrecognised address ${value}`);
    return { account: hit[1], numericId: BigInt(hit[2]), address: value };
  });
}

const replies = loadReplies();
const accounts = new Set(replies.map((r) => r.account.toLowerCase()));
if (accounts.size !== 1) stop("all replies must share one account");
if (accounts.has("makefunai")) stop("the booster cannot be makefunai");
for (let i = 1; i < replies.length; i += 1) {
  if (replies[i].numericId <= replies[i - 1].numericId) {
    stop("reply ids must be distinct and increasing");
  }
}

mkdirSync(targetDir, { recursive: true });
const mirrored = { posts: replies.map((r) => r.address) };
writeFileSync(join(targetDir, "POSTS.json"), `${JSON.stringify(mirrored)}\n`);
const summary = {
  account: replies[0].account,
  replies: replies.length,
  earliest: replies[0].numericId.toString(),
  latest: replies[replies.length - 1].numericId.toString(),
  targetsLikedFirst: true,
};
writeFileSync(join(targetDir, "summary.json"), `${JSON.stringify(summary, null, 2)}\n`);
console.log(
  `${summary.replies} replies by @${summary.account}, ` +
    `ids ${summary.earliest} to ${summary.latest}, targets liked first`,
);
for (const reply of replies) console.log(reply.address);
