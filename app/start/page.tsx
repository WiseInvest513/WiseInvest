import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Flag,
  Link2,
  Map,
  Milestone,
  Route,
  Search,
  Sparkles,
  Target,
} from "lucide-react";
import styles from "./start.module.css";
import { siteConfig } from "@/lib/config";
import { quickAnswerItems, starterPaths, starterSeoKeywords } from "@/lib/get-started";

export const metadata: Metadata = {
  title: "Wise Invest 新手入门：交易所、虚拟 U 卡、港美股、境外银行和定投路线",
  description: "Wise Invest 新手入门页，按问题引导用户找到交易所注册、虚拟 U 卡、港美股券商、境外银行、BTC/ETH 定投和投资工具入口。",
  keywords: ["Wise Invest 新手入门", "投资学习路线", "虚拟 U 卡教程", "币安注册", "港美股开户", "境外银行开户", "BTC 定投", ...starterSeoKeywords],
  alternates: {
    canonical: siteConfig.url("/start"),
  },
  openGraph: {
    title: "Wise Invest 新手入门",
    description: "不知道先看什么，从这页按问题进入。",
    url: siteConfig.url("/start"),
    siteName: siteConfig.name,
    type: "website",
    images: [{ url: siteConfig.defaultOgImage, alt: "Wise Invest 新手入门" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Wise Invest 新手入门",
    description: "按问题找到交易所、U 卡、券商、银行、定投和工具入口。",
    images: [siteConfig.defaultOgImage],
  },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: quickAnswerItems.map((item) => ({
    "@type": "Question",
    name: item.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.answer,
    },
  })),
};

const routeStages = [
  {
    step: "01",
    title: "先判断你要解决的问题",
    desc: "是买币、开卡、买美股、准备银行账户，还是开始长期定投。",
    icon: Compass,
  },
  {
    step: "02",
    title: "进入对应路线",
    desc: "每条路线只保留必要教程、福利入口和常用工具，减少来回找页面。",
    icon: Route,
  },
  {
    step: "03",
    title: "完成第一笔小额操作",
    desc: "注册、KYC、入金、开卡、开户都先小额测试，不直接上复杂玩法。",
    icon: CheckCircle2,
  },
  {
    step: "04",
    title: "用工具和记录长期跟踪",
    desc: "把成本、仓位、收益曲线和问题反馈沉淀下来，后续再优化路径。",
    icon: Target,
  },
];

const flowNodes = [
  {
    pathId: "crypto",
    step: "01",
    phase: "入口",
    label: "先有交易所",
    hint: "注册、KYC、入金、买币",
    x: 9,
    y: 18,
  },
  {
    pathId: "vcard",
    step: "02",
    phase: "支付",
    label: "再接 U 卡",
    hint: "AI 订阅、Apple Pay、日常支付",
    x: 24,
    y: 47,
  },
  {
    pathId: "bank",
    step: "03",
    phase: "账户",
    label: "准备银行",
    hint: "美元、港币、券商入金",
    x: 43,
    y: 28,
  },
  {
    pathId: "broker",
    step: "04",
    phase: "市场",
    label: "进入港美股",
    hint: "券商、ETF、美股、港股",
    x: 61,
    y: 57,
  },
  {
    pathId: "dca",
    step: "05",
    phase: "长期",
    label: "开始定投",
    hint: "BTC、ETH、QQQ 成本跟踪",
    x: 78,
    y: 34,
  },
  {
    pathId: "tools",
    step: "06",
    phase: "复盘",
    label: "用工具校准",
    hint: "仓位、补仓、复利、收益率",
    x: 88,
    y: 70,
  },
];

const flowTones = ["blue", "orange", "green", "red", "blue", "green"] as const;

const featuredPathIds = new Set(["crypto", "vcard"]);

export default function StartPage() {
  const featuredPaths = starterPaths.filter((path) => featuredPathIds.has(path.id));
  const secondaryPaths = starterPaths.filter((path) => !featuredPathIds.has(path.id));

  return (
    <main className={`${styles.page} py-4 md:py-6`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <section className={styles.hero}>
        <div className={styles.heroGrid}>
          <div>
            <div className={styles.heroLabel}>
              <span className={styles.iconTile}><Map className="h-4 w-4" aria-hidden /></span>
              Wise Invest 路线图
            </div>
            <h1 className={styles.heroTitle}>不要先逛菜单，先走一条清晰的投资入门路线</h1>
            <p className={styles.heroText}>
              Wise Invest 把交易所、虚拟 U 卡、港美股券商、境外银行和长期定投串成可执行路径。你只需要判断自己在哪一步，然后沿着路线进入教程、产品、邀请码和工具。
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <a href="#route" className={styles.action}>
                查看四步路线 <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
              <Link href="/roadmap" className={styles.secondary}>进入学习路线</Link>
            </div>
          </div>
          <aside className={styles.schedule} aria-label="入门顺序">
            <h2 className={styles.scheduleTitle}><Sparkles className="h-4 w-4" aria-hidden />入门顺序</h2>
            <ol>
              {["识别需求", "选择产品", "完成操作", "长期跟踪"].map((item, index) => {
                const Icon = routeStages[index].icon;
                return (
                  <li className={styles.scheduleRow} data-sample-tone={flowTones[index]} key={item}>
                    <span className={styles.iconTile}><Icon className="h-4 w-4" aria-hidden /></span>
                    {index + 1}. {item}
                  </li>
                );
              })}
            </ol>
            <p className={styles.scheduleNote}>适合第一次进入网站、不知道先看哪篇教程的人。</p>
          </aside>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
        <section id="route" className={`${styles.panel} scroll-mt-20 overflow-hidden border p-4 md:p-6`}>
          <div className="mb-6 flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-black text-blue-600 dark:text-blue-300">
                <Link2 className="h-4 w-4" />
                链路地图
              </div>
              <h2 className="mt-2 text-2xl font-black text-slate-950 dark:text-white md:text-3xl">一条路径，把产品、教程、福利和工具串起来</h2>
            </div>
            <Link href="/get" className="inline-flex items-center gap-2 text-sm font-black text-blue-700 hover:text-blue-600 dark:text-blue-300">
              已经知道要做什么，去行动入口
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="relative hidden min-h-[500px] rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-slate-950 lg:block">
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(148,163,184,0.16)_1px,transparent_1px),linear-gradient(0deg,rgba(148,163,184,0.14)_1px,transparent_1px)] bg-[size:36px_36px]" aria-hidden />
            <div className="absolute left-5 top-5 z-10 rounded-full border border-blue-200 bg-white px-3 py-1 text-xs font-black text-blue-700 shadow-sm dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300">
              从资金入口流向长期系统
            </div>
            <svg
              className="absolute inset-0 h-full w-full"
              viewBox="0 0 1000 500"
              preserveAspectRatio="none"
              aria-hidden
            >
              <path
                d="M72 122 C 178 42 275 248 393 162 C 508 78 555 92 632 236 C 700 364 801 132 878 300 C 910 370 936 386 970 358"
                fill="none"
                stroke="var(--sample-blue-tint)"
                strokeWidth="38"
                strokeLinecap="round"
              />
              <path
                d="M72 122 C 178 42 275 248 393 162 C 508 78 555 92 632 236 C 700 364 801 132 878 300 C 910 370 936 386 970 358"
                fill="none"
                stroke="var(--sample-blue-signal)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d="M72 122 C 178 42 275 248 393 162 C 508 78 555 92 632 236 C 700 364 801 132 878 300 C 910 370 936 386 970 358"
                fill="none"
                stroke="var(--sample-paper)"
                strokeDasharray="10 18"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>

            {flowNodes.map((node, index) => {
              const path = starterPaths.find((item) => item.id === node.pathId);
              if (!path) return null;
              const Icon = path.icon;

              return (
                <Link
                  key={node.pathId}
                  href={path.href}
                  className="group absolute z-20 w-36 -translate-x-1/2 -translate-y-1/2"
                  data-sample-tone={flowTones[index]}
                  style={{ left: `${node.x}%`, top: `${node.y}%` }}
                >
                  <div className={`${styles.iconTile} ${styles.mapTile}`}>
                    <div className="text-center">
                      <Icon className="h-7 w-7" aria-hidden />
                      <div className="mt-1 text-[11px] font-black">{node.step}</div>
                    </div>
                  </div>
                  <div className="mt-3 rounded-2xl border border-slate-200 bg-white/95 px-3 py-2 text-center shadow-[0_12px_28px_rgba(15,23,42,0.1)] backdrop-blur transition-colors group-hover:border-blue-300 group-hover:bg-blue-50 dark:border-slate-800 dark:bg-slate-900/95 dark:group-hover:border-blue-700 dark:group-hover:bg-blue-900/20">
                    <div className="text-[11px] font-black uppercase text-blue-600 dark:text-blue-300">{node.phase}</div>
                    <h3 className="mt-0.5 text-sm font-black text-slate-950 dark:text-white">{node.label}</h3>
                    <p className="mt-1 text-[11px] font-semibold leading-4 text-slate-500 dark:text-slate-400">{node.hint}</p>
                  </div>
                </Link>
              );
            })}

            <div className="absolute bottom-5 left-5 z-10 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-500 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              <Milestone className="h-4 w-4 text-blue-500" />
              每个圆点都可以直接进入对应页面
            </div>
          </div>

          <div className="relative rounded-[24px] border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950 lg:hidden">
            <div className="absolute bottom-8 left-9 top-8 w-px bg-gradient-to-b from-blue-300 via-slate-300 to-blue-300 dark:from-blue-500 dark:via-slate-700 dark:to-blue-500" aria-hidden />
            <div className="space-y-4">
              {flowNodes.map((node, index) => {
                const path = starterPaths.find((item) => item.id === node.pathId);
                if (!path) return null;
                const Icon = path.icon;

                return (
                  <Link key={node.pathId} href={path.href} className="group relative flex gap-4" data-sample-tone={flowTones[index]}>
                    <div className={`${styles.iconTile} ${styles.railTile}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-3 transition-colors group-hover:border-blue-300 group-hover:bg-blue-50 dark:border-slate-800 dark:bg-slate-900 dark:group-hover:border-blue-700 dark:group-hover:bg-blue-900/15">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[11px] font-black text-blue-600 dark:text-blue-300">{node.step} · {node.phase}</span>
                        <ArrowRight className="h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-500" />
                      </div>
                      <h3 className="mt-1 text-sm font-black text-slate-950 dark:text-white">{node.label}</h3>
                      <p className="mt-1 text-xs font-semibold leading-5 text-slate-500 dark:text-slate-400">{node.hint}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-4">
            {routeStages.map((stage) => {
              const Icon = stage.icon;
              return (
                <div key={stage.step} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                  <div className="flex items-center gap-2 text-xs font-black text-blue-600 dark:text-blue-300">
                    <Icon className="h-4 w-4" />
                    {stage.step}
                  </div>
                  <h3 className="mt-3 text-sm font-black text-slate-950 dark:text-white">{stage.title}</h3>
                  <p className="mt-2 text-xs font-semibold leading-5 text-slate-500 dark:text-slate-400">{stage.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <div className={`${styles.panel} border p-5`}>
            <div className="mb-5 flex items-center gap-2">
              <Flag className="h-4 w-4 text-blue-500" />
              <h2 className="text-xl font-black text-slate-950 dark:text-white">优先路线</h2>
            </div>
            <div className="grid gap-3">
              {featuredPaths.map((path, index) => {
                const Icon = path.icon;
                return (
                  <Link
                    key={path.id}
                    href={path.href}
                    className="group grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-blue-300 hover:bg-blue-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-blue-700 dark:hover:bg-blue-900/15 md:grid-cols-[4rem_1fr_auto]"
                  >
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-900/40 dark:text-blue-200">
                      <Icon className="h-7 w-7" />
                    </div>
                    <div>
                      <div className="text-xs font-black text-blue-600 dark:text-blue-300">主线 {String(index + 1).padStart(2, "0")}</div>
                      <h3 className="mt-1 text-lg font-black text-slate-950 dark:text-white">{path.title}</h3>
                      <p className="mt-1 text-sm font-semibold leading-6 text-slate-600 dark:text-slate-300">{path.question}</p>
                      <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">{path.description}</p>
                    </div>
                    <div className="flex items-end justify-end">
                      <ArrowRight className="h-5 w-5 text-slate-300 transition-transform group-hover:translate-x-1 group-hover:text-blue-500" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className={`${styles.panel} border p-5`}>
            <div className="mb-5 flex items-center gap-2">
              <BookOpen className="h-4 w-4 text-blue-500" />
              <h2 className="text-xl font-black text-slate-950 dark:text-white">分支路线</h2>
            </div>
            <div className="space-y-3">
              {secondaryPaths.map((path) => {
                const Icon = path.icon;
                return (
                  <Link
                    key={path.id}
                    href={path.href}
                    className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 transition-colors hover:border-blue-300 hover:bg-blue-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-blue-700 dark:hover:bg-blue-900/15"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-blue-300 dark:ring-slate-800">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="text-sm font-black text-slate-950 dark:text-white">{path.title}</h3>
                      <p className="mt-1 text-xs font-semibold leading-5 text-slate-500 dark:text-slate-400">{path.description}</p>
                    </div>
                    <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-500" />
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section className={`${styles.panel} mt-6 border p-5`}>
          <div className="mb-4 flex items-center gap-2">
            <Search className="h-4 w-4 text-blue-500" />
            <h2 className="text-xl font-black text-slate-950 dark:text-white">不知道怎么搜时，看这些问题</h2>
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            {quickAnswerItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.question}
                  href={item.href}
                  className="group flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-blue-300 hover:bg-blue-50 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-blue-700 dark:hover:bg-blue-900/15"
                >
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-blue-500" />
                  <div>
                    <h3 className="text-sm font-black text-slate-950 dark:text-white">{item.question}</h3>
                    <p className="mt-1 text-xs font-semibold leading-5 text-slate-500 dark:text-slate-400">{item.answer}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mt-6 rounded-[28px] border border-orange-200 bg-orange-50 p-5 dark:border-orange-800 dark:bg-orange-900/20">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="flex items-center gap-2 text-sm font-black text-orange-800 dark:text-orange-200">
                <CheckCircle2 className="h-4 w-4" />
                下一步不是阅读更多，而是完成一个动作
              </div>
              <p className="mt-2 text-sm font-semibold leading-6 text-slate-600 dark:text-slate-300">
                如果你已经知道自己要注册、领取、开卡、开户或使用工具，就进入行动入口，把路径落到具体页面。
              </p>
            </div>
            <Link
              href="/get"
              className={styles.action}
            >
              进入行动入口
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
