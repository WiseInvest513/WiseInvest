"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowLeftRight, ArrowRight, ChevronRight, Landmark, Search, X } from "lucide-react";
import { partnerTypeLabels } from "@/lib/vip/status";
import styles from "./apply.module.css";

type Platform = {
  slug: string;
  name: string;
  type: keyof typeof partnerTypeLabels;
  iconSrc?: string;
  href: string;
};

const categories = [
  { type: "BROKERAGE", icon: Landmark, tone: "blue" },
  { type: "EXCHANGE", icon: ArrowLeftRight, tone: "green" },
] as const;

export function PlatformList({ platforms }: { platforms: Platform[] }) {
  const [query, setQuery] = useState("");
  const search = useRef<HTMLInputElement>(null);
  const keyword = query.trim().toLowerCase();
  const other = platforms.find(p => p.type === "OTHER");
  const matches = platforms.filter(p => p.type !== "OTHER"
    && [p.name, p.slug, partnerTypeLabels[p.type]].some(term => term.toLowerCase().includes(keyword)));

  return (
    <div className={styles.picker}>
      <div className={styles.heading}>
        <div>
          <h2>选择你已开户的平台</h2>
          <p>选一个账户查看申请要求。<a href="#channels">还没开户？</a></p>
        </div>
        <div className={styles.search}>
          <Search size={16} aria-hidden="true" />
          <input ref={search} type="search" aria-label="搜索平台" placeholder="搜索平台名称" value={query}
            onChange={event => setQuery(event.target.value)} />
          {query && <button type="button" aria-label="清空搜索" onClick={() => { setQuery(""); search.current?.focus(); }}>
            <X size={16} aria-hidden="true" />
          </button>}
        </div>
      </div>
      <span className="sr-only" role="status">{keyword && `找到 ${matches.length} 个匹配平台`}</span>
      {categories.map(({ type, icon: Icon, tone }) => {
        const items = matches.filter(p => p.type === type);
        if (!items.length) return null;
        return <section key={type} data-sample-tone={tone} className={styles.group}>
          <h3><Icon size={17} aria-hidden="true" />{partnerTypeLabels[type]}账户</h3>
          <div className={styles.tiles}>
            {items.map(p =>
              <Link key={p.slug} href={p.href} prefetch={false} className={styles.tile} data-list-lift="tile">
                {p.iconSrc ? <Image src={p.iconSrc} alt="" width={30} height={30} /> : <Icon size={23} aria-hidden="true" />}
                <span>{p.name}</span><ChevronRight aria-hidden="true" size={15} />
              </Link>
            )}
          </div>
        </section>;
      })}
      {!matches.length && <p className={styles.notice}>{keyword ? "没找到匹配的平台，试试简称或英文名。" : "当前没有开放申请的券商或交易所。"}</p>}
      {other && <div className={styles.other}>列表里没有你的平台？
        <Link href={other.href} prefetch={false}>选择{other.name} <ArrowRight size={14} aria-hidden="true" /></Link>
      </div>}
    </div>
  );
}
