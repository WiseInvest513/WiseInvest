"use client";

import { useId, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ChartPie, Layers3 } from "lucide-react";
import { articleCategoryIcons } from "@/lib/article-icons";
import type { summarizeLearningInsights } from "@/lib/account-learning-insights";
import styles from "./learning-category-list.module.css";

type Insights = ReturnType<typeof summarizeLearningInsights>;
type Category = Insights["categories"][number];
type Bucket = Insights["distribution"][number];
type LearningGroup = Category | Category["topics"][number];

const appearances = {
  etf: { icon: articleCategoryIcons.index, tone: "blue" },
  "us-stocks": { icon: articleCategoryIcons.companies, tone: "green" },
  crypto: { icon: articleCategoryIcons.crypto, tone: "orange" },
  "cross-border": { icon: articleCategoryIcons.bank, tone: "red" },
  overseas: { icon: articleCategoryIcons.simcard, tone: "violet" },
  "cross-border-preparation": { icon: articleCategoryIcons.simcard, tone: "violet" },
  ai: { icon: articleCategoryIcons.ai, tone: "slate" },
};

function appearance(id: string) {
  return appearances[id as keyof typeof appearances] ?? appearances.etf;
}

function ReadingDistribution({ buckets, activeId, detailId, onSelect }: {
  buckets: Bucket[];
  activeId: string;
  detailId: string;
  onSelect: (bucket: Bucket) => void;
}) {
  const sum = buckets.reduce((total, bucket) => total + bucket.completed, 0);
  let used = 0;
  const arcs = buckets.flatMap(bucket => {
    if (!bucket.completed) return [];
    const share = bucket.completed / sum * 100;
    const offset = used;
    used += share;
    return [{ id: bucket.id, share, offset }];
  });

  return <section className={styles.distribution} aria-labelledby={`${detailId}-distribution`}>
    <header className={styles.panelHead}>
      <span className={styles.distributionIcon}><ChartPie size={17} aria-hidden="true" /></span>
      <h2 id={`${detailId}-distribution`}>主题已读分布</h2>
    </header>
    <div className={styles.chartSummary}>
      <figure className={styles.ring} aria-label={`累计已读 ${sum} 篇`}>
        <svg viewBox="0 0 120 120" aria-hidden="true">
          <circle className={styles.track} cx="60" cy="60" r="49" />
          {arcs.map(({ id, share, offset }) => <circle key={id} cx="60" cy="60" r="49" pathLength="100"
            data-tone={appearance(id).tone} strokeDasharray={`${share} ${100 - share}`}
            strokeDashoffset={-offset} transform="rotate(-90 60 60)" />)}
        </svg>
        <figcaption><strong>{sum}</strong><span>篇已读</span></figcaption>
      </figure>
      <p><Layers3 size={16} aria-hidden="true" /><span><strong>{arcs.length} 个主题</strong><small>已有文章读完</small></span></p>
    </div>
    <ul className={styles.legend} aria-label="主题已读占比与覆盖率">
      {buckets.map(bucket => {
        const { icon, tone } = appearance(bucket.id);
        const share = sum ? Math.round(bucket.completed / sum * 100) : 0;
        const coverage = bucket.completed / bucket.total;
        return <li key={bucket.id}>
          <button type="button" data-tone={tone} aria-pressed={bucket.id === activeId} aria-controls={detailId} onClick={() => onSelect(bucket)}>
            <span className={styles.icon}><Image src={icon} alt="" width={25} height={25} unoptimized /></span>
            <span className={styles.bucketName}>
              <strong>{bucket.title}</strong>
              <small><span>已读 {bucket.completed} / {bucket.total}</span>{bucket.completed === 0 ? <span>暂无完成</span> : coverage < .25 && <span>低覆盖</span>}</small>
            </span>
            <span className={styles.share} aria-label={`占已读文章 ${share}%`}>{share}%</span>
          </button>
        </li>;
      })}
    </ul>
    <p className={styles.note}>右侧百分比为主题占全部已读文章的比例。主题内读完不足四分之一标为低覆盖。出海单列，每篇只计一次。</p>
  </section>;
}

function GroupDetail({ category, activeTopicId, onSelectTopic, detailId }: {
  category: Category;
  activeTopicId?: string;
  onSelectTopic: (topicId?: string) => void;
  detailId: string;
}) {
  const topics = category.topics.filter(topic => topic.total > 0);
  const topic = topics.find(item => item.id === activeTopicId);
  const group: LearningGroup = topic ?? category;
  const { icon, tone } = appearance(topic?.id === "cross-border-preparation" ? topic.id : category.id);
  return <section className={styles.detail} id={detailId} data-tone={tone} aria-labelledby={`${detailId}-title`}>
    <header className={styles.panelHead}>
      <span className={styles.icon}><Image src={icon} alt="" width={25} height={25} unoptimized /></span>
      <h2 id={`${detailId}-title`} aria-live="polite">{group.title}</h2>
    </header>
    <div className={styles.coverage}>
      <div><span>已读 <strong>{group.completed} / {group.total}</strong> 篇</span><span>还剩 <strong>{group.remaining}</strong> 篇</span></div>
      <progress max={group.total} value={group.completed} aria-label={`${group.title}已读 ${group.completed} / ${group.total} 篇`} />
    </div>
    <p className={styles.description}>{group.description}</p>
    {topics.length > 0 && <div className={styles.topics} role="group" aria-label={`${category.title}的二级分类`}>
      <button type="button" aria-pressed={!topic} onClick={() => onSelectTopic()}>
        <span>{category.title}全部</span><small>{category.completed}/{category.total}</small>
      </button>
      {topics.map(item => <button key={item.id} type="button" aria-pressed={topic?.id === item.id} onClick={() => onSelectTopic(item.id)}>
        <span>{item.title}</span><small>{item.completed}/{item.total}</small>
      </button>)}
    </div>}
    <div className={styles.actions}>
      {group.next && <Link href={group.next.href} prefetch={false}><span>接着读 · {group.next.title}</span><ArrowRight size={15} aria-hidden="true" /></Link>}
      <Link href={group.href} prefetch={false}><span>{topic ? "查看主题目录" : "查看分类目录"}</span><ArrowRight size={14} aria-hidden="true" /></Link>
    </div>
  </section>;
}

export function LearningCategoryList({ categories, distribution }: Pick<Insights, "categories" | "distribution">) {
  const detailId = useId();
  const [selection, setSelection] = useState<{ categoryId: string; topicId?: string }>();
  const buckets = distribution.filter(bucket => bucket.total > 0);
  const firstBucket = buckets.find(bucket => bucket.completed > 0) ?? buckets[0];
  const categoryId = selection?.categoryId ?? firstBucket?.categoryId;
  const category = categories.find(item => item.id === categoryId);
  if (!category) return <p className={styles.note}>暂无可阅读的分类。</p>;
  const activeTopicId = selection ? selection.topicId : firstBucket?.topicId;
  const activeId = buckets.find(bucket => bucket.categoryId === categoryId && bucket.topicId && bucket.topicId === activeTopicId)?.id ?? category.id;

  return <div className={styles.explorer} id="learning-categories">
    <ReadingDistribution buckets={buckets} activeId={activeId} detailId={detailId}
      onSelect={({ categoryId, topicId }) => setSelection({ categoryId, topicId })} />
    <GroupDetail category={category} activeTopicId={activeTopicId} detailId={detailId}
      onSelectTopic={topicId => setSelection({ categoryId: category.id, topicId })} />
  </div>;
}
