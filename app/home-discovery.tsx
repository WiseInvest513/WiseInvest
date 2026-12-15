import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BookOpen, MessageCircleQuestion } from "lucide-react";
import { ARTICLE_COVER_HEIGHT, ARTICLE_COVER_WIDTH, getArticleListCover } from "@/lib/article-covers";
import { getArticleRoute } from "@/lib/article-routes";
import type { AnyArticle } from "@/lib/articles";
import { HomeArticleSlider } from "./home-article-slider";
import styles from "./home-discovery.module.css";

const suggested = [
  "qqq-buying-walkthrough",
  "crypto-transfer-basics",
  "nvidia-business-earnings",
  "bbae-schwab-ibkr-comparison",
  "chatgpt-how-to-subscribe",
  "etf-nasdaq-vs-sp500",
];

const questions = [
  { topic: "ETF", tone: "blue", text: "纳指和标普 500 有什么区别？", articleId: "etf-nasdaq-vs-sp500", anchor: "h-0" },
  { topic: "ETF", tone: "blue", text: "场内 ETF 的溢价和净值怎么看？", articleId: "etf-premium-nav", anchor: "h-1" },
  { topic: "美股", tone: "red", text: "第一次买美股，怎么下单？", articleId: "us-stock-first-order", anchor: "h-2" },
  { topic: "加密", tone: "orange", text: "转 USDT 前，怎么核对网络和地址？", articleId: "crypto-transfer-basics", anchor: "h-1" },
  { topic: "加密", tone: "orange", text: "链上转账成功，为什么还没到账？", articleId: "crypto-explorer-reading", anchor: "h-4" },
  { topic: "AI", tone: "green", text: "订阅 ChatGPT 时，账单地址怎么填？", articleId: "chatgpt-how-to-subscribe", anchor: "h-7" },
];

export function HomeDiscovery({ articles }: { articles: readonly AnyArticle[] }) {
  const byId = new Map(articles.map(article => [article.id, article]));
  const cards = suggested.flatMap(id => {
    const article = byId.get(id);
    const image = getArticleListCover(id);
    return article && image ? [{ article, image }] : [];
  });
  const links = questions.flatMap(({ topic, tone, text, articleId, anchor }) => {
    const article = byId.get(articleId);
    return article ? [{ topic, tone, text, href: `${getArticleRoute(article)}#${anchor}` }] : [];
  });

  return (
    <div className={styles.discovery}>
      <section className={styles.recommendations} aria-labelledby="home-suggested">
        <header className={styles.heading}>
          <h2 id="home-suggested"><span data-site-tile="" data-sample-tone="blue"><BookOpen aria-hidden="true" /></span>精选学习文章</h2>
        </header>
        <HomeArticleSlider>
          {cards.map(({ article, image }) => (
            <li key={article.id}>
              <Link className={styles.article} href={getArticleRoute(article)} prefetch={false} data-list-lift="card">
                <Image src={image} alt="" width={ARTICLE_COVER_WIDTH} height={ARTICLE_COVER_HEIGHT} unoptimized />
                <strong>{article.title}</strong>
              </Link>
            </li>
          ))}
        </HomeArticleSlider>
      </section>
      <section className={styles.questionSection} aria-labelledby="home-reader-questions">
        <header className={styles.heading}>
          <h2 id="home-reader-questions"><span data-site-tile="" data-sample-tone="orange"><MessageCircleQuestion aria-hidden="true" /></span>从问题开始</h2>
          <Link className={styles.headingHint} href="/questions" prefetch={false}>问答中心<ArrowUpRight size={15} aria-hidden /></Link>
        </header>
        <ul className={styles.questions}>
          {links.map(({ topic, tone, text, href }) => (
            <li key={href}>
              <Link href={href} prefetch={false} data-sample-tone={tone} data-list-lift="row">
                <span className={styles.questionTopic}>{topic}</span>
                <span className={styles.questionText}>{text}</span>
                <span className={styles.questionArrow}><ArrowUpRight size={16} aria-hidden="true" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
