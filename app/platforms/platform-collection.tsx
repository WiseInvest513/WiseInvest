import Image from "next/image";
import Link from "next/link";
import { WitnessEntry } from "@/components/witness-entry";
import { VipBenefitsCard } from "@/components/vip-benefits-card";
import { ArrowRight, BookOpen, ChevronRight, Compass, Landmark, ListChecks } from "lucide-react";
import { getArticleRoute } from "@/lib/article-routes";
import { siteConfig } from "@/lib/config";
import { getCollectionPlatforms, getPlatformCollection, type PlatformCollection } from "@/lib/platform-collections";
import { platformProfiles } from "@/lib/platform-profiles";
import { questionGroups, questionsPath } from "@/lib/platform-questions";
import { getPlatformHref } from "@/lib/platforms";
import { PlatformCompare, SelectionGuideLink } from "./platform-compare";
import styles from "./platform-collection.module.css";

export function PlatformCollectionPage({ collection }: { collection: PlatformCollection }) {
  const products = getCollectionPlatforms(collection);
  const topic = questionGroups.find(group => group.collection?.slug === collection.slug)?.category.id;
  const url = siteConfig.url(getPlatformHref(collection.slug));
  const heading = `${collection.name}对比`;
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: heading, description: collection.description, url, inLanguage: "zh-CN",
      mainEntity: {
        "@type": "ItemList", numberOfItems: products.length,
        itemListElement: products.map((product, index) => ({
          "@type": "ListItem", position: index + 1, name: product.name,
          url: siteConfig.url(getPlatformHref(product.slug)),
        })),
      },
    },
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "首页", item: siteConfig.baseUrl },
        { "@type": "ListItem", position: 2, name: "产品平台", item: siteConfig.url("/platforms") },
        { "@type": "ListItem", position: 3, name: collection.name, item: url },
      ],
    },
  ];
  return <div className={styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <nav className={styles.breadcrumb} aria-label="面包屑">
      <Link href="/">首页</Link><ChevronRight size={13} aria-hidden />
      <Link href="/platforms">产品平台</Link><ChevronRight size={13} aria-hidden />
      <span aria-current="page">{collection.name}</span>
    </nav>
    <header className={styles.header}>
      <div className={styles.heading}>
        <h1>{heading}</h1>
        <span className={styles.count}>{products.length} 个产品</span>
        <SelectionGuideLink />
      </div>
      <p>{collection.description}</p>
    </header>
    {collection.slug === "hong-kong-banks" && <WitnessEntry />}
    <PlatformCompare key={collection.slug} options={products.map((product, i) => ({
      ...collection.comparisons[i],
      name: product.name,
      icon: product.icon,
      href: getPlatformHref(product.slug),
      tutorial: getArticleRoute({ id: product.mainArticleId }),
      audience: platformProfiles[product.slug].audience,
    }))} />
    <div className={styles.layout}>
      <section aria-labelledby="comparison-heading" className={styles.comparison}>
        <h2 id="comparison-heading"><ListChecks aria-hidden size={19} />全部产品对照</h2>
        <table className={styles.table} aria-labelledby="comparison-heading">
          <thead><tr><th scope="col">产品介绍</th><th scope="col">主要看点</th><th scope="col">使用前先核对</th><th scope="col">入门教程</th></tr></thead>
          <tbody>{products.map((product, i) => {
            const { focus, check } = collection.comparisons[i];
            return <tr key={product.slug}>
              <th scope="row">
                <Link className={styles.product} href={getPlatformHref(product.slug)} prefetch={false}>
                  {product.slug === "antbank-hk"
                    ? <span className={styles.bank}><Landmark size={20} aria-hidden /></span>
                    : <Image unoptimized className={styles.logo} src={product.icon} alt="" width={34} height={34} />}
                  <span>{product.name}<ChevronRight size={14} aria-hidden /></span>
                </Link>
              </th>
              <td className={styles.focus}>{focus}</td>
              <td className={styles.check}>{check}</td>
              <td className={styles.tutorial}>
                <Link href={getArticleRoute({ id: product.mainArticleId })} prefetch={false} aria-label={`查看${product.name}教程`}>
                  <BookOpen size={15} aria-hidden />看教程
                </Link>
              </td>
            </tr>;
          })}</tbody>
        </table>
      </section>
      <div className={styles.rail}>
        <aside className={styles.guides} id="selection-guide" tabIndex={-1} aria-labelledby="selection-heading">
          <h2 id="selection-heading"><Compass size={19} aria-hidden />选择指南</h2>
          <div className={styles.reading}>
            {collection.guides.map(({ articleId, question, answer }) =>
              <Link key={articleId} href={getArticleRoute({ id: articleId })} prefetch={false} data-list-lift="card">
                <h3>{question}<ArrowRight size={15} aria-hidden /></h3>
                <p>{answer}</p>
              </Link>,
            )}
          </div>
        </aside>
        {products.some(product => product.channelId) && <VipBenefitsCard source="platform-comparison" />}
      </div>
    </div>
    <nav className={styles.related} aria-label="相关产品分类">
      <h2>继续比较</h2>
      {topic && <Link href={`${questionsPath}#${topic}`} prefetch={false} data-list-lift="tile">
        {collection.name}问答<ArrowRight size={14} aria-hidden />
      </Link>}
      {collection.related.map(slug => {
        const category = getPlatformCollection(slug);
        return category && <Link key={slug} href={getPlatformHref(slug)} prefetch={false} data-list-lift="tile">
          {category.name}<ArrowRight size={14} aria-hidden />
        </Link>;
      })}
    </nav>
  </div>;
}
