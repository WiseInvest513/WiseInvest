import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, BookOpen, ChevronDown, ChevronRight, Compass, Landmark, MessagesSquare, Search, X } from "lucide-react";
import { siteConfig } from "@/lib/config";
import { getPlatformHref, platforms } from "@/lib/platforms";
import { questionGroups, questionsHref, questionsPath, searchPlatformQuestions, type PlatformQuestion } from "@/lib/platform-questions";
import { QuestionAnchor } from "./question-anchor";
import styles from "./questions.module.css";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const canonical = siteConfig.url(questionsPath);
const title = "产品问答｜券商开户、银行转账、交易所与用卡问题 - Wise Invest";
const description = "按品牌、产品类别或问题查找开户、汇款、买币和用卡解答，查看对应的操作教程和同类产品对比。";
const questionCount = questionGroups.reduce((sum, group) => sum + group.entries.length, 0);

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const params = await searchParams;
  return {
    title, description, alternates: { canonical },
    robots: { index: Object.keys(params).length === 0, follow: true },
    openGraph: { title, description, url: canonical, type: "website" },
  };
}

function Question({ item, expanded, comparison }: { item: PlatformQuestion; expanded: boolean; comparison?: string }) {
  return <details id={item.id} open={expanded} className={styles.question}>
    <summary data-list-lift="row">
      <span className={styles.brand}>
        {!item.icon ? <span className={styles.guide}><Compass size={16} aria-hidden /></span>
          : item.id === "product-antbank-hk" ? <span className={styles.mark}><Landmark size={16} aria-hidden /></span>
          : <Image className={styles.mark} unoptimized src={item.icon} alt="" width={26} height={26} />}
        {item.label}
      </span>
      <span>{item.question}</span>
      <ChevronDown className={styles.chevron} size={17} aria-hidden />
    </summary>
    <div className={styles.answer}>
      <p>{item.answer}</p>
      <div className={styles.links}>
        <Link prefetch={false} href={item.tutorial}><BookOpen size={15} aria-hidden />阅读教程</Link>
        {item.productHref
          ? <Link prefetch={false} href={item.productHref}>{item.label}介绍<ArrowRight size={14} aria-hidden /></Link>
          : comparison && <Link prefetch={false} href={comparison}>同类产品对比<ArrowRight size={14} aria-hidden /></Link>}
      </div>
    </div>
  </details>;
}

export default async function PlatformQuestionsPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const { active, matches, groups, total, count } = searchPlatformQuestions(q, typeof params.topic === "string" ? params.topic : "");
  const crumbs = [
    { name: "首页", href: "/" }, { name: "产品平台", href: "/platforms" }, { name: "产品问答", href: questionsPath },
  ];
  const schema = [
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: crumbs.map(({ name, href }, index) => ({
        "@type": "ListItem", position: index + 1, name, item: siteConfig.url(href),
      })),
    },
    ...(count ? [{
      "@context": "https://schema.org", "@type": "FAQPage", name: "产品问答", url: canonical, inLanguage: "zh-CN",
      mainEntity: groups.flatMap(group => group.entries.map(item => ({
        "@type": "Question", name: item.question, url: `${canonical}#${item.id}`,
        acceptedAnswer: { "@type": "Answer", text: item.answer },
      }))),
    }] : []),
  ];
  return <div className={styles.page}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <nav className={styles.breadcrumb} aria-label="面包屑">
      {crumbs.slice(0, -1).map(({ name, href }) => <span key={href}>
        <Link href={href}>{name}</Link><ChevronRight size={13} aria-hidden />
      </span>)}
      <span aria-current="page">产品问答</span>
    </nav>
    <header className={styles.intro}>
      <div>
        <div className={styles.title}>
          <span><MessagesSquare size={20} aria-hidden /></span><h1>产品问答</h1>
          <p>{platforms.length} 个产品 · {questionCount} 个问题</p>
        </div>
        <p>查开户、转账、买币和用卡问题，展开答案就能找到对应教程。 <Link href="/questions" className={styles.more}>进入问答中心</Link></p>
      </div>
      <form key={questionsHref(q, active?.id)} role="search" aria-label="搜索产品问答" action={questionsPath} method="get" className={styles.search}>
        <label>
          <Search size={17} aria-hidden />
          <input type="search" name="q" defaultValue={q} placeholder="搜品牌或问题，如海妖、汇款附言" maxLength={100} aria-label="品牌或问题" />
        </label>
        <select name="topic" aria-label="筛选产品类别" defaultValue={active?.id ?? ""}>
          <option value="">全部类别</option>
          {matches.map(({ category }) => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
        <button type="submit">搜索</button>
      </form>
    </header>
    <div className={styles.layout}>
      <nav aria-label="按产品类别筛选" className={styles.topics}>
        <Link prefetch={false} href={questionsHref(q)} aria-current={!active ? "page" : undefined}>全部类别<span>{total}</span></Link>
        {matches.map(({ category, entries }) => <Link key={category.id} prefetch={false}
          href={questionsHref(q, category.id)} aria-current={active === category ? "page" : undefined}>
          {category.name}<span>{entries.length}</span>
        </Link>)}
      </nav>
      <div id="platform-questions" key={questionsHref(q, active?.id)}>
        <QuestionAnchor />
        {(q || active) && <div className={styles.result} role="status">
          <span>{active ? active.name : "全部类别"}{q && ` · “${q}”`} · {count} 个问题</span>
          <Link prefetch={false} href={questionsPath}><X size={14} aria-hidden />清除筛选</Link>
        </div>}
        {groups.map(({ category, entries, collection }) => {
          const comparison = collection && getPlatformHref(collection.slug);
          return <section className={styles.group} key={category.id} aria-labelledby={category.id}>
            <div className={styles.heading}>
              <h2 id={category.id}>{category.name}<span>{entries.length}</span></h2>
              {comparison
                ? <Link prefetch={false} href={comparison}><ArrowLeftRight size={14} aria-hidden />{collection?.name}对比</Link>
                : <Link prefetch={false} href={`/platforms#${category.id}`}>查看产品<ArrowRight size={14} aria-hidden /></Link>}
            </div>
            <div className={styles.entries}>
              {entries.map(item => <Question key={item.id} item={item} comparison={comparison}
                expanded={count <= 3 || item === groups[0].entries[0]} />)}
            </div>
          </section>;
        })}
        {!count && <section className={styles.empty}>
          <h2>没有找到对应问题</h2>
          {total && active
            ? <Link href={questionsHref(q)}>查看其他类别的 {total} 个匹配问题<ArrowRight size={15} aria-hidden /></Link>
            : <p>试试更短的关键词，例如“盈透”“转账”或“开卡”。</p>}
        </section>}
      </div>
    </div>
  </div>;
}
