"use client";

import { useState } from "react";
import { ArrowUpRight, Database } from "lucide-react";
import type { getHomeEtfOverview, HomeEtfRow } from "@/lib/home-etf-snapshot";
import styles from "./home-etf-overview.module.css";

type TableRow = Pick<HomeEtfRow, "href" | "code" | "name" | "value" | "tone" | "date" | "navDate" | "historical">;

type Props = {
  funds: TableRow[];
  etfs: TableRow[];
  groups: Awaited<ReturnType<typeof getHomeEtfOverview>>["groups"];
  quotaHref: string;
  premiumHref: string;
};

const labels = {
  funds: { tab: "申购额度", metric: "代销额度", action: "查看全部额度" },
  etfs: { tab: "场内溢价", metric: "折溢价", action: "查看全部溢价" },
} as const;

function shortDate(date: string) {
  return date.slice(5).replace("-", "/");
}

export function HomeEtfTable({ funds, etfs, groups, quotaHref, premiumHref }: Props) {
  const [kind, setKind] = useState<"funds" | "etfs">("funds");
  const rows = kind === "funds" ? funds : etfs;
  const group = groups[kind];
  const label = labels[kind];
  const state =
    group.usingFallback || group.status === "unavailable" ? "待更新"
    : group.status === "stale" ? "历史快照"
    : group.status === "partial" ? "部分待更新"
    : "数据日期";

  return (
    <section className={styles.etf} aria-labelledby="home-etf-query">
      <header className={styles.panelHeading}>
        <h3 id="home-etf-query"><Database size={17} aria-hidden="true" />ETF 查询</h3>
        <a className={styles.primaryLink} href={kind === "funds" ? quotaHref : premiumHref}>
          {label.action}<ArrowUpRight size={13} aria-hidden="true" />
        </a>
      </header>
      <div className={styles.tableControls}>
        <div role="group" aria-label="ETF 查询类型" className={styles.switcher}>
          {(["funds", "etfs"] as const).map((type) => (
            <button key={type} type="button" aria-pressed={kind === type} onClick={() => setKind(type)}>
              {labels[type].tab}
            </button>
          ))}
        </div>
        <p className={styles.asOf}>
          {state}{group.asOf ? <> · <time dateTime={group.asOf}>{shortDate(group.asOf)}</time></> : null}
        </p>
      </div>
      <div className={styles.tableFrame}>
        <table className={styles.table}>
          <caption className="sr-only">{label.tab}摘要，来源 WiseTicks</caption>
          <thead><tr><th scope="col">产品</th><th scope="col">{label.metric}</th><th scope="col">{kind === "etfs" ? "报价 / 净值" : "额度日期"}</th></tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.code}>
                <th scope="row"><a href={row.href}>{row.name}<small>{row.code}</small></a></th>
                <td>
                  <span className={styles.value} data-tone={row.tone}>{row.value}</span>
                  {row.historical && group.status !== "stale" && <small>历史参考</small>}
                </td>
                <td>
                  {row.date ? <time dateTime={row.date}>{shortDate(row.date)}</time> : "—"}
                  {row.navDate ? <> / <time dateTime={row.navDate}>{shortDate(row.navDate)}</time></> : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.source}>{kind === "funds" ? "平台代销口径" : "收盘价相对最新披露净值"} · WiseTicks</p>
    </section>
  );
}
