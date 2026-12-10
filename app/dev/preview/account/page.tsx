import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountDashboard } from "@/app/account/account-dashboard";
import { getAccountDashboardCatalog, getAccountPreviewData } from "@/app/account/account-dashboard-data";
import { getAccountSection } from "@/app/account/account-model";
import { getArticleByRoute } from "@/lib/articles";
import { getArticleListCover } from "@/lib/article-covers";
import { resolveArticleReadingLocation } from "@/lib/article-reading-location";
import { isDevPreviewEnabled } from "@/lib/identity/dev-preview";
import { accountPreviewPerson } from "./preview-person";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "个人中心本地原型 | Wise Invest",
  robots: { index: false, follow: false },
};

export default async function AccountPreviewPage({ searchParams }: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  if (process.env.NODE_ENV !== "development" || !isDevPreviewEnabled()) notFound();
  const data = getAccountDashboardCatalog();
  const section = getAccountSection((await searchParams).tab);
  const preview = getAccountPreviewData(data);
  const latest = section === "profile" ? preview.records[0] : undefined;
  const match = latest?.href.match(/^\/articles\/([^/]+)\/([^/?#]+)/);
  const article = match ? getArticleByRoute(match[1], match[2]) : undefined;
  const previewResume = latest && article && {
    articleId: article.id,
    ...resolveArticleReadingLocation(article.content, latest.href),
    cover: getArticleListCover(article.id),
  };
  return <AccountDashboard
    person={accountPreviewPerson}
    data={data}
    section={section}
    basePath="/dev/preview/account"
    preview={preview}
    previewResume={previewResume || undefined}
    membership={section === "profile" ? {
      latestApplication: {
        status: "NEEDS_REVIEW",
        partner: { slug: "bbae", name: "BBAE" },
        reviewNote: "请补充开户日期和 Wise 合作渠道说明。",
      },
      contactIncomplete: true,
    } : undefined}
  />;
}
