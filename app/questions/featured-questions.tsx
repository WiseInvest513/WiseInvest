import Image from "next/image";
import Link from "next/link";
import { VipBenefitsCard } from "@/components/vip-benefits-card";
import {
  ArrowLeftRight, ArrowRight, BookOpen, ChartNoAxesColumnIncreasing, ChevronRight,
  FileText, Layers, MessagesSquare, NotebookPen, PieChart, Sparkles,
} from "lucide-react";
import { getArticleRoute } from "@/lib/article-routes";
import { siteConfig } from "@/lib/config";
import { cryptoLearningHref } from "@/lib/crypto-learning";
import { etfLearningHref } from "@/lib/topic-learning";
import { directory } from "@/lib/question-directory";
import { marketStories } from "@/lib/market-notes";
import { storyLink } from "@/lib/learning-links";
import { featuredQuestions } from "@/lib/question-highlights";
import { questionTopics } from "@/lib/question-topics";
import { getPlatformHref, platforms } from "@/lib/platforms";
import styles from "./questions.module.css";

const icons = {
  "topic-etf": PieChart, "topic-usstocks": ChartNoAxesColumnIncreasing, "topic-crs": FileText,
  "concept-c2c": ArrowLeftRight, "topic-chatgpt": Sparkles,
};

const keywords = [
  ...questionTopics.map(({ name, slug }) => [name, "/questions/" + slug]),
  ["Crypto", cryptoLearningHref],
  ["ETF", etfLearningHref], ["纳斯达克", getArticleRoute({ id: "nasdaq-investment-guide" })],
  ["标普 500", getArticleRoute({ id: "etf-nasdaq-vs-sp500" })],
  ["USDT", getArticleRoute({ id: "crypto-stablecoin-basics" })],
  ["BTC", getArticleRoute({ id: "crypto-first-steps" })],
  ["ChatGPT", getArticleRoute({ id: "chatgpt-how-to-subscribe" })],
];
const featuredPlatforms = ["binance", "okx", "bitget", "hsbc-hk", "ibkr", "bit"]
  .flatMap(slug => platforms.filter(p => p.slug === slug));

function Shortcuts() {
  return <aside className={styles.shortcuts}>
    <section className={styles.panel}>
      <h2><BookOpen aria-hidden size={21} />关键词速查</h2>
      <div className={styles.tiles}>
        {keywords.map(([name, url]) => <Link key={name} href={url} prefetch={false} data-list-lift="tile">{name}</Link>)}
      </div>
    </section>
    {marketStories.length > 0 && <section className={styles.panel}>
      <header className={styles.heading}>
        <h2><NotebookPen aria-hidden size={21} />最新市场手记</h2>
        <Link href="/daily">全部手记<ArrowRight size={15} aria-hidden /></Link>
      </header>
      {marketStories.slice(0, 2).map(storyLink).map(({ href, title, meta }) =>
        <Link key={href} className={styles.platform} href={href} prefetch={false} data-list-lift="row">
          <span className="py-1.5 leading-6">
            <small className="block">{meta}</small>
            {title}
          </span>
          <ChevronRight size={16} aria-hidden />
        </Link>
      )}
    </section>}
    <section className={styles.panel}>
      <header className={styles.heading}>
        <h2><Layers aria-hidden size={21} />查找平台</h2>
        <Link href="/platforms/questions" prefetch={false}>产品问答<ArrowRight size={15} aria-hidden /></Link>
      </header>
      {featuredPlatforms.map(product => <Link key={product.slug} className={styles.platform}
        href={getPlatformHref(product.slug)} prefetch={false} data-list-lift="row">
        <Image src={product.icon} alt="" width={30} height={30} unoptimized data-lift-icon="" />
        {product.name}<ChevronRight size={16} aria-hidden />
      </Link>)}
    </section>
    <VipBenefitsCard source="questions" />
  </aside>;
}

export function FeaturedQuestions({ description }: { description: string }) {
  const schema = {
    "@context": "https://schema.org", "@type": "CollectionPage",
    name: "问答中心", url: siteConfig.url("/questions"), description, inLanguage: "zh-CN",
    mainEntity: { "@type": "ItemList", itemListElement: featuredQuestions.map(({ question, href }, index) => ({
      "@type": "ListItem", position: index + 1, name: question, url: siteConfig.url(href),
    })) },
  };
  return <div className={styles.featured}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <section className={styles.panel} aria-labelledby="featured-questions">
      <header className={styles.heading}>
        <h2 id="featured-questions"><MessagesSquare size={23} aria-hidden />精选问答</h2>
        <Link href="/questions?view=all" prefetch={false}>查看全部问题<ArrowRight size={16} aria-hidden /></Link>
      </header>
      {featuredQuestions.map(({ term, question, answer, href, link }) => {
        const entry = directory.terms.get(term)!;
        const Icon = term === "topic-binance" || term === "topic-bit" ? null : icons[term];
        return <article key={term} data-domain={entry.domain}>
          <Link className={styles.highlight} href={href} prefetch={false} data-list-lift="row" aria-label={question}>
            <span className={styles.symbol} data-lift-icon="" aria-hidden>
              {Icon ? <Icon size={26} strokeWidth={1.8} /> :
                <Image src={entry.product!.icon} width={28} height={28} alt="" unoptimized />}
            </span>
            <h3>{question}</h3>
            <p>{answer}</p>
            <span className={styles.read}>{link}<ArrowRight size={14} aria-hidden /></span>
          </Link>
        </article>;
      })}
    </section>
    <Shortcuts />
  </div>;
}
