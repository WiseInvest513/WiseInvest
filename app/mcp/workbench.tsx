"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown, ArrowRight, ArrowRightLeft, ArrowUpRight, Landmark, MapPinned, ShieldCheck, UserRoundPlus, Wallet, BadgeDollarSign, Bitcoin, BookMarked, BookOpen, BriefcaseBusiness,
  Building2, Calculator, CalendarDays, ChartCandlestick, ChartNoAxesCombined, Check, CircleCheck,
  CirclePlay, Code2, Copy, FileSearch, Layers3, LoaderCircle, MessagesSquare,
  Network, PlugZap, RefreshCw, Search, Terminal, type LucideIcon,
} from "lucide-react";
import { DirectoryIntro } from "@/components/directory-intro";
import { articleCategoryIcons } from "@/lib/article-icons";
import type { ResearchResult, ArticleReading } from "@/lib/mcp/research";
import type { ToolResult } from "@/lib/mcp/core";
import styles from "./mcp.module.css";

type Tool = { name: string; title: string; example: Record<string, unknown> };
type Entry = [string, LucideIcon, string, string];
const entries: Entry[] = [
  ["compare_holdings", Layers3, "blue", "巴菲特和段永平关联的机构，最近一季共同持有哪些股票？"],
  ["get_holdings", BriefcaseBusiness, "green", "巴菲特关联的伯克希尔最近一期 13F 里，前五大持仓是什么？"],
  ["get_etf_data", ChartCandlestick, "orange", "查一下 513100 的折溢价，分别标出收盘价和净值的日期。"],
  ["get_ipo_data", BadgeDollarSign, "red", "在收录的 A 股新股中，有多少首日上涨？给出有效样本量和占比。"],
  ["get_company", Building2, "blue", "英伟达最近四季的每股收益和市场预期相差多少？"],
  ["compare_companies", ChartNoAxesCombined, "green", "对比英伟达、AMD 和博通的每股收益、预期差和风险，标明各自财季。"],
  ["get_index_history", ChartNoAxesCombined, "blue", "纳斯达克100指数历史最大回撤是多少？多久回到前高？"],
  ["get_market_news", FileSearch, "orange", "英伟达最近有哪些美股快讯？标出消息日期。"],
  ["get_industry_chain", Network, "green", "AI 芯片产业链分为哪些环节？每个环节有哪些公司？"],
  ["get_crypto_market", Bitcoin, "orange", "查比特币的价格、24 小时涨跌和合约资金费率，标出数据时间。"],
  ["get_market_calendar", CalendarDays, "red", "查 2026 年 12 月 15 日至 16 日的美国 PPI 日程和相关市场手记。"],
  ["calculate_investment", Calculator, "blue", "假设年化回报 6%，每月月底定投 3,000 元，10 年后本金和期末金额各是多少？"],
  ["search_wise", Search, "blue", "在 Wise Invest 找一下解释 ETF 净申购的问答和教程。"],
  ["search_wealth_library", BookMarked, "orange", "找出巴菲特 2022 年的股东信和相关导读，附上原文出处。"],
];
// Each question and its inputs change together, including the copied prompt.
const scenarios: Record<string, [string, Record<string, unknown>]> = {
  compare_holdings: ["哪些机构在最近一个披露季度持有亚马逊？", { mode: "company", symbol: "AMZN", limit: 5 }],
  get_holdings: ["查段永平关联机构的最近一期 13F，列出前五大持仓和各自权重。", { holder: "段永平", limit: 5 }],
  get_etf_data: ["查一下 017091 的代销申购状态和最新可核对的日期。", { view: "quota", code: "017091" }],
  get_ipo_data: ["收录的港股 IPO 有多少首日上涨？有多少缺少可核对的首日数据？", { mode: "history", market: "hk", limit: 5 }],
  get_company: ["美光最近四季每股收益与市场预期分别是多少？", { symbol: "MU" }],
  compare_companies: ["比较亚马逊、微软与谷歌最近披露的每股收益及预期，标明财季。", { symbols: ["AMZN", "MSFT", "GOOGL"] }],
  get_market_news: ["币安最近发布过什么公告？", {market:"crypto",channel:"binance",limit:4}],
  get_index_history: ["标普500指数的最大回撤和最长回本时间是多少？", {symbol:"SPX"}],
  get_industry_chain: ["存储产业链有哪些环节？列出对应公司和关键瓶颈。", { industry: "memory" }],
  get_crypto_market: ["查询 ETH 的 24 小时涨跌和合约资金费率，标明交易所和快照时间。", { symbol: "ETH" }],
  get_market_calendar: ["查 2026 年 12 月 15 日的甲骨文财报日程和关联手记。", { from: "2026-12-15", to: "2026-12-15", query: "ORCL" }],
  calculate_investment: ["1 万美元资产上涨 10%，美元兑人民币从 7.2 降到 6.9，折成人民币赚了多少？", { scenario: { kind: "fx", amount: 10000, growth: 10, start: 7.2, end: 6.9 } }],
  search_wise: ["在 Wise Invest 找见证开户的资料和服务入口。", { query: "见证开户", limit: 4 }],
  search_wealth_library: ["在大师智慧库中查找段永平的访谈，列出来源。", { author: "duan", kind: "访谈" }],
};

