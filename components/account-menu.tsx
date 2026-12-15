"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { BarChart3, Bell, Bookmark, ChevronRight, Crown, Gift, Link2, Mail, Settings, ShieldCheck, UserRound } from "lucide-react";
import { SignOutButton } from "@/app/account/sign-out-button";
import { accountSectionHref } from "@/app/account/account-model";
import type { NavSession } from "@/lib/auth/nav-session-client";
import styles from "./account-menu.module.css";

const links = [
  ["个人首页", "/account", UserRound],
  ["站内信", "/account?panel=inbox", Mail],
  ["关注管理", "/account?panel=following", Bell],
  ["会员中心", "/account/vip", Crown],
  ["我的收藏", accountSectionHref("/account", "favorites"), Bookmark],
  ["学习进度", accountSectionHref("/account", "progress"), BarChart3],
  ["邀请好友", "/account/invitations", Gift],
  ["子站授权", accountSectionHref("/account", "sites"), Link2],
  ["账户与安全", "/account/settings", Settings],
  ["管理后台", "/admin", ShieldCheck],
] as const;

export function AccountMenu({ user, onOpen }: { user: NonNullable<NavSession>["user"]; onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState({ unread: 0, admin: false });
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const leave = useRef<number>(undefined);
  const pinned = useRef(false);

  function expand() {
    window.clearTimeout(leave.current);
    onOpen();
    setOpen(true);
  }
  function close() {
    window.clearTimeout(leave.current);
    pinned.current = false;
    setOpen(false);
  }
  useEffect(() => {
    let controller: AbortController | undefined;
    function refresh() {
      controller?.abort();
      const { signal } = controller = new AbortController();
      fetch("/api/account/inbox?summary=1", { cache: "no-store", signal })
        .then(async response => response.ok ? response.json() : null)
        .then(data => { if (!signal.aborted) setSummary({ unread: data?.unread ?? 0, admin: Boolean(data?.admin) }); })
        .catch(() => {});
    }
    setSummary({ unread: 0, admin: false });
    refresh();
    window.addEventListener("focus", refresh);
    window.addEventListener("wise-inbox-change", refresh);
    return () => {
      controller?.abort();
      window.clearTimeout(leave.current);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("wise-inbox-change", refresh);
    };
  }, [user]);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") { close(); trigger.current?.focus(); }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  const avatar = user.image
    ? <img src={user.image} alt="" referrerPolicy="no-referrer" />
    : <UserRound size={17} aria-hidden="true" />;
  const count = summary.unread > 99 ? "99+" : summary.unread;
  return <div className={styles.root} ref={root}
    onPointerEnter={e => { if (e.pointerType === "mouse") expand(); }}
    onPointerLeave={e => {
      if (e.pointerType === "mouse" && !pinned.current && !root.current?.contains(document.activeElement)) {
        leave.current = window.setTimeout(close, 160);
      }
    }}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) close(); }}>
    <button type="button" className={styles.trigger} aria-expanded={open} aria-controls={open ? id : undefined}
      aria-label={summary.unread ? `个人中心，${summary.unread} 条未读站内信` : "个人中心"}
      ref={trigger} onClick={() => {
        if (pinned.current && open) close();
        else { pinned.current = true; expand(); }
      }} onKeyDown={e => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          expand();
          requestAnimationFrame(() => root.current?.querySelector("a")?.focus());
        }
      }}>
      {avatar}
      {summary.unread > 0 && <span className={styles.badge} aria-hidden="true">{count}</span>}
    </button>
    {open && <div className={styles.flyout} id={id}>
      <div className={styles.menu}>
        <div className={styles.identity}>{avatar}<strong>{user.name || "我的账户"}</strong></div>
        {links.map(([title, href, Icon]) => href === "/admin" && !summary.admin ? null :
          <Link key={href} href={href} prefetch={false} onClick={close} className={styles.link} data-list-lift="row">
            <Icon size={16} aria-hidden="true" />{title}
            {Icon === Mail && summary.unread > 0 ? <span className={styles.badge}>{count}</span> : <ChevronRight size={14} aria-hidden="true" />}
          </Link>)}
        <div className={styles.exit}><SignOutButton /></div>
      </div>
    </div>}
  </div>;
}
