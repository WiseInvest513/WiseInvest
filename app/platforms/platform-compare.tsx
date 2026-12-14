"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { ArrowDown, ArrowLeftRight, ArrowRight, BookOpen, Check, ChevronDown, Landmark, Link2, Minus, Plus } from "lucide-react";
import { changeComparison, comparisonHash, comparisonSelection } from "@/lib/platform-compare";
import styles from "./platform-collection.module.css";

type CompareProduct = {
  slug: string;
  name: string;
  icon: string;
  href: string;
  tutorial: string;
  audience: string;
  focus: string;
  check: string;
};

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function SelectionGuideLink() {
  return <a className={styles.jump} href="#selection-guide" onClick={event => {
    // Jumping down the mobile page should not overwrite a custom comparison.
    if (!window.location.hash.startsWith("#compare=") || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const guide = document.getElementById("selection-guide");
    if (!guide) return;
    event.preventDefault();
    guide.focus({ preventScroll: true });
    guide.scrollIntoView();
  }}>选择指南<ArrowDown size={14} aria-hidden /></a>;
}

function ShareSelection({ hash }: { hash: string }) {
  const [copied, setCopied] = useState(false);
  const [fallback, setFallback] = useState("");
  async function copy() {
    const url = new URL(window.location.pathname, window.location.origin);
    url.hash = hash;
    try {
      await navigator.clipboard.writeText(url.href);
      setFallback("");
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setFallback(url.href);
    }
  }
  return <>
    <button type="button" onClick={copy} aria-live="polite">
      {copied ? <Check size={15} aria-hidden /> : <Link2 size={15} aria-hidden />}
      {copied ? "链接已复制" : "复制对比链接"}
    </button>
    {fallback && <label className={styles.manualCopy}>请手动复制
      <input readOnly value={fallback} onFocus={event => event.target.select()} />
    </label>}
  </>;
}

export function PlatformCompare({ options }: { options: CompareProduct[] }) {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const slugs = comparisonSelection(hash, options.map(product => product.slug));
  const selected = slugs.map(slug => options.find(product => product.slug === slug)!);
  const extra = options.find(product => !slugs.includes(product.slug));
  const hasThird = selected.length === 3;
  function choose(next: string[]) {
    window.location.hash = comparisonHash(next);
  }
  return <section className={styles.compare} aria-labelledby="choose-products">
    <div className={styles.compareTools}>
      <h2 id="choose-products"><ArrowLeftRight size={19} aria-hidden />自选对比</h2>
      {(hasThird || extra) && <button type="button" onClick={() => choose(hasThird ? slugs.slice(0, 2) : [...slugs, extra!.slug])}>
        {hasThird ? <Minus size={15} aria-hidden /> : <Plus size={15} aria-hidden />}
        {hasThird ? "移除第三项" : "加一项"}
      </button>}
      <ShareSelection key={slugs.join(",")} hash={comparisonHash(slugs)} />
    </div>
    <table className={styles.matrix} data-columns={slugs.length} aria-labelledby="choose-products">
      <thead><tr>
        <th scope="col">选择产品</th>
        {selected.map((product, i) => <th key={i} scope="col">
          <label className={styles.picker}>
            {product.slug === "antbank-hk"
              ? <span className={styles.bank}><Landmark size={19} aria-hidden /></span>
              : <Image unoptimized className={styles.logo} src={product.icon} alt="" width={34} height={34} />}
            <span>{product.name}</span>
            <ChevronDown size={16} aria-hidden />
            <select aria-label={`第 ${i + 1} 个对比产品`} value={product.slug}
              onChange={event => choose(changeComparison(slugs, i, event.target.value))}>
              {options.map(item => <option key={item.slug} value={item.slug}>
                {item.name}{slugs.includes(item.slug) && item.slug !== product.slug ? "（交换位置）" : ""}
              </option>)}
            </select>
          </label>
        </th>)}
      </tr></thead>
      <tbody>
        <tr><th scope="row">主要看点</th>{selected.map(product => <td key={product.slug} className={styles.emphasis}>{product.focus}</td>)}</tr>
        <tr><th scope="row">适合谁</th>{selected.map(product => <td key={product.slug}>{product.audience}</td>)}</tr>
        <tr><th scope="row">使用前核对</th>{selected.map(product => <td key={product.slug}>{product.check}</td>)}</tr>
        <tr><th scope="row">继续了解</th>{selected.map(product => <td key={product.slug}>
          <div className={styles.compareLinks}>
            <Link href={product.href} prefetch={false} aria-label={`${product.name}产品介绍`}>产品介绍<ArrowRight size={14} aria-hidden /></Link>
            <Link href={product.tutorial} prefetch={false} aria-label={`${product.name}入门教程`}><BookOpen size={14} aria-hidden />看教程</Link>
          </div>
        </td>)}</tr>
      </tbody>
    </table>
  </section>;
}
