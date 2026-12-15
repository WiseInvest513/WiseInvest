import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Building2, ChartLine, CreditCard, Landmark, Layers, Search, Wallet } from "lucide-react";
import { platformCategories, platforms, getPlatformHref, searchPlatforms } from "@/lib/platforms";
import { getFeaturedCollection } from "@/lib/platform-navigation";
import { platformCollections } from "@/lib/platform-collections";
import { siteConfig } from "@/lib/config";
import { PlatformTags } from "@/components/platform-tags";
import { DirectoryIntro } from "@/components/directory-intro";
import { articleCategoryIcons } from "@/lib/article-icons";
import styles from "./platforms.module.css";

const categoryStyle = {
  "us-brokers": { icon: ChartLine, tone: "blue" },
  "hk-brokers": { icon: Building2, tone: "red" },
  "sg-brokers": { icon: Building2, tone: "blue" },
  "cn-brokers": { icon: Landmark, tone: "green" },
  onchain: { icon: Layers, tone: "blue" },
  exchanges: { icon: Wallet, tone: "orange" },
  banks: { icon: Landmark, tone: "green" },
  cards: { icon: CreditCard, tone: "blue" },
  transfers: { icon: ArrowLeftRight, tone: "green" },
} as const;

type Props = { searchParams: Promise<{ q?: string | string[] }> };
const description = "按券商、银行、链上投资、交易所、虚拟 U 卡与中转账户查找产品专题，了解开户、注册、开卡与常见问题。";

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: "产品平台大全｜券商、银行、交易所、U 卡与跨境支付对比 - Wise Invest",
    description,
    alternates: { canonical: siteConfig.url("/platforms") },
    robots: { index: q === undefined, follow: true },
    openGraph: { title: "产品平台教程 - Wise Invest", description, url: siteConfig.url("/platforms"), type: "website" },
  };
}

export default async function PlatformsPage({ searchParams }: Props) {
  const params = await searchParams;
  const query = (typeof params.q === "string" ? params.q : "").trim().slice(0, 100);
  const filtered = searchPlatforms(query);
  const categories = platformCategories.filter(category => filtered.some(platform => platform.categoryId === category.id));
  const schema = {
    "@context": "https://schema.org", "@type": "CollectionPage",
    name: "产品平台教程", description, url: siteConfig.url("/platforms"), inLanguage: "zh-CN",
    mainEntity: { "@type": "ItemList", numberOfItems: filtered.length,
      itemListElement: filtered.map((platform, index) => ({ "@type": "ListItem", position: index + 1, name: platform.name, url: siteConfig.url(getPlatformHref(platform.slug)) })) },
  };
  return <div className={styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <DirectoryIntro
      title="产品平台"
      icon={articleCategoryIcons.web}
      meta={`${platformCategories.length} 个分类 · ${platforms.length} 个产品`}
      description={<>查开户、转账和用卡教程，或<Link className={styles.textLink} href="/platforms/questions" prefetch={false}>查看产品问答<ArrowRight size={14} aria-hidden /></Link></>}
      actions={
        <form action="/platforms" method="get" className={styles.search} role="search" aria-label="搜索产品">
          <Search size={17} aria-hidden />
          <input key={query} name="q" type="search" defaultValue={query} placeholder="搜品牌、产品类型或领域" aria-label="品牌、产品类型或领域" maxLength={100} />
          <button type="submit">搜索</button>
        </form>
      }
    >
      <nav aria-label="同类产品对比" className={styles.comparisons}>
        <strong><ArrowLeftRight size={16} aria-hidden />同类对比</strong>
        {platformCollections.map(item => <Link key={item.slug} prefetch={false} href={getPlatformHref(item.slug)}>
          {item.name}
        </Link>)}
      </nav>
    </DirectoryIntro>
    <div className={styles.catalogLayout}>
      <aside className={styles.directory}>
        <p className={styles.directoryTitle}>产品目录</p>
        <nav className={styles.categories} aria-label="产品分类">
          {categories.map((category) => {
            const { icon: Icon, tone } = categoryStyle[category.id];
            return <a href={`#${category.id}`} key={category.id} data-list-lift="row">
              <span className={styles.categoryIcon} data-sample-tone={tone}><Icon size={13} aria-hidden /></span>
              {category.name}
            </a>;
          })}
          {!categories.length && <Link href="/platforms" data-list-lift="row">全部产品</Link>}
        </nav>
      </aside>
      <div className={styles.catalogContent}>
        {query && <p className={styles.results} role="status">“{query}” · 找到 {filtered.length} 个产品<Link href="/platforms" className={styles.textLink}>清除搜索，查看全部 {platforms.length} 个产品</Link></p>}
        {categories.map((category) => {
          const { icon: Icon, tone } = categoryStyle[category.id];
          const comparison = getFeaturedCollection(category.id);
          return <section key={category.id} id={category.id} className={styles.catalogSection} aria-labelledby={`${category.id}-title`}>
          <header className={styles.categoryHeading}>
            <h2 id={`${category.id}-title`}><span className={styles.categoryIcon} data-sample-tone={tone}><Icon size={17} aria-hidden /></span>{category.name}</h2>
            {comparison && <Link className={styles.textLink} prefetch={false} href={getPlatformHref(comparison.slug)}>{comparison.name}对比<ArrowRight size={14} aria-hidden /></Link>}
            <p>{category.description}</p>
          </header>
          <div>{filtered.filter(platform => platform.categoryId === category.id).map(platform => <Link href={getPlatformHref(platform.slug)} key={platform.slug} className={styles.productRow} prefetch={false} data-list-lift="row">
            {/* Original product marks are shared with existing tutorials and the funding map. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={platform.icon} width={52} height={52} alt="" className={styles.logo} loading="lazy" data-lift-icon="" />
            <div className={styles.productCopy}>
              <div className={styles.productTitle}><h3>{platform.name}</h3><PlatformTags platform={platform} /></div>
              <p>{platform.description}</p>
            </div>
            <span className={styles.rowAction}><span>阅读专题</span><ArrowRight size={16} aria-hidden="true" /></span>
          </Link>)}</div>
        </section>;
        })}
        {!filtered.length && <section className={styles.empty}><h2>没有找到对应产品</h2><p>试试中文名、英文名或产品类别，例如“盈透”“Kraken”或“银行”。</p><Link href="/platforms" className={styles.primary}>查看全部产品<ArrowRight size={16} /></Link></section>}
      </div>
    </div>
  </div>;
}
