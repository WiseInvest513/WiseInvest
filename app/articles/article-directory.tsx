"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import {
  ArrowLeftRight, BadgeDollarSign, Blocks, BookOpen, BriefcaseBusiness, Building2,
  CalendarClock, CandlestickChart, ChartNoAxesCombined, ChevronRight, Coins,
  CreditCard, Factory, FileChartColumn, Globe2, Landmark, ListFilter, PanelLeft,
  Receipt, Send, ShieldCheck, ShoppingCart, Wallet, Workflow, X, type LucideIcon,
} from "lucide-react";
import { articleDomains, getDomainTopics, getDomainForNode, getCategoryHref } from "@/lib/article-taxonomy";
import { articleCategoryIcons, articleLibraryIcons } from "@/lib/article-icons";
import styles from "./article-directory.module.css";
import { SeriesNavigation, type SeriesReaderContext } from "./series-reader";
import { getArticlePreviewTone } from "./article-preview-palette";

export const articleTopicGroups = articleDomains.filter(domain => domain.navigationGroup === "primary").map(domain => ({
  id: domain.id, name: domain.title, iconKey: domain.iconKey,
  categoryIds: getDomainTopics(domain.id).map(topic => topic.id),
}));
type TopicGroupId = string;

const topicIcons: Record<string, LucideIcon> = {
  "etf-basics": BookOpen,
  "etf-selection": ListFilter,
  "etf-buying": ShoppingCart,
  "etf-holding": CalendarClock,
  "us-stocks-trading": CandlestickChart,
  "us-stocks-companies": Building2,
  "us-stocks-earnings": FileChartColumn,
  "us-stocks-industries": Factory,
  "us-stocks-market": ChartNoAxesCombined,
  "crypto-basics": Coins,
  "crypto-exchanges": Landmark,
  "crypto-trading": ArrowLeftRight,
  "crypto-wallets": Wallet,
  "crypto-security": ShieldCheck,
  "crypto-payment-cards": CreditCard,
  "crypto-onchain-apps": Blocks,
  "cross-border-banks": Landmark,
  "cross-border-brokers": BriefcaseBusiness,
  "cross-border-transfers": Send,
  "cross-border-payments": Receipt,
  "cross-border-preparation": Globe2,
  "ai-tools": Workflow,
  "ai-subscriptions": BadgeDollarSign,
};

export interface ArticleDirectoryProps {
  seriesContext?: SeriesReaderContext;
  articleToc?: {
    title: string;
    items: { id: string; text: string; level: number }[];
    activeId: string;
    activeChapterId?: string;
    isPreview?: boolean;
  };
  categoryCounts: Record<string, number>;
  activeView: "recommended" | "series" | "all" | null;
  activeCategoryId?: string;
  mobileOpen: boolean;
  onMobileClose: () => void;
}

const directoryViews = [
  { id: "recommended", name: "推荐阅读", href: "/articles" },
  { id: "series", name: "系列内容", href: "/articles?view=series" },
  { id: "all", name: "全部文章", href: "/articles?view=all" },
] as const;

interface DirectoryNavigationProps {
  categoryCounts: ArticleDirectoryProps["categoryCounts"];
  activeView: ArticleDirectoryProps["activeView"];
  activeCategoryId?: string;
  expandedGroups: TopicGroupId[];
  onToggleGroup: (groupId: TopicGroupId) => void;
  onNavigate?: () => void;
}

