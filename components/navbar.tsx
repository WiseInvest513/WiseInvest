"use client";

import { useState, useEffect } from "react";
import Link, { useLinkStatus } from "next/link";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { BotMessageSquare, Sparkles, Calendar as CalendarIcon, Menu, X, Search, UserCircle, Crown, MessageCircleMore } from "lucide-react";
import { AccountMenu } from "@/components/account-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import { WiseWordmark } from "@/components/wise-wordmark";
import { type Tool } from "@/lib/data";
import { cn } from "@/lib/utils";
import { clearNavSession, readNavSession, subscribeNavSession, type NavSession } from "@/lib/auth/nav-session-client";
import { VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import vipEntry from "@/components/vip-entry.module.css";
import styles from "./navbar.module.css";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function NavPanelLoading() {
  return <div role="status" className="fixed bottom-6 right-6 z-[120] rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 shadow-md dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">正在加载...</div>;
}

function NavLinkPending() {
  const { pending } = useLinkStatus();
  if (!pending) return null;
  return <span role="status" className="pointer-events-none absolute inset-x-3 bottom-0 h-0.5 animate-pulse rounded-full bg-amber-500 motion-reduce:animate-none"><span className="sr-only">正在打开页面…</span></span>;
}

const CommunityDialog = dynamic(() => import("@/components/business/community-dialog").then(module => module.CommunityDialog), { ssr: false });

const SearchCommand = dynamic(() => import("@/components/search-command").then((module) => module.SearchCommand), { ssr: false, loading: NavPanelLoading });
const CompoundInterestCalc = dynamic(() => import("@/components/tools/CompoundInterestCalc").then((module) => module.CompoundInterestCalc), { ssr: false, loading: NavPanelLoading });

const navItemsBefore = [
  { label: "首页", href: "/" },
  { label: "路线中心", href: "/roadmap" },
  { label: "文章中心", href: "/articles" },
];

const navItemsAfter = [
  { label: "福利中心", href: "/perk" },
  { label: "财富中心", href: "/wealth" },
  { label: "关于我", href: "/aboutme" },
];

const navTextClass = "font-sans text-sm font-medium leading-5 tracking-normal";
const assistantHint = "查教程、ETF 溢价和机构持仓";

export function Navbar() {
  const [communityOpen, setCommunityOpen] = useState(false);
  const openCommunity = () => {
    window.dispatchEvent(new Event("wise-community:opening"));
    setCommunityOpen(true);
  };

  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [hasRequestedSearch, setHasRequestedSearch] = useState(false);
  const [accountUser, setAccountUser] = useState<NonNullable<NavSession>["user"] | null>(null);
  const pathname = usePathname() ?? "";
  const inMemberCenter = pathname === "/account/vip" || pathname === "/dev/preview/account/vip";
  const vipLabel = inMemberCenter ? "VIP 权益" : VIP_JOIN_LABEL;
  const isPointAdmin = pathname === "/admin/point" || pathname.startsWith("/admin/point/");

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href === "/aboutme" && pathname === "/website") return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    // Keep the search panel mounted after its first use to retain search state.
    if (searchOpen) setHasRequestedSearch(true);
  }, [searchOpen]);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  useEffect(() => {
    if (isPointAdmin) return;
    return subscribeNavSession((session) => setAccountUser(session?.user ?? null));
  }, [isPointAdmin]);

  useEffect(() => {
    if (isPointAdmin) {
      // No hidden-navbar session requests or retained avatar while editing.
      clearNavSession();
      return;
    }
    void readNavSession().catch(() => {});
  }, [pathname, isPointAdmin]);

  // Automatic display is owned by the shared limited-time campaign.


  // Point management has its own full-page navigation; the sticky public bar
  // must not cover the editor or intercept clicks on its controls.
  if (isPointAdmin) return null;

  return (
    <>
      <nav className="sticky top-0 z-50 flex w-full justify-center px-4 pt-3 pb-1 pointer-events-none">
        <div className="pointer-events-auto flex h-12 w-full max-w-[1400px] items-center rounded-2xl border border-slate-200/70 bg-slate-50/95 px-3 shadow-md shadow-slate-300/30 backdrop-blur-xl dark:border-slate-700/60 dark:bg-slate-800/95 dark:shadow-slate-950/60">

          {/* Logo */}
          <Link href="/" aria-label="Wise Invest 首页" data-site-brand prefetch={true} className="flex min-w-0 items-center gap-2 px-2 max-[519px]:mr-2 max-[479px]:px-0">
            <img
              src="/wise-invest-icon.svg?v=orbit-c1"
              alt=""
              aria-hidden="true"
              className="hidden min-[480px]:block h-7 w-7 shrink-0 rounded-[7px]"
            />
            <WiseWordmark className={styles.wordmark} />
          </Link>

          <div className="w-px h-5 bg-slate-200 dark:bg-slate-700 mx-2 shrink-0 hidden xl:block" />

          {/* Nav items - desktop only */}
          <div data-site-primary-links className="hidden xl:flex flex-1 items-center justify-center gap-0.5 whitespace-nowrap">
            {navItemsBefore.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  prefetch={true}
                  className={cn(
                    navTextClass,
                    "relative flex items-center gap-1 px-3 py-1.5 rounded-xl transition-all duration-200",
                    active
                      ? "bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                  )}
                >
                  {item.label}
                  <NavLinkPending />
                </Link>
              );
            })}

            {navItemsAfter.map((item) => {
              const active = isActive(item.href);
              const isPerks = item.href === "/perk";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  prefetch={true}
                  className={cn(
                    navTextClass,
                    "relative flex items-center gap-1 px-3 py-1.5 rounded-xl transition-all duration-200",
                    active
                      ? "bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300"
                      : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70"
                  )}
                >
                  {isPerks && <Sparkles className="h-3 w-3 text-yellow-500 dark:text-yellow-400 shrink-0" />}
                  {item.label}
                  <NavLinkPending />
                  {isPerks && <span className="absolute -top-0.5 -right-0.5 h-1.5 w-1.5 bg-red-500 rounded-full animate-pulse" />}
                </Link>
              );
            })}
          </div>

          <div className="flex-1 xl:hidden" />
          <div className={styles.actions}>
            <Link
              href={inMemberCenter ? "/vip#vip-services" : "/vip/apply"}
              prefetch={false}
              aria-label={vipLabel}
              className={cn(vipEntry.solid, vipEntry.motion, vipEntry.navbar)}
            >
              <Crown size={16} aria-hidden="true" />
              <span>{vipLabel}</span>
            </Link>
            <div className="hidden lg:flex">
              <button type="button" className={styles.community} data-wise-community="">
                <MessageCircleMore size={16} aria-hidden="true" />加入群聊
              </button>
            </div>
            <Link
              href="/mcp"
              prefetch={false}
              className={styles.assistant}
              aria-label="AI 助手"
              aria-current={isActive("/mcp") ? "page" : undefined}
              title={assistantHint}
              onClick={() => setMobileMenuOpen(false)}
            >
              <BotMessageSquare size={17} aria-hidden="true" />
              <span>AI<span className="max-[359px]:hidden"> 助手</span></span>
            </Link>
            <button
              className={cn(styles.tool, "inline-flex xl:hidden")}
              onClick={() => setMobileMenuOpen(v => !v)}
              aria-label="菜单"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
            <button onClick={() => setSearchOpen(true)} className={cn(styles.tool, styles.search, "hidden sm:inline-flex")} title="搜索全站" aria-label="搜索全站">
              <Search size={16} aria-hidden="true" />
              <span className="hidden xl:inline">搜索</span>
              <kbd className="hidden xl:inline" aria-hidden="true">⌘K</kbd>
            </button>
            {accountUser ? <AccountMenu user={accountUser} onOpen={() => setMobileMenuOpen(false)} /> : (
              <Link href="/account" prefetch={false} aria-label="个人中心" title="个人中心"
                className={cn(styles.tool, styles.account, "inline-flex")}>
                <UserCircle size={20} aria-hidden="true" />
              </Link>
            )}
            <div className={cn(styles.theme, "hidden sm:block")}><ThemeToggle /></div>
          </div>
        </div>
      </nav>

      {/* Mobile menu dropdown */}
      {mobileMenuOpen && (
        <div id="mobile-navigation" className="xl:hidden fixed top-[64px] left-0 right-0 z-40 mx-3 mt-1 max-h-[calc(100dvh-80px)] overflow-y-auto rounded-2xl border border-slate-200/70 dark:border-slate-700/60 bg-white/95 dark:bg-slate-800/95 backdrop-blur-xl shadow-lg">
          <div className="py-2">
            <Link href="/mcp" prefetch={false} className={styles.assistantMenu}
              aria-current={isActive("/mcp") ? "page" : undefined} onClick={() => setMobileMenuOpen(false)}>
              <BotMessageSquare size={19} aria-hidden="true" />
              <span>AI 助手<small>{assistantHint}</small></span>
            </Link>
            {navItemsBefore.map(item => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  navTextClass,
                  "flex items-center px-5 py-3 transition-colors",
                  isActive(item.href)
                    ? "text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20"
                    : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                )}
              >
                {item.label}
              </Link>
            ))}
            {navItemsAfter.map(item => {
              const isPerks = item.href === "/perk";
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    navTextClass,
                    "flex items-center gap-2 px-5 py-3 transition-colors",
                    isActive(item.href)
                      ? "text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/20"
                      : "text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  )}
                >
                  {isPerks && <Sparkles className="h-3.5 w-3.5 text-yellow-500" />}
                  {item.label}
                </Link>
              );
            })}
            <div className="border-t border-slate-200 dark:border-slate-700 mt-2 pt-2">
              <button type="button" className="flex w-full items-center gap-3 px-5 py-3 text-sm text-slate-700 dark:text-slate-300 lg:hidden" onClick={() => { setMobileMenuOpen(false); openCommunity(); }}>
                <MessageCircleMore size={18} aria-hidden="true" />加入群聊
              </button>
              <button className="flex items-center gap-3 w-full px-5 py-3 text-sm text-slate-700 dark:text-slate-300 sm:hidden" onClick={() => { setMobileMenuOpen(false); setSearchOpen(true); }}>
                <Search className="h-4 w-4" />搜索全站
              </button>
              <Link href="/market-calendar" className="flex w-full items-center gap-3 px-5 py-3 text-sm text-slate-700 dark:text-slate-300" onClick={() => setMobileMenuOpen(false)} aria-current={isActive("/market-calendar") ? "page" : undefined}>
                <CalendarIcon className="h-4 w-4" aria-hidden="true" />市场关注日历
              </Link>
              <div className="flex items-center justify-between px-5 py-2 text-sm text-slate-700 dark:text-slate-300 sm:hidden">
                <span>切换主题</span><ThemeToggle />
              </div>
            </div>
          </div>
        </div>
      )}

      {communityOpen && <CommunityDialog open={communityOpen} onOpenChange={setCommunityOpen} />}
      {(searchOpen || hasRequestedSearch) && <SearchCommand open={searchOpen} onOpenChange={setSearchOpen} />}
      <Dialog open={selectedTool !== null} onOpenChange={(open) => !open && setSelectedTool(null)}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading text-2xl">{selectedTool?.name}</DialogTitle>
            <DialogDescription>{selectedTool?.description}</DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {selectedTool?.id === "compound-calc" ? (
              <CompoundInterestCalc />
            ) : selectedTool?.type === "static" ? (
              <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-8 text-center">
                <p className="text-lg text-slate-600 dark:text-slate-400">Loading Calculator UI...</p>
              </div>
            ) : (
              <div className="bg-slate-50 dark:bg-slate-900 rounded-lg p-8 text-center">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <p className="text-lg text-slate-600 dark:text-slate-400">Connecting to API endpoint...</p>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
