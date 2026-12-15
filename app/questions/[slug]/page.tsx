import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BookOpen, BookOpenText, ChartColumn, ChevronDown, ChevronRight,
  Columns2, Lightbulb, ListChecks, MessagesSquare, Search,
} from "lucide-react";
import { articleCategoryIcons } from "@/lib/article-icons";
import { VipBenefitsCard } from "@/components/vip-benefits-card";
import { getArticleRoute } from "@/lib/article-routes";
import { siteConfig } from "@/lib/config";
import { directory } from "@/lib/question-directory";
import { questionMarketLinks } from "@/lib/question-markets";
import { questionTopics } from "@/lib/question-topics";
import { registrationChannels } from "@/lib/registration-channels";
import { MarketConnections } from "../market-connections";
import { QuestionList } from "../question-list";
import { OrderExample, PriceExample } from "./examples";
import s from "./topic.module.css";

type Props = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return questionTopics.map(({ slug }) => ({ slug }));
}

function getTopic(slug: string) {
  const topic = questionTopics.find(item => item.slug === slug);
  if (!topic) notFound();
  return topic;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topic = getTopic((await params).slug);
  const url = siteConfig.url("/questions/" + topic.slug);
  const title = topic.title + " - Wise Invest";
  const description = topic.answer;
  return { title, description, alternates: { canonical: url }, openGraph: { type: "website", title, description, url } };
}

const okxGuide = getArticleRoute({ id: "okx-c2c-buy-usdt" });
const platformGuides = [
  { id: "okx-c2c-buy-usdt", label: "欧易 · 付款与到账核对", brand: "okx" },
  { id: "crypto-c2c-funding", label: "币安 · 购买 USDT 全流程", brand: "binance" },
  { id: "binance-p2p-payment-appeal", label: "币安 · 已付款未放币申诉", brand: "binance" },
] as const;

const exampleTitles: Record<string, string> = {
  crs: "搬家后，住址和通讯地址怎么填？",
  cpi: "同一篮子商品，三年花了多少钱？",
  pce: "每月多花两美元，消费量变了吗？",
  "retail-sales": "加油站的收入和销量为什么方向相反？",
  "free-cash-flow": "微软的自由现金流和现金余额差在哪里？",
  capex: "买一台服务器，当年要记多少费用？",
};

const comparisons = {
  ppi: {
    title: "为什么贸易服务会影响读数？",
    items: [
      ["超市里的标价", "假设一件商品卖 100 美元，进价从 80 美元降到 78 美元。顾客结账仍付 100 美元。"],
      ["商家的进销差价", "同一件商品的差价从 20 美元变成 22 美元，扩大了 10%。贸易服务指数关注的就是这类变化。"],
    ],
  },
  c2c: {
    title: "付款、放币和到账，分别看哪里？",
    items: [
      ["付款记录", "银行或支付应用显示这笔钱的转出或入账状态。卖家要在自己的账户核实入账，单凭转账截图无法确认收款。"],
      ["放币记录", "在交易所查订单状态，再用币种、数量和时间核对资产流水。现货下单时还要看交易账户里可用的金额。"],
    ],
  },
};

