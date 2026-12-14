import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, ChevronRight, Lightbulb, MessagesSquare } from "lucide-react";
import { siteConfig } from "@/lib/config";
import { directory } from "@/lib/question-directory";
import { questionTopics } from "@/lib/question-topics";
import { QuestionList } from "../question-list";
import styles from "../questions.module.css";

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

export default async function QuestionTopicPage({ params }: Props) {
  const topic = getTopic((await params).slug);
  const items = directory.terms.get(topic.term)?.items ?? [];
  const guide = items.find(item => item.id === topic.guideId);
  const related = items.filter(item => item !== guide);
  const path = "/questions/" + topic.slug;
  const crumbs = [["首页", "/"], ["问答中心", "/questions"], [topic.name, path]];
  const data = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([name, href], index) => ({
      "@type": "ListItem", name, position: index + 1, item: siteConfig.url(href),
    })),
  };
  return <div className={styles.detail}>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
    <nav className={styles.crumbs} aria-label="面包屑">
      {crumbs.slice(0,-1).map(([name, href]) => <span key={href}><Link href={href}>{name}</Link><ChevronRight size={14} aria-hidden /></span>)}
      <span aria-current="page">{topic.name}</span>
    </nav>
    <section className={styles.explainer}>
      <h1>{topic.title}</h1>
      <p>{topic.answer}</p>
      <div className={styles.example}><Lightbulb size={19} aria-hidden /><p>{topic.example}</p></div>
      {guide && <Link className={styles.guide} href={guide.href} prefetch={false}>
        {topic.guideLabel}<ArrowRight size={16} aria-hidden />
      </Link>}
      <h2><MessagesSquare size={19} aria-hidden />你可能还想问</h2>
      {topic.questions.map(([q, a]) => <div key={q} className={styles.followup}><h3>{q}</h3><p>{a}</p></div>)}
      <div className={styles.sources}>查阅原文
        {topic.sources.map(([label, href]) => <a href={href} key={href} target="_blank" rel="noopener noreferrer">
          {label}<ArrowUpRight size={14} aria-hidden />
        </a>)}
      </div>
    </section>
    {!!related.length && <section>
      <div className={styles.heading}><h2>相关教程</h2><Link href="/questions">回到问答中心</Link></div>
      <QuestionList items={related.slice(0,6)} />
    </section>}
  </div>;
}
