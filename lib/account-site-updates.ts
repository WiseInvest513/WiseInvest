import { cache } from "react";
import { collectRecentArticleUpdates, wasAccountArticlePublished } from "./account-article-updates";
import { articleSeries } from "./article-library";
import { getSeriesOverviewHref } from "./article-series";
import { canonicalArticleHref } from "./article-routes";
import { getAllArticles, getArticleRoute } from "./articles";
import { getArticleTaxonomy } from "./article-taxonomy";
import { channelBenefitDate, channelBenefitPolicies } from "./registration-benefits";

export type AccountSiteUpdate = {
  kind: "published" | "updated" | "planned" | "benefit" | "vip";
  title: string;
  summary: string;
  audience: string;
  href: string;
  date: string | null;
};

type ApprovedNotice = Pick<AccountSiteUpdate, "title" | "summary" | "audience" | "href"> & {
  // Public wording and dates are set after editorial approval. Use a public destination.
  publishesOn: string;
  expiresOn: string;
};

// Fill only with public announcements carrying explicitly approved wording.
const approvedVipNotices: readonly ApprovedNotice[] = [];

// Public, recurring services listed on the VIP landing page. The null date keeps
// this usable as an invitation without presenting it as a new announcement.
const vipServices: AccountSiteUpdate = {
  kind: "vip",
  title: "Wise VIP · 每周观察清单与市场复盘",
  summary: "周日会在群里同步下一周的观察清单，列出值得关注的财报、经济数据和市场事件。平时跟踪变化，每月也有线上对谈。",
  audience: "关注美股或加密市场、想提前梳理事件并跟进后续变化的人",
  href: "/vip#vip-services",
  date: null,
};

export function buildAccountSiteUpdates(articles: ReturnType<typeof getAllArticles>, now: Date) {
  const today = channelBenefitDate(now);
  const publishedArticles = articles.filter(article => wasAccountArticlePublished(article, today));
  const byRoute = new Map(publishedArticles.map(article => [getArticleRoute(article), article]));

  const recent: AccountSiteUpdate[] = collectRecentArticleUpdates(publishedArticles, now).map(({ article, kind, date }) => {
    const domain = getArticleTaxonomy(article.id)?.domain;
    return {
      kind,
      title: article.title,
      href: getArticleRoute(article),
      summary: article.summary,
      audience: article.guideProfile?.audience[0] ?? (domain ? `正在学习${domain.title}的读者` : ""),
      date,
    };
  });

  const upcoming: AccountSiteUpdate[] = articleSeries.flatMap(series => series.chapters.filter(
    chapter => chapter.todoId && !chapter.articleId && chapter.summary,
  ).map(chapter => ({
    kind: "planned" as const,
    title: chapter.title,
    summary: chapter.summary ?? "",
    audience: `正在学习「${series.title}」的读者`,
    href: getSeriesOverviewHref(series.id),
    date: null,
  })));

  const activeBenefits = Object.entries(channelBenefitPolicies).flatMap(([name, policies]) => {
    const latest = policies.filter(policy => policy.startsOn <= today && policy.updatedAt <= today)
      .sort((first, second) => second.startsOn.localeCompare(first.startsOn) ||
        second.updatedAt.localeCompare(first.updatedAt))[0];
    // A superseded campaign and a campaign with an unconfirmed closing date cannot be shared as current.
    if (!latest?.endsOn || latest.endsOn < today || !latest.benefits.detailsHref) return [];
    const href = canonicalArticleHref(latest.benefits.detailsHref);
    const [pathname] = href.split("#");
    const article = byRoute.get(pathname);
    if (!article || article.categoryId !== "offers") return [];
    return [{ name, latest, article, href }];
  }).sort((first, second) => second.latest.updatedAt.localeCompare(first.latest.updatedAt));
  const activeBenefit = activeBenefits[0];
  const benefit: AccountSiteUpdate | null = activeBenefit ? {
    kind: "benefit",
    title: `${activeBenefit.name} · ${activeBenefit.latest.benefits.title ?? "开户活动"}`,
    summary: `报名至 ${activeBenefit.latest.endsOn}，适用条件见活动说明。`,
    audience: activeBenefit.article.guideProfile?.audience[0] ?? `正在了解${activeBenefit.name}开户条件的读者`,
    href: activeBenefit.href,
    date: activeBenefit.latest.updatedAt,
  } : null;

  const vipNotice = approvedVipNotices.filter(notice => notice.publishesOn <= today && today <= notice.expiresOn)
    .sort((first, second) => second.publishesOn.localeCompare(first.publishesOn))[0];
  const vip: AccountSiteUpdate | null = vipNotice ? {
    kind: "vip",
    title: vipNotice.title,
    summary: vipNotice.summary,
    audience: vipNotice.audience,
    href: vipNotice.href,
    date: vipNotice.publishesOn,
  } : vipServices;

  return { recent: recent.slice(0, 4), upcoming: upcoming.slice(0, 3), benefit, vip };
}

export const getAccountSiteUpdates = cache(() => buildAccountSiteUpdates(getAllArticles(), new Date()));