export default async function QuestionTopicPage({ params }: Props) {
  const topic = getTopic((await params).slug);
  const { slug } = topic;
  const ppi = slug === "ppi";
  const c2c = slug === "c2c";
  const earnings = slug === "free-cash-flow" || slug === "capex";
  const macro = !earnings && topic.domain === "美股投资";
  const category = macro ? "宏观数据" : earnings ? "美股财报" : topic.domain;
  const icon = c2c ? "crypto" : earnings ? "earnings" : macro ? "industry" : "bank";
  const tone = c2c ? "orange" : earnings ? "green" : macro ? "violet" : "teal";
  const comparison = ppi || c2c ? comparisons[slug] : undefined;
  const links = questionMarketLinks(slug);
  const items = directory.terms.get(topic.term)?.items ?? [];
  const guide = items.find(item => item.id === topic.guideId);
  const related = items.filter(item => item !== guide && !(c2c && platformGuides.some(g => g.id === item.id)));
  const sections = [
    {
      id: "task",
      title: ppi ? "同一个月，两种核心 PPI 差多少？" : c2c ? "你的订单到哪一步了？" : exampleTitles[slug] ?? "举个例子",
      icon: ppi ? ChartColumn : c2c ? ListChecks : Lightbulb, tone,
    },
    ...(comparison ? [{ id: "compare", title: comparison.title, icon: Columns2, tone: "teal" }] : []),
    { id: "faq", title: "常见问题", icon: MessagesSquare, tone: "violet" },
    { id: "sources", title: "原始资料", icon: BookOpenText, tone: "yellow" },
  ];
  const path = "/questions/" + topic.slug;
  const crumbs = [["首页", "/"], ["问答中心", "/questions"], [topic.name, path]];
  const data = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([name, href], index) => ({
      "@type": "ListItem", name, position: index + 1, item: siteConfig.url(href),
    })),
  };

  return <div className={s.shell}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
    <div className={s.tools}>
      <nav aria-label="面包屑">
        <Link href="/">首页</Link><ChevronRight size={14} aria-hidden />
        <Link href="/questions">问答中心</Link><ChevronRight size={14} aria-hidden />
        <span aria-current="page">{topic.name}</span>
      </nav>
      <Link href="/questions?view=terms"><BookOpen size={15} aria-hidden />关键词索引</Link>
    </div>
    <div className={s.grid}>
      <div>
        <article className={s.paper}>
          <header className={s.hero} data-sample-tone={tone}>
            <div className={s.meta}>
              <Image src={articleCategoryIcons[icon]} alt="" width={36} height={36} unoptimized />
              <b>{category}</b>{topic.name}<span>作者：WiseInvest</span>
            </div>
            {ppi ? <>
              <h1><span>PPI 是什么？</span><span>核心 PPI 为什么有两个数？</span></h1>
              <p>美国生产者价格指数（PPI）跟踪生产者卖出商品和服务时收到的价格。看见两个不同的核心读数时，先看两条数据在剔除食品和能源之后，<strong>哪一条还剔除了贸易服务</strong>。</p>
            </> : c2c ? <>
              <h1><span>C2C 买币是什么？</span><span>有平台托管就安全吗？</span></h1>
              <p>C2C 和 P2P 在交易所里通常都指用户之间直接买卖数字资产。以欧易为例，<strong>平台托管卖家的币，买卖双方自行核实转账。</strong> 如果有人临时更换收款人、催促重复付款或要求站外交易，先暂停，在订单内联系平台。</p>
            </> : <>
              <h1>{topic.title}</h1>
              <p>{topic.answer}</p>
            </>}
          </header>
          {sections.map(({ id, title, icon: Icon, tone }) =>
            <section key={id} id={id} aria-labelledby={id + "-title"}>
              <h2 id={id + "-title"}><span className={s.tile} data-sample-tone={tone}><Icon size={19} aria-hidden /></span>{title}</h2>
              {id === "task" && (ppi ? <PriceExample storyHref={links?.storyHref} /> : c2c ? <OrderExample guide={okxGuide} /> :
                <div className={s.example} data-sample-tone={tone}><p>{topic.example}</p></div>)}
              {id === "compare" && comparison && <div className={s.compare}>
                {comparison.items.map(([label, text], i) =>
                  <div key={label} data-sample-tone={i ? "teal" : "violet"}><h3>{label}</h3><p>{text}</p></div>)}
              </div>}
              {guide && id === (comparison ? "compare" : "task") &&
                <Link className={comparison ? s.guide : s.action} href={guide.href} prefetch={false}>
                  {topic.guideLabel}<ArrowRight size={16} aria-hidden />
                </Link>}
              {id === "faq" && <>
                {comparison && <details>
                  <summary data-list-lift="row">{topic.title}<ChevronDown size={16} aria-hidden /></summary>
                  <p>{topic.answer}</p>
                </details>}
                {topic.questions.map(([q, a]) => <details key={q}>
                  <summary data-list-lift="row">{q}<ChevronDown size={16} aria-hidden /></summary><p>{a}</p>
                </details>)}
              </>}
              {id === "sources" && topic.sources.map(([label, href]) =>
                <a className={s.link} key={href} href={href} target="_blank" rel="noopener noreferrer" data-list-lift="row">
                  {label}<ArrowUpRight size={16} aria-hidden />
                </a>)}
            </section>)}
        </article>
        {!!related.length && <section className={s.related}>
          <h2><BookOpen size={19} aria-hidden />相关教程</h2>
          <QuestionList items={related.slice(0, 6)} />
        </section>}
      </div>
      <aside className={s.rail}>
        <section>
          <h2><Search size={18} aria-hidden />查其他词条</h2>
          <form action="/questions" role="search">
            <input type="search" name="q" required aria-label="搜索问答中心" maxLength={100}
              placeholder={macro ? "例如 CPI、PCE、零售销售" : earnings ? "例如资本开支、自由现金流" : c2c ? "例如 C2C 安不安全" : "例如税号、税务居民"} />
            <button type="submit">搜索</button>
          </form>
          <nav className={s.toc} aria-label="本页目录">
            {sections.map(({ id, title, tone }, i) =>
              <a key={id} href={"#" + id} data-list-lift="row"><span data-sample-tone={tone}>{i + 1}</span>{title}</a>)}
          </nav>
        </section>
        {c2c && <section>
          <h2><BookOpen size={19} aria-hidden />按平台查教程</h2>
          {platformGuides.map(({ id, label, brand }) =>
            <Link key={id} className={s.link} href={getArticleRoute({ id })} prefetch={false} data-list-lift="row">
              <Image src={registrationChannels[brand].iconSrc} alt="" width={24} height={24} unoptimized />
              {label}<ChevronRight size={16} aria-hidden />
            </Link>)}
        </section>}
        {links && <MarketConnections links={links} title={earnings ? "追踪公司财报" : slug === "retail-sales" ? "追踪消费数据" : "继续跟踪通胀"} />}
        {/* Tax reporting and payment safety stay free of recruitment. */}
        {slug !== "crs" && slug !== "c2c" && <VipBenefitsCard source="question-topic" />}
      </aside>
    </div>
  </div>;
}
