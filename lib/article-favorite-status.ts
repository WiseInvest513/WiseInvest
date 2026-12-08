import { canonicalArticleHref } from "./article-routes";

/** Look up visible items individually: a saved legacy href can be outside the account preview. */
export async function getArticleFavoriteHrefs(hrefs: readonly string[], fetcher: typeof fetch = fetch, signal?: AbortSignal) {
  const paths = [...new Set(hrefs.map(href => canonicalArticleHref(href).split(/[?#]/)[0]))];
  const results = await Promise.allSettled(paths.map(async href => {
    const response = await fetcher(`/api/account/content-library?href=${encodeURIComponent(href)}`, { cache: "no-store", signal });
    if (!response.ok) return undefined;
    const payload = await response.json();
    return payload.ok && payload.favorited === true ? href : undefined;
  }));
  return new Set(results.flatMap(result => result.status === "fulfilled" && result.value ? [result.value] : []));
}
