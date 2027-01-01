"use client";
import { getArticleRoute, getArticleIdByPath } from "@/lib/article-routes";
import { getArticleFavoriteHrefs } from "@/lib/article-favorite-status";

import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen, Clock, Calendar,
  ArrowDown, ArrowRight, Menu, CheckCircle2, ShieldCheck, LockKeyhole,
  Bookmark, BookmarkCheck, Compass, Layers3,
  ArrowUpRight, ClipboardList, Info, ListTree,
} from "lucide-react";
import { categories, subcategories, type Article } from "@/lib/articles-data";
import { articleCategoryIcons } from "@/lib/article-icons";
import { extractArticleBodyFaqs, type ArticleFaqItem, type ArticleListItem } from "@/lib/articles";
import { cn } from "@/lib/utils";
import { ArticleInvestmentPath } from "@/components/article-investment-path";
import { ArticleQuestionIndex } from "@/components/article-question-index";
import { extractToc, renderInline, renderMarkdown, genUid, type ChapterExtra } from "@/lib/article-renderer";
import { getArticleShortcuts } from "@/lib/article-learning-links";
import { splitArticleLead } from "@/lib/article-lead";
import { ArticleExportButton } from "@/components/article-export-button";
import { ArticleShareButton } from "@/components/article-share-button";
import { ArticleReadingRegistration } from "@/components/article-reading-registration";
import { ArticleCompletion } from "@/components/article-completion";
import { ArticleLearningContext } from "@/components/article-learning-context";
import { createMeteredArticlePreview } from "@/lib/article-preview";
import { ArticleReadingModeButton } from "@/components/article-reading-mode-button";
import { ArticleMoreActions } from "@/components/article-more-actions";
import { useArticleLibraryNavigation } from "@/components/use-article-library-navigation";
import { getArticleReadingNextStep } from "@/lib/article-reading-recommendations";
import { ArticleNextStep, ArticleReadingSidebar } from "./article-next-step";
import { EarningsLinks } from "./earnings-links";
import { ArticleTags } from "./article-tags";
import { toast } from "sonner";
import mobileReadingStyles from "@/components/article-more-actions.module.css";
import immersiveStyles from "@/components/article-reading-mode.module.css";
import { ProtectedContentLink, useContentAccessGate } from "@/components/content-access-gate";
import { WitnessEntry } from "@/components/witness-entry";
import { ArticleReading } from "@/components/site-actions";
import { ArticleVipFooter } from "@/components/article-vip-footer";
import { getArticleVipInvitation, getArticleVipReferences } from "@/lib/article-vip-invitation";
import { ArticleReleaseCountdown, type ArticleLimitedRelease } from "@/components/article-release-countdown";
import { ArticleDirectory } from "./article-directory";
import { accountRecommendationsHref } from "@/app/account/account-model";
import { SearchableArticleLibrary, type ArticleLibraryView } from "./article-library";
import { LearningLinks } from "@/components/learning-links";
import type { LearningLink } from "@/lib/learning-links";
import styles from "./article-library.module.css";
import readingStyles from "./article-reading.module.css";
import { getArticleSeries, getSeriesOverviewHref, getSeriesReadingState, resolveSeriesResource, addSeriesReturnContext, type SeriesReturnContext } from "@/lib/article-series";
import { getArticleBreadcrumb, getArticleTaxonomy, getTaxonomyCounts, getTaxonomyNode, getCategoryHref, getLegacyCategoryEntry } from "@/lib/article-taxonomy";
import { articleSeries } from "@/lib/article-library";
import { LearningPathLinks, SeriesOverview, SeriesPagination } from "./series-reader";

type ArticleItem = ArticleListItem & { content?: string };
const articleSaveId = "article-save";

const ArticleDrawdownHistory = dynamic(() => import("@/components/article-drawdown-history").then(m => m.ArticleDrawdownHistory));
const ArticleAccountSteps = dynamic(() => import("@/components/article-account-steps").then(m => m.ArticleAccountSteps));

function chapterSupplement(articleId: string) {
  if (articleId === "etf-historical-drawdowns") {
    return { heading: "四、纳指历史上跌得最深的几次，分别等了多久？", content: <ArticleDrawdownHistory /> };
  }
  const headings: Record<string,string> = {
    "bit-comparison": "三、入金和长期定投，成本要算哪些？",
    "claude-how-to-subscribe": "六、提交付款后，怎样确认开通已经完成？",
    "kraken-guide": "三、USDT／USDC 和银行入金分别怎么操作？",
  };
  const heading = Object.hasOwn(headings, articleId) && headings[articleId];
  return heading ? { heading, content: <ArticleAccountSteps articleId={articleId} /> } : undefined;
}

interface ArticlesPageProps {
  initialSeriesId?: string;
  initialSeriesExplicit?: boolean;
  initialMapRouteId?: string;
  initialSeriesContext?: SeriesReturnContext;
  initialArticles?: ArticleItem[];
  initialArticle?: ArticleItem & { content: string };
  initialArticleId?: string;
  initialChapterExtra?: ChapterExtra;
  initialCategoryId?: string;
  initialTaxonomyId?: string;
  initialSubcategoryId?: string;
  showAllArticles?: boolean;
  showSeries?: boolean;
  initialFaqs?: ArticleFaqItem[];
  initialLearningLinks?: LearningLink[];
  limitedRelease?: ArticleLimitedRelease;
  lockedContent?: {
    reason: string;
    loginHref: string;
    previewPercentage?: number;
    readingTrial?: boolean;
  };
}

function getArticleHref(article: Pick<ArticleItem, "id" | "categoryId">) {
  return getArticleRoute(article);
}

