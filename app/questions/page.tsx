import { questionShortcuts } from "@/lib/question-shortcuts";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, Building2, ChevronLeft, ChevronRight, LayoutGrid } from "lucide-react";
import { articleTopics, primaryArticleDomains } from "@/lib/article-taxonomy";
import { siteConfig } from "@/lib/config";
import { alphabet, canonicalQuestionTerm, directory, questionPageSize, searchQuestions, sortedTerms, termPage, type DirectoryQuestion, type DirectoryTerm } from "@/lib/question-directory";
import { LearningLinks } from "@/components/learning-links";
import { searchLearningLinks } from "@/lib/learning-links";
import { featuredQuestions } from "@/lib/question-highlights";
import { questionTopics } from "@/lib/question-topics";
import { platformProfiles } from "@/lib/platform-profiles";
import { getPlatformHref } from "@/lib/platforms";
import { QuestionSearch } from "./question-search";
import { FeaturedQuestions, MatchedAnswers } from "./featured-questions";
import { QuestionList } from "./question-list";
import styles from "./questions.module.css";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type Filters = Partial<Record<"view" | "domain" | "topic" | "term" | "letter" | "kind" | "q" | "page" | "fromPage", string>>;
const title = "投资问答中心｜ETF 选择、美股交易、加密资产与跨境账户 - Wise Invest";
const description = "同一指数的 ETF 怎么选？BIT 美股有哪些风险？C2C 付款后怎么确认到账？查看常见问题的简答、CRS 自我证明样表说明、ChatGPT 账单地址填写方法和对应教程。";
const canonical = siteConfig.url("/questions");

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return {
    title, description, alternates: { canonical }, robots: { index: !Object.keys(await searchParams).length, follow: true },
    openGraph: { type: "website", title, description, url: canonical },
  };
}

function href(filters: Filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  return params.size ? "/questions?" + params : "/questions";
}

function Introduction({ term, matched }: { term: DirectoryTerm; matched?: { question: string; answer: string } }) {
  const topic = questionTopics.find(t => t.term === term.id);
  const profile = term.product && platformProfiles[term.product.slug];
  const feature = featuredQuestions.find(t => t.term === term.id);
  const question = matched?.question ?? topic?.title ?? profile?.question ?? feature?.question;
  const answer = matched?.answer ?? topic?.answer ?? profile?.answer ?? feature?.answer ??
    (term.id === "crypto-basics" && "投资语境里的 Crypto 通常泛指加密资产，也可以指整个加密行业。比特币是其中一种资产。可以从资产、账户和保管方式这三个问题开始。");
  if (!answer) return null;
  return <section className={styles.intro} data-domain={term.domain}>
    <h2>{question ?? term.label}</h2><p>{answer}</p>
    {topic ? <Link href={"/questions/" + topic.slug}>查看 {topic.name} 完整问答<ArrowRight size={15} aria-hidden /></Link>
      : feature && (matched || !profile) ?
      <Link href={feature.href}>{feature.link}<ArrowRight size={15} aria-hidden /></Link>
      : term.product && <Link href={getPlatformHref(term.product.slug)}>查看{term.product.name}专题<ArrowUpRight size={15} aria-hidden /></Link>}
    {term.id === "crypto-basics" && <Link href="/crypto">加密入门指南<ArrowRight size={15} aria-hidden /></Link>}
  </section>;
}

function paginate<T>(list: T[], size: number, state: Filters) {
  const pages = Math.ceil(list.length / size);
  const n = Number(state.page);
  const current = Number.isSafeInteger(n) && n > 0 ? Math.min(n, pages || 1) : 1;
  const link = (p: number) => href({ ...state, page: p > 1 ? String(p) : undefined });
  return {
    visible: list.slice((current - 1) * size, current * size),
    pager: pages > 1 && <nav className={styles.pager} aria-label="分页">
      {current > 1 ? <Link href={link(current - 1)} prefetch={false}><ChevronLeft size={15} aria-hidden />上一页</Link> : <span>上一页</span>}
      <small>{current} / {pages}</small>
      {current < pages ? <Link href={link(current + 1)} prefetch={false}>下一页<ChevronRight size={15} aria-hidden /></Link> : <span>下一页</span>}
    </nav>,
  };
}

