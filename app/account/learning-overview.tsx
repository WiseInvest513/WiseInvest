"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, BarChart3, BookOpen, CalendarDays, CheckCircle2, Clock3, FileText, FolderOpen, Layers3, X } from "lucide-react";
import type { ReadingRecord, SeriesVisit, buildReadingSeries } from "@/lib/account-reading";
import { summarizeLearningDay, summarizeLearningInsights, type LearningInsightArticle, type LearningInsightCategory } from "@/lib/account-learning-insights";
import { accountSectionHref } from "./account-model";
import styles from "./account-dashboard.module.css";
import learning from "./learning-progress.module.css";
import { LearningCategoryList } from "./learning-category-list";

const tones = ["blue", "green", "clay"] as const;
type ActiveSeries = ReturnType<typeof buildReadingSeries>[number];

function ResumePrompt({ latest, title, series }: { latest: ReadingRecord; title: string; series?: ActiveSeries }) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    const key = "wise-account-resume";
    const marker = `${latest.articleId}:${latest.lastReadAt}`;
    try {
      if (sessionStorage.getItem(key) === marker) return;
      sessionStorage.setItem(key, marker);
    } catch {
      // A browser may disable session storage.
    }
    setOpen(true);
  }, [latest.articleId, latest.lastReadAt]);
  if (!open || dismissed) return null;
  return (
    <aside className={styles.resumePrompt} aria-label="学习提醒">
      <header><strong>上次学习</strong><button type="button" onClick={() => setDismissed(true)} aria-label="关闭学习提醒"><X size={16} aria-hidden="true" /></button></header>
      <p>{title}</p>
      {series && <small>{series.title} · 还剩 {series.total - series.done} 篇</small>}
      <Link href={series?.resumeHref ?? latest.href}>{latest.completedAt && !series?.resume ? "回看文章" : "继续学习"}<span aria-hidden="true"> →</span></Link>
    </aside>
  );
}

type LearningInput = {
  records: ReadingRecord[];
  visits: SeriesVisit[];
  categories: LearningInsightCategory[];
  articleIndex: LearningInsightArticle[];
  series: ActiveSeries[];
};

function useLearningSummary({ records, visits, categories, articleIndex, series }: LearningInput) {
  const insight = useMemo(() => summarizeLearningInsights(records, categories, articleIndex, visits), [records, categories, articleIndex, visits]);
  const byId = useMemo(() => new Map(articleIndex.map(article => [article.id, article])), [articleIndex]);
  const recent = records.flatMap(record => {
    const article = byId.get(record.articleId);
    return article ? [{ record, article }] : [];
  }).slice(0, 3);
  const latest = recent[0];
  const latestSeries = latest ? series.find(item => item.id === latest.record.seriesId) : undefined;
  const nextCategory = insight.categories.find(category => category.id === latest?.article.domainId);
  const next = latestSeries && !latestSeries.complete
    ? { href: latestSeries.resumeHref, title: latestSeries.resume.title }
    : nextCategory?.next;
  return {
    insight, recent, latest, latestSeries, next,
    preference: insight.topCategories.slice(0, 4),
    stats: [
      { name: "已读完", value: insight.completed, unit: "篇", Icon: CheckCircle2 },
      { name: "阅读中", value: insight.inProgress, unit: "篇", Icon: Clock3 },
      { name: "涉及分类", value: insight.categories.filter(category => category.visited > 0).length, unit: "类", Icon: Layers3 },
    ],
  };
}

type Summary = ReturnType<typeof useLearningSummary>;

function Metrics({ stats }: Pick<Summary, "stats">) {
  return <dl className={learning.metrics}>
    {stats.map(({ name, value, unit, Icon }, index) => <div data-learning-accent={tones[index]} key={name}>
      <dt><Icon size={14} aria-hidden="true" />{name}</dt>
      <dd>{value}<small>{unit}</small></dd>
    </div>)}
  </dl>;
}

