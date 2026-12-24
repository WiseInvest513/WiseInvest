import { getArticleIdByPath, getArticleRoute } from "./article-routes";
import { resolveArticleReadingLocation } from "./article-reading-location";
import { getAllArticles } from "./articles";
import type { WealthItem } from "./wealth";

// Resolve article titles and chapter text on the server. A directory item stays body-free.
const chapters: Record<string, [string, string, string]> = {
  "chief-2026-12": ["开户教程", "zhifu", "h-3"],
  "gigamoney-2026-12": ["入金教程", "tengda-broker", "h-5"],
  "fosun-2026-12-boost": ["开户教程", "futu-broker", "h-6"],
  "bit-2026-12": ["任务核对", "bit-account-guide", "h-31"],
  "kraken-channel-2026-12": ["奖励核对", "kraken-referral-code", "h-5"],
  "kraken-ink-points": ["账户教程", "kraken-guide", "h-0"],
  "xstocks-xpoints": ["钱包签名", "crypto-wallet-permissions", "h-2"],
};

export function wealthReading(item: WealthItem) {
  const articles = getAllArticles();
  function lookup(href: string) {
    const id = getArticleIdByPath(href.split("#")[0]);
    const article = articles.find(a => a.id === id);
    if (!article) return;
    const { heading, href: target } = resolveArticleReadingLocation(article.content, href);
    return { title: article.title, heading, href: target };
  }
  const chapter = chapters[item.id];
  const supplement = chapter && lookup(getArticleRoute({ id: chapter[1] }) + "#" + chapter[2]);
  return {
    source: item.source ? undefined : lookup(item.href),
    tutorial: supplement && { ...supplement, label: chapter[0] },
  };
}
