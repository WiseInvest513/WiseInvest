import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Clock3, Info } from "lucide-react";
import { ProtectedContentLink } from "@/components/content-access-gate";
import { siteConfig } from "@/lib/config";
import type { RegistrationChannel } from "@/lib/registration-channels";
import { wealthHref, wealthStatus, wealthTopics } from "@/lib/wealth";
import { wealthDetails } from "@/lib/wealth-details";
import { wealthMethods } from "@/lib/wealth-methods";
import { CampaignActions, Tiers } from "./activity";
import styles from "./detail.module.css";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

async function getItem(params: Props["params"]) {
  const { id } = await params;
  const item = wealthMethods.find(entry => entry.id === id);
  if (!item) notFound();
  return item;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await getItem(params);
  const url = siteConfig.url(wealthHref(item));
  const title = item.title + (item.deadline ? " · " + item.deadline.slice(0, 7) + " 参与条件与奖励" : " · 参与指南");
  const description = item.description + (item.deadline ? " 截止时间为北京时间 " + item.deadline + "。" : "");
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, siteName: siteConfig.name, type: "website", locale: "zh_CN", images: [siteConfig.defaultOgImage] },
    twitter: { card: "summary_large_image", title, description, images: [siteConfig.defaultOgImage] },
  };
}

export default async function ActivityPage({ params }: Props) {
  const item = await getItem(params);
  const url = siteConfig.url(wealthHref(item));
  const topic = wealthTopics.find(t => t.id === item.topic);
  const d = wealthDetails(item);
  const channel: RegistrationChannel | undefined = d.channel;
  const now = Date.now();
  const ended = wealthStatus(item, now) === "ended";
  const schema = {
    "@context": "https://schema.org", "@type": "WebPage", url, inLanguage: "zh-CN",
    name: item.title, description: item.description,
    breadcrumb: { "@type": "BreadcrumbList", itemListElement: [["首页", "/"], ["财富中心", "/wealth"], [item.title, wealthHref(item)]]
      .map(([name, path], i) => ({ "@type": "ListItem", name, position: i + 1, item: siteConfig.url(path) })) },
  };
  return <main className={styles.page} data-site-canvas="">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <div className={styles.container}>
      <nav aria-label="当前位置" className={styles.crumb}>
        <Link href="/wealth"><ArrowLeft size={15} />财富方式</Link> / <Link href={"/wealth?topic=" + item.topic}>{topic?.name}</Link>
      </nav>
      <header className={styles.hero} data-site-panel="">
        <div className={styles.top}>
          <div className={styles.title}><Image src={item.image} alt="" width={48} height={48} unoptimized /><h1>{item.title}</h1></div>
          <CampaignActions item={item} now={now} url={url} />
        </div>
        <p>{item.description}</p>
        <div className={styles.dates}>
          {item.startsOn && <span><CalendarDays size={16} />开始 <time dateTime={new Date(item.start!).toISOString()}>{item.startsOn}</time></span>}
          <strong><Clock3 size={16} />截止 {item.deadline ? <time dateTime={new Date(item.end!).toISOString()}>{item.deadline}</time> : "各项目单独公布"}</strong>
          {item.deadline && <small>北京时间</small>}
        </div>
      </header>
      <div className={styles.layout}>
        <div className={styles.stack}>
          <section className={styles.card} data-site-panel="">
            <h2>{d.question}</h2>
            {d.tiers.length ? <Tiers tiers={d.tiers} initial={d.initial} /> :
              <div className={styles.result}><div><small>{item.condition}</small><strong>{item.reward}</strong></div><p>{item.rewardNote}</p></div>}
            <p className={styles.note}><Info size={16} />{d.caution}</p>
          </section>
          <section className={styles.card} data-site-panel="">
            <h2>参与步骤与核对方法</h2>
            <ol>{d.steps.map(([name, detail], i) => <li key={name}><span>{i+1}</span><div><h3>{name}</h3><p>{detail}</p></div></li>)}</ol>
          </section>
        </div>
        <aside className={styles.stack}>
          <section className={styles.card} data-site-panel="">
            <h2>{item.source ? "项目入口" : "活动与规则"}</h2>
            {item.source && <a className={styles.primary} href={item.href} target="_blank" rel="noopener noreferrer">{item.source}<ArrowUpRight size={16} /></a>}
            {!ended && d.apply && <a className={styles.primary + " " + styles.signup} href={d.apply} target="_blank" rel="noopener noreferrer">前往官方活动页<ArrowUpRight size={16} /></a>}
            {d.rules && <a href={d.rules} target="_blank" rel="noopener noreferrer">查阅官方条款<ArrowUpRight size={15} /></a>}
            {!item.source && <ProtectedContentLink href={item.href} prefetch={false}>本期活动原文<ArrowRight size={15} /></ProtectedContentLink>}
            {!ended && channel?.registration && <div className={styles.signup}>
              <a className={d.apply ? undefined : styles.primary} href={channel.registration} target="_blank" rel="sponsored noopener noreferrer">
                {channel.name}{channel.kind === "broker" ? "开户" : "注册"}<ArrowUpRight size={15} />
              </a>
              <small>合作入口 {channel.code && <> · 邀请码 <b>{channel.code}</b></>}</small>
            </div>}
          </section>
          <section className={styles.card} data-site-panel="">
            <h2><BookOpen size={17} />相关教程</h2>
            {channel && <ProtectedContentLink href={channel.tutorial} prefetch={false} data-list-lift="row">{channel.name}{channel.kind === "broker" ? "开户" : "注册"}教程<ArrowRight size={15} /></ProtectedContentLink>}
            {d.tutorials.map(t => <ProtectedContentLink key={t.href} href={t.href} prefetch={false} data-list-lift="row">{t.title}<ArrowRight size={15} /></ProtectedContentLink>)}
          </section>
          <Link href={"/wealth?topic=" + item.topic}>更多{topic?.name}<ArrowRight size={15} /></Link>
        </aside>
      </div>
    </div>
  </main>;
}
