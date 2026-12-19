"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import {
  BotMessageSquare,
  Calculator,
  TrendingUp,
  Coins,
  BarChart3,
  PieChart,
  Percent,
  Zap,
  Search as SearchIcon,
  FileText,
  Home,
  BookOpen,
  MessagesSquare,
  NotebookPen,
  CalendarDays,
  Gift,
  CreditCard,
  Building2,
  Landmark,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { usePathname } from "next/navigation";
import Image from "next/image";
import { virtualCardProducts } from "@/app/card/data";
import { perkSections } from "@/app/perk/data";
import { tools, type Tool } from "@/lib/data";
import type { ArticleListItem } from "@/lib/articles";
import { categories } from "@/lib/articles-data";
import { getArticleRoute } from "@/lib/article-routes";
import { wiseDestinations } from "@/lib/wise-sites";
import { getTicksHref } from "@/lib/home-journeys";
import { articleCategoryIcons } from "@/lib/article-icons";
import { platforms, getPlatformHref, getPlatformCategory, getPlatformSearchText } from "@/lib/platforms";
import { getSearchResults, type SearchEntry, type SearchGroup } from "@/lib/site-search";
import { useLearningLinks } from "@/components/use-learning-links";
import { getWealthSearchLinks } from "@/lib/wealth-methods";
import { quickAnswerItems, starterPaths } from "@/lib/get-started";
import { getSafeExternalUrl } from "@/lib/security/external-links";
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { useContentAccessGate } from "@/components/content-access-gate";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { isWiseInvestHref, toWiseInvestRelativeHref } from "@/lib/content-access";
import styles from "./search-command.module.css";

// Icon mapping
const iconMap: Record<string, LucideIcon> = {
  Calculator,
  TrendingUp,
  Coins,
  BarChart3,
  PieChart,
  Percent,
  Zap,
  Search: SearchIcon,
};
const categoryNames = new Map(categories.map(category => [category.id, category.name]));
const groupTones: Record<SearchGroup, string> = {
  "常用入口": "blue",
  "问答中心": "blue",
  "市场动态": "green",
  "产品专题": "blue",
  "财富中心": "orange",
  "新手问题": "green",
  "文章教程": "blue",
  "福利产品": "orange",
  "虚拟 U 卡": "green",
  "工具": "green",
};
const shortcutTones: Record<string, string> = {
  "quick-vcard": "green",
  "quick-bank": "green",
  "quick-crypto": "orange",
  "quick-get": "orange",
};
const shortcutDescriptions: Record<string, string> = {
  "quick-home": "文章、行情与每周观察",
  "quick-start": "按问题选择学习路径",
  "quick-get": "开户、注册与领取福利",
  "quick-platforms": "券商、交易所与银行目录",
  "quick-vcard": "查卡片费用与适用场景",
  "quick-crypto": "交易所教程与返佣",
};

interface SearchCommandProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToolSelect?: (tool: Tool) => void;
}

type SearchItem = SearchEntry & {
  href: string;
  icon: LucideIcon;
  imageSrc?: string;
  categoryLabel?: string;
};

const toolRoutes: Record<string, string> = {
  "dca-zone": "/DCA",
  "compound-calc": "/tools/compound-calculator",
  "first-million": "/tools/first-million",
  "values-corrector": "/tools/values-corrector",
  "fear-greed": "/tools/fear-greed",
  "impermanent-loss": "/tools/impermanent-loss",
  "apy-calculator": "/tools/apy-calculator",
  "average-down": "/tools/average-down",
  "contract-calculator": "/tools/contract-calculator",
  "position-calculator": "/tools/position-calculator",
  "price-tester": "/tools/price-tester",
};

