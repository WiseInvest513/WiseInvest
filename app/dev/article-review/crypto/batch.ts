import "server-only";
import fs from "node:fs";
import path from "node:path";
import { getAllArticles } from "@/lib/articles";
import { parseFrontmatter, parseArticleGuideProfile } from "@/lib/articles-fs";
import type { ArticleGuideProfile } from "@/lib/articles-data";

export const previewPath = "/dev/article-review/crypto";
export const batchDate = "2026-12-10";

const groups = [
  { title: "买币与资产入门",
    existing: ["crypto-first-steps", "crypto-buying-platforms", "how-to-buy-bitcoin", "crypto-market-basics", "crypto-first-spot-trade", "crypto-cost-and-profit"] },
  { title: "交易所注册与账户",
    existing: ["okx-guide", "bitget-exchange", "bitget-referral", "biance-guide", "bybit-guide", "gate-exchange-guide", "binance-referral", "crypto-account-security"] },
  { title: "入金、回款与钱包",
    existing: ["crypto-c2c-funding", "crypto-c2c-freeze", "crypto-selling-and-cashout", "kraken-guide", "crypto-transfer-basics", "crypto-explorer-reading", "crypto-wallet-first-use", "crypto-wallet-permissions"] },
  { title: "稳定币与交易基础",
    existing: ["crypto-stablecoin-basics", "crypto-spot-futures", "crypto-practice-check"] },
];

export const reviewStages = ["入门", "注册", "使用", "售后"] as const;
type DraftEntry = {
  id: string;
  stage: typeof reviewStages[number];
  origin: "拆稿" | "补缺";
  missing: string;
};

const firstBatch: DraftEntry[] = [
  { id: "eth-purchase", stage: "入门", origin: "补缺", missing: "同单成交与净收明细、钱包收款回执和独立封面。" },
  { id: "altcoins-explained", stage: "入门", origin: "补缺", missing: "正式列表封面。" },
  { id: "crypto-exchange-app-download", stage: "注册", origin: "补缺", missing: "相同地区下官网到商店或安卓分发页的真机截图，保留发布者和产品名。" },
  { id: "binance-first-deposit", stage: "使用", origin: "拆稿", missing: "链上转入后币安已记账且可用的记录，以及同一账户划转前后的余额。" },
  { id: "okx-c2c-buy-usdt", stage: "使用", origin: "拆稿", missing: "同一笔 100 USDT 订单的脱敏支付扣款凭证和独立资金账户明细。" },
  { id: "kraken-bank-withdrawal", stage: "使用", origin: "拆稿", missing: "众安美元和 iFAST 欧元两条路线各自对应的脱敏银行入账流水。" },
  { id: "btc-hardware-wallet", stage: "使用", origin: "补缺", missing: "设备核对收款地址、平台实际发出及同一笔 BTC 到账的脱敏图组。" },
  { id: "exchange-yield-mechanics", stage: "使用", origin: "补缺", missing: "同一产品的申购、派息与赎回流水，保留对应时间和到账钱包。" },
];

function readDraftIndex(): DraftEntry[] {
  const entries = [...firstBatch];
  for (const team of ["1", "2", "3", "4"]) {
    const filename = path.join(process.cwd(), "docs/reviews/crypto-seo-2026-12-10", `wave2-${team}.json`);
    if (!fs.existsSync(filename)) continue;
    const { articles } = JSON.parse(fs.readFileSync(filename, "utf8"));
    for (const entry of articles as DraftEntry[]) {
      if (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(entry.id) &&
          reviewStages.includes(entry.stage) && ["拆稿", "补缺"].includes(entry.origin)) entries.push(entry);
    }
  }
  return entries;
}

export type ReviewArticle = {
  id: string; title: string; summary: string; content: string;
  date?: string; imageLayout?: string; guideProfile?: ArticleGuideProfile; editorialNotes?: string[];
};

function readDraft(id: string): ReviewArticle | undefined {
  const directory = path.join(process.cwd(), ".article-drafts", id);
  // Some editors have composed article.md; others are still editing the manuscript.
  const files = ["article.md", "body.md", "manuscript.md"]
    .map(name => path.join(directory, name))
    .filter(file => fs.existsSync(file))
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
  if (!files.length) return;
  const planFile = path.join(directory, "plan.json");
  if (!fs.existsSync(planFile)) return;
  const plan = JSON.parse(fs.readFileSync(planFile, "utf8"));
  const { meta, content } = parseFrontmatter(fs.readFileSync(files[0], "utf8"));
  const editorialNotes: string[] = [];
  const body = content.trim().replace(/^# [^\n]+\n/, "").replace(
    /^>[\t ]*(?:\*\*|【)?(?:内部图位|内部稿状态|内部发布前检查|编辑图位|图位)[^\n]*(?:\r?\n>[^\n]*)*/gm,
    (note) => {
      editorialNotes.push(note.replace(/^>[\t ]*/gm, "").replace(/\*\*/g, "").trim());
      return "";
    },
  ).trim();
  if (!body) return;
  return { id, title: meta.title || plan.title, summary: meta.summary || plan.summary,
    content: body, date: meta.date || plan.date, imageLayout: meta.imageLayout,
    guideProfile: parseArticleGuideProfile(meta) ?? plan.guide, editorialNotes };
}

export function getCommissionedReviewDraft(id: string) {
  if (id === "kraken-december-2026") return readDraft(id);
}

export function getReviewBatch() {
  const published = getAllArticles();
  const byId = new Map(published.map(article => [article.id, article]));
  const seen = new Set(byId.keys());
  const drafts = readDraftIndex().flatMap(entry => {
    if (seen.has(entry.id)) return [];
    const article = readDraft(entry.id);
    if (!article) return [];
    seen.add(entry.id);
    return [{ ...article, stage: entry.stage, origin: entry.origin, missing: entry.missing }];
  });
  const sections = groups.map(group => ({
    title: group.title,
    existing: group.existing.flatMap(id => byId.get(id) ?? []),
  }));
  return { published, sections, drafts };
}