function Preference({ preference }: Pick<Summary, "preference">) {
  const maximum = preference[0]?.completed ?? 1;
  return <section className={learning.railSection}>
    <h3><BarChart3 size={16} aria-hidden="true" />学习偏好</h3>
    <p className={learning.hint}>按已读篇数排序</p>
    {preference.length ? <ul className={learning.preference}>
      {preference.map((category, index) => <li key={category.id} data-learning-accent={tones[index % tones.length]}>
        <Link href={category.href} data-list-lift="row">{category.title}</Link><strong>{category.completed} 篇</strong>
        <progress value={category.completed} max={maximum} aria-label={category.title + '已读 ' + category.completed + ' 篇'} />
      </li>)}
    </ul> : <p className={learning.hint}>读完文章后会显示分类统计。</p>}
  </section>;
}

function RecentActivity({ recent }: Pick<Summary, "recent">) {
  return <section className={learning.railSection}>
    <h3><Clock3 size={16} aria-hidden="true" />最近学习</h3>
    {recent.length ? <ul className={learning.activity}>
      {recent.map(({ record, article }) => <li key={article.id}>
        <Link href={record.href} data-list-lift="row"><span>{article.title}</span><small data-read={Boolean(record.completedAt)}>{record.completedAt ? "已读完" : "阅读中"}</small></Link>
      </li>)}
    </ul> : <p className={learning.hint}>打开文章后会在这里留下记录。</p>}
  </section>;
}

export function LearningOverview({ basePath, ...input }: LearningInput & { basePath: string }) {
  const summary = useLearningSummary(input);
  const { next, latest, latestSeries } = summary;
  return (
    <section className={learning.profileOverview} aria-labelledby="learning-overview">
      <header className={learning.overviewHeader}>
        <h2 id="learning-overview"><BookOpen size={17} aria-hidden="true" />学习概览</h2>
        <Link href={accountSectionHref(basePath, "progress")}>查看学习进度<ArrowRight size={14} aria-hidden="true" /></Link>
      </header>
      <Metrics stats={summary.stats} />
      <div className={learning.overviewGrid}>
        <Preference preference={summary.preference} />
        <div><RecentActivity recent={summary.recent} />{next && <Link className={learning.overviewResume} href={next.href}>接着读 · {next.title}<ArrowRight size={14} aria-hidden="true" /></Link>}</div>
      </div>
      {latest && <ResumePrompt key={latest.record.articleId} latest={latest.record} title={latest.article.title} series={latestSeries} />}
    </section>
  );
}

const chinaTime = new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dayMs = 86_400_000;
const beijingOffsetMs = 28_800_000;

function useLearningDay() {
  const [day, setDay] = useState(() => Math.floor((Date.now() + beijingOffsetMs) / dayMs));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const checkDate = () => {
      clearTimeout(timer);
      const localTime = Date.now() + beijingOffsetMs;
      setDay(Math.floor(localTime / dayMs));
      timer = setTimeout(checkDate, dayMs - localTime % dayMs);
    };
    checkDate();
    window.addEventListener("focus", checkDate);
    return () => { clearTimeout(timer); window.removeEventListener("focus", checkDate); };
  }, []);
  return day;
}

function DayItems({ items }: { items: ReturnType<typeof summarizeLearningDay>["items"] }) {
  return <ul className={learning.todayList}>
    {items.map(({ article, href, viewedAt, completedAt }) => {
      const time = [viewedAt, completedAt].filter(Boolean).sort().at(-1);
      return <li key={article.id}>
        <Link href={href} prefetch={false} data-list-lift="row">
          <FileText size={15} aria-hidden="true" />
          <span className={learning.todayTitle}>{article.title}</span>
          <span className={learning.todayItemMeta}>
            <small data-complete={Boolean(completedAt)}>{completedAt ? "已完成" : "已打开"}</small>
            {time && <time dateTime={time}>{chinaTime.format(new Date(time))}</time>}
          </span>
        </Link>
      </li>;
    })}
  </ul>;
}

