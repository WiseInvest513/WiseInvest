import { buildReadingSeries, latestReadingRecord, type ReadingRecord, type ReadingResume, type ReadingSeries, type SeriesVisit } from "@/lib/account-reading";

export type ProfileArticle = { id: string; title: string; href: string };

/** Keep real completion separate from the last visited article. */
export function getProfileReading(
  catalog: ReadingSeries[], articles: ProfileArticle[], records: ReadingRecord[], visits: SeriesVisit[] = [],
  resume?: ReadingResume | null,
) {
  const currentSeries = buildReadingSeries(catalog, records, visits)[0] ?? null;
  const articleById = new Map(articles.map(article => [article.id, article]));
  const latest = latestReadingRecord([...records, ...visits], (id) => articleById.has(id));
  const article = latest && articleById.get(latest.articleId);
  const location = resume?.articleId === latest?.articleId ? resume : null;
  const lastArticle = latest && article ? {
    ...article,
    href: location?.href ?? latest.href,
    heading: location?.heading ?? null,
    cover: location?.cover,
  } : null;
  return { currentSeries, lastArticle };
}