const accept = "application/json, text/event-stream";
async function rpc(method: string, params: object, signal: AbortSignal, version?: string) {
  const notification = method.startsWith("notifications/");
  const response = await fetch("/api/mcp", {
    method: "POST", credentials: "omit", signal, cache: "no-store",
    headers: { Accept: accept, "Content-Type": "application/json", ...(version && { "MCP-Protocol-Version": version }) },
    body: JSON.stringify({ jsonrpc: "2.0", ...(notification ? {} : { id: 1 }), method, params }),
  });
  if (!response.ok) throw new Error("连接失败（HTTP " + response.status + "），请查看下方排查说明。");
  if (notification) return;
  const message = await response.json();
  if (message.error) throw new Error(message.error.message);
  if (message.result?.isError) throw new Error(message.result.content[0].text);
  return message.result;
}

function CopyButton({ text, label, primary }: { text: string; label: string; primary?: boolean }) {
  const [state, set] = useState<"ready" | "ok" | "error">("ready");
  useEffect(() => {
    set("ready");
  }, [text]);
  useEffect(() => {
    if (state === "ready") return;
    const timer = setTimeout(() => set("ready"), 2400);
    return () => clearTimeout(timer);
  }, [state]);
  return <button type="button" className={primary ? styles.primary : styles.quiet} disabled={!text}
    onClick={async () => {
      try { await navigator.clipboard.writeText(text); set("ok"); } catch { set("error"); }
    }} aria-live="polite">
    {state === "ok" ? <Check size={16} aria-hidden /> : <Copy size={15} aria-hidden />}
    {state === "ok" ? "已复制" : state === "error" ? "请手动复制" : label}
  </button>;
}

type Datarow = Record<string, unknown>;
const numeric = (n: unknown) => typeof n === "number" ? n.toLocaleString("zh-CN", { maximumFractionDigits: 2 }) : "—";
const pct = (n: unknown) => typeof n === "number" ? numeric(n) + "%" : "—";
function resultTable(data: Datarow) {
  const rows = (items: unknown): Datarow[] => Array.isArray(items) ? items.slice(0, 40) : [];
  const name = (row: Datarow) => String(row.symbol || row.name || "—");
  const holdings = rows(data.holdings);
  const holders = rows(holdings[0]?.holders);
  if (holders.length) return {
    columns: ["持仓权重", ...holders.map(h => String(h.institution))],
    rows: holdings.map(h => [name(h), ...rows(h.holders).map(i => pct(i.weightPct))]),
  };
  if (holdings.length && data.disclosureType === "13F") return {
    columns: ["证券", "申报股数", "权重"], rows: holdings.map(h => [name(h), numeric(h.shares), pct(h.weightPct)]),
  };
  if (Array.isArray(data.holders) && data.symbol) return {
    columns: ["机构", "申报股数", "权重"], rows: rows(data.holders).map(h => [String(h.institution), numeric(h.shares), pct(h.weightPct)]),
  };
  const earnings = (c: Datarow) => rows((c.earnings as Datarow | undefined)?.reports);
  const eps = (r: Datarow) => [String(r.periodEnd || "—"), numeric(r.eps), numeric(r.consensus), pct(r.surprisePct)];
  const columns = ["财季末", "EPS", "预期", "预期差"];
  if (Array.isArray(data.changes)) return {
    columns: ["证券", "类别", "本季股数", "股数变化"], rows: rows(data.changes).map(h => [
      name(h), String(h.securityClass ?? "—"), numeric(h.shares), h.state === "new" ? "新增" : (Number(h.shareChange) > 0 ? "+" : "") + numeric(h.shareChange),
    ]),
  };
  if (Array.isArray(data.rows) && data.view === "premium") return {
    columns: ["代码", "收盘日", "净值日", "折溢价"], rows: rows(data.rows).map(r=>[String(r.code), String(r.asOf || "—"), String(r.navAsOf || "—"), pct(r.premiumPct)]),
  };
  if (Array.isArray(data.rows) && data.view === "quota") return {
    columns: ["代码", "代销状态", "日期", "快照"], rows: rows(data.rows).map(r=>[String(r.code),String(r.label),String(r.asOf || "—"),r.freshness==="fresh" ? "已更新" : "待核对"]),
  };
  if (Array.isArray(data.companies)) return {
    columns: ["代码", ...columns], rows: rows(data.companies).map(c => [name(c), ...eps(earnings(c)[0] ?? {})]),
  };
  if (earnings(data).length) return { columns, rows: earnings(data).map(eps) };
}

