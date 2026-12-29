"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { sendDirectory } from "@/lib/directory-events";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search, X } from "lucide-react";
import styles from "./questions.module.css";

export function QuestionSearch({ query, route, hasResults }: { hasResults: boolean; query: string; route: string }) {
  const router = useRouter();
  const [value, setValue] = useState(query);
  const [pending, startTransition] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const composing = useRef(false);
  const submitted = useRef(new Set<string>());
  const intent = useRef("");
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

  useEffect(() => {
    if (!query || pending || intent.current !== query || value.trim() !== query) return;
    const settle = setTimeout(() => {
      if (intent.current !== query || composing.current) return;
      intent.current = "";
      sendDirectory(hasResults ? "questions_search_hit" : "questions_search_empty", { placement: "search" });
    }, 450);
    return () => clearTimeout(settle);
  }, [query, value, pending, hasResults]);

  function submit(text: string, trusted = false) {
    clearTimeout(timer.current);
    const q = text.trim();
    intent.current = trusted ? q : "";
    submitted.current.add(q);
    startTransition(() => router.replace(q ? "/questions?q=" + encodeURIComponent(q) : "/questions", { scroll: false }));
  }

  function update(text: string, trusted: boolean) {
    intent.current = "";
    setValue(text);
    clearTimeout(timer.current);
    if (composing.current) return;
    timer.current = setTimeout(() => submit(text, trusted), 320);
  }

  return <form role="search" className={styles.search} action="/questions" method="get"
    onSubmit={e => { e.preventDefault(); if (!composing.current) submit(value, e.nativeEvent.isTrusted); }}>
    <Search aria-hidden size={21} />
    <input type="search" ref={field} name="q" aria-label="搜索问题、平台或概念" maxLength={100}
      value={value} onChange={event => update(event.target.value, event.nativeEvent.isTrusted)}
      onCompositionStart={() => { composing.current = true; clearTimeout(timer.current); }}
      onCompositionEnd={event => { composing.current = false; update(event.currentTarget.value, event.nativeEvent.isTrusted); }}
      placeholder="搜问题、平台或关键词" />
    {pending && <LoaderCircle size={16} aria-label="正在搜索" className={styles.spinner} />}
    {value && <button type="button" aria-label="清空搜索" onClick={() => {
      setValue(""); submit(""); field.current?.focus();
    }}><X size={18} aria-hidden /></button>}
    <button type="submit">搜索</button>
  </form>;
}
