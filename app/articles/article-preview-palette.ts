export type ArticlePreviewTone = "red" | "yellow" | "blue" | "green" | "orange";

const domainTones: Readonly<Record<string, ArticlePreviewTone>> = {
  etf: "blue",
  "us-stocks": "green",
  crypto: "orange",
  "cross-border": "red",
  ai: "blue",
  offers: "yellow",
  "site-guides": "blue",
  "extended-reading": "green",
};

export function getArticlePreviewTone(domainId: string | undefined): ArticlePreviewTone {
  return (domainId && domainTones[domainId]) || "blue";
}