function getTopicLinks(article: ArticleItem) {
  const exchangeRegisterCta: Record<string, { href: string; title: string; description: string }> = {
    "biance-guide": {
      href: "/perk/crypto#product-binance",
      title: "币安注册入口",
      description: "带邀请码的主注册入口与返佣条件；与文内邀请卡一致。",
    },
    "okx-guide": {
      href: "/perk/crypto#product-okx",
      title: "欧易注册入口",
      description: "带邀请码的主注册入口与返佣条件；与文内邀请卡一致。",
    },
    "bitget-exchange": {
      href: "/perk/crypto#product-bitget",
      title: "Bitget 注册入口",
      description: "带邀请码的主注册入口与返佣条件；与文内邀请卡一致。",
    },
    "bybit-guide": {
      href: "/perk/crypto#product-bybit",
      title: "Bybit 注册入口",
      description: "先确认服务资格，再使用带邀请码的注册入口。",
    },
  };

  if (exchangeRegisterCta[article.id]) {
    return [
      exchangeRegisterCta[article.id],
      { href: "/perk/crypto", title: "全部交易所福利", description: "需要对比多家时，再回福利中心总览。" },
    ];
  }

  const topicMap: Record<string, { href: string; title: string; description: string }[]> = {
    vcard: [
      { href: "/card", title: "虚拟 U 卡资料库", description: "对比 MPCard、Bitget Wallet、SafePal、BenPay 等卡片场景。" },
      { href: "/perk/crypto", title: "加密交易所福利", description: "查看交易所注册、返佣、红包和教程入口。" },
      { href: "/articles", title: "更多出海金融教程", description: "继续阅读银行卡、券商、交易所和海外账号教程。" },
    ],
    crypto: [
      { href: "/perk/crypto", title: "CEX 交易所福利", description: "整理 Binance、OKX、Bybit、Bitget 等交易所入口。" },
      { href: "/card", title: "虚拟 U 卡资料库", description: "把加密资产连接到日常消费和 AI 订阅场景。" },
      { href: "/practice/dca-investment", title: "BTC / ETH 定投实盘", description: "查看 Wise 的长期定投记录、成本和收益曲线。" },
    ],
    broker: [
      { href: "/perk/broker", title: "美股券商福利", description: "集中查看盈透、嘉信、复星等券商开户入口。" },
      { href: "/articles", title: "港美股开户教程", description: "继续阅读开户、入金、资金流转和账户选择文章。" },
      { href: "/tools/position-calculator", title: "仓位管理工具", description: "开户之后，用工具计算单笔风险和仓位大小。" },
    ],
    bank: [
      { href: "/perk/bank", title: "境外银行福利", description: "查看 Wise、香港银行、新加坡银行和见证开户方案。" },
      { href: "/perk/global-access", title: "出海账号与通信", description: "补齐海外手机号、网络、账号和收款工具。" },
      { href: "/articles", title: "跨境金融教程", description: "继续阅读港卡、海外银行、券商入金和资金流转路径。" },
    ],
    index: [
      article.id === "qqq-buying-walkthrough"
        ? { href: "https://www.wise-etf.com/today/qdii-limits?index=nasdaq", title: "WiseTicks · 纳指额度", description: "核对纳指 100 基金的申购额度、开放状态与数据日期。" }
        : { href: "https://www.wise-etf.com/today/qdii-limits", title: "WiseTicks · 今日额度", description: "按基金代码核对申购额度、开放状态与数据日期。" },
      { href: "https://www.wise-etf.com/etf?sort=premium&direction=desc", title: "WiseTicks · 场内溢价", description: "对照报价、参考净值和时点，继续检查实际产品。" },
      { href: "/perk", title: "开户福利与服务", description: "选定购买路径后，按需了解券商和交易所的现有福利。" },
    ],
  };

  return topicMap[article.categoryId] ?? [
    { href: "/articles", title: "精选文章", description: "继续阅读 Wise Invest 的投资、出海和 Web3 教程。" },
    { href: "/tools", title: "投资工具箱", description: "使用复利、仓位、回撤、收益率等实用计算工具。" },
    { href: "/perk", title: "福利中心", description: "查看开户、交易所、虚拟卡和出海工具福利。" },
  ];
}

function getVisibleArticleFaqs(article: ArticleItem | null, initialFaqs?: ArticleFaqItem[]) {
  if (!article || initialFaqs?.length === 0) return [];
  // In-article FAQ sections already render in the body; don't also print the
  // site-wide generic footer (e.g. "大陆用户注册交易所前要先看什么？") or
  // duplicate the same Q&A. FAQPage JSON-LD is built from the body in getArticleFaqs.
  if (article.content && extractArticleBodyFaqs(article.content).length > 0) {
    return [];
  }
  if (initialFaqs?.length && initialFaqs.some((item) => item.question.includes(article.title) || article.categoryId !== "index")) {
    return initialFaqs;
  }

  const categoryFaqs: Record<string, ArticleFaqItem[]> = {
    vcard: [
      { question: "虚拟 U 卡能不能绑定 Apple Pay、支付宝或 AI 订阅？", answer: "不同卡片支持的支付场景不一样，重点看发卡地区、卡组织、KYC 要求和商户风控。操作前应以 App 内页面和官方说明为准。" },
      { question: "虚拟 U 卡使用前最应该先确认什么？", answer: "先确认开卡费、充值费、消费手续费、退款规则和风控限制，再用小额消费测试是否适合自己的订阅或支付场景。" },
    ],
    crypto: [
      { question: "大陆用户注册交易所前要先看什么？", answer: "先看平台当前注册地区、KYC、入金方式和账户安全要求。活动、返佣和可用通道会变化，注册前需要再次核对官方页面。" },
      { question: "C2C 入金和买币最需要注意什么？", answer: "优先小额测试，核对商家信誉、付款信息、到账时间和平台风控提示，不要脱离平台聊天或线下转账。" },
    ],
    broker: [
      { question: "港美股券商开户通常需要准备什么？", answer: "通常需要身份证件、地址证明、税务信息、邮箱手机号和入金账户。不同券商审核口径不同，提交前以券商页面为准。" },
      { question: "开户之后下一步应该做什么？", answer: "先完成安全设置和小额入金测试，再确认交易权限、换汇成本、佣金和税务表格，不建议一开始就做大额操作。" },
    ],
    bank: [
      { question: "境外银行开户前最应该确认什么？", answer: "重点确认开户资格、材料清单、账户管理费、转账费用、入金路径和资金用途说明，银行审核政策可能随时调整。" },
      { question: "Wise 或多币种账户可以替代银行账户吗？", answer: "它更适合跨境收付款和多币种周转，但是否能用于券商入金、收款或长期存放资金，要看目标平台的具体要求。" },
    ],
    index: [
      { question: "定投文章能不能直接当作买卖建议？", answer: "不能。定投记录和工具用于学习执行节奏、成本变化和回撤压力，具体买卖仍要结合自己的现金流、周期和风险承受能力。" },
      { question: "长期定投最应该关注哪些变量？", answer: "重点关注投入频率、现金流稳定性、最大回撤承受能力、标的质量和持有周期，而不是只看短期涨跌。" },
    ],
  };

  return categoryFaqs[article.categoryId] ?? [
    { question: `这篇《${article.title}》适合先读吗？`, answer: "适合先用来建立整体认知，再根据自己的具体场景跳转到相关教程、工具或福利入口。" },
    { question: "文章里的费率、活动和规则需要再次确认吗？", answer: "需要。涉及价格、费率、注册、开户、KYC 和地区限制的内容都会变化，实际操作前应以官方页面和账户内提示为准。" },
  ];
}

// ─── Active TOC hook ───────────────────────────────────────
function useActiveToc(toc: { id: string }[], enabled: boolean, contentRef: { current: HTMLElement | null }) {
  const [activeId, setActiveId] = useState("");
  useEffect(() => {
    if (!enabled || !toc.length) {
      setActiveId("");
      return;
    }
    const headings = toc.flatMap(({ id }) => {
      const element = document.getElementById(id);
      return element ? [element] : [];
    });
    const content = contentRef.current;
    let frame = 0;
    const update = () => {
      const threshold = Math.max(0, content?.getBoundingClientRect().top ?? 0) + 128;
      let currentId = headings[0]?.id ?? "";
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top > threshold) break;
        currentId = heading.id;
      }
      setActiveId(currentId);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); });
    };
    // Read positions after every scroll, including jumps that skip an observer band.
    update();
    content?.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const article = content?.querySelector("article");
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    if (article) resizeObserver?.observe(article);
    return () => {
      cancelAnimationFrame(frame);
      content?.removeEventListener("scroll", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      resizeObserver?.disconnect();
    };
  }, [toc, enabled, contentRef]);
  return activeId;
}