// Only include these destinations for a query, keeping the initial shortcuts stable.
const serviceResults: SearchItem[] = ([
  ["witness", Landmark, "Wise Witness 见证开户 内地见证 不去香港 网点查询"],
  ["anthology", BookOpen, "大师文集 智慧库 股东信 巴菲特 芒格 李录 段永平 演讲 访谈"],
  ["ipo", CalendarDays, "Wise IPO 新股申购 新股上市 港股打新 美股 IPO A股申购"],
  ["holdings", PieChart, "Wise Hold 13F 机构持仓 名人持仓 持仓变化 共同持仓"],
  ["industry", Building2, "Wise Chain 产业链 AI芯片 存储 核电 机器人 航天"],
  ["crypto", Coins, "Wise Crypto 加密行情 比特币行情 加密货币市场"],
  ["subscription", FileText, "集合打新 打新服务 集合申购"],
] as const).map(([key, icon, searchText]) => {
  const site = wiseDestinations[key];
  return {
    id: "service-" + key, label: site.name, href: site.url, description: site.desc,
    group: "常用入口", icon, imageSrc: site.icon, priority: 96, searchText,
    categoryLabel: site.url.startsWith("/") ? "主站" : "WiseTicks",
  };
});

const quickItems: SearchItem[] = [
  {
    id: "quick-questions", label: "问答中心", href: "/questions",
    description: "按主题或关键词查找投资问题和操作教程",
    group: "常用入口", icon: BookOpen, searchText: "问答中心 问题合集 知识库 关键词索引 questions FAQ", priority: 94,
  },
  {
    id: "quick-platforms", label: "产品平台", href: "/platforms",
    description: "按券商、交易所、银行、虚拟 U 卡和中转账户查找专题教程",
    group: "常用入口", icon: Building2, searchText: "产品 平台 专题 目录 platforms", priority: 95,
  },
  {
    id: "quick-home",
    label: "首页",
    href: "/",
    description: "回到 Wise Invest 总入口",
    group: "常用入口",
    icon: Home,
    searchText: "首页 Wise Invest home",
    priority: 100,
  },
  {
    id: "quick-start",
    label: "投资路线图",
    href: "/start",
    description: "不知道先看什么，按问题选择交易所、U 卡、券商、银行和定投路径",
    group: "常用入口",
    icon: BookOpen,
    searchText: "新手 入门 start 开始 学习路线 不知道先看什么 教程",
    priority: 98,
  },
  {
    id: "quick-get",
    label: "产品福利入口",
    href: "/get",
    description: "注册、领取、开卡、开户、定投和工具入口",
    group: "常用入口",
    icon: Gift,
    searchText: "get 行动 领取 注册 链接 邀请码 福利 开卡 开户",
    priority: 97,
  },
  {
    id: "quick-vcard",
    label: "虚拟 U 卡资料库",
    href: "/card",
    description: "对比 MPCard、Bitget Wallet、SafePal、BenPay 等卡片",
    group: "常用入口",
    icon: CreditCard,
    searchText: "虚拟 U 卡 MPCard Apple Pay 支付宝 微信 AI 订阅",
    priority: 95,
  },
  {
    id: "quick-crypto",
    label: "交易所注册入金",
    href: "/perk/crypto",
    description: "Binance、OKX、Bybit、Bitget 注册入口和返佣福利",
    group: "常用入口",
    icon: Gift,
    searchText: "币安 Binance OKX 欧易 Bybit Bitget 注册 入金 KYC C2C 邀请码",
    priority: 94,
  },
  {
    id: "quick-broker",
    label: "港美股券商开户",
    href: "/perk/broker",
    description: "盈透、嘉信、长桥、复星等券商入口",
    group: "常用入口",
    icon: Building2,
    searchText: "盈透 IBKR 嘉信 Schwab 港美股 券商 开户 入金",
    priority: 92,
  },
  {
    id: "quick-bank",
    label: "境外银行开户",
    href: "/perk/bank",
    description: "Wise、香港银行、新加坡银行和见证开户",
    group: "常用入口",
    icon: Landmark,
    searchText: "境外银行 Wise 香港银行 新加坡银行 见证开户 美元 港币",
    priority: 91,
  },
  {
    id: "quick-dca",
    label: "BTC / ETH 定投实盘",
    href: "/practice/dca-investment",
    description: "查看 Wise 定投成本、收益曲线和明细",
    group: "常用入口",
    icon: TrendingUp,
    searchText: "BTC ETH 定投 实盘 收益 曲线 明细 DCA",
    priority: 90,
  },
  {
    id: "quick-nasdaq-book",
    label: "纳指 / 标普投资蓝皮书",
    href: "/book/nasdaq",
    description: "在线阅读 WiseInvest 纳斯达克 100、标普 500、ETF 和长期定投系统指南",
    group: "常用入口",
    icon: BookOpen,
    searchText: "纳指 标普 纳斯达克 Nasdaq S&P 500 QQQ ETF 指数基金 定投 蓝皮书 电子书 PDF",
    priority: 89,
  },
  {
    id: "quick-daily", label: "市场手记", href: "/daily",
    description: "按公司、指标、日期查找市场短文",
    group: "常用入口", icon: NotebookPen, searchText: "Daily 日报 市场手记 市场短文", priority: 60,
  },
  {
    id: "quick-calendar", label: "市场关注日历", href: "/market-calendar",
    description: "按北京时间查询宏观数据和美股财报日程",
    group: "常用入口", icon: CalendarDays, searchText: "投资日历 经济日历 财报日历", priority: 60,
  },
  {
    id: "quick-mcp", label: "AI 助手", href: "/mcp",
    description: "直接提问查资料，或通过 Wise Invest MCP 接入自己的 AI",
    group: "常用入口", icon: BotMessageSquare, searchText: "AI助手 智能助手 MCP 接入 在线试问", priority: 93,
  },
];

