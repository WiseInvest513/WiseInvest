"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useId, useRef, useState, type Ref } from "react";
import {
  ArrowRight, ArrowUpRight, BadgeCheck, BookOpen, ChevronRight, CircleDollarSign, Download,
  Landmark, List, Network, ReceiptText, Wallet, X,
} from "lucide-react";
import { getArticleRoute } from "@/lib/article-routes";
import { fundHref, fundMenu, fundRoutes, type FundRouteId } from "@/lib/fund-flow-menu";
import { downloadPoster } from "./download";
import { cryptoNotice, evidence, journeys, products, type Evidence, type Journey, type ProductId, type Segment } from "./network";
import styles from "./flow-network.module.css";

const tones = ["#3557be", "#6544ba", "#087965", "#b15814", "#2c6199"];
const colors = {
  record: "#0e795e", official: "#3459b5", guide: "#5e6e8b", pending: "#a65b0a", blocked: "#b73549",
};
const night = {
  record: "#5aded0", official: "#91b9ff", guide: "#a4b3cf", pending: "#fdbe6e", blocked: "#ff96a6",
};
const keyOf = (leg: Segment) => leg.from + "-" + leg.to;
const broken = (leg: Segment) => leg.kind === "blocked" || leg.kind === "pending";
const statusOf = (leg: Segment) => leg.method === evidence[leg.kind] ? leg.method : `${leg.method} · ${evidence[leg.kind]}`;
const namesOf = (leg: Segment) => products[leg.from].name + (broken(leg) ? " 与 " : " → ") + products[leg.to].name;

type ChartProps = {
  scene: Journey;
  dark?: boolean;
  active?: Segment;
  onChoose?: (leg: Segment) => void;
  poster?: Ref<SVGSVGElement>;
};

