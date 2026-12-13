"use client";

import { useRef, useState } from "react";
import dynamic from "next/dynamic";
import { SlidersHorizontal } from "lucide-react";
import styles from "./month-view.module.css";

const EventCalendar = dynamic(
  () => import("@/components/EventCalendar").then((module) => module.EventCalendar),
  { ssr: false, loading: () => <span role="status">正在加载月历…</span> },
);

export function MonthView({ weekStart }: { weekStart: string }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);

  return <>
    <button ref={trigger} className={styles.button} type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <SlidersHorizontal size={14} aria-hidden="true" />筛选与搜索
    </button>
    {open && <EventCalendar open onOpenChange={setOpen} initialDate={weekStart} showTodayReminder={false}
      onCloseAutoFocus={(event) => {
        event.preventDefault();
        trigger.current?.focus({ preventScroll: true });
      }}
    />}
  </>;
}
