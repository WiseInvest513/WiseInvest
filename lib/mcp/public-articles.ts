import { getAllArticles, getArticleRoute, type AnyArticle } from "@/lib/articles";
import { getArticleIdByPath } from "@/lib/article-routes";
import { requiresLoginForContent } from "@/lib/content-access";

// Match the deployed article and Q&A snapshot. Never resolve user input as a file path.
let catalogue: ReadonlyMap<string, AnyArticle> | undefined;
export function publicArticles(): ReadonlyMap<string, AnyArticle> {
  if (!catalogue) {
    const articles = new Map<string, AnyArticle>();
    for (const article of getAllArticles()) {
      // A legacy category is not a permission. Only canonical published routes qualify.
      const path = getArticleRoute(article);
      if (getArticleIdByPath(path) === article.id && !requiresLoginForContent(path)) articles.set(article.id, article);
    }
    catalogue = articles;
  }
  return catalogue;
}
