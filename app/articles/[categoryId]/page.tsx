import { notFound, permanentRedirect } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { categories } from "@/lib/articles-data";
import { getCategoryArticles, getLegacyCategoryEntry, getTaxonomyNode } from "@/lib/article-taxonomy";
import { getAllArticles, getArticleRoute, toArticleListItem } from "@/lib/articles";
import { siteConfig } from "@/lib/config";
import { ArticlesContent } from "../articles-content";

import { canonicalArticleHref, withArticleQuery } from "@/lib/article-routes";

// Flat article URLs and retired directory entrances only redirect; offers and the VIP bridge render here.
export const dynamic = "force-dynamic";

const categorySeo: Record<string, { title: string; description: string; keywords: string[] }> = {
  earnings: {
    title: "财报读法｜Wise 投研",
    description: "用真实财报练习读三张表、比较预期、跟踪季度经营变化。",
    keywords: ["投研", "财报入门", "公司指引", "季度跟踪"],
  },
  companies: {
    title: "公司研究｜Wise 投研",
    description: "从产品和客户出发，用美股公司的收入、利润与现金流检验商业模式。",
    keywords: ["投研", "公司研究", "商业模式", "美股财报"],
  },
  industry: {
    title: "产业研究｜Wise 投研",
    description: "从存储、算力和资本开支理解产业链，追踪需求、交付与企业收入之间的关系。",
    keywords: ["投研", "产业链", "产业研究"],
  },
  offers: {
    title: "限时福利：每月开户奖励、节日活动与产品优惠",
    description: "按发布时间查阅 Wise Invest 每月福利汇总、节日加码和产品限时活动，核对入金门槛、留存期限、领取方式，再进入对应操作教程。",
    keywords: ["限时福利", "每月福利", "开户奖励", "入金奖励", "节日活动"],
  },
  transfers: {
    title: "出入金教程：账户转账、银行收款与结汇实操",
    description: "Wise Invest 出入金教程，整理 SafePal 汇款与建行结汇、SafePal 和众安入金盈透的实操，结合截图核对资金路径、付款附言、到账凭证与费用。",
    keywords: ["出入金教程", "跨境汇款", "银行收款", "结汇", "SafePal", "Fiat24"],
  },
  vcard: {
    title: "虚拟 U 卡（U卡）教程合集：大陆开卡、AI 订阅与支付绑定",
    description: "Wise Invest 虚拟 U 卡（U卡）教程合集，整理 MPCard、Bitget Wallet Card、SafePal、BenPay、Bybit Card 等开卡、充值、邀请码和支付绑定流程。",
    keywords: ["虚拟 U 卡", "U卡", "U 卡教程", "大陆用户虚拟卡", "AI 订阅卡", "Apple Pay", "支付宝", "微信支付"],
  },
  crypto: {
    title: "加密货币入门教程：交易所注册、买币、转账与钱包",
    description: "按你手里的是法币、USDT 还是 BTC 找教程。先核对所在地和账户资格，再查交易所注册、现货买入、手续费或转账到账的分步图解。",
    keywords: ["币安注册", "OKX 注册", "Bybit 注册", "Bitget 注册", "C2C 入金", "USDT", "KYC"],
  },
  predict: {
    title: "预测市场入门：Predict.fun、BTC 5 分钟预测与风险指南",
    description: "Wise Invest 预测市场文章合集，介绍 Predict.fun、BTC 5 分钟预测、市场价格与概率、结算规则、资金准备和地区限制，帮助读者理解机制与风险。",
    keywords: ["预测市场", "Predict.fun", "BTC 5 分钟预测", "预测市场入门", "结算规则", "交易风险"],
  },
  broker: {
    title: "港美股券商开户教程：盈透证券、嘉信证券、复星、致富开户和入金指南",
    description: "Wise Invest 港美股券商开户教程合集，整理盈透证券 IBKR、嘉信证券 Schwab、复星、致富、第一证券等开户、入金和账户使用流程。",
    keywords: ["美股券商开户", "盈透证券开户", "嘉信证券开户", "港美股开户", "券商入金"],
  },
  bank: {
    title: "境外银行开户教程：Wise、香港银行、新加坡银行和见证开户指南",
    description: "Wise Invest 境外银行教程合集，覆盖 Wise、汇丰、中银香港、众安、香港蚂蚁、新加坡海湾银行和见证开户流程。",
    keywords: ["境外银行开户", "香港银行开户", "Wise 注册", "新加坡银行开户", "见证开户"],
  },
  index: {
    title: "指数基金与 ETF 定投教程：标普500、纳斯达克100 和长期复利指南",
    description: "Wise Invest 指数投资教程合集，整理标普500、纳斯达克100、ETF、场内外基金区别、定投策略和复利计算思路。",
    keywords: ["指数基金", "ETF", "标普500", "纳斯达克100", "定投", "复利"],
  },
};

