"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDaysToDateKey, getDateKeyWeekday, shiftMonthKey } from "@/lib/calendar-dates";
import type { marketDayPreviews } from "@/lib/market-calendar";
import { MonthView } from "./month-view";
import styles from "./calendar-grid.module.css";

const weekdays = ["日", "一", "二", "三", "四", "五", "六"];

type CalendarGridProps = {
  today: string;
  weekStart: string;
  weekEnd: string;
  days: typeof marketDayPreviews;
};

export function CalendarGrid({ today, weekStart, weekEnd, days }: CalendarGridProps) {
  const initialMonth = today >= weekStart && today <= weekEnd ? today.slice(0, 7) : weekStart.slice(0, 7);
  const [month, setMonth] = useState(initialMonth);
  const first = month + "-01";
  const start = addDaysToDateKey(first, -getDateKeyWeekday(first));
  const last = addDaysToDateKey(shiftMonthKey(month, 1) + "-01", -1);
  const length = Math.ceil((getDateKeyWeekday(first) + Number(last.slice(-2))) / 7) * 7;
  const dates = Array.from({ length }, (_, index) => addDaysToDateKey(start, index));
  const count = dates.reduce((sum, date) => sum + (date.startsWith(month) ? days[date]?.count ?? 0 : 0), 0);
  const [year, monthNumber] = month.split("-");

  return (
    <section className={styles.month} aria-labelledby="visible-month">
      <div className={styles.toolbar}>
        <div className={styles.pager}>
          <button type="button" onClick={() => setMonth(shiftMonthKey(month, -1))} aria-label="上一个月"><ChevronLeft size={18} /></button>
          <h2 id="visible-month" aria-live="polite">{year} 年 {Number(monthNumber)} 月</h2>
          <button type="button" onClick={() => setMonth(shiftMonthKey(month, 1))} aria-label="下一个月"><ChevronRight size={18} /></button>
          <button type="button" onClick={() => setMonth(today.slice(0, 7))}>今天</button>
        </div>
        <div className={styles.legend}>
          <span data-kind="经济数据">经济数据</span>
          <span data-kind="宏观">宏观</span>
          <span data-kind="美股财报">财报</span>
          <span data-kind="重点">重点</span>
        </div>
        <MonthView weekStart={first} />
      </div>
      <div className={styles.weekdays}>
        {weekdays.map(name => <span key={name}>{name}</span>)}
      </div>
      <div className={styles.grid}>
        {dates.map(date => {
          const day = days[date];
          const current = date === today;
          const inMonth = date.startsWith(month);
          const inWeek = date >= weekStart && date <= weekEnd;
          const label = date + (current ? " 今天" : "");
          const body = (
            <>
              <span className={styles.number}>
                <time dateTime={date} aria-current={current ? "date" : undefined}>{Number(date.slice(-2))}</time>
                {day && <small>{day.count} 项</small>}
              </span>
              {day?.items.map((item, index) => (
                <span className={styles.chip} key={index} data-kind={item.category} data-high={item.high || undefined}>
                  {item.label}
                </span>
              ))}
            </>
          );
          const cell = {
            className: styles.cell,
            "data-outside": !inMonth || undefined,
            "data-week": inWeek || undefined,
            "data-today": current || undefined,
          };
          return day ? (
            <Link key={date} {...cell} href={day.href} prefetch={false}
              aria-label={label + "，" + day.count + " 项，查看市场日报"}
              title={day.items.map(item => item.label).join(" · ")}>
              {body}
            </Link>
          ) : <div {...cell} key={date} aria-label={label + " 暂无收录"}>{body}</div>;
        })}
      </div>
      <div className={styles.foot}>
        <span>{count ? `本月收录 ${count} 项` : "本月暂无收录"}</span>
        {month !== initialMonth
          ? <button type="button" onClick={() => setMonth(initialMonth)}>返回所选周</button>
          : <span>点击有事件的日期，阅读当日简报</span>}
      </div>
    </section>
  );
}
