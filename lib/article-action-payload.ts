import registry from "./article-url-registry.json";
import { getArticleRoute } from "./article-routes";
import { actions, type ArticleAction } from "./site-actions";

export function canonicalArticle(id: unknown) {
  if (typeof id !== "string" || !Object.hasOwn(registry, id)) return;
  return getArticleRoute({ id });
}

export function articlePayload(n: string, path: string, props: Record<string, unknown> | undefined) {
  if (!n.startsWith("article_") || !actions.includes(n.slice(8) as ArticleAction)) return;
  const article = props?.article, placement = props?.placement;
  if (typeof article !== "string" || typeof placement !== "string" ||
      !["body","footer","series"].includes(placement) || canonicalArticle(article) !== path) return;
  return { n, path, p: { article, placement } };
}
