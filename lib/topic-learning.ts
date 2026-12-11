import { cryptoLearningHref } from "./crypto-learning";

export const etfLearningHref = "/etf";
export const usStocksLearningHref = "/us-stocks";
export const overseasLearningHref = "/overseas";

export const topicLearningPages = [
  { id: "etf", href: etfLearningHref, label: "ETF 投资入门" },
  { id: "us-stocks", href: usStocksLearningHref, label: "美股投资入门" },
  { id: "crypto", href: cryptoLearningHref, label: "加密资产入门" },
  { id: "cross-border-preparation", href: overseasLearningHref, label: "出海准备指南" },
] as const;

export function getTopicLearning(topicId?: string) {
  return topicLearningPages.find(page => page.id === topicId);
}
