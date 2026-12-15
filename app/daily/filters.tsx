"use client";

import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { queryString, type DailyFilters } from "@/lib/daily-directory";
import styles from "./notes.module.css";

export function Filters({ filters, months }: { filters: DailyFilters; months: string[] }) {
  const router = useRouter();
  const current = queryString(filters);
  return (
    <form key={current} className={styles.search} role="search" aria-label="搜索市场手记" method="get" action="/daily"
      onSubmit={e => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        router.push("/daily" + queryString({ ...filters, q: String(data.get("q") ?? "").trim(), month: String(data.get("month") ?? ""), page: 1 }));
      }}>
      {filters.tag && <input type="hidden" name="tag" value={filters.tag} />}
      {filters.category !== "all" && <input type="hidden" name="category" value={filters.category} />}
      <label><Search size={17} aria-hidden />
        <input name="q" defaultValue={filters.q} maxLength={80} type="search" aria-label="搜索公司、代码或指标" placeholder="搜索公司、代码或指标" />
      </label>
      <select name="month" aria-label="事件月份" defaultValue={filters.month} onChange={e => e.currentTarget.form?.requestSubmit()}>
        <option value="">全部月份</option>
        {months.map(month => <option value={month} key={month}>{month.replace("-", " 年 ")} 月</option>)}
      </select>
      <button type="submit">搜索</button>
    </form>
  );
}