export default async function QuestionsPage({ searchParams }: Props) {
  const params = await searchParams;
  const read = (key: string) => typeof params[key] === "string" ? params[key].trim().slice(0,100) : "";
  const q = read("q");
  const domain = primaryArticleDomains.find(d => d.id === read("domain"));
  const topics = articleTopics.filter(t => t.parentId === domain?.id && directory.items.some(item => item.topic === t.id));
  const topic = topics.find(t => t.id === read("topic"));
  const term = !q ? directory.terms.get(canonicalQuestionTerm(read("term"))) : undefined;
  const index = !q && read("view") === "terms";
  const view = index ? "terms" : read("view") === "all" ? "all" : undefined;
  const kind = index && ["platform","subject"].includes(read("kind")) ? read("kind") : "";
  const letter = index ? alphabet.find(l => l === read("letter")) : undefined;
  const fromPage = term && /^[1-9]\d{0,4}$/.test(read("fromPage")) ? read("fromPage") : undefined;
  const state = { view, q, domain: domain?.id, topic: topic?.id, kind, letter, term: term?.id, page: read("page"), fromPage };
  const featured = !view && !domain && !term && !q;
  const match = searchQuestions(q);
  const { items, exact, matched } = match;
  const inScope = (item: DirectoryQuestion) => (!domain || item.domain === domain.id) && (!topic || item.topic === topic.id);
  const result = (term?.items ?? items).filter(inScope);
  const choices = sortedTerms.map(t => ({ ...t, items: t.items.filter(inScope) })).filter(t =>
    t.items.length && (!kind || Boolean(t.product) === (kind === "platform")));
  const words = choices.filter(t => !letter || t.letters.includes(letter));
  const related = [...choices].sort((a,b) => b.items.length - a.items.length);
  const termHref = (t: DirectoryTerm) => termPage(t) ?? href({ ...state, term: t.id, page: undefined, fromPage: state.page });
  const wordList = paginate(words, 12, state);
  const questions = paginate(result, questionPageSize, state);
  const intro = term ?? exact;
  const relatedLinks = q && (!domain || domain.id === "us-stocks") && !topic
    ? searchLearningLinks(q, match).filter(link =>
        link.kind === "story" || link.kind === "day" || (!result.length && link.href.startsWith("/questions/")) ||
        (link.kind === "guide" && !items.some(item => item.id === link.articleId)))
    : [];
  const quick = q ? questionShortcuts(q, domain?.id) : [];
  const alternatives = !result.length && (relatedLinks.length > 0 || quick.length > 0);
  const showDomainCounts = !q || items.some(item => item.terms.length > 0);
  const answer = !intro && result.length === 1 && result[0].question === q ? result[0] : undefined;
  const empty = <div className={styles.empty}>
    <p>当前范围内没有匹配项。试试“币安”“C2C”或“税务居民”。</p>
    {domain && <Link href={href({ view, q, term: term?.id })}>在所有领域查找</Link>}
    <Link href="/questions">返回精选问答</Link>
  </div>;
  return <>
    <header className={styles.header}>
      <div className={styles.identity}>
        <Image src="/images/articles/category-icons/reading-ivory.webp" alt="" width={88} height={88} unoptimized />
        <div>
          <h1><Link href="/questions">问答中心</Link></h1>
          <p>从投资入门到跨境账户，先看简答，再读完整教程。</p>
        </div>
      </div>
      <QuestionSearch hasResults={Boolean(result.length || relatedLinks.length || quick.length)} query={q} route={href(state)} />
      <Link className={styles.switch} href={index ? href({ domain: domain?.id, topic: topic?.id }) :
        href({ view: "terms", domain: domain?.id, topic: topic?.id })} prefetch={false}>
        {index ? <><LayoutGrid size={17} aria-hidden />按主题找</> : <><BookOpen size={18} aria-hidden />关键词索引</>}
      </Link>
      {!term ? <nav className={styles.domains} aria-label="按领域筛选">
        <Link href={href({ view, q })} aria-current={!domain ? "page" : undefined}>全部{showDomainCounts && <small>{items.length}</small>}</Link>
        {primaryArticleDomains.map(d => <Link key={d.id} href={href({ view, q, domain: d.id })} prefetch={false}
          aria-current={d === domain ? "page" : undefined}>{d.id === "ai" ? "AI 工具" : d.title}
          {showDomainCounts && <small>{items.filter(item => item.domain === d.id).length}</small>}</Link>)}
      </nav> : <Link className={styles.back} href={href({ ...state, term: undefined, page: fromPage, fromPage: undefined })}>
        <ChevronLeft size={15} aria-hidden />返回{index ? "关键词索引" : topic?.title ?? domain?.title ?? "精选问答"}
      </Link>}
    </header>
    {!!quick.length && <MatchedAnswers items={quick} />}
    {featured ? <FeaturedQuestions description={description} /> : index && !term ? <>
      <div className={styles.heading}><h2>关键词索引<small>{words.length} 个词</small></h2>
        {topic && <Link href={href({ domain: domain?.id, topic: topic.id })}>返回{topic.title}</Link>}
      </div>
      <nav className={styles.filters} aria-label="关键词类型">
        {[["","全部类型"],["platform","平台"],["subject","主题与知识点"]].map(([key,label]) =>
          <Link key={key} href={href({ ...state, kind: key, letter: undefined, page: undefined })}
            aria-current={key === kind ? "page" : undefined} prefetch={false}>{label}</Link>)}
      </nav>
      <nav className={styles.filters} aria-label="首字母">
        <span>英文或拼音首字母</span>
        {["", ...alphabet.filter(l => choices.some(t => t.letters.includes(l)))].map(l =>
          <Link key={l} href={href({ ...state, letter: l, page: undefined })} prefetch={false}
            aria-current={l === (letter ?? "") ? "page" : undefined}>{l || "全部"}</Link>)}
      </nav>
      {!words.length ? empty : <div className={styles.words}>
        {wordList.visible.map(t => <Link key={t.id} data-question-keyword="" href={termHref(t)} data-domain={t.domain} prefetch={false} data-list-lift="tile">
          {t.product ? <Building2 size={16} aria-hidden /> : <BookOpen size={16} aria-hidden />}{t.label}<small>{t.items.length}</small>
        </Link>)}
      </div>}
      {wordList.pager}
    </> : <>
      {domain && !term && !q && <>
        <nav className={styles.filters} aria-label="选择主题">
          <Link href={href({domain: domain.id})} aria-current={!topic ? "page" : undefined}>全部主题</Link>
          {topics.map(t => <Link key={t.id} href={href({ domain: domain.id, topic: t.id })} prefetch={false}
            aria-current={t === topic ? "page" : undefined}>{t.title}</Link>)}
        </nav>
        {result.length > 6 && <nav className={styles.filters} aria-label="相关关键词">
          <span>按关键词缩小范围</span>{related.slice(0,4).map(t => <Link key={t.id} data-question-keyword="" href={termHref(t)} prefetch={false}>{t.label}</Link>)}
          <Link href={href({ view:"terms", domain: domain.id, topic: topic?.id })}>更多关键词<ArrowRight size={14} aria-hidden /></Link>
        </nav>}
      </>}
      {intro && !!result.length && <Introduction term={intro} matched={matched} />}
      {alternatives && !!relatedLinks.length && <h2>与「{q}」相关的内容</h2>}
      <LearningLinks links={relatedLinks} />
      {answer && <section className={styles.intro} data-domain={answer.domain}>
        <h2>{answer.question}</h2><p>{answer.solution}</p>
        <Link href={answer.href} prefetch={false}>{answer.title}<ArrowRight size={15} aria-hidden /></Link>
      </section>}
      {!alternatives && !answer && <div className={styles.heading} role="status">
        <h2>{term?.label ?? (q ? "搜索结果" : topic?.title ?? domain?.title ?? "全部问题")}<small>{result.length} 个问题</small></h2>
      </div>}
      {!result.length ? (!alternatives && empty) : !answer && <QuestionList key={href(state)} items={questions.visible} byTask={Boolean(intro?.product)} />}
      {questions.pager}
    </>}
    {!featured && <div className={styles.extra}><Link href="/platforms/questions">查看产品问答<ArrowRight size={15} aria-hidden /></Link></div>}
  </>;
}
