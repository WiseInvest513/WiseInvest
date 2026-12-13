import { getArticleListCover } from "./article-covers";
import { articleCategoryIcons } from "./article-icons";
import { getArticleRoute } from "./article-routes";
import { getAllArticles } from "./articles";
import { tweets } from "./data";
import type { WealthItem } from "./wealth";

// Project only public card fields. Never send article bodies to the directory.
export const mindsetIds = ["passive-millionaire", "crypto-cost-and-profit"];
const guideIds = {
  all: ["crypto-cost-and-profit", "bank-fx-transfer-cost", "crypto-wallet-permissions"],
  exchange: ["crypto-cost-and-profit", "crypto-spot-futures", "kraken-review"],
  broker: ["bank-broker-funding-details", "bank-fx-transfer-cost", "us-stock-platform-comparison"],
  web3: ["crypto-wallet-permissions", "usdt-transfer-fees"],
};
const selectedIds = new Set([...mindsetIds, ...Object.values(guideIds).flat()]);
const articles = new Map(getAllArticles().filter(article => selectedIds.has(article.id))
  .map(article => [article.id, {
    id: article.id, title: article.title, description: article.summary,
    href: getArticleRoute(article), image: getArticleListCover(article.id) ?? articleCategoryIcons.strategy,
    keywords: article.id === "crypto-cost-and-profit" ? "学习文章 交易成本" : "学习文章", topic: "mindset" as const,
  }]));

const guidesFor = (ids: string[]) => ids.flatMap(id => articles.get(id) ?? []);
export const wealthGuides = {
  all: guidesFor(guideIds.all), exchange: guidesFor(guideIds.exchange),
  broker: guidesFor(guideIds.broker), web3: guidesFor(guideIds.web3),
};
export const wealthMindset: WealthItem[] = [
  ...mindsetIds.flatMap(id => articles.get(id) ?? []),
  ...[
    { id: 58, description: "把过去一年赚到的钱分一分，哪些靠自己的技能，哪些来自市场行情？" },
    { id: 21, description: "哪些事今天花一份时间，明天还能接着积累？从自己的工作和投资里找例子。" },
    { id: 71, description: "回看一次错过的机会，想想当时缺的是信息、判断，还是可以承担的预算。" },
  ].flatMap<WealthItem>(({ id, description }) => {
    const tweet = tweets.find(post => post.id === id);
    return tweet ? [{
      id: "x-" + id, topic: "mindset", title: tweet.title, description, href: tweet.link,
      image: articleCategoryIcons.strategy, source: "X 原帖", keywords: "Wise " + tweet.category,
    }] : [];
  }),
];
