"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Bell, Calculator, ChevronRight, CircleDollarSign, Clock3, Crown, LayoutGrid, RotateCcw, Search, Sparkles, Star, X } from "lucide-react";
import { ProtectedContentLink } from "@/components/content-access-gate";
import { ProjectRating } from "./project-rating";
import { selectWealthItems, wealthFeatures, wealthHref, wealthStatus, wealthTerms, wealthTopics, type WealthItem, type WealthSection } from "@/lib/wealth";
import type { wealthGuides } from "@/lib/wealth-catalog";
import styles from "./wealth.module.css";

function EntryLink({ item, children, className }: { item: WealthItem; children: ReactNode; className: string }) {
  return item.href.startsWith("/")
    ? <ProtectedContentLink href={item.href} prefetch={false} className={className} data-list-lift="row">{children}</ProtectedContentLink>
    : <a href={item.href} target="_blank" rel="noopener noreferrer" className={className} data-list-lift="row">{children}</a>;
}

function Deadline({ item, now }: { item: WealthItem; now: number }) {
  const status = wealthStatus(item, now);
  if (item.channelOffer) return <span>截止日未公布</span>;
  if (!item.deadline) return <span>按项目开放</span>;
  if (status === "ended") return <span>已结束</span>;
  const date = status === "upcoming" ? item.startsOn! : item.deadline;
  const [day, time] = date.split(" ");
  const label = status === "upcoming" ? "开始" : "截止";
  return <time dateTime={time ? day + "T" + time + "+08:00" : day}
    title={date + " " + label + "（北京时间）"} data-urgent={status === "active" && item.end! - now < 3 * 86400000}>
    <Clock3 size={13} /><span>{day.slice(5).replace("-", ".")}</span>{time && <span>{time.slice(0, 5)}</span>}{label}
  </time>;
}

function BrandArt({ item }: { item: WealthItem }) {
  return item.artwork
    ? <Image src={item.artwork} alt="" fill sizes="(min-width: 960px) 390px, 50vw" className={styles.photo} />
    : <span className={styles.mark}><Image src={item.image} alt="" width={120} height={120} unoptimized /></span>;
}

function OfferCondition({ item }: { item: WealthItem }) {
  const text = (item.condition ?? item.description).replace(/(\d) (USDC|USDG|港币|美元)/g, "$1\u00a0$2");
  return <p>{text.split(/(?<=[，、])/u).map((phrase, i) => <span key={i}>{phrase}</span>)}</p>;
}

function FeaturedOffer({ item, now, lead }: { item: WealthItem; now: number; lead: boolean }) {
  const topic = wealthTopics.find(t => t.id === item.topic);
  const vipHref = item.channelOffer?.vipHref;
  return <article className={`${styles.card} ${styles.feature}`}
    data-feature={lead ? "lead" : "secondary"} data-brand={item.channel ?? item.id} data-opportunity={item.id}>
    <div className={styles.featureArt} aria-hidden="true"><BrandArt item={item} /></div>
    <div className={styles.featureHead}>
      <span className={styles.pick}>{lead ? <><Star size={14} fill="currentColor" />本期主推</> : <><Sparkles size={14} />同期精选</>}</span>
      <span>{topic?.name}</span>
    </div>
    <h3>{item.title}</h3>
    <ProjectRating item={item} />
    <div className={styles.payout}><strong>{item.reward}</strong><small>{item.rewardNote}</small></div>
    <OfferCondition item={item} />
    {vipHref && <p className={styles.memberNote}>提交 UID，核验通过后加入 Wise VIP。</p>}
    <div className={styles.featureFoot}>
      <Link className={styles.featureLink} href={wealthHref(item)} aria-label={item.title + "，查看领取条件"}>
        查看领取条件 <ArrowRight size={15} />
      </Link>
      {vipHref ? <Link className={styles.apply} href={vipHref} prefetch={false}><Crown size={15} />免费申请 VIP</Link>
        : <Deadline item={item} now={now} />}
    </div>
  </article>;
}

function ProductCard({ item, now }: { item: WealthItem; now: number }) {
  const sector = wealthTopics.find(t => t.id === item.topic)?.sector;
  const status = wealthStatus(item, now);
  return <Link href={wealthHref(item)} className={styles.card} data-status={status}
    data-brand={item.channel ?? item.id} data-opportunity={item.id}>
    <div className={styles.visual}>
      <BrandArt item={item} />
      <span className={styles.sector}>{sector}</span>
    </div>
    <div className={styles.body}>
      <h3>
        <span className={styles.fullTitle}>{item.title}</span>
        <span className={styles.shortTitle}>{item.cardTitle ?? item.title}</span>
        <ArrowRight size={16} aria-hidden="true" />
      </h3>
      <ProjectRating item={item} ended={status === "ended"} />
      <OfferCondition item={item} />
      <div className={styles.payout}>
        <strong>{item.reward}</strong>
        {status !== "guide" && <small>{item.rewardNote}</small>}
      </div>
      <div className={styles.meta}><span>{item.mode}</span><Deadline item={item} now={now} /></div>
    </div>
  </Link>;
}

