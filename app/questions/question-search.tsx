"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search, X } from "lucide-react";
import styles from "./questions.module.css";

export function QuestionSearch({ query, route }: { query: string; route: string }) {
  const router = useRouter();
  const [value, setValue] = useState(query);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const composing = useRef(false);
  const submitted = useRef(new Set<string>());
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    // An older result may arrive while the reader is already typing the next query.
    if (!submitted.current.delete(query)) {
      setValue(query);
      clearTimeout(timer.current);
    }
  }, [query, route]);
  useEffect(() => {
    if (!pending) submitted.current.clear();
  }, [pending]);

  function submit(text: string) {
    clearTimeout(timer.current);
    const q = text.trim();
    submitted.current.add(q);
    startTransition(() => router.replace(q ? "/questions?q=" + encodeURIComponent(q) : "/questions", { scroll: false }));
  }

  function update(text: string) {
    setValue(text);
    clearTimeout(timer.current);
    if (composing.current) return;
    timer.current = setTimeout(() => submit(text), 320);
  }

  return <form role="search" className={styles.search} action="/questions" method="get"
    onSubmit={e => { e.preventDefault(); if (!composing.current) submit(value); }}>
    <Search aria-hidden size={21} />
    <input type="search" ref={field} name="q" aria-label="搜索问题、平台或概念" maxLength={100}
      value={value} onChange={event => update(event.target.value)}
      onCompositionStart={() => { composing.current = true; clearTimeout(timer.current); }}
      onCompositionEnd={event => { composing.current = false; update(event.currentTarget.value); }}
      placeholder="搜问题、平台或关键词" />
    {pending && <LoaderCircle size={16} aria-label="正在搜索" className={styles.spinner} />}
    {value && <button type="button" aria-label="清空搜索" onClick={() => {
      setValue(""); submit(""); field.current?.focus();
    }}><X size={18} aria-hidden /></button>}
    <button type="submit">搜索</button>
  </form>;
}