function DirectoryNavigation({
  categoryCounts,
  activeView,
  activeCategoryId,
  expandedGroups,
  onToggleGroup,
  onNavigate,
}: DirectoryNavigationProps) {
  const navigationId = useId();

  return (
    <nav aria-label="文章目录" className={styles.navigation}>
      <div className={styles.primaryLinks}>
        {directoryViews.map(({ id, name, href }) => (
          <Link
            key={id}
            href={href}
            onClick={onNavigate}
            aria-current={activeView === id && !activeCategoryId ? "page" : undefined}
            className={styles.navigationLink}
            data-sample-tone={id === "series" ? "green" : "blue"}
            data-list-lift="row"
          >
            <Image src={articleLibraryIcons[id]} alt="" width={28} height={28} className={styles.artwork} unoptimized draggable={false} />
            <span>{name}</span>
          </Link>
        ))}
        <Link href="/market-calendar" className={styles.navigationLink} onClick={onNavigate} prefetch={false} data-sample-tone="blue" data-list-lift="row">
          <span className={styles.calendarIcon}><CalendarClock size={18} aria-hidden="true" /></span>
          <span>市场日历</span>
        </Link>
      </div>

      <div className={styles.topics}>
        <p className={styles.sectionLabel}>按分类查找</p>
        {articleTopicGroups.map((group) => {
          const expanded = expandedGroups.includes(group.id);
          const panelId = `${navigationId}-${group.id}`;

          return (
            <div key={group.id} className={styles.topicGroup} data-topic={group.id}
              data-sample-tone={getArticlePreviewTone(group.id)}>
              <div className={styles.groupRow}>
                <Link href={getCategoryHref(group.id)} onClick={onNavigate} className={styles.groupButton}
                  aria-current={activeCategoryId === group.id ? "page" : undefined}
                  data-active={getDomainForNode(activeCategoryId ?? "")?.id === group.id} data-list-lift="row">
                  <Image src={articleCategoryIcons[group.iconKey as keyof typeof articleCategoryIcons]} alt="" width={28} height={28} className={styles.artwork} unoptimized draggable={false} />
                  <span>{group.name}</span>
                </Link>
                {group.categoryIds.length > 0 && <button type="button" className={styles.groupToggle}
                  aria-label={`${expanded ? "收起" : "展开"}${group.name}分类`} aria-expanded={expanded} aria-controls={panelId} onClick={() => onToggleGroup(group.id)}>
                  <span className={styles.chevron} data-expanded={expanded}><ChevronRight className={styles.icon} aria-hidden="true" /></span>
                </button>}
              </div>
              <ul id={panelId} hidden={!expanded} className={styles.categoryList}>
                {group.categoryIds.map((categoryId) => {
                  const category = getDomainTopics(group.id).find(topic => topic.id === categoryId);
                  if (!category) return null;
                  const TopicIcon = topicIcons[category.id] ?? BookOpen;

                  return (
                    <li key={category.id}>
                      <Link
                        href={getCategoryHref(category.id)}
                        className={styles.categoryLink}
                        aria-current={activeCategoryId === category.id ? "page" : undefined}
                        onClick={onNavigate}
                        data-list-lift="row"
                      >
                        <TopicIcon className={styles.categoryIcon} size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>
                          {category.title}
                          <span className={styles.categoryCount}>（{categoryCounts[category.id] ?? 0}）</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <div className={styles.classics}>
        <p className={styles.sectionLabel}>更多内容</p>
        {articleDomains.filter(domain => domain.navigationGroup !== "primary").map(domain => <Link
          key={domain.id} href={domain.entryPath} onClick={onNavigate} className={styles.navigationLink}
          data-sample-tone={getArticlePreviewTone(domain.id)}
          aria-current={getDomainForNode(activeCategoryId ?? "")?.id === domain.id ? "page" : undefined} data-list-lift="row">
          <Image src={articleCategoryIcons[domain.iconKey as keyof typeof articleCategoryIcons]} alt="" width={28} height={28} className={styles.artwork} unoptimized draggable={false} />
          <span>{domain.title}</span>
        </Link>)}
        <a
          href="https://www.wise-hold.com/"
          target="_blank"
          rel="noopener noreferrer"
          onClick={onNavigate}
          className={styles.navigationLink}
          data-sample-tone="green"
          data-list-lift="row"
        >
          <Image src={articleLibraryIcons.recommended} alt="" width={28} height={28} className={styles.artwork} unoptimized draggable={false} />
          <span>经典文集</span>
        </a>
      </div>
    </nav>
  );
}

export function ArticleDirectory({
  seriesContext,
  articleToc,
  categoryCounts,
  activeView,
  activeCategoryId,
  mobileOpen,
  onMobileClose,
}: ArticleDirectoryProps) {
  const desktopRef = useRef<HTMLElement>(null);
  const pendingHeadingRef = useRef<string | null>(null);
  const activeGroupId = getDomainForNode(activeCategoryId ?? "")?.id;
  const [expandedGroups, setExpandedGroups] = useState<TopicGroupId[]>(() => activeGroupId ? [activeGroupId] : []);

  useEffect(() => {
    if (!activeGroupId) return;
    setExpandedGroups((current) =>
      current.includes(activeGroupId) ? current : [...current, activeGroupId],
    );
  }, [activeCategoryId, activeGroupId]);

  useEffect(() => {
    if (!mobileOpen) return;
    const desktopQuery = window.matchMedia("(min-width: 768px)");
    const closeOnDesktop = () => {
      if (desktopQuery.matches) onMobileClose();
    };
    closeOnDesktop();
    desktopQuery.addEventListener("change", closeOnDesktop);
    return () => desktopQuery.removeEventListener("change", closeOnDesktop);
  }, [mobileOpen, onMobileClose]);

  const toggleGroup = (groupId: TopicGroupId) => {
    setExpandedGroups((current) =>
      current.includes(groupId)
        ? current.filter((id) => id !== groupId)
        : [...current, groupId],
    );
  };

  const navigationProps = {
    categoryCounts,
    activeView,
    activeCategoryId,
    expandedGroups,
    onToggleGroup: toggleGroup,
  };

  return (
    <>
      <aside ref={desktopRef} className={styles.desktop} aria-label="文章导航">
        {!seriesContext && <h2 className={styles.title}><span className={styles.titleIcon} aria-hidden="true"><PanelLeft size={17} strokeWidth={1.7} /></span>文章目录</h2>}
        {seriesContext ? <SeriesNavigation {...seriesContext} /> : <DirectoryNavigation {...navigationProps} />}
      </aside>

      <Dialog.Root open={mobileOpen} onOpenChange={(open) => { if (!open) onMobileClose(); }}>
        <Dialog.Portal>
          <Dialog.Overlay className={styles.overlay} />
          <Dialog.Content
            id="article-directory-drawer"
            className={styles.drawer}
            aria-describedby={undefined}
            onCloseAutoFocus={(event) => {
              const headingId = pendingHeadingRef.current;
              pendingHeadingRef.current = null;
              if (headingId) {
                event.preventDefault();
                // Radix has released its scroll lock before moving into the body.
                requestAnimationFrame(() => {
                  const heading = document.getElementById(headingId);
                  if (!heading) return;
                  heading.setAttribute("tabindex", "-1");
                  heading.focus({ preventScroll: true });
                  const bar = document.getElementById("article-directory-trigger")?.closest<HTMLElement>("[data-reading-chrome]");
                  const top = Math.max(112, bar?.getBoundingClientRect().bottom ?? 0) + 16;
                  window.scrollBy({ top: heading.getBoundingClientRect().top - top, behavior: "instant" });
                  window.history.replaceState(window.history.state, "", `#${headingId}`);
                });
                return;
              }
              const trigger = document.getElementById("article-directory-trigger");
              const currentLink = desktopRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
              const firstLink = desktopRef.current?.querySelector<HTMLElement>("a");
              // The mobile trigger disappears when a resize closes the drawer.
              // Return keyboard focus to a visible desktop entry in that case.
              const focusTarget = [trigger, currentLink, firstLink].find(
                (element) => element && element.getClientRects().length > 0,
              );
              if (focusTarget) {
                event.preventDefault();
                focusTarget.focus({ preventScroll: true });
              }
            }}
          >
            <div className={styles.drawerHeader}>
              <Dialog.Title className={styles.title}>{articleToc ? "阅读导航" : seriesContext ? seriesContext.series.kind === "topic" ? "系列内容" : "系列章节" : "文章目录"}</Dialog.Title>
              <Dialog.Close className={styles.closeButton} aria-label="关闭文章目录">
                <X className={styles.icon} aria-hidden="true" strokeWidth={1.5} />
              </Dialog.Close>
            </div>
            {articleToc ? (
              <Tabs.Root defaultValue="article" className={styles.readingNavigation}>
                <Tabs.List className={styles.tabs} aria-label="选择阅读目录">
                  <Tabs.Trigger className={styles.tab} value="article">本篇目录</Tabs.Trigger>
                  <Tabs.Trigger className={styles.tab} value="collection">{seriesContext ? "系列章节" : "文章分类"}</Tabs.Trigger>
                </Tabs.List>
                <Tabs.Content value="article" className={styles.tabPanel}>
                  <p className={styles.articleTitle}>{articleToc.title}</p>
                  {articleToc.isPreview && <p className={styles.previewNote}>仅显示当前可阅读的章节</p>}
                  <nav aria-label="本篇目录" className={styles.articleToc}>
                    {articleToc.items.length ? articleToc.items.map(item => (
                      <a
                        key={item.id}
                        href={`#${item.id}`}
                        data-level={item.level}
                        data-active-chapter={articleToc.activeChapterId === item.id}
                        aria-current={articleToc.activeId === item.id ? "location" : undefined}
                        onClick={event => {
                          event.preventDefault();
                          pendingHeadingRef.current = item.id;
                          onMobileClose();
                        }}
                        data-list-lift="row"
                      >{item.text}</a>
                    )) : <p className={styles.previewNote}>{articleToc.isPreview ? "当前预览暂无可跳转章节，可继续阅读开头内容。" : "本文暂无章节目录。"}</p>}
                  </nav>
                </Tabs.Content>
                <Tabs.Content value="collection" className={styles.tabPanel}>
                  {seriesContext ? <SeriesNavigation {...seriesContext} onNavigate={onMobileClose} /> : <DirectoryNavigation {...navigationProps} onNavigate={onMobileClose} />}
                </Tabs.Content>
              </Tabs.Root>
            ) : seriesContext ? <SeriesNavigation {...seriesContext} onNavigate={onMobileClose} /> : <DirectoryNavigation {...navigationProps} onNavigate={onMobileClose} />}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