function TodayLearning({ records, viewed, articleIndex }: {
  records: ReadingRecord[];
  viewed: SeriesVisit[];
  articleIndex: LearningInsightArticle[];
}) {
  const day = useLearningDay();
  const today = summarizeLearningDay(records, viewed, articleIndex);
  return <section className={learning.today} aria-labelledby="today-learning" data-beijing-day={day}>
    <header className={learning.progressHeader}>
      <h2 id="today-learning"><span className={learning.headingIcon}><CalendarDays size={17} aria-hidden="true" /></span>今日学习</h2>
      <span className={learning.todayClock}>北京时间</span>
    </header>
    <dl className={learning.todayCounts}>
      <div><dt><BookOpen size={15} aria-hidden="true" />已打开</dt><dd>{today.viewed}<small>篇</small></dd></div>
      <div><dt><CheckCircle2 size={15} aria-hidden="true" />已完成</dt><dd>{today.completed}<small>篇</small></dd></div>
    </dl>
    {today.items.length ? <>
      <DayItems items={today.items.slice(0, 3)} />
      {today.items.length > 3 && <details className={learning.todayMore}>
        <summary>查看其余 {today.items.length - 3} 篇</summary>
        <DayItems items={today.items.slice(3)} />
      </details>}
    </> : <div className={learning.todayEmpty}>
      <p>今天还没有阅读记录</p>
      <span>打开一篇文章，或接着读上次的系列。</span>
    </div>}
  </section>;
}

export function LearningProgress({ seriesPanel, viewed, recommendations, progressStatus, ...input }: LearningInput & {
  seriesPanel: ReactNode;
  viewed: SeriesVisit[];
  recommendations: ReactNode;
  progressStatus: ReactNode;
}) {
  const summary = useLearningSummary(input);
  const { insight, latest } = summary;
  const [view, setView] = useState<"series" | "category">("category");
  const latestSeries = input.series[0]?.lastReadAt > (latest?.record.lastReadAt ?? "") ? input.series[0] : summary.latestSeries;
  const next = latestSeries && !latestSeries.complete
    ? { href: latestSeries.resumeHref, title: latestSeries.resume.title }
    : latest && !latest.record.completedAt
      ? { href: latest.record.href, title: latest.article.title }
      : summary.next;
  const resumeTitle = next?.title ?? latest?.article.title;
  const otherTitle = latestSeries?.title ?? (latest && insight.categories.find(item => item.id === latest.article.domainId)?.title);
  const percent = latestSeries?.percent ?? 0;
  return (
    <div className={learning.progressLayout}>
      {progressStatus ?? <div className={learning.progressTop}>
        <section className={learning.resume} aria-labelledby="continue-learning">
          <header className={learning.progressHeader}>
            <h2 id="continue-learning"><span className={learning.headingIcon}><BookOpen size={17} aria-hidden="true" /></span>{resumeTitle ? "继续学习" : "开始学习"}</h2>
          </header>
          <div className={learning.resumeArticle}>
            {latestSeries?.cover && <Image className={learning.resumeCover} src={latestSeries.cover} alt="" width={180} height={102} unoptimized />}
            <div className={learning.resumeContent}>
              {otherTitle && <span className={learning.resumeSeries}>{otherTitle}</span>}
              <p>{resumeTitle ?? "从一个系列开始，系统记录每篇阅读进度。"}</p>
            </div>
          </div>
          <div className={learning.resumeFooter}>
            {latestSeries && <div className={learning.resumeMeter}>
              <div><span>系列进度</span><small>已读 {latestSeries.done} / {latestSeries.total} 篇</small></div>
              <progress max={100} value={percent} aria-label={`已读 ${latestSeries.done} / ${latestSeries.total} 篇`} />
            </div>}
            <Link className={learning.resumeButton} href={next?.href ?? latest?.record.href ?? "/articles?view=series"}>
              {next ? "继续阅读" : latest ? "回看文章" : "查看系列"}<ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
        </section>
        <TodayLearning records={input.records} viewed={viewed} articleIndex={input.articleIndex} />
      </div>}

      {recommendations}

      {!progressStatus && <section className={learning.workbench} aria-label="学习清单">
        <div className={learning.switcher} role="group" aria-label="进度类型">
          <button type="button" aria-pressed={view === "category"} onClick={() => setView("category")}><FolderOpen size={15} aria-hidden="true" />分类进度</button>
          <button type="button" aria-pressed={view === "series"} onClick={() => setView("series")}><Layers3 size={15} aria-hidden="true" />系列进度</button>
        </div>
        <div className={learning.workbenchBody}>
          {view === "series" ? seriesPanel : <LearningCategoryList categories={insight.categories} distribution={insight.distribution} />}
        </div>
      </section>}
    </div>
  );
}
