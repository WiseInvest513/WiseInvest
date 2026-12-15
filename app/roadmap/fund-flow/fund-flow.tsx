"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import {
  ArrowDown, ArrowUpRight, BookOpen, ChevronRight, Download, LayoutGrid, MousePointerClick,
  Route as RouteIcon, ShieldCheck,
} from "lucide-react";
import { fundSelection } from "@/lib/fund-flow-menu";
import { FlowNetwork } from "./flow-network";
import { Chart, Mark } from "./chart";
import { downloadPoster } from "./download";
import { groups, groupIds, routes, stages, type Group, type Route } from "./routes";
import styles from "./fund-flow.module.css";

export default function FundFlow({ titles }: { titles: Record<string, string> }) {
  const active = fundSelection(useSearchParams());
  return active.id === "checklist" ? <Checklist /> : <FlowNetwork route={active.id} titles={titles} />;
}

function Checklist() {
  const params = useSearchParams();
  const selected = routes.find(route => route.id === params?.get("route"));
  const filter = selected?.group ?? "all";
  const reversed = !!selected?.reversal && params?.get("direction") === "back";
  const journey = reversed ? selected?.reversal : selected;
  const { resolvedTheme } = useTheme();
  const [dark, setDark] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const poster = useRef<SVGSVGElement>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => setDark(resolvedTheme === "dark"), [resolvedTheme]);

  function choose(route?: Route, reverse = false) {
    const next = new URL(window.location.href);
    next.searchParams.set("path", "checklist");
    if (route) next.searchParams.set("route", route.id);
    else next.searchParams.delete("route");
    if (reverse) next.searchParams.set("direction", "back");
    else next.searchParams.delete("direction");
    if (next.href !== window.location.href) {
      window.history.pushState(null, "", next);
      if (panel.current && panel.current.getBoundingClientRect().top < 64) {
        panel.current.scrollIntoView({ block: "start" });
      }
    }
  }

  async function save() {
    if (!poster.current) return;
    setSaving(true);
    setFailed(false);
    try {
      await downloadPoster(poster.current);
    } catch {
      setFailed(true);
    } finally {
      setSaving(false);
    }
  }

  const choices = routes.filter(r => r.group === filter);
  const activeColor = (key: Group) => dark ? groups[key].border : groups[key].ink;
  return <section className={styles.page}>
    <header className={styles.header}>
      <div className={styles.heading}>
        <span className={styles.logo}><RouteIcon aria-hidden size={24} /></span>
        <h1>汇款与回程核对</h1>
      </div>
      <nav aria-label="地图操作" className={styles.tools}>
        <Link href="/roadmap">路线中心 <ArrowUpRight size={15} /></Link>
        <button disabled={saving} onClick={save}><Download size={16} />{saving ? "生成中…" : "保存全图"}</button>
      </nav>
    </header>
    {failed && <p role="alert">暂时无法保存图片，请刷新后重试。</p>}
    <div ref={panel} data-site-panel className={styles.panel}>
      <div className={styles.toolbar}>
        <div className={styles.filters} role="group" aria-label="按资金用途选择路线">
          <button aria-pressed={!selected} onClick={() => choose()}><LayoutGrid size={15} />全图</button>
          {groupIds.map(g => <button key={g} aria-pressed={filter === g} onClick={() => choose(routes.find(r => r.group === g))}>
            <i style={{ background: groups[g].line }} />{groups[g].title}
          </button>)}
        </div>
        <span className={styles.hint}><MousePointerClick size={16} />选一条路线，查看办理条件与步骤</span>
      </div>
      <div className={styles.diagram}>
        <Chart filter={filter} focusId={selected?.id} reversed={reversed} dark={dark}
          onChoose={r => choose(r, r === selected && reversed)} />
      </div>
      {!selected && <div className={styles.mobileList}>
        {groupIds.map(g => {
          const group = groups[g];
          return <section key={g}>
            {g === "fund" && <p>以下为独立的投资路线，生活及留学购汇不能转作境外证券投资。</p>}
            <h2 style={{ color: activeColor(g) }}><group.icon size={18} />{group.title}</h2>
            {routes.filter(r => r.group === g).map(r =>
              <button key={r.id} onClick={() => choose(r)} data-list-lift="row">
                <span><strong>{r.purpose}</strong>
                  <small>{r.steps[0].title} → {r.steps[1].title} → {r.steps[2].title}</small>
                </span><ChevronRight size={18} />
              </button>)}
          </section>;
        })}
      </div>}
      {selected && journey && <section className={styles.details} aria-live="polite">
        <div className={styles.detailHead}>
          {choices.length > 1 ?
            <div role="group" aria-label="选择具体用途" className={styles.choices}>
              {choices.map(r => <button key={r.id} onClick={() => choose(r)} aria-pressed={r.id === selected.id}>{r.purpose}</button>)}
            </div> : <h2>{selected.purpose}</h2>}
          {selected.reversal && <div role="group" aria-label="资金方向" className={styles.choices}>
            {selected.reversal.labels.map((name, i) =>
              <button key={name} aria-pressed={reversed === !!i} onClick={() => choose(selected, !!i)}>{name}</button>)}
          </div>}
        </div>
        <p className={styles.condition}><ShieldCheck size={19} />{selected.condition}</p>
        <ol className={styles.checks} style={{ color: activeColor(selected.group) }}>
          {journey.steps.map((s, i) => <li key={i}>
            <span className={styles.stage} style={{ color: activeColor(selected.group) }}>0{i + 1}　{stages[i]}</span>
            <h3 className={styles.mobileNode}>
              <svg width="28" height="28" color={activeColor(selected.group)}><Mark mark={s.mark} size={28} /></svg>{s.title}
            </h3>
            <p>{s.check}</p>
            {i < 3 && <small className={styles.nextStep} style={{ color: activeColor(selected.group) }}><ArrowDown size={14} />{journey.actions[i]}</small>}
          </li>)}
        </ol>
        <div className={styles.links}>
          <Link href={selected.guide.href}><BookOpen size={16} />{selected.guide.title}<ChevronRight size={15} /></Link>
          <a href={selected.source.href} target="_blank" rel="noopener noreferrer">{selected.source.title}<ArrowUpRight size={16} /></a>
        </div>
      </section>}
    </div>
    <p className={styles.foot}>银行与平台仅作示例。办理前请核对收付款资格、资金用途、支持币种和费用，到账以收款方记录为准。</p>
    <div hidden aria-hidden><Chart filter="all" reversed={false} posterRef={poster} /></div>
  </section>;
}
