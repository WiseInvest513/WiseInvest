import type { CSSProperties } from "react";
import imageMetadata from "@/lib/article-image-metadata.json";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, ArrowUpRight, ArrowUp, ArrowLeftRight, CalendarCheck, Wallet, Zap, BookOpen, CalendarDays, Clock3, Info } from "lucide-react";
import { ArticleImage } from "@/components/article-image";
import { ProtectedContentLink } from "@/components/content-access-gate";
import { siteConfig } from "@/lib/config";
import type { RegistrationChannel } from "@/lib/registration-channels";
import { wealthHref, wealthStatus, wealthTopics } from "@/lib/wealth";
import { wealthDetails } from "@/lib/wealth-details";
import { wealthReading } from "@/lib/wealth-reading";
import { getWealthProject } from "@/lib/wealth-methods";
import { CampaignActions, Tiers } from "./activity";
import { ProjectRating } from "../project-rating";
import { wealthEditorial } from "@/lib/wealth-editorial";
import styles from "./detail.module.css";

function InkCosts({ details }: { details: ReturnType<typeof wealthDetails> }) {
  const [daily, ...others] = details.tiers;
  const icons: Record<string, typeof Info> = { 日常交易: ArrowLeftRight, 持有资产: Wallet, Boosts: Zap };
  return <>
    <div className={styles.freeClaim}>
      <CalendarCheck size={30} aria-hidden="true" />
      <div>
        <strong>{daily.label}{daily.value}，无需下单</strong>
        <p>{daily.detail}</p>
        <a href="#ink-claim">查看签到图解 <ArrowUp size={15} aria-hidden="true" /></a>
      </div>
    </div>
    <h3 className={styles.compareTitle}>其他攒分方式</h3>
    <dl className={styles.costs}>
      {others.map(tier => {
        const Icon = icons[tier.label] ?? Info;
        return <div key={tier.label}>
          <dt><Icon size={18} aria-hidden="true" />{tier.label}</dt>
          <dd><strong>{tier.value}</strong><span>{tier.detail}</span></dd>
        </div>;
      })}
    </dl>
    <aside className={styles.costNotes}>
      <p><strong>积分兑换</strong>{details.caution}</p>
      {details.feeNote && <p><strong>交易返佣</strong>{details.feeNote}</p>}
    </aside>
  </>;
}

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };

async function getItem(params: Props["params"]) {
  const { id } = await params;
  const item = getWealthProject(id);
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
  const { source, tutorial } = wealthReading(item);
  const guide = d.walkthrough;
  const ink = item.id === "kraken-ink-points";
  const official = d.officialGuide;
  const showRules = d.rules && (source || d.rules !== official?.href);
  const showEntry = item.source && !guide?.entryLabel;
  const showRelated = channel || item.id === "xstocks-xpoints";
  const entry = guide?.entryLabel && !ended ? (item.source ? item.href : d.apply) : undefined;
  const images = [...d.images].sort((a, b) => a.after - b.after);
  const dimensions = imageMetadata as Record<string, number[]>;
  const pair = images.length === 2 && images.some(({ src }) => {
    const [width, height] = dimensions[src] ?? [];
    return height > width;
  });
  // Each step and each illustration spans its share of the same desktop grid.
  const imageRows = pair ? 1 : Math.max(1, images.length);
  const steps = <section className={styles.card} data-site-panel="">
    <h2>{guide?.title ?? (ended ? "活动结束后，怎么核对记录？" : "参与步骤与核对方法")}</h2>
    <ol className={styles.instructions} data-pair={pair || undefined}
      style={{ "--image-rows": imageRows } as CSSProperties}>
      {d.steps.map(([name, detail], i) => <li key={name}>
        <div className={styles.instruction} id={ink && guide?.image.after === i + 1 ? "ink-claim" : undefined}>
          <span>{i+1}</span>
          <div className={styles.step}>
            <h3>{name}</h3><p>{detail}</p>
            {i === 0 && entry && <a className={styles.primary} href={entry} target="_blank" rel="sponsored noopener noreferrer">
              {guide?.entryLabel}<ArrowUpRight size={16} />
            </a>}
          </div>
        </div>
        {images.map((image, n) => {
          if (image.after !== i + 1) return null;
          const [width, height] = dimensions[image.src] ?? [];
          const row = pair ? 1 : n * d.steps.length + 1;
          return <figure key={image.src} className={styles.example} style={{
            "--image-row": row, "--image-span": d.steps.length, "--image-col": pair ? n + 2 : 2,
            "--image-ratio": width && height ? width / height : 1.5,
          } as CSSProperties}>
            <ArticleImage src={image.src} alt={image.alt} unfold />
            <figcaption>{!guide && <b>第 {i+1} 步 · </b>}点击图片放大 · {image.alt}</figcaption>
          </figure>;
        })}
      </li>)}
    </ol>
  </section>;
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
        <div className={styles.overview}>
          <div className={styles.top}>
            <div className={styles.title}><Image src={item.image} alt="" width={48} height={48} unoptimized /><h1>{item.title}</h1></div>
            <CampaignActions item={item} now={now} url={url} />
          </div>
          <ProjectRating item={item} ended={ended} />
          <p>{d.intro ?? item.description}</p>
          {(item.channelOffer || item.deadline) && <p className={styles.summary}>
            <strong>{ended ? "当期条件" : "参与条件"}</strong>{item.description}
          </p>}
          {item.deadline && <div className={styles.dates}>
            {item.startsOn && <span><CalendarDays size={16} />开始 <time dateTime={new Date(item.start!).toISOString()}>{item.startsOn}</time></span>}
            <strong><Clock3 size={16} />截止 <time dateTime={new Date(item.end!).toISOString()}>{item.deadline}</time></strong>
            {item.deadline && <small>北京时间</small>}
          </div>}
          {wealthEditorial[item.id] && <aside className={styles.wise}>
            <strong>Wise 寄语：</strong>{wealthEditorial[item.id].note}
          </aside>}
        </div>
        <div className={styles.sources}>
          {source ? <ProtectedContentLink href={source.href} prefetch={false}>
            <span><BookOpen size={15} />{item.topic === "points" ? "图文原文" : "活动原文"}</span>
            <div><strong>{source.title}</strong>{source.heading && <small>直达章节 · {source.heading}</small>}</div><ArrowRight size={16} />
          </ProtectedContentLink> : <>
            {d.originalTitle && <p>图文来源《{d.originalTitle}》</p>}
            {official && <a href={official.href} target="_blank" rel="noopener noreferrer">
              <span><BookOpen size={15} />官方指南</span><strong>{official.title}</strong><ArrowUpRight size={16} />
            </a>}
          </>}
          {tutorial && <ProtectedContentLink href={tutorial.href} prefetch={false}>
            <span><BookOpen size={15} />{tutorial.label}</span>
            <div><strong>{tutorial.title}</strong>{tutorial.heading && <small>直达章节 · {tutorial.heading}</small>}</div><ArrowRight size={16} />
          </ProtectedContentLink>}
        </div>
      </header>
      <div className={styles.layout} data-illustrated={images.length > 0 || undefined}>
        <div className={styles.stack}>
          {steps}
          <section className={styles.card} data-site-panel="">
            <h2>{d.question}</h2>
            {ink && d.tiers.length ? <InkCosts details={d} /> : <>
              {d.tiers.length ? <Tiers tiers={d.tiers} initial={d.initial} /> :
                <div className={styles.result}><div><small>{item.condition}</small><strong>{item.reward}</strong></div><p>{item.rewardNote}</p></div>}
              <p className={styles.note}><Info size={16} />{d.caution}</p>
            </>}
          </section>
        </div>
        <aside className={styles.stack}>
          {(showEntry || showRules || (!ended && (channel || (!entry && d.apply)))) && <section className={styles.card} data-site-panel="">
            <h2>{ended ? "历史规则" : item.source ? "项目入口" : "活动与规则"}</h2>
            {showEntry && <a className={styles.primary} href={item.href} target="_blank" rel="noopener noreferrer">{item.source}<ArrowUpRight size={16} /></a>}
            {!entry && !ended && d.apply && <a className={styles.primary + " " + styles.signup} href={d.apply} target="_blank" rel="noopener noreferrer">{item.id === "kraken-ink-points" ? "查看 Ink 生态与代币分配" : "前往官方活动页"}<ArrowUpRight size={16} /></a>}
            {showRules && <a href={d.rules} target="_blank" rel="noopener noreferrer">查阅官方条款<ArrowUpRight size={15} /></a>}
            {item.channelOffer && <Link href="/perk/crypto#product-kraken">查看海妖渠道福利<ArrowRight size={15} /></Link>}
            {!ended && channel?.registration && <div className={styles.signup}>
              <a className={d.apply ? undefined : styles.primary} href={channel.registration} target="_blank" rel="sponsored noopener noreferrer">
                {channel.name}{channel.kind === "broker" ? "开户" : "注册"}<ArrowUpRight size={15} />
              </a>
              <small>合作入口 {channel.code && <> · 邀请码 <b>{channel.code}</b></>}</small>
            </div>}
          </section>}
          {showRelated && <section className={styles.card} data-site-panel="">
            <h2><BookOpen size={17} />延伸阅读</h2>
            {channel && !tutorial?.href.startsWith(channel.tutorial + "#") && <ProtectedContentLink href={channel.tutorial} prefetch={false} data-list-lift="row">{channel.name}{channel.kind === "broker" ? "开户" : "注册"}教程<ArrowRight size={15} /></ProtectedContentLink>}
            {d.tutorials.filter(t => !tutorial?.href.startsWith(t.href + "#")).map(t => <ProtectedContentLink key={t.href} href={t.href} prefetch={false} data-list-lift="row">{t.title}<ArrowRight size={15} /></ProtectedContentLink>)}
          </section>}
          <Link href={"/wealth?topic=" + item.topic}>更多{topic?.name}<ArrowRight size={15} /></Link>
        </aside>
      </div>
    </div>
  </main>;
}