function Entry({ item, now }: { item: WealthItem; now: number }) {
  if (item.topic === "mindset") return <li>
    <EntryLink item={item} className={styles.essay}>
      <Image src={item.image} alt="" width={160} height={90} className={item.source ? styles.icon : styles.cover} />
      <div><small>{item.source ?? "学习文章"}</small><h3>{item.title}</h3><p>{item.description}</p></div>
      {item.source ? <ArrowUpRight size={18} /> : <ChevronRight size={18} />}
    </EntryLink>
  </li>;
  return <li><ProductCard item={item} now={now} /></li>;
}

function RewardCalculator() {
  const [reward, setReward] = useState("");
  const [cost, setCost] = useState("");
  const entered = reward !== "" || cost !== "";
  const valid = [reward, cost].every(number => !number || /^\d+(\.\d{0,2})?$/.test(number));
  const net = Math.round(Number(reward) * 100) - Math.round(Number(cost) * 100);
  return (
    <section className={styles.calc} data-site-panel="">
      <div className={styles.asideHeading}>
        <span data-site-tile="" data-sample-tone="blue"><Calculator size={18} aria-hidden="true" /></span>
        <h2>奖励能剩多少？</h2>
        <button type="button" onClick={() => { setReward(entered ? "" : "100"); setCost(entered ? "" : "25"); }}>
          {entered && <RotateCcw size={12} aria-hidden="true" />}{entered ? "清空" : "填入示例"}
        </button>
      </div>
      <div className={styles.amounts}>
        <label>可兑现奖励<input inputMode="decimal" maxLength={12} placeholder="0.00" value={reward} onChange={event => setReward(event.target.value)} /></label>
        <label>参与总成本<input inputMode="decimal" maxLength={12} placeholder="0.00" value={cost} onChange={event => setCost(event.target.value)} /></label>
      </div>
      <div className={styles.net}>
        <span>扣除成本后</span>
        <output data-loss={net < 0}>{!entered ? "—" : !valid ? "输入有误" : (net / 100).toLocaleString("zh-CN", { minimumFractionDigits: 2 })}</output>
      </div>
      <p>{!valid ? "请填写非负金额，最多保留两位小数。" : "用同一币种填写，成本包括手续费、汇差和资金占用。另计交易盈亏，未中奖时奖励填 0。"}</p>
    </section>
  );
}