function Result({ result }: { result: ToolResult }) {
  const table = resultTable(result.data as Datarow);
  return <div className={styles.output} role="status">
    <div className={styles.heading}><h3><CircleCheck size={17} aria-hidden />查询结果</h3>{result.asOf && !result.summary.includes(result.asOf) && <small>{result.asOf}</small>}</div>
    <p>{result.summary}</p>
    {table && table.rows.length > 0 && <div className={styles.scroll}>
      <table><thead><tr>{table.columns.map(c => <th scope="col" key={c}>{c}</th>)}</tr></thead>
        <tbody>{table.rows.map((row,i) => <tr key={i}>{row.map((v,j) => <td key={j}>{v}</td>)}</tr>)}</tbody>
      </table>
    </div>}
    {!!result.warnings?.length && <ul className={styles.notes}>{result.warnings.map((text,i) => <li key={i}>{text}</li>)}</ul>}
    <div className={styles.sources}>
      {result.sources.filter(s => s.url.startsWith("https://")).map(({ title, url },i) =>
        <a key={i} href={url.replace(/^https:\/\/www\.wise-invest\.org\//, "/")} target="_blank" rel="noopener noreferrer">
          <FileSearch size={15} aria-hidden />{title}<ArrowUpRight size={14} aria-hidden />
        </a>)}
    </div>
    <details><summary>查看完整数据 · JSON</summary><pre>{JSON.stringify(result, null, 2)}</pre></details>
  </div>;
}

const combined = [
  [Building2, "blue", "英伟达最近怎么样？公司的财报、业务、产业链以及主要投资风险是什么？"],
  [Layers3, "green", "我想投资纳斯达克，现在有哪些购买方式？哪些基金还可以申购？溢价高不高？"],
  [Bitcoin, "orange", "最近比特币为什么下跌？现在想买比特币，需要怎么注册和入金？"],
  [BookMarked, "blue", "巴菲特最近买了什么？他以前是怎么看待这些公司的？"],
  [ChartCandlestick, "green", "513100 的折溢价是多少，为什么会有溢价？"],
  [ShieldCheck, "red", "2026 年有哪些出入金方式？C2C 安不安全？"],
] as const;
const examples = [
  [Landmark, "blue", "没有赴港计划，能在内地见证开户吗？"],
  [ArrowRightLeft, "green", "第一次给券商入金，收款人和附言怎么填？"],
  [UserRoundPlus, "orange", "币安和 OKX 怎么注册？先核对哪些资格？"],
  [ShieldCheck, "red", "C2C 安不安全？银行卡受限了该找谁？"],
  [MapPinned, "blue", "从 Wise 到 IBKR，资金地图上有哪些核对项？"],
  [Wallet, "green", "卖币提现后，怎么确认银行实际到账？"],
] as const;
const groups = ["两站联查", "开户与资金", "持仓与基金", "公司与市场", "计算与学习"];
const groupIds = [
  [], [],
  ["compare_holdings", "get_holdings", "get_etf_data", "get_ipo_data", "get_index_history"],
  ["get_company", "compare_companies", "get_industry_chain", "get_crypto_market", "get_market_calendar", "get_market_news"],
  ["calculate_investment", "search_wise", "search_wealth_library"],
];
const firstQuestion = "2026 年有哪些出入金方式？C2C 安不安全？";
const localHref = (url: string) => url.replace(/^https:\/\/www\.wise-invest\.org\//, "/");
const external = { target: "_blank", rel: "noopener noreferrer" };
function Reference({ title, url }: { title: string; url: string }) {
  return url.startsWith("https://") ? <a href={localHref(url)} {...external}>
    {title}<ArrowUpRight size={14} aria-hidden />
  </a> : null;
}

function ReadingText({ text }: { text: string }) {
  // The reader has already removed links, HTML and Markdown table separators.
  return text.split(/(^\|.*(?:\n\|.*)*)/gm).filter(Boolean).map((block,i) => {
    if (!block.startsWith("|")) return <p key={i}>{block}</p>;
    const [head,...rows] = block.split("\n").map(line => line.replace(/^\||\|$/g,"").split("|").map(cell => cell.trim()));
    return <div className={styles.scroll} key={i}><table>
      <thead><tr>{head.map((cell,j) => <th key={j} scope="col">{cell}</th>)}</tr></thead>
      <tbody>{rows.map((row,j) => <tr key={j}>{row.map((cell,k) => <td key={k}>{cell}</td>)}</tr>)}</tbody>
    </table></div>;
  });
}

function ReadGuide({ guide, protocol }: { guide: ResearchResult["guides"][number]; protocol: string }) {
  const [doc, setDoc] = useState<ArticleReading>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => () => controller.current?.abort(), []);
  async function read(section = guide.readSection?.section ?? 1, page = 1) {
    setBusy(true); setError("");
    const abort = new AbortController();
    controller.current = abort;
    const timer = setTimeout(() => abort.abort(), 15000);
    try {
      const args = { articleId: guide.articleId, section, page };
      const reply = await rpc("tools/call", { name: "search_wise", arguments: args }, abort.signal, protocol);
      const article: ArticleReading = reply?.structuredContent?.data;
      if (article?.articleId !== guide.articleId) throw new Error("未读到正文，请打开原文。");
      setDoc(article); setOpen(true);
      if (doc) requestAnimationFrame(() => {
        if (panel.current && panel.current.getBoundingClientRect().top < 80) panel.current.scrollIntoView();
      });
    } catch (e) {
      setError(abort.signal.aborted ? "读取超时，请重试。" : e instanceof Error ? e.message : "读取失败，请重试。");
    } finally { clearTimeout(timer); setBusy(false); }
  }
  const current = doc?.passages[0]?.section ?? 0;
  const first = doc?.hasIntroduction ? 0 : 1;
  return <>
    <button className={styles.quiet} type="button" onClick={() => doc ? setOpen(!open) : read()} aria-expanded={open} disabled={busy || !protocol}>
      <BookOpen size={15} aria-hidden />{busy ? "读取中…" : open ? "收起正文" : "按章节读全文"}
    </button>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {open && doc && <div ref={panel} className={styles.reading} aria-busy={busy}>
      <div className={styles.heading}><b>全文目录 · {doc.sections.length} 节</b><Reference title="查看本节原文" url={doc.passages[0]?.url ?? doc.url} /></div>
      <select aria-label="选择文章章节" value={current} disabled={busy} onChange={e => read(Number(e.target.value))}>
        {doc.hasIntroduction && <option value={0}>开篇</option>}
        {doc.sections.map(s => <option key={s.section} value={s.section}>{s.title}</option>)}
      </select>
      <div aria-live="polite">
        {doc.introduction && <ReadingText text={doc.introduction} />}
        {doc.passages.map(p => <ReadingText key={p.section} text={p.text} />)}
      </div>
      <div className={styles.heading}>
        <button type="button" className={styles.quiet} disabled={busy || (current === first && doc.page === 1)}
          onClick={() => doc.page > 1 ? read(current, doc.page - 1) : read(current - 1)}>{doc.page > 1 ? "上一页" : "上一节"}</button>
        {doc.pageCount > 1 && <small>本节 {doc.page} / {doc.pageCount} 页</small>}
        {guide.section !== undefined && current !== guide.section && <button type="button" className={styles.quiet} disabled={busy}
          onClick={() => read(guide.section)}>回到匹配处</button>}
        <button type="button" className={styles.quiet} disabled={busy || (current === doc.sections.length && !doc.nextPage)}
          onClick={() => doc.nextPage ? read(current, doc.nextPage.page) : read(current + 1)}>{doc.nextPage ? "下一页" : "下一节"}</button>
      </div>
      {!!doc.references.length && <div className={styles.sources}>
        {doc.references.map(source => <Reference key={source.url} {...source} />)}
      </div>}
      {doc.series && <Reference title={"所属系列 · " + doc.series.title} url={doc.series.url} />}
      {doc.related.slice(0, 2).map(item => <Reference key={item.articleId} title={"接着读 · " + item.title} url={item.url} />)}
    </div>}
  </>;
}

function Evidence({ item }: { item: ResearchResult["evidence"][number] }) {
  const args = item.request.arguments;
  const Icon = entries.find(entry=>entry[0] === item.request.name)?.[1] ?? FileSearch;
  const label = args.view === "premium_history" ? "同日收盘价与净值对照" :
    args.channel === "oi" ? "合约持仓量异动" :
    item.request.name === "get_market_news" ? (args.market==="crypto" ? "Web3 快讯与公告" : args.market==="us" ? "美股快讯" : item.title) :
    args.view === "premium" ? "场内 ETF 折溢价" : args.view === "quota" ? "场外基金代销额度" :
    item.request.name === "search_wealth_library" && args.query ? "文集中的「" + args.query + "」" : item.title;
  const body = (item.data ?? {}) as Datarow;
  const table = resultTable(body);
  const excerpts = (Array.isArray(body.results) ? body.results as Datarow[] : []).filter(r=>r.excerpt).slice(0,2);
  const warning = item.warnings.find(w=>/未更新|较早|过期|历史参考|延迟|不完整|缺失|未找到直接/.test(w));
  return <div className={styles.evidence} data-missing={item.unavailable}>
    <div className={styles.heading}><b><Icon size={16} aria-hidden />{label}</b>
      {item.asOf && <small>数据截至 {item.asOf.slice(0,10)}</small>}</div>
    <p>{item.summary}</p>
    {table && !!table.rows.length && <div className={styles.scroll}><table>
      <thead><tr>{table.columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{table.rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody>
    </table></div>}
    {excerpts.map(r=><div key={String(r.url)}>
      <Reference url={String(r.url)} title={String(r.title)} />
      {typeof r.contextWarning==="string" && <small className={styles.caveat}>{r.contextWarning}</small>}
      <p>{String(r.excerpt)}</p>
    </div>)}
    {warning && <small className={styles.caveat}>{warning}</small>}
    {!!item.sources.length && <details><summary>来源与说明 · {item.sources.length}</summary>
      <div className={styles.sources}>{item.sources.map((s,i)=><Reference key={i} {...s} />)}</div>
      {item.warnings.map(w=><p key={w}>{w}</p>)}
    </details>}
  </div>;
}

function Findings({ result, ask, protocol }: { result: ToolResult; protocol: string; ask: (query: string) => void }) {
  const data = result.data as ResearchResult;
  const used = new Set([...data.results.filter(h => h.kind === "article" || h.kind === "map").map(h => h.url),
    ...data.funding.flatMap(route => [route.url, route.checkpoints && route.source?.url])]);
  for (const s of [...data.lessons, ...data.stories, ...data.evidence.flatMap(e=>e.sources)]) used.add(s.url);
  const sources = result.sources.filter(s => !used.has(s.url));
  return <div className={styles.output}>
    <h3><CircleCheck size={17} aria-hidden />站内资料摘要</h3>
    <p>{result.summary}</p>
    {data.clarify && <div className={styles.clarify}><MessagesSquare size={16} aria-hidden />{data.clarify}</div>}
    {!!result.warnings?.length && <ul className={styles.notes}>{result.warnings.map(text => <li key={text}>{text}</li>)}</ul>}
    {!!sources.length && <div className={styles.sources}>{sources.map(s => <Reference key={s.url} {...s} />)}</div>}
    {!!data.evidence.length && <div className={styles.joined}>
      {data.evidence.map((item,i)=><Evidence key={i} item={item}/>)}
    </div>}
    <div className={styles.findings}>
      {!!data.guides.length && <div>
        <h3><BookOpen size={17} aria-hidden />相关教程与文章</h3>
        {data.guides.map(g => <article className={styles.guideRow} key={g.articleId}>
          <Reference title={g.title} url={g.url} />
          <p>{g.excerpt && !g.excerpt.text.startsWith("|") ? g.excerpt.text : g.summary}</p>
          <div className={styles.rowMeta}><ReadGuide guide={g} protocol={protocol} />
            {g.date && <small>文章日期 · {g.date}</small>}
          </div>
        </article>)}
      </div>}
      <aside className={!data.guides.length ? styles.standalone : undefined}>
        {!!data.stories.length && <>
          <h3><CalendarDays size={17} aria-hidden />市场手记</h3>
          {data.stories.map(s=><div className={styles.guideRow} key={s.url}><Reference {...s} /><p>{s.summary}</p></div>)}
        </>}
        {!!data.lessons.length && <>
          <h3><BookMarked size={17} aria-hidden />WiseTicks 相关课程</h3>
          {data.lessons.map(s=><div className={styles.guideRow} key={s.id}><Reference {...s}/><p>{s.summary}</p></div>)}
        </>}
        {!!data.funding.length && <>
          <h3><MapPinned size={17} aria-hidden />资金地图</h3>
          {data.funding.map(path => <div className={styles.guideRow} key={path.id}>
            <Reference title={path.title} url={path.url} />
            <p>{path.summary}</p>
            {!!path.checkpoints?.length && <details>
              <summary>{path.source ? "查看核对步骤" : "查看资金用途"}</summary>
              <ol>{path.checkpoints.map(step => <li key={step}>{step}</li>)}</ol>
              {path.source && <Reference {...path.source} />}
            </details>}
            {path.legs?.map(leg => <Reference key={leg.url} title={leg.from + " → " + leg.to + " · " + leg.evidence} url={leg.url} />)}
          </div>)}
          {!!data.otherRoutes.length && <details className={styles.moreRoutes}>
            <summary>其他相关地图 · {data.otherRoutes.length} 项</summary>
            {data.otherRoutes.map(route => <Reference key={route.url} {...route} />)}
          </details>}
        </>}
        {!!data.followUps.length && <div className={styles.next}>
          <h3><MessagesSquare size={17} aria-hidden />接着问</h3>
          {data.followUps.map(item => <button type="button" key={item} onClick={() => ask(item)}>{item}<ArrowRight size={15} aria-hidden /></button>)}
        </div>}
      </aside>
    </div>
  </div>;
}

type Sample = { icon: LucideIcon; tone: string; text: string; name: string; args: Record<string, unknown> };
function samplesFor(index: number, catalog: Tool[]): Sample[] {
  if (index < 2) return (index === 0 ? combined : examples).map(([icon, tone, text]) => ({ icon, tone, text, name: "search_wise", args: { query: text } }));
  return groupIds[index].flatMap(name => {
    const [, icon, tone, text] = entries.find(e => e[0] === name)!;
    const [second, args] = scenarios[name];
    const sample = catalog.find(item => item.name === name)!;
    return [{ icon, tone, text, name, args: name === "search_wise" ? { query: "ETF 净申购" } : sample.example },
      { icon, tone, name, text: second, args }];
  });
}

function Questions({ catalog, protocol }: { catalog: Tool[]; protocol: string }) {
  const [index, select] = useState(0);
  const [query, setQuery] = useState(firstQuestion);
  const [result, setResult] = useState<{ value: ToolResult; research: boolean }>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const form = useRef<HTMLFormElement | null>(null);
  useEffect(() => () => pending.current?.abort(), []);
  async function ask(raw: string) {
    const text = raw.trim();
    if (!text || !protocol) return;
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    const timer = setTimeout(() => controller.abort(), 30000);
    setQuery(text); setBusy(true); setError(""); setResult(undefined);
    const preset = groups.flatMap((_, i) => samplesFor(i, catalog)).find(s => s.text === text);
    const name = preset?.name ?? "search_wise";
    const args = preset?.args ?? { query: text };
    form.current?.scrollIntoView({ block: "start" });
    try {
      const reply = await rpc("tools/call", { name, arguments: args }, controller.signal, protocol);
      if (!reply?.structuredContent) throw new Error("没有收到查询结果，请重试。");
      if (pending.current === controller) setResult({ value: reply.structuredContent, research: name === "search_wise" });
    } catch (e) {
      if (pending.current === controller) setError(controller.signal.aborted ? "请求超时，请重试。" : e instanceof Error ? e.message : "查询失败，请重试。");
    } finally {
      clearTimeout(timer);
      if (pending.current === controller) setBusy(false);
    }
  }
  return <section id="tools" className={styles.stage}>
    <form ref={form} onSubmit={e => { e.preventDefault(); void ask(query); }}>
      <div className={styles.heading}>
        <h2><MessagesSquare size={20} aria-hidden />试着问一句</h2>
        <CopyButton text={query.trim()} label="复制提问" />
      </div>
      <div className={styles.ask}>
        <textarea aria-label="你的问题" value={query} rows={2} maxLength={240}
          placeholder="输入问题，例如券商开户要准备哪些材料？"
          onKeyDown={e => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault(); if (!busy) void ask(query);
            }
          }}
          onChange={e => {
            pending.current?.abort(); pending.current = null;
            setBusy(false); setResult(undefined); setError(""); setQuery(e.target.value);
          }} />
        <button type="submit" disabled={busy || !protocol || !query.trim()} className={styles.primary}>
          {busy ? <LoaderCircle className={styles.spin} size={17} aria-hidden /> : <Search size={17} aria-hidden />}
          {busy ? "查询中…" : "查资料"}
        </button>
      </div>
      <small>这里展示两站查到的原始资料，接入 AI 后可让它综合回答。请勿输入账号、证件号或验证码。</small>
    </form>
    {error && <p className={styles.error} role="alert">{error}</p>}
    <div aria-live="polite" aria-busy={busy}>
      {result && (result.research ? <Findings result={result.value} ask={ask} protocol={protocol} /> : <Result result={result.value} />)}
    </div>
    <div className={styles.group}>
      <div className={styles.heading}>
        <h2><CirclePlay size={20} aria-hidden />可以这样问</h2>
        <div className={styles.examples} role="group" aria-label="示例问题分类">
          {groups.map((g,i) => <button type="button" key={g} aria-pressed={i === index} onClick={() => select(i)}>{g}</button>)}
        </div>
      </div>
      <div className={styles.grid}>
        {samplesFor(index, catalog).map(({ icon: Icon, tone, text }) => <button type="button" key={text} disabled={!protocol}
          onClick={() => ask(text)} data-sample-tone={tone}>
          <span className={styles.icon}><Icon size={18} aria-hidden /></span>
          <span>{text}</span><ArrowRight size={15} aria-hidden />
        </button>)}
      </div>
    </div>
  </section>;
}

const clients = [
  {
    name: "Codex", icon: Terminal, docs: "https://developers.openai.com/codex/mcp",
    path: "~/.codex/config.toml", step: "打开用户配置文件，在末尾加入以下独立区块。如果已有同名配置，只更新 url。",
    config: (url: string) => '[mcp_servers.wise-invest]\nurl = "' + url + '"',
    verify: "保存并重新打开 Codex。用 codex mcp list 查看 wise-invest，再在新会话中发起查询。",
  },
  {
    name: "Claude Code", icon: Terminal, docs: "https://code.claude.com/docs/en/mcp",
    path: "项目目录 · 终端", step: "在使用 Claude Code 的项目目录中运行命令，添加当前项目的本地连接。",
    config: (url: string) => "claude mcp add --transport http wise-invest " + url,
    verify: "执行 claude mcp get wise-invest 查看连接状态，或在 Claude Code 中输入 /mcp 检查服务。",
  },
  {
    name: "Cursor", icon: Code2, docs: "https://cursor.com/docs/context/mcp",
    path: ".cursor/mcp.json", step: "在项目根目录打开或新建配置文件。已有 mcpServers 时，只把 wise-invest 这一项合并进去。",
    config: (url: string) => JSON.stringify({ mcpServers: { "wise-invest": { url } } }, null, 2),
    verify: "保存后打开 MCP 设置，确认 wise-invest 已启用。在能使用工具的对话中发送问题。",
  },
  {
    name: "VS Code", icon: Code2, docs: "https://code.visualstudio.com/docs/agents/reference/mcp-configuration",
    path: ".vscode/mcp.json", step: "在工作区中打开或新建配置文件。已有 servers 时，只合并 wise-invest 这一项。",
    config: (url: string) => JSON.stringify({ servers: { "wise-invest": { type: "http", url } } }, null, 2),
    verify: "在命令面板运行 MCP: List Servers，选中 wise-invest 并启动。在支持工具调用的聊天模式中勾选相应工具。",
  },
];

function Setup({ endpoint }: { endpoint: string }) {
  const [index, select] = useState(0);
  const client = clients[index];
  const code = endpoint ? client.config(endpoint) : "";
  const test = "请用 Wise Invest 查一下，" + firstQuestion + "请附上教程、资金地图和适用条件。";
  return <section id="setup" className={styles.setup}>
    <div className={styles.heading}>
      <h2><BookOpen size={21} aria-hidden />接入教程</h2>
      <a target="_blank" rel="noopener noreferrer" href={client.docs}>{client.name} 官方文档 <ArrowUpRight size={14} aria-hidden /></a>
    </div>
    <div className={styles.address}>
      <PlugZap size={18} aria-hidden /><span>服务地址</span><code>{endpoint || "/api/mcp"}</code>
      <CopyButton text={endpoint} label="复制地址" primary />
    </div>
    <div className={styles.tabs} role="group" aria-label="选择客户端">
      {clients.map(({ name, icon: Icon },i) => <button key={name} type="button" aria-pressed={i === index} onClick={() => select(i)}>
        <Icon size={16} aria-hidden />{name}
      </button>)}
    </div>
    <div className={styles.guide}>
      <div>
        <h3><span>1</span>添加 {client.name} 配置</h3>
        <p>{client.step}</p>
        <div className={styles.code}>
          <div><code>{client.path}</code><CopyButton text={code} label={index === 1 ? "复制命令" : "复制配置"} /></div>
          <pre>{code || "正在读取服务地址…"}</pre>
        </div>
      </div>
      <div>
        <h3><span>2</span>确认工具已启用</h3>
        <p>{client.verify}首次调用时，按客户端提示确认工具权限。</p>
        <h3><span>3</span>发送第一条提问</h3>
        <p>{test}</p>
        <div className={styles.check}><CopyButton text={test} label="复制测试问题" /><small>看回答是否列出相关教程、风险和出处。</small></div>
      </div>
    </div>
  </section>;
}

export function Workbench({ catalog }: { catalog: Tool[] }) {
  const [endpoint, setEndpoint] = useState("");
  const [retry, setRetry] = useState(0);
  const [connection, setConnection] = useState("");
  const [failed, setFailed] = useState(false);
  const local = /^http[s]?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/)/.test(endpoint);
  useEffect(() => {
    setEndpoint(window.location.origin + "/api/mcp");
    setFailed(false);
    setConnection("");
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), 20000);
    let active = true;
    async function check() {
      const init = await rpc("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "wise-web", version: "1.0" } }, abort.signal);
      const version = init.protocolVersion;
      await rpc("notifications/initialized", {}, abort.signal, version);
      const list = await rpc("tools/list", {}, abort.signal, version);
      if (!entries.every(([name]) => list.tools.some((tool: Tool) => tool.name === name))) throw new Error();
      if (active) setConnection(version);
    }
    check().catch(() => { if (active) setFailed(true); }).finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); abort.abort(); };
  }, [retry]);

  return <>
    <DirectoryIntro title="Wise Invest MCP" icon={articleCategoryIcons.ai} meta="免费 · 免登录 · 只读"
      description="连接一次，查 Wise Invest 教程和资金地图，核对 WiseTicks 行情与持仓。"
      actions={<a href="#setup"><PlugZap size={17} aria-hidden />接入我的 AI <ArrowDown size={15} aria-hidden /></a>} />
    <div className={styles.status}>
      <button type="button" onClick={() => setRetry(n => n + 1)} disabled={!connection && !failed} data-ok={!!connection}
        title="重新检查服务连接" aria-live="polite">
        {connection ? <CircleCheck size={15} aria-hidden /> : <RefreshCw size={14} aria-hidden />}
        {connection ? "服务已连接" : failed ? "连接异常，点击重试" : "正在检查连接…"}
      </button>
      {local && <small>本机预览，仅同一台电脑可连接</small>}
    </div>
    <Questions catalog={catalog} protocol={connection} />
    <Setup endpoint={endpoint} />
  </>;
}