// ─── Main Component ────────────────────────────────────────
export function ArticlesContent({
  initialSeriesId,
  initialSeriesExplicit = true,
  initialMapRouteId,
  initialSeriesContext,
  initialArticles,
  initialArticle,
  initialArticleId,
  initialChapterExtra,
  initialCategoryId,
  initialTaxonomyId,
  initialSubcategoryId,
  showAllArticles = false,
  showSeries = false,
  initialFaqs,
  initialLearningLinks,
  lockedContent,
  limitedRelease,
}: ArticlesPageProps = {}) {
  const pathname = usePathname() ?? "/articles";
  const router = useRouter();
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(initialArticleId ?? null);
  const [meterLocked, setMeterLocked] = useState(false);
  const lastMeterLock = useRef(Boolean(lockedContent?.readingTrial));
  const handleReadingLock = useCallback((locked: boolean) => {
    setMeterLocked(locked);
    if (lastMeterLock.current !== locked) { lastMeterLock.current = locked; router.refresh(); }
  }, [router]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [favoriteHrefs, setFavoriteHrefs] = useState<Set<string>>(() => new Set());
  const [loadedFavoriteScope, setLoadedFavoriteScope] = useState<string>();
  const [favoriteBusy, setFavoriteBusy] = useState(false);
  const favoriteRevision = useRef(0);
  const [expiredReleaseKey, setExpiredReleaseKey] = useState<string | null>(null);
  const { dialog: contentGateDialog } = useContentAccessGate();
  const contentRef = useRef<HTMLDivElement>(null);
  const readingBodyRef = useRef<HTMLDivElement>(null);
  const { searchQuery, setSearchQuery, filterTopic, sortOrder, onFiltersChange } = useArticleLibraryNavigation(
    pathname, contentRef, !initialArticleId && !initialSeriesId,
  );
  const [allArticles, setAllArticles] = useState<ArticleItem[]>(() => {
    if (!initialArticles) return initialArticle ? [initialArticle] : [];
    if (!initialArticle) return initialArticles;

    const byId = new Map(initialArticles.map((article) => [article.id, article]));
    byId.set(initialArticle.id, initialArticle);
    return Array.from(byId.values());
  });
  const categoryCounts = useMemo(() => getTaxonomyCounts(allArticles), [allArticles]);
  const activeSeries = getArticleSeries(initialSeriesId, initialArticleId);
  const seriesContext = useMemo(() => activeSeries ? {
    series: activeSeries,
    reading: getSeriesReadingState(activeSeries, allArticles, selectedArticleId ?? undefined, initialMapRouteId, initialSeriesContext),
    articleId: selectedArticleId ?? undefined,
  } : undefined, [activeSeries, allArticles, selectedArticleId, initialMapRouteId, initialSeriesContext]);

  // Detect URL article target on first paint — show skeleton instead of empty state
  const [isLoadingArticle, setIsLoadingArticle] = useState(() =>
    !initialArticle && !initialSeriesId && Boolean(getArticleIdByPath(pathname))
  );

  const activeLimitedRelease = selectedArticleId === initialArticleId ? limitedRelease : undefined;
  const releaseKey = activeLimitedRelease ? `${initialArticleId}:${activeLimitedRelease.endsAt}` : null;
  const releaseExpired = Boolean(activeLimitedRelease && (
    expiredReleaseKey === releaseKey || activeLimitedRelease.serverNow >= Date.parse(activeLimitedRelease.endsAt)
  ));
  const effectiveLockedContent = useMemo(() => {
    if (meterLocked) return {
      reason: "最近 30 天已阅读 15 篇文章，免费注册 Wise ID 后可继续阅读全文",
      loginHref: `/register?callbackUrl=${encodeURIComponent(typeof window === "undefined" ? pathname : location.pathname + location.search + location.hash)}`,
      readingTrial: true,
    };
    if (activeLimitedRelease && releaseExpired && !activeLimitedRelease.canReadAfterExpiry) {
      return {
        reason: "剩余内容仅限 Wise VIP 阅读",
        loginHref: "/vip",
        previewPercentage: 30,
      };
    }
    return lockedContent;
  }, [activeLimitedRelease, lockedContent, releaseExpired, meterLocked, pathname]);

  const handleReleaseExpire = useCallback(() => {
    if (!releaseKey) return;
    // Immediately close the current view; the server refresh is a resync, not
    // the mechanism that hides content already loaded during the public period.
    setExpiredReleaseKey(releaseKey);
    if (limitedRelease && !limitedRelease.canReadAfterExpiry) {
      setAllArticles((articles) => articles.map((article) => article.id === initialArticleId
        ? { ...article, content: limitedRelease.previewContent }
        : article));
    }
    router.refresh();
  }, [initialArticleId, limitedRelease, releaseKey, router]);

  const handleReleaseResume = useCallback(() => {
    router.refresh();
  }, [router]);

  useEffect(() => {
    // Series navigation uses the access-checked server payload for one chapter.
    if (initialArticle) {
      setIsLoadingArticle(false);
      return;
    }
    // Category pages need only public metadata, never every article's body.
    if (initialArticles && !initialArticleId) {
      setIsLoadingArticle(false);
      return;
    }
    if (effectiveLockedContent || activeLimitedRelease) {
      setIsLoadingArticle(false);
      return;
    }

    // Parse URL once; resolve article in the same batch as setAllArticles
    const routeArticleId = getArticleIdByPath(window.location.pathname);

    fetch("/api/articles-fs")
      .then(r => r.json())
      .then((fsArticles: Article[]) => {
        const coverById = new Map(initialArticles?.map(article => [article.id, article.coverImage]));
        const merged = fsArticles
          .map(article => ({ ...article, coverImage: coverById.get(article.id) }));

        if (routeArticleId) {
          const found = merged.find(a => a.id === routeArticleId);
          if (found) {
            // All in one batch — React 18 automatic batching, single re-render
            setAllArticles(merged);
            setSelectedArticleId(found.id);
            setIsLoadingArticle(false);
            return;
          }
        }
        setAllArticles(merged);
        setIsLoadingArticle(false);
      })
      .catch(() => setIsLoadingArticle(false));
  }, [activeLimitedRelease, effectiveLockedContent, initialArticles, initialArticleId, initialSeriesId, initialArticle]);

  const selectedArticle = useMemo(() => {
    // This article's server payload can change at the timed access boundary.
    // Do not retain its pre-refresh body in the initial useState cache.
    if (initialArticle?.id === selectedArticleId) return initialArticle;
    return allArticles.find(a => a.id === selectedArticleId) ?? null;
  }, [allArticles, initialArticle, selectedArticleId]);
  const selectedArticleHref = useMemo(
    () => selectedArticle ? getArticleHref(selectedArticle) : "",
    [selectedArticle]
  );
  const selectedContent = activeLimitedRelease && releaseExpired && !activeLimitedRelease.canReadAfterExpiry
    ? activeLimitedRelease.previewContent
    : effectiveLockedContent?.readingTrial && !lockedContent?.readingTrial
      ? createMeteredArticlePreview(selectedArticle?.content ?? "")
      : selectedArticle?.content ?? "";
  // Optional lead block (<!-- wise-article-lead -->) shown between the header and the guide blocks.
  const { lead: articleLead, body: articleBody } = useMemo(() => splitArticleLead(selectedContent ?? ""), [selectedContent]);
  const toc = useMemo(() => articleBody ? extractToc(articleBody) : [], [articleBody]);
  // Keep every heading in `toc` for stable body anchors; only navigation is condensed.
  const navigationToc = useMemo(() => {
    const depth = selectedArticle?.tocDepth;
    return depth ? toc.filter(item => item.level <= depth) : toc;
  }, [selectedArticle?.tocDepth, toc]);
  // Search belongs to the library; an old q parameter must not replace a reader.
  const isSearching = !selectedArticle && Boolean(searchQuery.trim());
  const activeId = useActiveToc(navigationToc, Boolean(selectedArticle) && !isSearching, contentRef);
  const activeChapterId = useMemo(() => {
    const activeIndex = Math.max(0, navigationToc.findIndex(item => item.id === activeId));
    for (let index = activeIndex; index >= 0; index--) {
      if (navigationToc[index]?.level <= 2) return navigationToc[index].id;
    }
    return navigationToc[0]?.id;
  }, [activeId, navigationToc]);
  const visibleNavigationToc = useMemo(() => {
    // Older articles without H1/H2 chapters still need a usable navigation list.
    if (!navigationToc.some(item => item.level <= 2)) return navigationToc;
    let chapterId: string | undefined;
    return navigationToc.filter(item => {
      if (item.level <= 2) {
        chapterId = item.id;
        return true;
      }
      return chapterId === activeChapterId;
    });
  }, [activeChapterId, navigationToc]);
  const isClippedPreview = Boolean(effectiveLockedContent && !effectiveLockedContent.previewPercentage && !effectiveLockedContent.readingTrial);
  const [mobilePreviewTocIds, setMobilePreviewTocIds] = useState<string[]>([]);
  useEffect(() => {
    if (!isClippedPreview || !sidebarOpen) return;
    const body = contentRef.current?.querySelector<HTMLElement>("[data-reading-body]");
    if (!body) return;
    const update = () => {
      const fade = body.querySelector<HTMLElement>("[data-reading-fade]");
      const readableBottom = body.getBoundingClientRect().bottom - (fade?.getBoundingClientRect().height ?? 0);
      const ids = visibleNavigationToc.filter(item => {
        const heading = document.getElementById(item.id);
        return heading && body.contains(heading) && heading.getBoundingClientRect().bottom <= readableBottom;
      }).map(item => item.id);
      setMobilePreviewTocIds(current => current.join(",") === ids.join(",") ? current : ids);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(body);
    window.addEventListener("resize", update);
    return () => { observer.disconnect(); window.removeEventListener("resize", update); };
  }, [isClippedPreview, sidebarOpen, visibleNavigationToc]);
  const readingNextStep = useMemo(() => selectedArticle
    ? getArticleReadingNextStep(selectedArticle, allArticles, initialSeriesExplicit ? initialSeriesId : undefined, initialMapRouteId)
    : null, [selectedArticle, allArticles, initialSeriesId, initialSeriesExplicit, initialMapRouteId]);
  const vipInvitation = effectiveLockedContent ? null : getArticleVipInvitation(selectedArticle);
  const vipReferences = useMemo(() => effectiveLockedContent
    ? [] : getArticleVipReferences(selectedContent ?? "", allArticles).filter(reference => reference.invitation.platform !== vipInvitation?.platform),
  [effectiveLockedContent, vipInvitation, selectedContent, allArticles]);
  const showNextStep = Boolean(readingNextStep && !effectiveLockedContent);
  const topicLinks = useMemo(() => selectedArticle ? getTopicLinks(selectedArticle) : [], [selectedArticle]);
  const learningLinks = initialArticleId === selectedArticle?.id ? initialLearningLinks ?? [] : [];
  const guideProfile = selectedArticle?.guideProfile;
  const visibleFaqs = useMemo(
    () => getVisibleArticleFaqs(selectedArticle, selectedArticle?.id === initialArticleId ? initialFaqs : undefined),
    [initialArticleId, initialFaqs, selectedArticle]
  );

  const activeCategoryId = initialCategoryId ?? selectedArticle?.categoryId;
  const selectedTaxonomy = selectedArticle ? getArticleTaxonomy(selectedArticle.id) : undefined;
  const categoryArtwork = selectedArticle && articleCategoryIcons[selectedArticle.categoryId as keyof typeof articleCategoryIcons];
  const readingArtwork = categoryArtwork ?? articleCategoryIcons[selectedTaxonomy?.domain.iconKey as keyof typeof articleCategoryIcons];
  const activeTaxonomyId = selectedTaxonomy?.topicId ?? initialTaxonomyId ?? (initialCategoryId === "offers" ? "offers" : undefined);
  const activeNode = getTaxonomyNode(activeTaxonomyId);
  const activeCategory = activeNode ? { name: activeNode.title } : categories.find((category) => category.id === activeCategoryId);
  const activeSubcategoryId = initialSubcategoryId ?? (activeNode ? undefined : selectedArticle?.subcategoryId);
  const activeSubcategory = subcategories.find((subcategory) => subcategory.id === activeSubcategoryId);
  const libraryView: ArticleLibraryView = showSeries ? "series" : showAllArticles ? "all" : "recommended";
  const closeSidebar = useCallback(() => setSidebarOpen(false), []);

  useEffect(() => {
    if (!selectedArticle || !selectedArticleHref) return;

    void fetch("/api/content/activity", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        eventType: effectiveLockedContent ? "PREVIEW_LOCKED" : "VIEW",
        href: selectedArticleHref,
        title: selectedArticle.title,
        summary: selectedArticle.summary,
        metadata: {
          categoryId: selectedArticle.categoryId,
          locked: Boolean(effectiveLockedContent),
        },
      }),
      keepalive: true,
    }).catch(() => {});
  }, [effectiveLockedContent, selectedArticle, selectedArticleHref]);

  const nextFavoriteHref = readingNextStep?.next ? getArticleHref(readingNextStep.next) : undefined;
  const seriesFavoriteHref = activeSeries && !effectiveLockedContent ? getSeriesOverviewHref(activeSeries.id) : undefined;
  const seriesFavorited = seriesFavoriteHref !== undefined && favoriteHrefs.has(seriesFavoriteHref.split("?")[0]);
  const favoriteScope = [selectedArticleHref, nextFavoriteHref, seriesFavoriteHref].join("\n");
  const favoritePending = favoriteBusy || loadedFavoriteScope !== favoriteScope;
  useEffect(() => {
    if (!selectedArticleHref) return;
    const controller = new AbortController();
    const revision = favoriteRevision.current;
    // Query actual items by stable storage identity, not the account's eight-item preview.
    void getArticleFavoriteHrefs([selectedArticleHref, nextFavoriteHref, seriesFavoriteHref].filter((href): href is string => Boolean(href)), fetch, controller.signal)
      .then(hrefs => {
        if (!controller.signal.aborted && favoriteRevision.current === revision) {
          setFavoriteHrefs(hrefs);
          setLoadedFavoriteScope(favoriteScope);
        }
      });
    return () => controller.abort();
  }, [favoriteScope, selectedArticleHref, nextFavoriteHref, seriesFavoriteHref]);

  const toggleSavedContent = async (
    href: string,
    title: string,
    summary: string,
    metadata: Record<string, string>,
    returnHash?: string,
  ) => {
    if (favoritePending) return;
    const favoriteKey = href.split("?")[0];
    const favorited = favoriteHrefs.has(favoriteKey);
    favoriteRevision.current += 1;
    setFavoriteBusy(true);
    try {
      const response = await fetch("/api/content/activity", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          eventType: favorited ? "FAVORITE_REMOVE" : "FAVORITE_ADD",
          href,
          title,
          summary,
          metadata,
        }),
      });
      if (response.status === 401) {
        const { pathname, search, hash } = window.location;
        router.push(`/login?callbackUrl=${encodeURIComponent(pathname + search + (returnHash ?? hash))}`);
        return;
      }
      if (!response.ok) throw new Error("收藏暂时未保存，请稍后重试。");
      const result = await response.json();
      if (typeof result.favorited !== "boolean") throw new Error("收藏状态无效。");
      setFavoriteHrefs(prev => {
        const next = new Set(prev);
        if (result.favorited) next.add(favoriteKey);
        else next.delete(favoriteKey);
        return next;
      });
    } catch {
      toast.error("收藏暂时未保存，请稍后重试。");
    } finally {
      setFavoriteBusy(false);
    }
  };

  const toggleFavorite = (article = selectedArticle, returnHash?: string) => {
    if (article) return toggleSavedContent(getArticleHref(article), article.title, article.summary, { categoryId: article.categoryId }, returnHash);
  };

  useEffect(() => {
    // The normal chapter reset would otherwise undo Back on the nested reading pane.
    const slug = window.history?.state?.wiseQuestionSlug;
    if (typeof slug === "string" && /^[a-z0-9-]+$/.test(slug)) {
      const term = contentRef.current?.querySelector<HTMLAnchorElement>(`a[data-question-slug="${slug}"]`);
      if (term) {
        const frame = requestAnimationFrame(() => {
          term.scrollIntoView({ block: "center", behavior: "instant" });
          term.focus({ preventScroll: true });
          window.history.replaceState({ ...window.history.state, wiseQuestionSlug: null }, "");
        });
        return () => cancelAnimationFrame(frame);
      }
    }
    const anchorId = window.location.hash.slice(1);
    const anchor = anchorId ? document.getElementById(anchorId) : null;
    // Section links should open at their target instead of being reset to the article top.
    if (anchor && contentRef.current?.contains(anchor)) {
      anchor.scrollIntoView({ block: "start", behavior: "instant" });
    } else {
      contentRef.current?.scrollTo({ top: 0, behavior: "smooth" });
      if (initialSeriesId && window.matchMedia("(max-width: 767px)").matches) window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [selectedArticleId, selectedContent, initialSeriesId]);

  useEffect(() => {
    if (selectedArticleId !== "kraken-review") return;
    const pane = contentRef.current;
    const wallet = readingBodyRef.current?.querySelector<HTMLAnchorElement>('a[href="#h-1"]');
    if (!pane || !wallet) return;
    // Back restores the window, but desktop scrolls the article in a separate pane.
    let origin: { url: string; top: number } | undefined;
    const scrollsInside = () => pane.scrollHeight > pane.clientHeight && getComputedStyle(pane).overflowY === "auto";
    const remember = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!window.location.hash && scrollsInside()) origin = { url: window.location.href, top: pane.scrollTop };
    };
    const restore = (event: HashChangeEvent) => {
      if (origin && event.oldURL === wallet.href && event.newURL === origin.url && scrollsInside()) {
        pane.scrollTop = origin.top;
      }
    };
    wallet.addEventListener("click", remember);
    window.addEventListener("hashchange", restore);
    return () => {
      wallet.removeEventListener("click", remember);
      window.removeEventListener("hashchange", restore);
    };
  }, [selectedArticleId, selectedContent]);

  const linkedSeries = useMemo(() => articleSeries.map(series => {
    const reading = getSeriesReadingState(series, allArticles);
    return {
      kind: "series" as const,
      id: series.id,
      title: series.title,
      summary: series.description,
      articleCount: reading.publishedCount || (reading.existingHref ? 1 : 0),
      coverImage: series.cardArtwork ?? series.cover ?? series.artwork,
    };
  }), [allArticles]);
  const mapSeriesLink = useCallback((href: string) => {
    if (!seriesContext || href.startsWith("#")) return href;
    const { series, reading } = seriesContext;
    const stageId = reading.stages[reading.currentStageIndex]?.id;
    return addSeriesReturnContext(resolveSeriesResource(href, series, stageId, initialMapRouteId).href, reading.returnTo);
  }, [seriesContext, initialMapRouteId]);
  const shortcuts = selectedArticle && !effectiveLockedContent ? getArticleShortcuts(selectedArticle.id, toc, allArticles) : [];
  const titleParts = selectedArticle?.title.match(/^(.+?[？?])(\s*)(\S.*)$/u);
  const tutorialTitle = shortcuts.length && selectedArticle?.title.includes("教程：")
    ? selectedArticle.title.split(/(?<=教程：|、)/u) : undefined;
  const visibleLead = effectiveLockedContent ? "" : articleLead;
  const { renderedLead, renderedContent } = useMemo(() => {
    // Only the visible lead and body share first mentions, in reading order.
    const seen = new Set<string>();
    const render = (text: string, isLead: boolean) => text ? renderMarkdown(
      text, isLead ? [] : toc, selectedArticle?.imageLayout, allArticles, linkedSeries, mapSeriesLink,
      isLead ? undefined : { references: vipReferences, invitation: vipInvitation }, seen,
      !isLead && !effectiveLockedContent && selectedArticle?.id === initialArticleId ? initialChapterExtra : undefined,
      !isLead && !effectiveLockedContent && selectedArticle ? chapterSupplement(selectedArticle.id) : undefined
    ) : null;
    return { renderedLead: render(visibleLead, true), renderedContent: render(articleBody, false) };
  }, [selectedArticle?.imageLayout, selectedArticle?.id, initialArticleId, initialChapterExtra, effectiveLockedContent, visibleLead, articleBody, toc, allArticles, linkedSeries, mapSeriesLink, vipReferences, vipInvitation]);

  return (
    <div className={cn(styles.shell, immersiveStyles.reader, readingStyles.editorialReader)} data-article-reader data-source-article={selectedArticle && !isSearching ? selectedArticle.id : undefined}>
      {contentGateDialog}
      {selectedArticle && !isSearching && <ArticleReadingRegistration key={selectedArticle.id} articleId={selectedArticle.id} onLockChange={handleReadingLock} />}

      <div className={cn(styles.frame, immersiveStyles.frame, seriesContext && !selectedArticle && !isSearching && styles.seriesFrame)}>
        <ArticleDirectory
          seriesContext={seriesContext}
          articleToc={selectedArticle && !isSearching ? {
            title: selectedArticle.title,
            items: isClippedPreview ? visibleNavigationToc.filter(item => mobilePreviewTocIds.includes(item.id)) : visibleNavigationToc,
            activeId,
            activeChapterId,
            isPreview: Boolean(effectiveLockedContent),
          } : undefined}
          categoryCounts={categoryCounts}
          activeView={activeTaxonomyId || activeCategoryId || initialArticleId ? null : libraryView}
          activeCategoryId={activeTaxonomyId ?? getLegacyCategoryEntry(activeCategoryId ?? "")?.destinationNodeId}
          mobileOpen={sidebarOpen}
          onMobileClose={closeSidebar}
        />

        <section
          ref={contentRef}
          className={cn(styles.content, immersiveStyles.pane, selectedArticle && !isSearching && readingStyles.pane)}
          aria-label="文章内容"
          onClick={event => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const term = event.target instanceof Element && event.target.closest<HTMLAnchorElement>("a[data-question-slug]");
            if (term) window.history.replaceState({ ...window.history.state, wiseQuestionSlug: term.dataset.questionSlug }, "");
          }}
        >
          <div data-reading-chrome className={cn(styles.mobileBar, activeSeries && styles.seriesMobileBar, selectedArticle && !isSearching && mobileReadingStyles.readingBar)}>
            <button
              id="article-directory-trigger"
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label={selectedArticle && !isSearching ? "打开阅读目录" : activeSeries ? activeSeries.kind === "topic" ? "打开系列内容" : "打开系列章节" : "打开文章目录"}
              aria-haspopup="dialog"
              aria-expanded={sidebarOpen}
              aria-controls="article-directory-drawer"
            >
              <Menu className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              <span>{selectedArticle && !isSearching ? "目录" : activeSeries ? activeSeries.kind === "topic" ? "内容" : "章节" : "目录"}</span>
            </button>
            <span className="min-w-0 flex-1 truncate">
              {selectedArticle && !isSearching
                ? selectedArticle.title
                : activeSeries?.title ?? activeSubcategory?.name ?? activeCategory?.name ?? (showSeries ? "系列内容" : showAllArticles ? "全部文章" : "文章中心")}
            </span>
          </div>

          {isLoadingArticle && !selectedArticle ? (
            /* ── Article skeleton shown while fetch is in-flight ── */
            <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-12 animate-pulse">
              <div className="h-6 w-24 rounded-full bg-slate-200 dark:bg-slate-800 mb-5" />
              <div className="h-8 w-3/4 rounded-lg bg-slate-200 dark:bg-slate-800 mb-3" />
              <div className="h-8 w-1/2 rounded-lg bg-slate-200 dark:bg-slate-800 mb-5" />
              <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/60 mb-2" />
              <div className="h-4 w-5/6 rounded bg-slate-100 dark:bg-slate-800/60 mb-7" />
              <div className="flex gap-4 pb-7 border-b border-slate-100 dark:border-slate-800">
                <div className="h-3 w-24 rounded bg-slate-100 dark:bg-slate-800/60" />
                <div className="h-3 w-28 rounded bg-slate-100 dark:bg-slate-800/60" />
              </div>
              <div className="mt-8 space-y-3">
                {[100, 90, 95, 70, 85, 60, 92, 75].map((w, i) => (
                  <div key={i} className={`h-4 rounded bg-slate-100 dark:bg-slate-800/60`} style={{ width: `${w}%` }} />
                ))}
              </div>
            </div>
          ) : selectedArticle && !isSearching ? (
            <article key={selectedArticleId} data-reading-article className={cn("max-w-6xl mx-auto px-4 md:px-8 py-6 md:py-8", immersiveStyles.article)}>
              {!effectiveLockedContent && <ArticleReading id={selectedArticle.id} />}
              <nav aria-label="文章分类路径" className={styles.taxonomyBreadcrumb}>
                {readingArtwork && <span className={readingStyles.breadcrumbMark} aria-hidden="true">
                  <Image src={readingArtwork} alt="" width={25} height={25} unoptimized />
                </span>}
                {getArticleBreadcrumb(selectedArticle.id).map((item, index) => <span key={item.href}>{index > 0 && <span aria-hidden="true">/</span>}<Link href={item.href}>{item.title}</Link></span>)}
              </nav>
              <div data-reading-chrome className={readingStyles.context}>{seriesContext ? <SeriesPagination {...seriesContext} compact /> : <LearningPathLinks articleId={selectedArticle.id} />}</div>
              <div data-reading-toolbar className={cn("flex items-center justify-between gap-2 mb-5", immersiveStyles.toolbar, mobileReadingStyles.toolbar)}>
                <Link data-reading-chrome href={seriesContext ? `${seriesContext.reading.overviewHref}${seriesContext.reading.stages[seriesContext.reading.currentStageIndex] ? `#stage-${seriesContext.reading.stages[seriesContext.reading.currentStageIndex].id}` : ""}` : getCategoryHref(selectedTaxonomy?.topicId ?? "")} className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-full bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/30 text-amber-800 dark:text-amber-400">
                  <ArrowRight className="h-3.5 w-3.5 rotate-180" />
                  {activeSeries ? "返回本系列" : <>{selectedTaxonomy?.topic.title ?? "文章中心"}</>}
                </Link>
                <div className={cn("flex items-center gap-2", immersiveStyles.actions, mobileReadingStyles.actions)}>
                  <ArticleReadingModeButton />
                  {!effectiveLockedContent && (
                    <button
                      type="button"
                      onClick={() => void toggleFavorite()}
                      disabled={favoritePending}
                      aria-pressed={favoriteHrefs.has(selectedArticleHref)}
                      className={cn(
                        mobileReadingStyles.favorite,
                        "inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-xs font-black transition-colors",
                        favoriteHrefs.has(selectedArticleHref)
                          ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200"
                          : "border-slate-200 bg-white text-slate-500 hover:border-amber-200 hover:text-amber-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-amber-800"
                      )}
                    >
                      {favoriteHrefs.has(selectedArticleHref) ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                      {favoriteHrefs.has(selectedArticleHref) ? "已收藏" : "收藏"}
                    </button>
                  )}
                  <ArticleMoreActions>
                    <ArticleShareButton href={getArticleRoute(selectedArticle)} />
                    {!effectiveLockedContent && <span>
                    <ArticleExportButton
                      articleId={selectedArticle.id}
                      categoryId={selectedArticle.categoryId}
                      uid={genUid(selectedArticle.id)}
                      title={selectedArticle.title}
                      summary={selectedArticle.summary}
                      date={selectedArticle.date}
                      readTime={selectedArticle.readTime}
                      categoryName={selectedTaxonomy?.domain.title ?? ""}
                      categoryEmoji={categories.find(c => c.id === selectedArticle.categoryId)?.emoji ?? ""}
                      content={selectedContent}
                    />
                    </span>}
                  </ArticleMoreActions>
                </div>
              </div>
              <header className={readingStyles.header}>
                <h1 className="text-xl md:text-[28px] font-bold text-slate-900 dark:text-white leading-snug mb-3 md:mb-4 tracking-tight">
                  {tutorialTitle ? tutorialTitle.map((part, index) => <span key={index}>{part}</span>)
                    : titleParts ? <><span>{titleParts[1]}</span>{titleParts[2]}<span>{titleParts[3]}</span></> : selectedArticle.title}
                </h1>
                <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 leading-relaxed mb-4 md:mb-5 border-l-2 border-slate-200 dark:border-slate-700 pl-4">
                  {selectedArticle.summary}
                </p>
                {shortcuts.length > 0 && (
                  <nav data-reading-chrome className={readingStyles.shortcuts} aria-label="快速阅读">
                    {shortcuts.map(({ label, href }) => href.startsWith("#")
                      ? <a key={href} href={href}>{label}<ArrowDown size={13} aria-hidden /></a>
                      : <Link key={href} href={mapSeriesLink(href)} prefetch={false}>{label}<ArrowRight size={13} aria-hidden /></Link>
                    )}
                  </nav>
                )}
                <div data-reading-chrome className="flex flex-wrap items-center gap-5 text-xs text-slate-500 dark:text-slate-300 pb-5 md:pb-7 border-b border-slate-100 dark:border-slate-800">
                  <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{selectedArticle.updated && "发布 "}<time dateTime={selectedArticle.date}>{selectedArticle.date}</time></span>
                  {selectedArticle.updated && <span>更新 <time dateTime={selectedArticle.updated}>{selectedArticle.updated}</time></span>}
                  <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />约 {selectedArticle.readTime} 分钟阅读</span>
                  <ArticleTags key={selectedArticle.id} articleId={selectedArticle.id} articles={allArticles} mapHref={mapSeriesLink} />
                </div>
              </header>

              {activeLimitedRelease && (
                <ArticleReleaseCountdown
                  key={`${releaseKey}:${activeLimitedRelease.serverNow}`}
                  endsAt={activeLimitedRelease.endsAt}
                  serverNow={activeLimitedRelease.serverNow}
                  canReadAfterExpiry={activeLimitedRelease.canReadAfterExpiry}
                  expired={releaseExpired}
                  onExpire={handleReleaseExpire}
                  onResume={handleReleaseResume}
                />
              )}

              {selectedArticle.id === "etf-premium-nav" && !effectiveLockedContent && (
                <nav aria-label="WiseTicks 申购额度工具" data-reading-chrome
                  className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-950 dark:bg-blue-950/40 dark:text-blue-100">
                  <span className="font-semibold">WiseTicks · 场外 QDII</span>
                  {[
                    ["查申购额度", ""],
                    ["查恢复、暂停与限额变化", "?history=changes"],
                  ].map(([label, query]) => (
                    <ProtectedContentLink key={label} href={`https://www.wise-etf.com/today/qdii-limits${query}`}
                      target="_blank" rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-blue-700 underline underline-offset-4 dark:text-blue-300">
                      {label}<ArrowUpRight size={14} aria-hidden="true" />
                    </ProtectedContentLink>
                  ))}
                  <span className="text-xs">按代销渠道和记录日期核对</span>
                </nav>
              )}

              {!effectiveLockedContent && selectedArticle.id === "earnings-expectations-guide" && <EarningsLinks />}

              {!effectiveLockedContent && selectedArticle?.id === "nasdaq-sp500-bluebook-guide" && <ArticleQuestionIndex />}

              {!effectiveLockedContent && selectedArticle?.id === "nasdaq-investment-guide" && <ArticleInvestmentPath toc={toc} />}

              {renderedLead && (
                <div data-article-lead={selectedArticle?.id} className={cn("mt-6 md:mt-7", readingStyles.body)}>
                  {renderedLead}
                </div>
              )}

              {guideProfile && (
                <section data-reading-chrome data-article-guide={selectedArticle.id} aria-label="本文阅读导读" className={readingStyles.guide}>
                  <div className={readingStyles.guideHighlights}>
                    <div className={readingStyles.guideColumn} data-sample-tone="blue">
                      <h2 className={readingStyles.guideTitle}>
                        <CheckCircle2 aria-hidden="true" />
                        本文适合谁
                      </h2>
                      <ul className={readingStyles.guideList}>
                        {guideProfile.audience.map((item) => <li key={item}>{renderInline(item, false)}</li>)}
                      </ul>
                    </div>
                    <div className={readingStyles.guideColumn} data-sample-tone="green">
                      <h2 className={readingStyles.guideTitle}>
                        <BookOpen aria-hidden="true" />
                        你会得到什么
                      </h2>
                      <ul className={readingStyles.guideList}>
                        {guideProfile.outcomes.map((item) => <li key={item}>{renderInline(item, false)}</li>)}
                      </ul>
                    </div>
                  </div>
                  <dl className={readingStyles.guideNotes}>
                    <div className={readingStyles.guideNote} data-sample-tone="orange">
                      <dt><ClipboardList size={14} aria-hidden="true" />阅读准备</dt>
                      <dd>{renderInline(guideProfile.prepare, false)}</dd>
                    </div>
                    <div className={readingStyles.guideNote} data-sample-tone="red">
                      <dt><Info size={14} aria-hidden="true" />内容说明</dt>
                      <dd>{renderInline(guideProfile.status, false)}</dd>
                    </div>
                  </dl>
                </section>
              )}

              {!effectiveLockedContent && <WitnessEntry articleId={selectedArticle.id} />}
              {!effectiveLockedContent && <ArticleLearningContext key={`learning:${selectedArticle.id}`} articleId={selectedArticle.id} articles={allArticles} seriesContext={seriesContext} />}

              <div ref={readingBodyRef} data-reading-body className={cn("mt-6 md:mt-8", immersiveStyles.body, readingStyles.body, effectiveLockedContent && !effectiveLockedContent.previewPercentage && !effectiveLockedContent.readingTrial && "relative max-h-[720px] overflow-hidden")}>
                {renderedContent}
                {effectiveLockedContent && !effectiveLockedContent.previewPercentage && !effectiveLockedContent.readingTrial && (
                  <div data-reading-fade className={cn("pointer-events-none absolute inset-x-0 bottom-0 h-44", readingStyles.fade)} />
                )}
              </div>


              {effectiveLockedContent && (
                <section data-reading-lock className="mt-8 overflow-hidden rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50 via-white to-white p-5 shadow-sm dark:border-amber-900/60 dark:from-amber-950/30 dark:via-slate-900 dark:to-slate-950 md:p-6">
                  <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-start gap-4">
                      <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-amber-200 bg-white text-amber-700 dark:border-amber-800 dark:bg-slate-950 dark:text-amber-300">
                        <LockKeyhole className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">Wise ID</p>
                        <h2 className="mt-2 text-xl font-black text-slate-950 dark:text-white">{effectiveLockedContent.previewPercentage ? "剩余内容仅限 Wise VIP 阅读" : effectiveLockedContent.readingTrial ? "免费注册，继续阅读全文" : "登录后继续阅读完整内容"}</h2>
                        <p className="mt-2 text-sm font-semibold leading-7 text-slate-600 dark:text-slate-300">
                          {effectiveLockedContent.previewPercentage
                            ? `已展示本文约 ${effectiveLockedContent.previewPercentage}% 的内容，成为 Wise VIP 后可继续阅读余下全文。`
                            : `${effectiveLockedContent.reason}。登录或注册后会自动回到这篇文章。`}
                        </p>
                        <div className="mt-4 grid gap-2 sm:grid-cols-3">
                          {(effectiveLockedContent.previewPercentage ? ["完整市场手记", "VIP 社群交流", "查看加入方式"] : ["保留当前预览", "登录回到原文", "可收藏和继续学习"]).map((item) => (
                            <span key={item} className="rounded-xl border border-amber-100 bg-white px-3 py-2 text-xs font-black text-slate-600 dark:border-amber-900/40 dark:bg-slate-950 dark:text-slate-300">
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <Link
                      href={effectiveLockedContent.previewPercentage ? "/vip" : effectiveLockedContent.loginHref}
                      className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 text-sm font-black text-amber-300 transition-colors hover:bg-amber-400 hover:text-slate-950 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300"
                    >
                      {effectiveLockedContent.previewPercentage ? "了解 VIP，继续阅读" : effectiveLockedContent.readingTrial ? "免费注册阅读全文" : "登录阅读全文"}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </section>
              )}

              {seriesContext && !showNextStep && (
                <div data-reading-chrome><SeriesPagination {...seriesContext} /></div>
              )}

              {!effectiveLockedContent && visibleFaqs.length > 0 && (
                <section data-reading-chrome className="mt-12 border-t border-slate-100 pt-8 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-amber-500" />
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      常见问题
                    </h2>
                  </div>
                  <div className="mt-4 grid gap-3">
                    {visibleFaqs.map((item) => (
                      <div
                        key={item.question}
                        className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 dark:border-slate-800 dark:bg-slate-900/90"
                      >
                        <h3 className="text-sm font-black leading-6 text-slate-900 dark:text-white">
                          {item.question}
                        </h3>
                        <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-400">
                          {item.answer}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {!!learningLinks.length && <div data-reading-chrome data-article-bottom><LearningLinks links={learningLinks} /></div>}
              {!effectiveLockedContent && <ArticleCompletion key={selectedArticle.id} articleId={selectedArticle.id} bodyRef={readingBodyRef} paneRef={contentRef} />}
              {showNextStep && readingNextStep && (
                <ArticleNextStep step={readingNextStep} mapHref={mapSeriesLink} favoriteHrefs={favoriteHrefs} favoriteBusy={favoritePending}
                  onToggleFavorite={article => { void toggleFavorite(allArticles.find(item => item.id === article.id)); }} />
              )}
              {topicLinks.length > 0 && (
                <nav data-reading-chrome aria-label="相关工具与入口" className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 pt-4 text-xs dark:border-slate-700">
                  <span className="text-slate-500 dark:text-slate-400">相关工具</span>
                  {topicLinks.map(link => <ProtectedContentLink key={link.href} href={link.href} className="inline-flex items-center gap-1 text-amber-800 hover:underline dark:text-amber-300">{link.title}<ArrowUpRight size={12} aria-hidden="true" /></ProtectedContentLink>)}
                </nav>
              )}
              {!effectiveLockedContent && (
                <section id={articleSaveId} data-reading-chrome aria-labelledby={`${articleSaveId}-title`} className={readingStyles.savePrompt}>
                  <h2 id={`${articleSaveId}-title`}>觉得这篇有用？</h2>
                  <div className={readingStyles.savePromptOptions}>
                    <div className={readingStyles.savePromptOption}>
                      <span className={readingStyles.savePromptIcon} aria-hidden="true"><Bookmark size={18} /></span>
                      <h3>存进我的收藏</h3>
                      <p>下次想复习或查细节，到个人中心的<Link href="/account?tab=favorites" prefetch={false}>「我的收藏」</Link>就能找回本文。</p>
                      {activeSeries && <p className={readingStyles.savePromptSeries}>所属系列 · {activeSeries.title}</p>}
                      <div className={readingStyles.savePromptActions} aria-busy={favoritePending}>
                        <button type="button" data-primary="true" aria-pressed={favoriteHrefs.has(selectedArticleHref)} disabled={favoritePending}
                          onClick={() => void toggleFavorite(selectedArticle, `#${articleSaveId}`)}>
                          {favoriteHrefs.has(selectedArticleHref) ? <BookmarkCheck size={16} aria-hidden="true" /> : <Bookmark size={16} aria-hidden="true" />}
                          {favoriteHrefs.has(selectedArticleHref) ? "已收藏本文" : "收藏本文"}
                        </button>
                        {activeSeries && seriesFavoriteHref && (
                          <button type="button" aria-pressed={seriesFavorited} disabled={favoritePending} onClick={() => void toggleSavedContent(
                            seriesFavoriteHref, activeSeries.title, activeSeries.description, { seriesId: activeSeries.id, kind: "series" }, `#${articleSaveId}`,
                          )}>
                            {seriesFavorited ? <BookmarkCheck size={16} aria-hidden="true" /> : <Layers3 size={16} aria-hidden="true" />}
                            {seriesFavorited ? "已收藏系列" : "收藏系列"}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className={readingStyles.savePromptOption} data-recommendation="true">
                      <span className={readingStyles.savePromptIcon} aria-hidden="true"><Compass size={18} /></span>
                      <h3>按兴趣接着学</h3>
                      <p>我们会参考你近期读完的文章和收藏内容，推荐相关教程。你也可以自己选想学的主题。</p>
                      <div className={readingStyles.savePromptActions}>
                        <Link href={accountRecommendationsHref} prefetch={false}>查看学习推荐<ArrowRight size={15} aria-hidden="true" /></Link>
                      </div>
                    </div>
                  </div>
                </section>
              )}
              <div data-reading-chrome><ArticleVipFooter /></div>
            </article>
          ) : seriesContext && !isSearching ? <SeriesOverview {...seriesContext} articles={allArticles} /> : (
            <SearchableArticleLibrary
              articles={allArticles}
              view={libraryView}
              categoryId={activeCategoryId}
              taxonomyId={activeTaxonomyId}
              subcategoryId={activeSubcategoryId}
              searchQuery={searchQuery}
              filterTopic={filterTopic}
              sortOrder={sortOrder}
              onFiltersChange={onFiltersChange}
              onSearchChange={setSearchQuery}
            />
          )}
        </section>

        {/* ══ RIGHT TOC ══════════════════════════════════ */}
        {selectedArticle && !isSearching && <aside data-reading-rail className="w-72 shrink-0 overflow-y-auto border-l border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900 hidden lg:block scrollbar-hide">
          <div className={readingStyles.railContents}>
            <div className={cn("px-5 pt-6 pb-4", readingStyles.railHeading)}>
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">阅读导航</p>
              <p className="mt-1 text-sm font-black text-slate-900 dark:text-slate-100">
                <span className={readingStyles.railIcon} data-sample-tone="blue" aria-hidden="true"><ListTree size={16} /></span>
                本页目录
                {navigationToc.length > 0 && !effectiveLockedContent && <small className={readingStyles.railCount}>
                  {navigationToc.filter(item => item.level <= 2).length || navigationToc.length} 节
                </small>}
              </p>
            </div>
            <nav aria-label="本页目录" className={cn("pb-5", readingStyles.toc)}>
              {navigationToc.length > 0 ? (
                <div className="relative">
                  <div className="absolute left-5 top-0 bottom-0 w-px bg-slate-100 dark:bg-slate-800" />
                  {visibleNavigationToc.map(item => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      data-level={item.level}
                      data-active-chapter={activeChapterId === item.id ? "true" : undefined}
                      aria-current={activeId === item.id ? "location" : undefined}
                      onClick={e => { e.preventDefault(); document.getElementById(item.id)?.scrollIntoView({ behavior: "smooth" }); }}
                      className={cn(
                        "relative flex items-start pl-8 pr-4 py-1.5 text-sm leading-snug transition-all duration-150",
                        item.level >= 3 && "pl-12",
                        activeId === item.id || activeChapterId === item.id
                          ? "text-amber-600 dark:text-amber-400 font-semibold"
                          : "text-slate-900 dark:text-slate-100 hover:text-amber-600 dark:hover:text-amber-400"
                      )}
                    >
                      {activeId === item.id && (
                        <span className="absolute left-[17px] top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-amber-400 ring-2 ring-white dark:ring-slate-900" />
                      )}
                      {item.text}
                    </a>
                  ))}
                </div>
              ) : (
                <p className="px-5 py-3 text-xs text-slate-500 dark:text-slate-400 italic leading-relaxed">
                  {selectedArticle ? "暂无目录" : "选择文章后显示目录"}
                </p>
              )}
            </nav>
          </div>
          {readingNextStep && (
            <ArticleReadingSidebar step={readingNextStep} links={[
              ...learningLinks.flatMap(link => link.kind === "story" || link.kind === "day"
                ? [{ href: link.href, title: (link.kind === "story" ? "手记 · " : link.meta + " · ") + link.title }] : []),
              ...topicLinks,
            ]} mapHref={mapSeriesLink} />
          )}
        </aside>}

      </div>
    </div>
  );
}