function NetworkChart({ scene, dark = false, active, onChoose, poster }: ChartProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ink = dark ? "#eef3ff" : "#1c2a44";
  const muted = dark ? "#a9b8d1" : "#596983";
  const paper = dark ? "#182339" : "#fff";
  const lines = dark ? night : colors;
  const width = 1120;
  const count = scene.columns.length;
  const gap = count === 5 ? 78 : count === 4 ? 118 : 170;
  const box = (width - 40 - (count - 1) * gap) / count;
  const rowSpacing = count === 5 ? 127 : 108;
  const offsetY = poster ? 104 : 0;
  const at = new Map<ProductId, { x: number; y: number; column: number }>();
  const left = (column: number) => 20 + column * (box + gap);
  scene.columns.forEach(([, positions], column) => {
    for (const [id, row] of Object.entries(positions)) {
      at.set(id as ProductId, { x: left(column), y: offsetY + 105 + row * rowSpacing, column });
    }
  });
  const bottom = Math.max(...Array.from(at.values(), p => p.y)) + 63;
  const height = bottom + (poster ? 55 : 0);

  function selectable(title: string, pressed: boolean, select: () => void) {
    if (!onChoose) return {};
    return {
      role: "button", tabIndex: 0, "aria-label": title, "aria-pressed": pressed, className: styles.target,
      onClick: select,
      onKeyDown: (event: React.KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(); }
      },
    };
  }
  return <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height}
    viewBox={`0 0 ${width} ${height}`} ref={poster} data-poster={poster ? "network" : undefined}
    aria-label={scene.title} role={poster ? "img" : "group"}
    fontFamily="Inter, 'PingFang SC', 'Microsoft YaHei', sans-serif">
    <rect width={width} height={height} fill={dark ? "#101a2b" : "#f7f9fd"} />
    <defs>
      <pattern id={uid + "grid"} width="19" height="19" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r="0.9" fill={dark ? "#2c3d57" : "#d8e1ee"} />
      </pattern>
      <clipPath id={uid + "mark"}><rect width="32" height="32" rx="8" /></clipPath>
      <clipPath id={uid + "sign"}><rect x="920" y="17" width="177" height="48.36" rx="10" /></clipPath>
    </defs>
    <rect y={offsetY} width={width} height={bottom - offsetY} fill={`url(#${uid}grid)`} />
    {poster && <>
      <text x="22" y="46" fontSize="26" fontWeight="750" fill={ink}>{scene.title}</text>
      <text x="22" y="85" fontSize="15" fill={muted}>{scene.scope}</text>
      <image href="/images/brand/wise-invest-signature.png" x="920" y="17" width="177" height="48.36" clipPath={`url(#${uid}sign)`} />
      {(Object.keys(evidence) as Evidence[]).filter(k => scene.legs.some(l => l.kind === k)).map((k, i) => <g key={k} transform={`translate(${24 + 115 * i} ${bottom + 27})`}>
        <circle r="5" fill={lines[k]} /><text x="13" y="5" fill={ink} fontSize="14">{evidence[k]}</text>
      </g>)}
      <text x="1098" y={bottom + 32} textAnchor="end" fontSize="14" fill={muted}>{scene.legs.some(broken) ? "各段独立核实 · 虚线不代表可通行" : "案例仅供核对 · 以当次收付款记录为准"}</text>
    </>}
    {scene.columns.map(([name], i) => <g key={name} transform={`translate(${left(i)} ${offsetY + 20})`}>
      <rect width={box} height="32" rx="8" fill={tones[i]} opacity={dark ? .38 : .09} />
      <rect width="32" height="32" rx="8" fill={tones[i]} />
      <text x="16" y="21" textAnchor="middle" fontWeight="700" fontSize="14" fill="white">0{i + 1}</text>
      <text x="44" y="22" fontSize="16" fontWeight="700" fill={dark ? ink : tones[i]}>{name}</text>
    </g>)}
    {scene.legs.map(leg => {
      const start = at.get(leg.from)!;
      const end = at.get(leg.to)!;
      const a = start.x + box, b = end.x, mid = (a + b) / 2;
      const ports = (id: ProductId, side: "from" | "to") => {
        const other = side === "from" ? "to" : "from";
        const adjacent = scene.legs.filter(item => item[side] === id)
          .sort((l, r) => at.get(l[other])!.y - at.get(r[other])!.y);
        return (adjacent.indexOf(leg) - (adjacent.length - 1) / 2) * 18;
      };
      const y1 = start.y + ports(leg.from, "from");
      const y2 = end.y + ports(leg.to, "to");
      const cy = (y1 + y2) / 2;
      const stopped = broken(leg);
      const selected = leg === active;
      const line = lines[leg.kind];
      const path = `M ${a} ${y1} C ${a + gap * .52} ${y1} ${b - gap * .52} ${y2} ${b - 9} ${y2}`;
      const pill = Math.min(gap - 18, Math.max(46, 12 + Array.from(leg.method).reduce((n, c) => n + (c.charCodeAt(0) > 127 ? 13 : 8), 0)));
      return <g key={keyOf(leg)} {...selectable(`${namesOf(leg)}，${statusOf(leg)}`, selected, () => onChoose?.(leg))}>
        <path d={path} stroke="transparent" fill="none" strokeWidth={20} />
        <path d={path} stroke={line} fill="none" strokeWidth={selected ? 3 : 1.8} strokeDasharray={stopped ? "5 5" : undefined} />
        {stopped ? <path d={`M${b - 10} ${y2 - 4}l8 8m0 -8l-8 8`} stroke={line} strokeWidth={2} /> :
          <path d={`M${b - 11} ${y2 - 5}l10 5 -10 5z`} fill={line} />}
        <rect x={mid - pill / 2} y={cy - 13} width={pill} height={26} rx="7"
          stroke={line} strokeOpacity={selected ? 1 : .45} fill={selected ? line : paper} />
        <text x={mid} y={cy + 4.5} fontWeight="650" textAnchor="middle" fontSize={pill === 60 ? 12 : 13}
          fill={selected ? (dark ? "#101a2b" : "white") : line}>{leg.method}</text>
      </g>;
    })}
    {Array.from(at, ([id, { x, y, column }]) => {
      const { name, icon, caption } = products[id];
      const related = scene.legs.filter(leg => leg.from === id || leg.to === id);
      const selected = !!active && related.includes(active);
      const color = dark ? "#93b8ff" : tones[column];
      const Glyph = column === 0 ? Wallet : column === count - 1 ? ReceiptText : id === "spot" ? CircleDollarSign : Landmark;
      return <g key={id} transform={`translate(${x} ${y - 35})`}
        {...selectable(`${name}，查看相关环节`, selected, () => {
          const current = active ? related.indexOf(active) : -1;
          onChoose?.(related[(current + 1) % related.length]);
        })}>
        <rect y={4} width={box} height={70} rx="12" fill={dark ? "#090d16" : "#dee5f0"} opacity=".52" />
        <rect width={box} height={70} rx="12" fill={paper} stroke={selected ? color : dark ? "#354661" : "#ced8e6"} strokeWidth={selected ? 2 : 1} />
        <g transform="translate(10 19)">
          {icon ? <image href={icon} width="32" height="32" clipPath={`url(#${uid}mark)`} /> :
            <><rect width="32" height="32" rx="8" fill={color} opacity=".1" /><Glyph x="5" y="5" size={22} color={color} /></>}
        </g>
        <text x="50" y={29} fill={ink} fontSize="15.5" fontWeight={750}>{name}</text>
        <text x="50" y={50} fill={muted} fontSize={13}>{caption}</text>
      </g>;
    })}
  </svg>;
}