const ticksBase = getTicksHref("/");

function isExternalUrl(href: string) {
  // Main and Ticks share a development hostname, with different ports and distinct /ipo pages.
  if (href.startsWith(ticksBase)) return true;
  return (href.startsWith("http://") || href.startsWith("https://")) && !isWiseInvestHref(href);
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderHighlightedText(text: string, terms: string[], className: string) {
  const activeTerms = Array.from(new Set(terms.filter((term) => term.length >= 2)))
    .sort((a, b) => b.length - a.length)
    .slice(0, 8);

  if (activeTerms.length === 0) {
    return <span className={className}>{text}</span>;
  }

  const pattern = new RegExp(`(${activeTerms.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(pattern);

  return (
    <span className={className}>
      {parts.map((part, index) => {
        const isMatch = activeTerms.some((term) => part.toLowerCase() === term.toLowerCase());
        return isMatch ? (
          <mark
            key={`${part}-${index}`}
            className={styles.match}
          >
            {part}
          </mark>
        ) : (
          <span key={`${part}-${index}`}>{part}</span>
        );
      })}
    </span>
  );
}

export function SearchCommand({
  open,
  onOpenChange,
  onToolSelect,
}: SearchCommandProps) {
  const pathname = usePathname();
  const lastPathnameRef = useRef(pathname);
  const opener = useRef<HTMLElement | null>(null);
  const [search, setSearch] = useState("");
  const [selection, setSelection] = useState("");
  const { links: learningLinks, pending } = useLearningLinks(open ? search : "");
  const [expandedGroups, setExpandedGroups] = useState<SearchGroup[]>([]);
  const [articles, setArticles] = useState<ArticleListItem[] | null>(null);
  const [articleLoadFailed, setArticleLoadFailed] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const { guardHref, dialog: contentGateDialog } = useContentAccessGate();

  useEffect(() => {
    if (!open) setSelection("");
  }, [open]);

  useEffect(() => {
    if (lastPathnameRef.current === pathname) return;
    lastPathnameRef.current = pathname;
    if (!open) return;
    onOpenChange(false);
    setSearch("");
  }, [onOpenChange, open, pathname]);

  useEffect(() => {
    if (!open || articles !== null) return;
    const controller = new AbortController();
    setArticleLoadFailed(false);
    fetch("/api/articles-fs", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Article list unavailable");
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("Invalid article list");
        if (!controller.signal.aborted) setArticles(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setArticleLoadFailed(true);
      });
    return () => controller.abort();
  }, [articles, open, loadAttempt]);

  const searchItems = useMemo<SearchItem[]>(() => {
    const platformItems: SearchItem[] = platforms.map(platform => ({
      id: `platform-${platform.slug}`, label: platform.name, platformSlug: platform.slug,
      href: getPlatformHref(platform.slug), description: platform.description,
      group: "产品专题", icon: Building2, imageSrc: platform.icon, categoryLabel: getPlatformCategory(platform.categoryId).name,
      searchText: getPlatformSearchText(platform),
      priority: 92,
    }));
    const starterItems = starterPaths.map((path) => ({
      id: `starter-${path.id}`,
      label: path.title,
      href: path.href,
      description: path.question,
      group: "新手问题" as const,
      icon: path.icon,
      searchText: `${path.title} ${path.question} ${path.description} ${path.keywords.join(" ")} ${path.steps.join(" ")}`,
      priority: 88,
    }));

    const answerItems = quickAnswerItems.map((item) => ({
      id: `answer-${item.question}`,
      label: item.question,
      href: item.href,
      description: item.answer,
      group: "新手问题" as const,
      icon: item.icon,
      searchText: `${item.question} ${item.answer}`,
      priority: 86,
    }));

    const articleItems = (articles ?? []).map((article) => ({
      id: `article-${article.id}`,
      articleId: article.id,
      label: article.title,
      href: getArticleRoute(article),
      description: article.summary || "查看完整教程",
      group: "文章教程" as const,
      icon: FileText,
      imageSrc: articleCategoryIcons[article.categoryId as keyof typeof articleCategoryIcons],
      searchText: `${article.categoryId} ${categoryNames.get(article.categoryId) ?? ""}`,
      priority: 70,
    }));

    const cardItems = virtualCardProducts.map((card) => ({
      id: `card-${card.id}`,
      label: card.name,
      href: card.tutorialLink ?? card.registerLink ?? "/card",
      description: `${card.status} · ${card.ai.label} · ${card.bestFor.join(" / ")}`,
      group: "虚拟 U 卡" as const,
      icon: CreditCard,
      searchText: `${card.name} ${card.issuer} ${card.inviteCode ?? ""} ${card.ai.detail} ${card.payment.detail} ${card.bestFor.join(" ")}`,
      priority: 80,
    }));

    const perkItems = perkSections.flatMap((section) =>
      section.subcategories.flatMap((subcategory) =>
        (subcategory.products ?? []).map((product) => ({
          id: `perk-${section.slug}-${product.id}`,
          label: product.title,
          href: product.tutorialLink ?? product.registerLink ?? `/perk/${section.slug}`,
          description: `${section.title} · ${product.benefit}`,
          group: "福利产品" as const,
          icon: Gift,
          searchText: `${section.title} ${subcategory.title} ${product.title} ${product.description} ${product.benefit} ${product.code ?? ""}`,
          priority: 78,
        }))
      )
    );

    const toolItems = tools.map((tool) => ({
      id: `tool-${tool.id}`,
      label: tool.name,
      href: toolRoutes[tool.id] ?? "/tools",
      description: tool.description,
      group: "工具" as const,
      icon: iconMap[tool.icon] ?? Calculator,
      searchText: `${tool.name} ${tool.description} ${tool.category}`,
      priority: 72,
    }));

    return [...quickItems, ...starterItems, ...answerItems, ...platformItems, ...cardItems, ...perkItems, ...toolItems, ...articleItems];
  }, [articles]);

  const { items: filteredItems, highlightTerms, groups: resultGroups, articleCount, intent } = useMemo(
    () => {
      const wealthItems: SearchItem[] = getWealthSearchLinks(search).map(item => ({
        ...item, icon: item.id === "wealth-mindset" ? BookOpen : Coins,
      }));
      const related: SearchItem[] = learningLinks.filter(link => link.kind !== "guide").map(link => ({
        id: "learning-" + link.href, href: link.href, label: link.title,
        group: link.kind === "question" ? "问答中心" : "市场动态",
        icon: link.kind === "question" ? MessagesSquare : link.kind === "day" ? CalendarDays : NotebookPen,
        description: link.meta ?? (link.kind === "question" ? "查看相关问答" : "查看当日日程"),
        searchText: "", priority: 85,
      }));
      const linkedIds = learningLinks.map(link => link.articleId ?? "learning-" + link.href);
      const first = learningLinks[0];
      const preferredGroup = first?.kind === "story" ? "市场动态"
        : first?.href.startsWith("/questions/") ? "问答中心" : undefined;
      return getSearchResults([...searchItems, ...(search.trim() ? serviceResults : []), ...wealthItems, ...related], search, {
        expandedGroups, linkedIds, preferredGroup,
      });
    }, [searchItems, search, expandedGroups, learningLinks],
  );

  const query = search.trim();
  const allArticlesHref = `/articles?q=${encodeURIComponent(query)}`;
  const checkGuide = intent?.checks && filteredItems.find(item => item.articleId === intent.articleId);

  const handleToolSelect = (tool: Tool) => {
    if (tool.status === "Available" && onToolSelect) {
      onToolSelect(tool);
      onOpenChange(false);
      setSearch("");
    }
  };

  const handleItemSelect = async (item: SearchItem, navigate = true) => {
    if (item.group === "工具" && item.href === "/tools" && onToolSelect) {
      const tool = tools.find((candidate) => `tool-${candidate.id}` === item.id);
      if (tool) {
        handleToolSelect(tool);
        return;
      }
    }

    if (navigate) {
      if (isExternalUrl(item.href)) {
        window.open(getSafeExternalUrl(item.href), "_blank", "noopener,noreferrer");
      } else {
        const chapter = item.articleId && item.articleId === intent?.articleId ? intent.chapter : "";
        const targetHref = toWiseInvestRelativeHref(item.href + (chapter || ""));
        const allowed = await guardHref(targetHref);
        if (!allowed) {
          onOpenChange(false);
          setSearch("");
          return;
        }
        window.location.assign(targetHref);
      }
    }
    onOpenChange(false);
    setSearch("");
  };

  return (
    <>
      {contentGateDialog}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className={styles.dialog}
          overlayClassName={styles.overlay}
          closeLabel="关闭搜索"
          data-wise-search=""
          onOpenAutoFocus={() => {
            opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          }}
          onCloseAutoFocus={(event) => {
            if (opener.current?.isConnected && opener.current !== document.body) {
              event.preventDefault();
              opener.current.focus({ preventScroll: true });
            }
          }}
        >
          <Command label="全站搜索" shouldFilter={false} className={styles.palette}
            value={selection || filteredItems[0]?.id || ""}
            onValueChange={value => setSelection(value === filteredItems[0]?.id ? "" : value)}>
            <header className={styles.header}>
              <DialogTitle className={styles.title}>全站搜索</DialogTitle>
              <DialogDescription className="sr-only">搜索文章、问答、市场手记、产品、福利或投资工具。</DialogDescription>
              <div className={styles.field}>
                <CommandInput
                  className={styles.input}
                  placeholder="搜索文章、问答、手记或产品"
                  value={search}
                  onValueChange={value => { setSearch(value); setSelection(""); setExpandedGroups([]); }}
                />
              </div>
            </header>

            <CommandList className={styles.list}>
              {articles === null && query && (
                <div role="status" className={styles.status}>
                  {articleLoadFailed ? (
                    <>文章列表加载失败。 <button type="button" onClick={() => setLoadAttempt(n => n + 1)}>重新加载</button></>
                  ) : "正在加载文章…"}
                </div>
              )}
              {articles !== null && !filteredItems.length && pending && <div role="status" className={styles.status}>正在查找相关内容…</div>}
              {articles !== null && !pending && filteredItems.length === 0 && (
                <div className={styles.empty}>
                  <SearchIcon size={22} aria-hidden="true" />
                  <p>没有找到相关内容</p>
                  <span>可以换个关键词，或从常用入口继续查找。</span>
                  <div className={styles.alternatives}>
                    {quickItems.slice(1, 4).map((item) => (
                      <button key={item.id} type="button" onClick={() => void handleItemSelect(item)}>
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {intent?.notice && (
                <div className={styles.status}>
                  <div role="status">{intent.notice}</div>
                  {checkGuide && (
                    <div className="flex flex-wrap gap-x-4">
                      {intent.checks?.map(step => (
                        <button key={step.chapter} type="button" className="min-h-9 underline-offset-4"
                          onKeyDown={event => { if (event.key === "Enter") event.stopPropagation(); }}
                          onClick={() => void handleItemSelect({ ...checkGuide, href: checkGuide.href + step.chapter })}>
                          {step.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {resultGroups.map(({ group, items, totalCount, direct }) => {
                const quickGroup = !query && group === "常用入口";
                const starterGroup = !query && group === "新手问题";
                return (
                  <CommandGroup
                    key={direct ? "direct" : group}
                    heading={direct ? (intent?.notice ? "通用核对步骤" : "对应教程") : group}
                    className={quickGroup ? styles.quickGroup : starterGroup ? styles.starterGroup : styles.group}
                  >
                    {items.map((item) => {
                      const Icon = item.icon;
                      const external = isExternalUrl(item.href);
                      return (
                        <CommandItem
                          key={item.id}
                          value={item.id}
                          data-search-result={item.id}
                          className={styles.result}
                          onSelect={() => void handleItemSelect(item)}
                          data-list-lift="row"
                        >
                          <span className={styles.resultIcon} data-sample-tone={shortcutTones[item.id] ?? groupTones[group]} aria-hidden="true">
                            {item.imageSrc
                              ? <Image src={item.imageSrc} alt="" width={30} height={30} className={styles.resultImage} />
                              : <Icon size={17} strokeWidth={1.8} />}
                          </span>
                          <span className={styles.resultCopy}>
                            <span className={styles.resultHeading}>
                              {renderHighlightedText(item.label, highlightTerms, styles.resultTitle)}
                              {item.categoryLabel && <span className={styles.category}>{item.categoryLabel}</span>}
                            </span>
                            {!starterGroup && renderHighlightedText(
                              quickGroup ? (shortcutDescriptions[item.id] ?? item.description) : item.description,
                              highlightTerms,
                              styles.resultDescription,
                            )}
                          </span>
                          {external
                            ? <ArrowUpRight className={styles.resultArrow} size={15} aria-hidden="true" />
                            : <ChevronRight className={styles.resultArrow} size={15} aria-hidden="true" />}
                        </CommandItem>
                      );
                    })}
                    {totalCount > items.length && group !== "文章教程" && query && (
                      <CommandItem
                        value={`expand-${group}`}
                        className={styles.expand}
                        onSelect={() => { setSelection(""); setExpandedGroups(current => [...current, group]); }}
                      >
                        展开其余 {totalCount - items.length} 条{group}
                      </CommandItem>
                    )}
                  </CommandGroup>
                );
              })}
            </CommandList>

            {query && articleCount > 0 && (
              <a href={allArticlesHref} className={styles.seeAll} data-search-see-all="">
                <span>查看全部 {articleCount} 篇相关文章</span><ArrowRight size={15} aria-hidden="true" />
              </a>
            )}

            <footer className={styles.keys}>
              <span><kbd>↑</kbd> <kbd>↓</kbd> 选择</span>
              <span><kbd>↵</kbd> 打开</span>
              <span><kbd>Esc</kbd> 关闭</span>
            </footer>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}