type Props = {
  params: Promise<{ categoryId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { categoryId } = await params;
  const entry = getLegacyCategoryEntry(categoryId);
  const category = categories.find(item => item.id === categoryId);
  if (!category || !entry) return {};
  if (entry.behavior === "compatibility-bridge") {
    return {
      title: "会员说明与市场手记 - Wise Invest",
      description: "查阅会员说明，并继续阅读往期市场手记。",
      robots: { index: false, follow: true },
      alternates: { canonical: siteConfig.url(entry.legacyPath) },
    };
  }

  const seo = categorySeo[category.id] ?? {
    title: `${category.name}文章教程合集`,
    description: `Wise Invest ${category.name}文章合集，整理相关投资、出海、Web3 和工具教程。`,
    keywords: [category.name, "Wise Invest", "投资教程"],
  };
  const url = siteConfig.url(entry.destinationPath ?? entry.legacyPath);

  return {
    title: `${seo.title} - ${siteConfig.name}`,
    description: seo.description,
    keywords: ["Wise Invest", category.name, ...seo.keywords],
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      url,
      siteName: siteConfig.name,
      type: "website",
    },
    twitter: {
      card: "summary",
      title: seo.title,
      description: seo.description,
    },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const [{ categoryId }, query] = await Promise.all([params, searchParams]);
  const path = `/articles/${categoryId}`;
  const entry = getLegacyCategoryEntry(categoryId);
  const destination = entry?.destinationPath ?? canonicalArticleHref(path);
  if (destination !== path) permanentRedirect(withArticleQuery(destination, query));

  const category = categories.find(item => item.id === categoryId);
  if (!entry || !category) notFound();
  const allArticles = getAllArticles();
  if (entry.behavior === "compatibility-bridge") {
    const topics = (entry.destinationNodeIds ?? []).flatMap(id => getTaxonomyNode(id) ?? []);
    const archived = allArticles.filter(article => entry.articleIds?.includes(article.id));
    return (
      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-2xl font-bold">会员说明与市场手记</h1>
        <p className="my-5 rounded-xl border border-amber-200/60 bg-amber-50/50 p-4 dark:bg-amber-950/20">
          📚 会员说明和往期市场手记已分别归入以下栏目。
        </p>
        <nav aria-label="新的分类入口" className="mb-8 flex flex-wrap gap-5">
          {topics.map(node => <Link key={node.id} href={node.entryPath} className="font-semibold underline">{node.title}</Link>)}
        </nav>
        <h2 className="text-lg font-semibold">原栏目文章</h2>
        <ul className="mt-3 space-y-3">
          {archived.map(article => <li key={article.id}><Link href={getArticleRoute(article)} className="underline">{article.title}</Link></li>)}
        </ul>
      </main>
    );
  }
  const articles = getCategoryArticles(allArticles, category.id).sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

  const seo = categorySeo[category.id] ?? {
    title: `${category.name}文章教程合集`,
    description: `Wise Invest ${category.name}文章合集，整理相关投资、出海、Web3 和工具教程。`,
    keywords: [category.name],
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: siteConfig.name, item: siteConfig.baseUrl },
      { "@type": "ListItem", position: 2, name: "文章", item: siteConfig.url("/articles") },
      { "@type": "ListItem", position: 3, name: category.name, item: siteConfig.url(`/articles/${category.id}`) },
    ],
  };
  const itemListJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: seo.title,
    description: seo.description,
    url: siteConfig.url(`/articles/${category.id}`),
    itemListElement: articles.map((article, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: article.title,
      description: article.summary,
      url: siteConfig.url(getArticleRoute(article)),
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }}
      />
      <ArticlesContent
        key={category.id}
        initialArticles={allArticles.map(toArticleListItem)}
        initialCategoryId={category.id}
        initialTaxonomyId={category.id}
      />
    </>
  );
}