export function WealthBrowser({ section, items, now, guides }: {
  section: WealthSection; items: WealthItem[]; now: number; guides?: typeof wealthGuides;
}) {
  const methods = section === "methods";
  const pathname = methods ? "/wealth" : "/wealth/mindset";
  const params = useSearchParams();
  const topic = methods ? wealthTopics.find(opt => opt.id === params?.get("topic"))?.id ?? "" : "";
  const term = methods ? Object.keys(wealthTerms).find(key => key === params?.get("term")) ?? "" : "";
  const [query, setQuery] = useState(params?.get("q") ?? "");
  const [clock, setClock] = useState(now);

  useEffect(() => {
    const value = params?.get("q") ?? "";
    setQuery(previous => previous.trim() === value ? previous : value);
  }, [params]);

  useEffect(() => {
    if (!methods) return;
    let timer: number;
    const update = () => {
      window.clearTimeout(timer);
      const time = Date.now();
      setClock(time);
      const boundaries = items.flatMap(item => item.start && item.end ? [item.start, item.end + 1] : []);
      const next = Math.min(...boundaries.filter(boundary => boundary > time));
      if (Number.isFinite(next)) timer = window.setTimeout(update, Math.min(next - time, 2_147_483_647));
    };
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [methods, items]);

  const newest = methods && params?.get("sort") === "new";
  function change(nextTopic: string, value: string, recent = newest, nextTerm = term) {
    setQuery(value);
    const next = new URLSearchParams();
    if (nextTopic) next.set("topic", nextTopic);
    if (nextTerm) next.set("term", nextTerm);
    if (value.trim()) next.set("q", value.trim());
    if (recent) next.set("sort", "new");
    const href = pathname + (next.size ? "?" + next : "");
    if (nextTopic === topic && recent === newest && nextTerm === term) window.history.replaceState(null, "", href);
    else window.history.pushState(null, "", href);
  }

  const results = selectWealthItems(items, topic, query, clock, term);
  const current = results.filter(item => wealthStatus(item, clock) !== "ended");
  const ended = results.slice(current.length);
  if (newest) current.sort((a,b) => (b.start ?? 0) - (a.start ?? 0));
  const picks = methods && !topic && !term && !query.trim() && !newest ? wealthFeatures(current, clock) : [];
  const remaining = picks.length ? current.filter(item => !picks.includes(item)) : current;
  const focus = topic || (results.length && results.every(item => item.topic === results[0].topic) ? results[0].topic : "all");
  const guideKey = focus === "broker" || focus === "exchange" ? focus : focus === "participate" || focus === "build" ? "web3" : "all";
  const list = (entries: WealthItem[]) => <ul className={methods ? styles.grid : styles.essays}>{entries.map(item => <Entry item={item} now={clock} key={item.id} />)}</ul>;
  return <div className={styles.page} data-site-canvas="">
    <div className={styles.container}>
      <h1 className="sr-only">{methods ? "财富中心 · 财富方式" : "财富思维"}</h1>
      <nav className={styles.tabs} aria-label="财富中心分类">
        <Link href="/wealth" aria-current={methods ? "page" : undefined}>财富方式</Link>
        <Link href="/wealth/mindset" aria-current={!methods ? "page" : undefined}>财富思维</Link>
        <Link href="/account?panel=following" prefetch={false} className={styles.follow}><Bell size={15} />关注更新</Link>
      </nav>
      <section className={methods ? styles.board : styles.directory} data-site-panel={methods ? undefined : ""}>
        <div className={styles.toolbar}>
          {methods ? <>
            <h2 className="sr-only">本期机会</h2>
            <div className={styles.filters} role="group" aria-label="按财富方式筛选">
              {[{ id: "", name: "全部" }, ...wealthTopics].map(opt =>
                <button type="button" key={opt.id} aria-pressed={topic === opt.id}
                  onClick={() => change(opt.id, query)}>{opt.name}</button>)}
            </div>
          </> : <h2>文章与随笔</h2>}
          <form className={styles.controls} role="search" action={pathname} onSubmit={e => e.preventDefault()}>
            <label className={styles.search}><Search size={16} />
              <input type="search" aria-label={methods ? "搜索财富方式" : "搜索财富思维"} name="q" value={query}
                placeholder={methods ? "搜索平台或奖励" : "搜索文章或随笔"}
                onChange={e => change(topic, e.target.value)} maxLength={100} />
              {query && <button type="button" aria-label="清空搜索" onClick={() => change(topic, "")}><X size={15} /></button>}
            </label>
            {methods && <select aria-label="参与周期" value={term} onChange={e => change(topic, query, newest, e.target.value)}>
              <option value="">全部周期</option>
              {Object.entries(wealthTerms).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>}
            {methods && <select aria-label="排序方式" value={newest ? "new" : "end"} onChange={e => change(topic, query, e.target.value === "new")}>
              <option value="end">即将截止</option><option value="new">最新开始</option>
            </select>}
          </form>
        </div>
        {methods && <span role="status" className="sr-only">{current.length} 条</span>}
        {picks.length > 0 && <div className={styles.highlights} role="group" aria-label="本期推荐">
          {picks.map((item, index) => <FeaturedOffer key={item.id} item={item} now={clock} lead={index === 0} />)}
        </div>}
        {picks.length > 0 && remaining.length > 0 ? <section className={styles.more}>
          <h2><LayoutGrid size={18} aria-hidden="true" />更多机会</h2>
          {list(remaining)}
        </section> : list(remaining)}
        {ended.length > 0 && <details key={query + topic + term} open={Boolean(query || !current.length)}>
          <summary data-list-lift="row">已结束的活动（{ended.length}）</summary>{list(ended)}
        </details>}
        {!results.length && <div className={styles.empty}><CircleDollarSign size={30} /><h3>没有匹配的内容</h3>
          <button onClick={() => change("", "", newest, "")}>清除筛选，查看全部</button></div>}
        {methods && <p className={styles.note}>时间均为北京时间。开户或报名截止后，个人入金、留存和领奖期限可能不同，详情见各期规则。</p>}
      </section>
      {methods ? <>
        <h2 className={styles.subhead}>参与前，先算一笔账</h2>
        <div className={styles.readings}>{guides?.[guideKey].map(item =>
          <EntryLink key={item.id} item={item} className={styles.resource}>
            <Image src={item.image} alt="" width={130} height={73} /><span>{item.title}</span>
          </EntryLink>)}
        </div>
        <details className={styles.calculator} data-site-panel=""><summary data-list-lift="row">用自己的数字估算奖励和成本</summary><RewardCalculator /></details>
      </> : <div className={styles.tools}>
        <Link href="/tools/compound-calculator" data-list-lift="tile">复利计算器 <ArrowRight size={16} /></Link>
        <Link href="/tools/first-million" data-list-lift="tile">第一个 100 万 <ArrowRight size={16} /></Link>
        <Link href="/tools/hourly-wage" data-list-lift="tile">时薪计算器 <ArrowRight size={16} /></Link>
      </div>}
    </div>
  </div>;
}
