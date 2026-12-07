import { notFound, permanentRedirect } from "next/navigation";
import { getArticleByRoute, getArticleRoute } from "@/lib/articles";
import { articleUrlRegistry, withArticleQuery } from "@/lib/article-routes";

export const dynamicParams = false;
export function generateStaticParams() {
  return Object.values(articleUrlRegistry).flatMap(entry => entry.legacyPaths.flatMap(path => {
    const match = path.match(/^\/articles\/([^/]+)\/([^/]+)$/);
    return match ? [{ categoryId: match[1], uid: match[2] }] : [];
  }));
}

export default async function LegacyArticlePage({ params, searchParams }: {
  params: Promise<{ categoryId: string; uid: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { categoryId, uid } = await params;
  const article = getArticleByRoute(categoryId, uid);
  if (!article) notFound();
  permanentRedirect(withArticleQuery(getArticleRoute(article), await searchParams));
}
