import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Flag,
  Route,
  Search,
  Target,
} from "lucide-react";
import { DirectoryIntro } from "@/components/directory-intro";
import { articleCategoryIcons } from "@/lib/article-icons";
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
    desc: "是买币、开卡、买美股、境外银行账户账户，还是开始长期定投。",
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
    label: "交易所注册",
    hint: "注册、KYC、入金、买币",
  },
  {
    pathId: "vcard",
    label: "虚拟 U 卡",
    hint: "AI 订阅、Apple Pay、日常支付",
  },
  {
    pathId: "bank",
    label: "境外银行账户",
    hint: "美元、港币、券商入金",
  },
  {
    pathId: "broker",
    label: "港美股开户",
    hint: "券商、ETF、美股、港股",
  },
  {
    pathId: "dca",
    label: "长期定投",
    hint: "BTC、ETH、QQQ 成本跟踪",
  },
  {
    pathId: "tools",
    label: "投资计算工具",
    hint: "仓位、补仓、复利、收益率",
  },
];

// Use the same coordinates for the links and the line behind them.
const points = flowNodes.map((_, i) => ({
  x: 90 + (820 * i) / (flowNodes.length - 1),
  y: i % 2 === 0 ? 120 : 380,
}));
const routeLine = points.map(({ x, y }, i) => {
  if (i === 0) return `M${x} ${y}`;
  const prev = points[i - 1];
  const mid = (prev.x + x) / 2;
  return `C${mid} ${prev.y} ${mid} ${y} ${x} ${y}`;
}).join(" ");

const flowTones = ["blue", "orange", "green", "red", "blue", "green"] as const;

const featuredPathIds = new Set(["crypto", "vcard"]);

export default function StartPage() {
  const featuredPaths = starterPaths.filter((path) => featuredPathIds.has(path.id));
  const secondaryPaths = starterPaths.filter((path) => !featuredPathIds.has(path.id));

  return (
    <div className={`${styles.page} py-4 md:py-6`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <DirectoryIntro
        title="投资新手入门"
        icon={articleCategoryIcons.strategy}
        meta={`${flowNodes.length} 个学习方向`}
        description="选一个你想解决的问题，直接看对应的教程、产品和工具。"
        actions={<>
          <Link href="/roadmap">查看路线中心 <ArrowRight size={16} aria-hidden /></Link>
          <a href="#steps">入门四步</a>
        </>}
      />
      <div className={styles.content}>
        <section id="route" className={`${styles.panel} scroll-mt-20 border p-4 md:p-6`}>
          <div className={styles.routeHeading}>
            <h2>从哪里开始？</h2>
            <Link href="/get">查看行动入口 <ArrowRight size={16} aria-hidden /></Link>
          </div>

          <div className={styles.map}>
            <svg
              className="absolute inset-0 h-full w-full"
              viewBox="0 0 1000 500"
              preserveAspectRatio="none"
              aria-hidden
            >
              <path
                d={routeLine}
                fill="none"
                stroke="var(--sample-blue-tint)"
                strokeWidth="38"
                strokeLinecap="round"
              />
              <path
                d={routeLine}
                fill="none"
                stroke="var(--sample-blue-signal)"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <path
                d={routeLine}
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
                  className={styles.node}
                  data-sample-tone={flowTones[index]}
                  style={{ left: `${points[index].x / 10}%`, top: `${points[index].y / 5}%` }}
                  data-list-lift="tile"
                >
                  <span className={styles.iconTile}><Icon size={23} aria-hidden /></span>
                  <div>
                    <h3>{node.label}</h3>
                    <p>{node.hint}</p>
                  </div>
                  <ArrowRight size={16} aria-hidden />
                </Link>
              );
            })}
          </div>

          <div id="steps" className="mt-5 grid scroll-mt-24 gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
                    data-list-lift="card"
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
                    data-list-lift="row"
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
                  data-list-lift="card"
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
    </div>
  );
}
