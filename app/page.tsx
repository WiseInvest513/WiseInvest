import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Calculator, ChevronRight, GitCompare, Scale } from "lucide-react";
import { getCategoryHref } from "@/lib/article-taxonomy";
import { getAllArticles } from "@/lib/articles";
import { siteConfig } from "@/lib/config";
import { getTicksHref } from "@/lib/home-journeys";
import { getTopicLearning } from "@/lib/topic-learning";
import { HomeDiscovery } from "./home-discovery";
import { HomeBenefits } from "./home-benefits";
import { HomeCompanyResearch, HomeMarketBoard } from "./home-market-board";
import { HomeLearningSeries, HomeRecentArticles } from "./home-recent-articles";
import { HomeSites, HomeUpdates } from "./home-sites";
import { HomeWeeklyMarket } from "./home-weekly-market";
import { StoryList } from "./daily/story-list";
import styles from "./home.module.css";

const title = "ETF、美股与跨境投资教程 | Wise Invest";
const description = "在 Wise Invest 学习 ETF 与指数基金、美股研究、加密资产和跨境投资，查阅每周市场大事、经济数据与美股财报日历，以及专题文章和系列教程。";

export const revalidate = 900;

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    url: siteConfig.baseUrl,
    siteName: siteConfig.name,
    locale: "zh_CN",
    type: "website",
    images: [{ url: siteConfig.defaultOgImage, alt: siteConfig.name }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [siteConfig.defaultOgImage],
  },
};

const topics = [
  { id: "etf", label: "ETF 投资", icon: "index", tone: "blue" },
  { id: "us-stocks", label: "美股投资", icon: "companies", tone: "red" },
  { id: "crypto", label: "加密资产", icon: "crypto", tone: "orange" },
  { id: "cross-border", label: "跨境投资", icon: "bank", tone: "green" },
  { id: "ai", label: "AI 工具", icon: "ai", tone: "blue" },
] as const;

const tools = [
  { label: "产品对比", detail: "费率、规模与跟踪误差", view: "compare", Icon: GitCompare, tone: "blue" },
  { label: "买入成本", detail: "申购费、佣金与折溢价", view: "cost", Icon: Scale, tone: "orange" },
  { label: "定投计算器", detail: "按目标测算月投金额", view: "dca", Icon: Calculator, tone: "green" },
] as const;

export default function Home() {
  const articles = getAllArticles();
  return (
    <div className={styles.home}>
      <h1 className="sr-only">Wise Invest 投资文章与教程</h1>
      <nav className={styles.topics} aria-label="按主题学习">
        {topics.map((topic) => (
          <Link key={topic.id} className={styles.topic} href={getTopicLearning(topic.id)?.href ?? getCategoryHref(topic.id)} prefetch={false} data-sample-tone={topic.tone} data-list-lift="card">
            <span className={styles.topicIcon} aria-hidden="true" data-lift-icon="">
              <Image
                src={`/images/articles/category-icons/${topic.icon}-ivory.webp`}
                alt=""
                width={36}
                height={36}
              />
            </span>
            <strong>{topic.label}</strong>
            <ChevronRight size={15} className={styles.topicArrow} aria-hidden="true" />
          </Link>
        ))}
      </nav>

      <div className={styles.lead}>
        <HomeSites />
        <div className={`${styles.columns} ${styles.marketLead}`}>
          <HomeWeeklyMarket />
          <HomeRecentArticles articles={articles} />
        </div>
        <StoryList />
        <div className={styles.columns}>
          <HomeLearningSeries articles={articles} />
          <HomeCompanyResearch />
        </div>
      </div>

      <HomeMarketBoard />

      <section className={styles.tools} aria-labelledby="home-tools">
        <div className={styles.toolsHeading}>
          <h2 id="home-tools">常用投资工具</h2>
          <a href={getTicksHref("/tools")}>WiseTicks <ArrowUpRight size={13} aria-hidden="true" /></a>
        </div>
        {tools.map(({ label, detail, view, Icon, tone }) => (
          <a key={view} className={styles.tool} data-sample-tone={tone} href={getTicksHref(`/tools?view=${view}`)} data-list-lift="tile">
            <span data-site-tile="" data-lift-icon=""><Icon aria-hidden="true" /></span>
            <span><strong>{label}</strong><small>{detail}</small></span>
            <ArrowUpRight className={styles.toolArrow} size={15} aria-hidden="true" />
          </a>
        ))}
      </section>
      <HomeDiscovery articles={articles} />
      <HomeBenefits />
      <HomeUpdates />
    </div>
  );
}