export function FlowNetwork({ route, titles }: { route: FundRouteId; titles: Record<string, string> }) {
  const scene = journeys[route];
  const params = useSearchParams();
  const active = scene.legs.find(leg => keyOf(leg) === params?.get("leg")) ?? scene.legs[0];
  const { resolvedTheme } = useTheme();
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(resolvedTheme === "dark"), [resolvedTheme]);
  const poster = useRef<SVGSVGElement>(null);
  const network = useRef<HTMLDivElement>(null);
  const [showMap, setShowMap] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const color = dark ? night : colors;
  const routeName = fundRoutes.find(r => r.id === route)!.tab;
  function choose(leg: Segment, fromRelated = false) {
    setCollapsed(false);
    const next = new URL(window.location.href);
    next.searchParams.set("leg", keyOf(leg));
    window.history.replaceState(null, "", next);
    if (fromRelated) {
      requestAnimationFrame(() => {
        const button = network.current?.querySelector<HTMLElement>(`.${styles.mobile} [aria-expanded="true"]`);
        const focus = button?.offsetWidth ? button : network.current;
        focus?.scrollIntoView({ block: "start" });
      });
    }
  }
  async function save() {
    if (!poster.current) return;
    setSaving(true);
    setFailed(false);
    try {
      await downloadPoster(poster.current, routeName);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }
  const both = [active.from, active.to];
  const related = scene.legs.filter(leg => leg !== active && (both.includes(leg.from) || both.includes(leg.to)));
  const otherRoutes = fundRoutes.filter(entry => entry.id !== route).flatMap(entry => {
    const leg = journeys[entry.id].legs.find(item => !broken(item) && (both.includes(item.from) || both.includes(item.to)));
    return leg ? [{ ...entry, leg }] : [];
  });
  const detail = <div className={styles.detail} aria-live="polite">
    <div className={styles.detailTop}>
      <h2>{namesOf(active)}</h2>
      <strong style={{ color: color[active.kind] }}>{statusOf(active)}</strong>
    </div>
    <p>{active.detail}</p>
    <div className={styles.sources}>
      <Link href={getArticleRoute({ id: active.article })}><BookOpen size={16} />{titles[active.article]}<ChevronRight size={15} /></Link>
      {active.source && <a href={active.source[1]} target="_blank" rel="noreferrer">{active.source[0]}<ArrowUpRight size={15} /></a>}
    </div>
  </div>;
  return <div ref={network} className={styles.network} data-diagram={showMap}>
    <div className={styles.frame}>
      <header className={styles.header}>
        <h1><Network size={21} />资金周转图</h1>
        <button type="button" onClick={save} disabled={saving}><Download size={16}/>{saving ? "生成中…" : "保存这张图"}</button>
      </header>
      {failed && <p role="alert">暂时无法保存，请检查网络后重试。</p>}
      <nav className={styles.tabs} aria-label="资金周转路线">
        {fundMenu.map(r => <Link key={r.id} href={fundHref(r.id)} scroll={false} aria-current={r.id === route ? "page" : undefined}>{r.tab}</Link>)}
      </nav>
      <div className={styles.intro}>
        <h2>{scene.title}</h2>
        <p>{scene.scope} {["kraken","exchange","wallet"].includes(route) && <a href={cryptoNotice} target="_blank" rel="noreferrer">境内监管说明 ↗</a>}</p>
      </div>
      <button type="button" className={styles.toggle} onClick={() => setShowMap(!showMap)}>
        {showMap ? <><List size={16} />按步骤查看</> : <><Network size={16} />查看路线图</>}
        {showMap && <small>左右滑动查看完整路线</small>}
      </button>
      <div className={styles.desktop}>
        <div className={styles.pan}>
          <NetworkChart scene={scene} active={active} dark={dark} onChoose={choose} />
        </div>
        <div className={styles.legend}>
          {(Object.keys(evidence) as Evidence[]).filter(k => scene.legs.some(l => l.kind === k)).map(k =>
            <span key={k}><i style={{background: color[k]}} />{evidence[k]}</span>)}
          <span>点选账户或连线，查看对应记录</span>
        </div>
        {detail}
      </div>
      <div className={styles.mobile}>
        {scene.legs.map(leg => <div key={keyOf(leg)}>
          <button type="button" aria-expanded={active === leg && !collapsed}
            onClick={() => active === leg ? setCollapsed(!collapsed) : choose(leg)}>
            <span>{products[leg.from].name} {broken(leg) ? <X size={15}/> : <ArrowRight size={15}/>} {products[leg.to].name}</span>
            <small style={{color: color[leg.kind]}}>{statusOf(leg)}</small>
          </button>
          {active === leg && !collapsed && detail}
        </div>)}
      </div>
    </div>
    <div className={styles.more}>
      <h2><BadgeCheck size={18}/>相关资金记录</h2>
      <div>
        {related.map(leg => <button key={keyOf(leg)} onClick={() => choose(leg, true)}>{namesOf(leg)}<ChevronRight size={14}/></button>)}
        {otherRoutes.map(entry => <Link key={entry.id} href={fundHref(entry.id, keyOf(entry.leg))}>
          {entry.tab} · {namesOf(entry.leg)}<ArrowUpRight size={14}/>
        </Link>)}
      </div>
    </div>
    <div hidden aria-hidden><NetworkChart scene={scene} poster={poster}/></div>
  </div>;
}
