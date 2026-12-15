import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { artworkFiles } from "./daily-artwork.mjs";

const receipt = ".git/wise-daily-review.json";
const notes = "lib/market-notes.json";
const check = (ok, message) => { if (!ok) throw Error(message); };
const hash = value => createHash("sha256").update(value).digest("hex");
const json = value => JSON.stringify(value, null, 2) + "\n";
const privateWrite = (path, value) => writeFileSync(path, json(value), { flag: "wx", mode: 0o600 });

export function reviewTemplate(base, before, after, read = readFileSync) {
  check(Array.isArray(before) && Array.isArray(after) && after.length > before.length &&
    isDeepStrictEqual(before, after.slice(0, before.length)), "审稿只接受新增的 Daily 记录");
  const assets = artworkFiles(after);
  const records = after.slice(before.length).map(note => {
    const { date, event, stage } = note;
    const images = {};
    for (const { name } of assets.filter(file => file.note === note)) {
      check(/^[a-z][a-z0-9-]+\.webp$/.test(name), "Daily 图片地址无效");
      images[name] = hash(read("public/images/daily/" + name));
    }
    const checks = { delta: "", evidence: "", falsifier: "", tradeoff: "" };
    if (stage === "preview" || stage === "result") Object.assign(checks, { chart: "", secondChart: "" });
    return { date, event, stage, noteSha256: hash(JSON.stringify(note)), images, decision: "", checks };
  });
  return { base, records };
}

// A matching hash proves which version was reviewed. It cannot establish the truth
// of a source, the quality of the analysis or whether an image is easy to read.
export function checkReview(review, expected, added) {
  check(review?.base === expected.base && Array.isArray(review.records) &&
    review.records.length === expected.records.length, "审稿缺失、数量错误或基线已变更");
  const used = new Set();
  for (const [i, target] of expected.records.entries()) {
    const { decision, checks, ...binding } = review.records[i];
    const label = target.event + " " + target.stage;
    check(isDeepStrictEqual({ ...binding, decision: "", checks: target.checks }, target),
      "审稿与当前稿件、阶段或配图不符，请重新审阅 " + label);
    check(decision === "approve", "尚未通过审稿或已退回 " + label);
    check(checks && isDeepStrictEqual(Object.keys(checks).sort(), Object.keys(target.checks).sort()),
      "审稿字段缺失或多余 " + label);
    for (const [key, text] of Object.entries(checks)) {
      const clean = typeof text === "string" ? text.normalize("NFKC").toLowerCase()
        .replace(/https?:\/\/\S+/g, "").replace(/[^\p{L}]/gu, "") : "";
      check(clean.length >= 12 && new Set(clean).size >= 6 &&
        !/待填|待补|占位|请填写|稍后补|同上|todo|tbd|placeholder|^(通过|已检查|已审核|无问题|符合要求)/.test(clean),
        "请填写具体审稿依据 " + label + " " + key);
      check(!used.has(clean), "审稿说明重复 " + label + " " + key);
      used.add(clean);
    }
    const note = added[i];
    check(note.sources.some(s => checks.evidence.includes(s.name)), "证据须注明原始来源名称 " + label);
    for (const [key, visual] of [["chart", note.visual], ["secondChart", note.secondVisual]]) {
      if (key in target.checks) check(visual?.rows.some(r => checks[key].includes(r.label)),
        "请结合图中具体项目说明用途 " + label + " " + key);
    }
  }
}

export function verifyDailyReview(base, before, after) {
  const info = lstatSync(receipt, { throwIfNoEntry: false });
  check(info?.isFile() && !(info.mode & 0o077), "缺少私有审稿签收，请运行 daily-review.mjs 并完成 --sign");
  const { review, sha256 } = JSON.parse(readFileSync(receipt, "utf8"));
  check(review && hash(json(review)) === sha256, "签收内容已被改动，请重新审阅");
  checkReview(review, reviewTemplate(base, before, after), after.slice(before.length));
  return sha256;
}

export function signReview(review, expected, added) {
  const returned = review.records?.some(record => record.decision === "return");
  if (!returned) checkReview(review, expected, added);
  // Explicit rejection also supersedes a previously signed copy of this batch.
  const tmp = receipt + "." + process.pid + ".tmp";
  privateWrite(tmp, { review, sha256: hash(json(review)) });
  renameSync(tmp, receipt);
  check(!returned, "本批已退回，请根据 tradeoff 修订并重新审阅");
}

function main([base, file, flag, ...rest]) {
  check(/^[0-9a-f]{40}$/.test(base) && file && (!flag || flag === "--sign") && !rest.length,
    "用法 node scripts/daily-review.mjs BASE_SHA /tmp/.../private-review.json [--sign]");
  const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 32*1024*1024 }).trim();
  check(lstatSync(".git").isDirectory() && realpathSync(git("rev-parse", "--absolute-git-dir")) === resolve(".git")
    && git("rev-parse", "HEAD") === base, "请在独立克隆根目录使用当前 BASE_SHA");
  const dir = realpathSync(dirname(resolve(file)));
  check(/^\/(?:private\/)?tmp(?:\/|$)/.test(dir) && dir !== resolve(".") && !dir.startsWith(resolve(".") + "/"),
    "审稿草稿请保存在仓库外的 /tmp 私有目录");
  // The first deployment has no notes file in main.
  const before = git("ls-tree", "--name-only", base, "--", notes) ? JSON.parse(git("show", base + ":" + notes)) : [];
  const after = JSON.parse(readFileSync(notes, "utf8"));
  const expected = reviewTemplate(base, before, after);
  if (!flag) {
    privateWrite(file, expected);
    return { file, records: expected.records.length, signed: false };
  }
  const info = lstatSync(file);
  check(info.isFile() && !(info.mode & 0o077), "审稿文件应为仅本人可读写的普通文件");
  const review = JSON.parse(readFileSync(file, "utf8"));
  signReview(review, expected, after.slice(before.length));
  return { records: expected.records.length, signed: true, receipt };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { console.log(JSON.stringify(main(process.argv.slice(2)), null, 2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
