import assert from "node:assert/strict";
import test from "node:test";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkReview, reviewTemplate, signReview, verifyDailyReview } from "../scripts/daily-review.mjs";

const base = "a".repeat(40);
const event = { date: "2026-12-01", event: "测试公司财报" };
const before = [{ ...event, stage: "preview", slug: "example" }];
const added = [
  { ...event, stage: "result", sources: [{ name: "测试公司现金流量表" }],
    visual: { rows: [{ label: "应收款" }] }, secondVisual: { rows: [{ label: "建设支出" }] } },
  { ...event, stage: "reaction", sources: [{ name: "模拟交易所行情" }] },
];
const after = [...before, ...added];
const image = name => Buffer.from(name);
const template = () => reviewTemplate(base, before, after, image);
const signed = () => {
  const review = template();
  review.records[0].decision = "approve";
  review.records[0].checks = {
    delta: "前瞻只知道合同规模，季报首次披露了客户实际付款进度",
    evidence: "测试公司现金流量表列出客户预收款和本季采购设备的支出",
    falsifier: "如果下季回款减少而设备投入不降，就要修正现金缺口判断",
    tradeoff: "剔除还没有签约的潜在订单，保留已经收到的预付款",
    chart: "把应收款和当期收入对照，观察客户结算速度",
    secondChart: "用建设支出对比经营现金流，解释资金缺口",
  };
  review.records[1].decision = "approve";
  review.records[1].checks = {
    delta: "原文只有经营数据，这次加上公告后首小时的成交区间",
    evidence: "模拟交易所行情提供收盘价与盘后首小时的价格变化",
    falsifier: "如果常规时段收盘回到原位，首轮买盘就没有延续",
    tradeoff: "财报公布前的股价变化与公告时点不匹配，单独标明",
  };
  return review;
};

test("each appended stage starts undecided, only lead stages review their three assets", () => {
  const expected = template();
  assert.equal(expected.records.length, 2);
  assert.equal(expected.records[0].decision, "");
  assert.deepEqual(Object.keys(expected.records[0].images), [
    "example-result-cover.webp", "example-result-chart.webp", "example-result-chart-2.webp",
  ]);
  assert.deepEqual(expected.records[1].images, {});
  assert.equal(expected.records[1].checks.chart, undefined);
  assert.throws(() => checkReview(expected, expected, added), /未通过/);
  checkReview(signed(), expected, added);
  assert.throws(() => reviewTemplate(base, before, added, image), /只接受新增/);
  assert.throws(() => reviewTemplate(base, before, before, image), /只接受新增/);
  const all = reviewTemplate(base, [], [...after, { ...event, stage: "review" }], image);
  assert.deepEqual(all.records.map(r => Object.keys(r.images).length), [3,3,0,0]);
});

test("missing, duplicated, generic and ungrounded checklists cannot approve a batch", () => {
  for (const breakReview of [
    r => r.records.pop(),
    r => r.records.reverse(),
    r => { r.records[1] = r.records[0]; },
    r => { r.records[1].decision = "return"; },
    r => { delete r.records[0].checks.secondChart; },
    r => { r.records[0].checks.delta = "已通过"; },
    r => { r.records[0].checks.delta = "TODO 请填写相对之前公布内容的主要不同"; },
    r => { r.records[1].checks.delta = r.records[0].checks.delta + "。2"; },
    r => { r.records[0].checks.evidence = "资料内容完整且我已核对公布的经营数据"; },
    r => { r.records[0].checks.chart = "应该仔细观察支付进度的季度变化走势"; },
    r => { r.records[0].checks.secondChart = "先比较客户结算周期和收入增长的关系"; },
  ]) {
    const review = signed();
    breakReview(review);
    assert.throws(() => checkReview(review, template(), added));
  }
});

test("changing the base, a stage, a source or any image invalidates the approval", () => {
  const verify = expected => checkReview(signed(), expected, added);
  assert.throws(() => verify(reviewTemplate("b".repeat(40), before, after, image)));
  for (const change of [
    rows => { rows[1].sources[0].name = "更正公告"; },
    rows => { rows[2].summary = "修订盘后数据"; },
  ]) {
    const rows = structuredClone(after);
    change(rows);
    assert.throws(() => verify(reviewTemplate(base, before, rows, image)), /重新审阅/);
  }
  for (const name of Object.keys(template().records[0].images)) {
    assert.throws(() => verify(reviewTemplate(base, before, after,
      path => image(path.endsWith(name) ? "changed" : path))), /重新审阅/);
  }
});

test("signed reviews stay private and returning a stage revokes a previous approval", () => {
  const cwd = process.cwd();
  const root = mkdtempSync(join(tmpdir(), "daily-review-"));
  try {
    process.chdir(root);
    mkdirSync(".git");
    mkdirSync("public/images/daily", { recursive: true });
    for (const name of Object.keys(template().records[0].images)) {
      const path = "public/images/daily/" + name;
      writeFileSync(path, image(path));
    }
    const receipt = ".git/wise-daily-review.json";
    const verify = () => verifyDailyReview(base, before, after);
    assert.throws(verify, /缺少私有审稿/);
    signReview(signed(), template(), added);
    assert.match(verify(), /^[a-f0-9]{64}$/);
    assert.equal(statSync(receipt).mode & 0o077, 0);
    writeFileSync(receipt, readFileSync(receipt, "utf8").replace("客户结算速度", "修改说明"));
    assert.throws(verify, /改动/);
    signReview(signed(), template(), added);
    const returned = signed();
    returned.records[1].decision = "return";
    assert.throws(() => signReview(returned, template(), added), /退回/);
    assert.throws(verify, /退回/);
  } finally {
    process.chdir(cwd);
    rmSync(root, { recursive: true, force: true });
  }
});
