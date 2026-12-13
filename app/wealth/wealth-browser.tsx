"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Bell, CalendarDays, Calculator, ChevronRight, CircleDollarSign, Clock3, RotateCcw, Search, Trophy, X } from "lucide-react";
import { ProtectedContentLink } from "@/components/content-access-gate";
import { selectWealthItems, wealthHref, wealthStatus, wealthTopics, type WealthItem, type WealthSection } from "@/lib/wealth";
import type { wealthGuides } from "@/lib/wealth-catalog";
import styles from "./wealth.module.css";

function EntryLink({ item, children, className }: { item: WealthItem; children: ReactNode; className: string }) {
  return item.href.startsWith("/")
    ? <ProtectedContentLink href={item.href} prefetch={false} className={className}>{children}</ProtectedContentLink>
    : <a href={item.href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>;
}


function Deadline({ item, now }: { item: WealthItem; now: number }) {
  if (!item.deadline) return <span className={styles.deadline}><CalendarDays size={14} />按项目查看</span>;
  const [day, hour] = item.deadline.split(" ");
  const status = wealthStatus(item, now);
  return <span className={styles.date} data-urgent={status === "active" && item.end! - now < 3 * 86400000}>
    <time className={styles.deadline} dateTime={hour ? day + "T" + hour + "+08:00" : day}>
      <Clock3 size={14} />{day.replaceAll("-", ".")}
    </time>
    <small>{status === "ended" ? "已结束" : status === "upcoming" ? "尚未开始" : (hour ?? "活动") + " 截止"}</small>
  </span>;
}

function Featured({ items }: { items: WealthItem[] }) {
  const features = [
    items.find(item => item.id === "chief-2026-12") ?? items.find(item => item.topic === "broker"),
    items.find(item => item.id === "kraken-apac-2026-12") ?? items.find(item => item.topic === "exchange"),
  ].filter((item): item is WealthItem => Boolean(item));
  if (!features.length) return null;
  return <section className={styles.heroes} aria-label="本期精选">
    {features.map(item => {
      const [brand, title] = item.title.split(" · ");
      const chief = item.feature;
      const race = item.id === "kraken-apac-2026-12";
      return <Link key={item.id} href={wealthHref(item)} className={styles.hero} data-market={item.topic}>
        {item.topic === "broker" ? <Image className={styles.art} src="/images/perks/overview/broker-studio.webp"
          alt="" width={680} height={330} priority /> : <Trophy className={styles.trophy} aria-hidden="true" />}
        <div className={styles.brand}><Image src={item.image} alt="" width={28} height={28} unoptimized />{brand}
          <span>{race ? "按排名分奖" : title}</span></div>
        <h2>{chief?.heading ?? title}</h2>
        <div className={styles.heroValue}>{chief?.value ?? (race ? "35 USDG" : item.reward)}
          <small>{chief?.label ?? (race ? "第 21–50 名每人" : item.rewardNote)}</small>
        </div>
        <p>{chief?.note ?? (race ? item.condition + "，交易可能亏损" : item.condition)}</p>
        <div className={styles.heroFoot}>
          <strong>{chief ? "比较奖励档位" : race ? "看各名次奖励" : "查看活动详情"} <ArrowRight size={16} /></strong>
          <span><Clock3 size={14} />{item.deadline?.replaceAll("-", ".")} 截止</span>
        </div>
      </Link>;
    })}
  </section>;
}

function Entry({ item, now }: { item: WealthItem; now: number }) {
  if (item.topic === "mindset") return <li>
    <EntryLink item={item} className={styles.essay}>
      <Image src={item.image} alt="" width={160} height={90} className={item.source ? styles.icon : styles.cover} />
      <div><small>{item.source ?? "学习文章"}</small><h3>{item.title}</h3><p>{item.description}</p></div>
      {item.source ? <ArrowUpRight size={18} /> : <ChevronRight size={18} />}
    </EntryLink>
  </li>;
  return <li>
    <Link href={wealthHref(item)} className={styles.row}>
      <span className={styles.subject}><Image src={item.image} alt="" width={40} height={40} unoptimized />
        <span><b>{item.title}</b><small>{wealthTopics.find(t => t.id === item.topic)?.name}</small></span>
      </span>
      <span className={styles.condition}>{item.condition ?? item.description}</span>
      <span className={styles.reward}><b data-reward={Boolean(item.deadline)}>{item.reward}</b><small>{item.rewardNote}</small></span>
      <Deadline item={item} now={now} /><ChevronRight size={16} />
    </Link>
  </li>;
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
  function change(nextTopic: string, value: string, recent = newest) {
    setQuery(value);
    const next = new URLSearchParams();
    if (nextTopic) next.set("topic", nextTopic);
    if (value.trim()) next.set("q", value.trim());
    if (recent) next.set("sort", "new");
    const href = pathname + (next.size ? "?" + next : "");
    if (nextTopic === topic && recent === newest) window.history.replaceState(null, "", href);
    else window.history.pushState(null, "", href);
  }

  const results = selectWealthItems(items, topic, query, clock);
  const current = results.filter(item => wealthStatus(item, clock) !== "ended");
  const ended = results.slice(current.length);
  if (newest) current.sort((a,b) => (b.start ?? 0) - (a.start ?? 0));
  const focus = topic || (results.length && results.every(item => item.topic === results[0].topic) ? results[0].topic : "all");
  const guideKey = focus === "broker" || focus === "exchange" ? focus : focus === "participate" || focus === "build" ? "web3" : "all";
  const list = (entries: WealthItem[]) => <ul>{entries.map(item => <Entry item={item} now={clock} key={item.id} />)}</ul>;
  return <div className={styles.page} data-site-canvas="">
    <div className={styles.container}>
      <h1 className="sr-only">{methods ? "财富中心 · 财富方式" : "财富思维"}</h1>
      <nav className={styles.tabs} aria-label="财富中心分类">
        <Link href="/wealth" aria-current={methods ? "page" : undefined}>财富方式</Link>
        <Link href="/wealth/mindset" aria-current={!methods ? "page" : undefined}>财富思维</Link>
        <Link href="/account?panel=following" prefetch={false} className={styles.follow}><Bell size={15} />关注更新</Link>
      </nav>
      {methods && !topic && !query && <Featured items={current.filter(item => wealthStatus(item,clock) === "active")} />}
      <section className={styles.directory} data-site-panel="">
        <div className={styles.toolbar}>
          <h2>{methods ? "本期机会" : "文章与随笔"}</h2>
          <form className={styles.controls} role="search" action={pathname} onSubmit={e => e.preventDefault()}>
            <label className={styles.search}><Search size={16} />
              <input type="search" aria-label={methods ? "搜索财富方式" : "搜索财富思维"} name="q" value={query}
                placeholder={methods ? "搜索平台或奖励" : "搜索文章或随笔"}
                onChange={e => change(topic, e.target.value)} maxLength={100} />
              {query && <button type="button" aria-label="清空搜索" onClick={() => change(topic, "")}><X size={15} /></button>}
            </label>
            {methods && <select aria-label="排序方式" value={newest ? "new" : "end"} onChange={e => change(topic, query, e.target.value === "new")}>
              <option value="end">即将截止</option><option value="new">最新开始</option>
            </select>}
          </form>
        </div>
        {methods && <div className={styles.filters} role="group" aria-label="按财富方式筛选">
          {[{ id: "", name: "全部" }, ...wealthTopics].map(opt =>
            <button key={opt.id} aria-pressed={topic === opt.id} onClick={() => change(opt.id, query)}>{opt.name}</button>)}
          <span role="status">{current.length} 条</span>
        </div>}
        {methods && current.length > 0 && <div className={styles.columnNames}>
          <span>平台与活动</span><span>参与条件</span><span>个人可获奖励</span><span>截止时间 · 北京</span>
        </div>}
        {list(current)}
        {ended.length > 0 && <details key={query + topic} open={Boolean(query || !current.length)}>
          <summary>已结束的活动（{ended.length}）</summary>{list(ended)}
        </details>}
        {!results.length && <div className={styles.empty}><CircleDollarSign size={30} /><h3>没有匹配的内容</h3>
          <button onClick={() => change("", "")}>清除筛选，查看全部</button></div>}
        {methods && <p className={styles.note}>时间均为北京时间。开户或报名截止后，个人入金、留存和领奖期限可能不同，详情见各期规则。</p>}
      </section>
      {methods ? <>
        <h2 className={styles.subhead}>参与前，先算一笔账</h2>
        <div className={styles.readings}>{guides?.[guideKey].map(item =>
          <EntryLink key={item.id} item={item} className={styles.resource}>
            <Image src={item.image} alt="" width={130} height={73} /><span>{item.title}</span>
          </EntryLink>)}
        </div>
        <details className={styles.calculator} data-site-panel=""><summary>用自己的数字估算奖励和成本</summary><RewardCalculator /></details>
      </> : <div className={styles.tools}>
        <Link href="/tools/compound-calculator">复利计算器 <ArrowRight size={16} /></Link>
        <Link href="/tools/first-million">第一个 100 万 <ArrowRight size={16} /></Link>
        <Link href="/tools/hourly-wage">时薪计算器 <ArrowRight size={16} /></Link>
      </div>}
    </div>
  </div>;
}
