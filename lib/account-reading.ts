/** Public, serializable metadata only. Never include article bodies or SSO credentials. */
export type ReadingRecord = {
  articleId: string;
  seriesId: string | null;
  href: string;
  lastReadAt: string;
  completedAt: string | null;
};
export type ReadingChapter = {
  id: string;
  title: string;
  href: string;
  stage: string;
};
export type SeriesVisit = Omit<ReadingRecord, "completedAt">;
export type ReadingResume = {
  articleId: string;
  href: string;
  heading: string | null;
  cover?: string;
};

export function latestReadingRecord(
  records: readonly SeriesVisit[],
  hasArticle: (id: string) => boolean,
) {
  return records.reduce<SeriesVisit | undefined>((latest, record) => {
    if (!hasArticle(record.articleId)) return latest;
    if (!latest || record.lastReadAt > latest.lastReadAt) return record;
    return latest;
  }, undefined);
}
export const FAVORITES_PAGE_SIZE = 4;
export type ReadingSeries = {
  id: string;
  title: string;
  href: string;
  cover?: string;
  description?: string;
  planned: number;
  chapters: ReadingChapter[];
};
export type SavedContent = {
  id: string;
  href: string;
  title: string;
  summary: string | null;
  contentType: string;
  favoritedAt: string | null;
  lastViewedAt: string | null;
  cover?: string;
  category: string;
};
export type ConnectedSite = {
  id: string;
  name: string;
  origin: string | null;
  enabled: boolean;
  lastLoginAt: string;
  firstLoginAt: string;
  scopes: string[];
};

function continueSeriesHref(chapterHref: string, currentHref: string) {
  if (!currentHref.startsWith("/articles/") || !chapterHref.startsWith("/articles/")) return chapterHref;
  const current = new URL(currentHref, "https://www.wise-invest.org");
  const chapter = new URL(chapterHref, "https://www.wise-invest.org");
  if (current.searchParams.get("series") !== chapter.searchParams.get("series")) return chapterHref;
  // The reading API already validated these series parameters for the current route.
  for (const key of ["route", "fromSeries", "fromStage", "fromRoute"]) {
    const value = current.searchParams.get(key);
    if (value) chapter.searchParams.set(key, value);
  }
  return chapter.pathname + chapter.search + chapter.hash;
}

export function buildReadingSeries(
  catalog: ReadingSeries[],
  records: ReadingRecord[],
  visits: SeriesVisit[] = [],
) {
  const byId = new Map<string, ReadingRecord>();
  for (const record of records) {
    const previous = byId.get(record.articleId);
    if (!previous || record.lastReadAt > previous.lastReadAt) {
      byId.set(record.articleId, record);
    }
  }
  return catalog
    .flatMap((series) => {
      const started = [...records, ...visits].filter(
        (record) =>
          record.seriesId === series.id &&
          series.chapters.some((chapter) => chapter.id === record.articleId),
      );
      if (!started.length || !series.chapters.length) return [];
      const latest = started.reduce((a, b) =>
        a.lastReadAt > b.lastReadAt ? a : b,
      );
      const done = series.chapters.filter(
        (chapter) => byId.get(chapter.id)?.completedAt,
      );
      const currentIndex = series.chapters.findIndex(
        (chapter) => chapter.id === latest.articleId,
      );
      const current = series.chapters[currentIndex];
      const unfinished = (chapter: ReadingChapter) => !byId.get(chapter.id)?.completedAt;
      const next = series.chapters.find((chapter, index) => index > currentIndex && unfinished(chapter))
        ?? series.chapters.find(unfinished);
      const complete = done.length === series.chapters.length;
      const isCompleted = Boolean(byId.get(latest.articleId)?.completedAt);
      const resume = isCompleted ? (next ?? current) : current;
      const resumeHref =
        !isCompleted ? latest.href
          : next ? continueSeriesHref(next.href, latest.href)
            : current.href;
      return [
        {
          ...series,
          done: done.length,
          total: series.chapters.length,
          complete,
          current,
          resume,
          resumeHref,
          lastReadAt: latest.lastReadAt,
          percent: Math.round((done.length / series.chapters.length) * 100),
        },
      ];
    })
    .sort((a, b) => b.lastReadAt.localeCompare(a.lastReadAt));
}

export function safeSiteOrigin(uri: string): string | null {
  try {
    const url = new URL(uri);
    if (url.username || url.password || url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export function groupConnectedSites(
  rows: {
    clientId: string;
    redirectUri: string;
    scope: string;
    consumedAt: Date | null;
    client: { name: string; enabled: boolean; allowedRedirectUris: string[] };
  }[],
): ConnectedSite[] {
  const sites = new Map<string, ConnectedSite>();
  for (const row of [...rows].sort(
    (a, b) => (b.consumedAt?.getTime() ?? 0) - (a.consumedAt?.getTime() ?? 0),
  )) {
    if (!row.consumedAt) continue;
    const at = row.consumedAt.toISOString();
    const existing = sites.get(row.clientId);
    if (existing) {
      existing.firstLoginAt = at;
      continue;
    }
    sites.set(row.clientId, {
      id: row.clientId,
      name: row.client.name,
      enabled: row.client.enabled,
      origin: row.client.allowedRedirectUris.includes(row.redirectUri)
        ? safeSiteOrigin(row.redirectUri)
        : null,
      firstLoginAt: at,
      lastLoginAt: at,
      scopes: [...new Set(row.scope.split(/\s+/).filter(Boolean))],
    });
  }
  return [...sites.values()];
}
