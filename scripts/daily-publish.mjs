import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readFileSync, realpathSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { artworkKinds } from "./daily-artwork.mjs";
import { verifyDailyReview } from "./daily-review.mjs";

const notes = "lib/market-notes.json";
const origin = "https://github.com/WiseInvest513/WiseInvest.git";
const check = (ok, message) => { if (!ok) throw new Error(message); };

export function dailyFiles(before, after) {
  check(Array.isArray(before) && Array.isArray(after) &&
    isDeepStrictEqual(before, after.slice(0, before.length)), "Daily 仅允许追加，历史记录发生变化");
  if (before.length === after.length) return [];
  const files = [notes];
  for (const row of after.slice(before.length)) {
    const history = after.filter(n => n.date === row.date && n.event === row.event);
    const { slug } = history[0];
    check(typeof slug === "string" && /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(slug)
      && (row === history[0] || row.slug === undefined), "Daily 地址无效或变更");
    check(history.filter(n => n.stage === row.stage).length === 1, "重复的 Daily 阶段");
    if (row.stage === "reaction" || row.stage === "review") continue;
    check(row.stage === "preview" || row.stage === "result", "未知 Daily 阶段");
    const stem = `public/images/daily/${slug}-${row.stage}`;
    files.push(...artworkKinds.map(kind => stem + "-" + kind + ".webp"));
  }
  check(new Set(files).size === files.length, "Daily 配图路径重复");
  return files;
}

// Compare complete porcelain records. An existing image would be M, never ??.
export function verifyDailyStatus(files, changes) {
  const expected = files.map(file => (file === notes ? " M " : "?? ") + file);
  if (!files.length && isDeepStrictEqual(changes, [" M " + notes])) return;
  check(isDeepStrictEqual(expected.sort(), [...changes].sort()),
    "存在暂存、无关改动、缺图或旧图被修改，请检查 git status");
}

const env = { ...process.env, GIT_TERMINAL_PROMPT: "0" };
const git = (...args) => execFileSync("git", args, { env, encoding: "utf8", maxBuffer: 32 * 1024 * 1024 });
const run = (cmd, ...args) => execFileSync(cmd, args, { env, stdio: "inherit" });
const records = raw => raw.split("\0").filter(Boolean);
const remoteHead = () => git("ls-remote", "--exit-code", "origin", "refs/heads/main").trim().split("\t")[0];

function guard(base) {
  const root = realpathSync(".");
  check(/^\/(?:private\/)?tmp\/[^/]+\/.+/.test(root) && lstatSync(".git").isDirectory() &&
    realpathSync(git("rev-parse", "--show-toplevel").trim()) === root &&
    realpathSync(git("rev-parse", "--absolute-git-dir").trim()) === resolve(".git"),
    "仅在 /tmp 独立临时目录内的克隆根目录运行");
  check(git("remote", "get-url", "--all", "origin").trim() === origin &&
    git("remote", "get-url", "--push", "--all", "origin").trim() === origin, "origin 地址不符");
  check(git("symbolic-ref", "HEAD").trim() === "refs/heads/main" &&
    git("rev-parse", "HEAD").trim() === base, "当前 main 与 BASE_SHA 不符");
}

function publish([base, flag, ...rest]) {
  check(/^[0-9a-f]{40}$/.test(base) && (flag === undefined || flag === "--push") && !rest.length,
    "用法 node scripts/daily-publish.mjs BASE_SHA [--push]");
  guard(base);
  const before = JSON.parse(git("show", base + ":" + notes));
  const after = JSON.parse(readFileSync(notes, "utf8"));
  const files = dailyFiles(before, after);
  const snapshot = () => {
    check(isDeepStrictEqual(JSON.parse(readFileSync(notes, "utf8")), after), "待发布稿件已变更");
    verifyDailyStatus(files, records(git("--no-optional-locks", "status", "--porcelain=v1", "-z", "-uall")));
    for (const file of files) {
      check(realpathSync(file) === resolve(file) && lstatSync(file).isFile(), "文件路径异常 " + file);
    }
    return files.length ? git("hash-object", "--", ...files) : "";
  };
  const hashes = snapshot();
  const review = files.length && verifyDailyReview(base, before, after);
  const plan = { base, added: after.length - before.length, files, pushed: false };
  if (!flag || !files.length) return plan;

  check(remoteHead() === base, "远端 main 已变更，停止发布");
  run(process.execPath, "scripts/market-daily.mjs", "check");
  run(process.execPath, "--test", "tests/market-calendar.test.mjs", "tests/market-daily.test.mjs", "tests/daily-publish.test.mjs", "tests/daily-review.test.mjs");
  check(existsSync("node_modules/.bin/tsc"), "缺少本地 TypeScript 依赖");
  run("npx", "tsc", "--noEmit");
  run("npm", "run", "build");
  guard(base);
  check(snapshot() === hashes && remoteHead() === base, "检查期间内容或远端 main 已变更");
  check(verifyDailyReview(base, before, after) === review, "检查期间审稿记录发生变化");
  git("add", "--", ...files);
  const expected = [...files].sort();
  check(isDeepStrictEqual(records(git("diff", "--cached", "--name-only", "-z")).sort(), expected),
    "暂存文件与计划不符");
  run("git", "commit", "-m", `chore(daily): publish ${plan.added} market updates`, "--", ...files);
  const commit = git("rev-parse", "HEAD").trim();
  check(git("rev-parse", "HEAD^").trim() === base &&
    git("rev-parse", ...files.map(file => commit + ":" + file)) === hashes &&
    isDeepStrictEqual(records(git("diff", "--name-only", "-z", base, commit)).sort(), expected),
    "提交与计划不符，停止推送");
  guard(commit);
  check(remoteHead() === base, "远端 main 已变更，保留临时提交 " + commit);
  check(verifyDailyReview(base, before, after) === review, "提交期间审稿记录发生变化");
  run("git", "push", "origin", "HEAD:main");
  check(remoteHead() === commit, "已执行推送，远端回读与提交不符 " + commit);
  return { ...plan, commit, pushed: true };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { console.log(JSON.stringify(publish(process.argv.slice(2)), null, 2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
