import { notFound, permanentRedirect } from "next/navigation";
import { getArticleByRoute, getArticleRoute } from "@/lib/articles";
import { withArticleQuery } from "@/lib/article-routes";
import { buildArticleMetadata, renderArticlePage } from "../../article-page";

// The same canonical URL can return a full article or a metered preview.
export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ categoryId: string; uid: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props) {
  const { categoryId, uid } = await params;
  const article = getArticleByRoute(categoryId, uid);
  return article ? buildArticleMetadata(article) : {};
}

export default async function ArticlePage({ params, searchParams }: Props) {
  const [{ categoryId, uid }, query] = await Promise.all([params, searchParams]);
  const article = getArticleByRoute(categoryId, uid);
  if (!article) notFound();

  const canonical = getArticleRoute(article);
  if (canonical !== `/articles/${categoryId}/${uid}`) {
    permanentRedirect(withArticleQuery(canonical, query));
  }
  return renderArticlePage(article, query);
}
