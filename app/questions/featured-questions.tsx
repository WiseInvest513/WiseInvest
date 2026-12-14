import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeftRight, ArrowRight, BookOpen, ChartNoAxesColumnIncreasing, ChevronRight,
  FileText, Layers, MessagesSquare, PieChart, Sparkles,
} from "lucide-react";
import { getArticleRoute } from "@/lib/article-routes";
import { siteConfig } from "@/lib/config";
import { cryptoLearningHref } from "@/lib/crypto-learning";
import { etfLearningHref } from "@/lib/topic-learning";
import { directory } from "@/lib/question-directory";
import { featuredQuestions } from "@/lib/question-highlights";
import { getPlatformHref, platforms } from "@/lib/platforms";
import styles from "./questions.module.css";

const icons = {
  "topic-etf": PieChart, "topic-usstocks": ChartNoAxesColumnIncreasing, "topic-crs": FileText,
  "concept-c2c": ArrowLeftRight, "topic-chatgpt": Sparkles,
};

const keywords = [
  ["CRS", "/questions/crs"], ["C2C / P2P", "/questions/c2c"], ["Crypto", cryptoLearningHref],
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
        {keywords.map(([name, url]) => <Link key={name} href={url} prefetch={false}>{name}</Link>)}
      </div>
    </section>
    <section className={styles.panel}>
      <header className={styles.heading}>
        <h2><Layers aria-hidden size={21} />查找平台</h2>
        <Link href="/platforms/questions" prefetch={false}>产品问答<ArrowRight size={15} aria-hidden /></Link>
      </header>
      {featuredPlatforms.map(product => <Link key={product.slug} className={styles.platform}
        href={getPlatformHref(product.slug)} prefetch={false}>
        <Image src={product.icon} alt="" width={30} height={30} unoptimized />
        {product.name}<ChevronRight size={16} aria-hidden />
      </Link>)}
    </section>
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
        return <article key={term} className={styles.highlight} data-domain={entry.domain}>
          <span className={styles.symbol} aria-hidden>
            {Icon ? <Icon size={26} strokeWidth={1.8} /> :
              <Image src={entry.product!.icon} width={28} height={28} alt="" unoptimized />}
          </span>
          <h3><Link prefetch={false} href={href}>{question}</Link></h3>
          <p>{answer}</p>
          <Link className={styles.read} prefetch={false} href={href}>{link}<ArrowRight size={14} aria-hidden /></Link>
        </article>;
      })}
    </section>
    <Shortcuts />
  </div>;
}
