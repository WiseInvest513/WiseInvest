import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Gift,
  BookOpen,
  Calculator,
  CreditCard,
  Landmark,
  MessageCircle,
  MousePointerClick,
  Route,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { CommunityDialogLauncher } from "./community-dialog-launcher";
import styles from "./get.module.css";
import { siteConfig } from "@/lib/config";
import { starterPaths, starterSeoKeywords } from "@/lib/get-started";

export const metadata: Metadata = {
  title: "Wise Invest 行动入口：注册、领取福利、开卡、开户、定投和工具",
  description: "Wise Invest 行动入口页，集中放置交易所注册、虚拟 U 卡申请、港美股券商开户、境外银行、定投实盘、投资工具和社群反馈入口。",
  keywords: ["Wise Invest 行动入口", "Wise Invest 福利", "币安邀请码", "虚拟 U 卡申请", "港美股开户", "境外银行", "BTC 定投", ...starterSeoKeywords],
  alternates: {
    canonical: siteConfig.url("/get"),
  },
  openGraph: {
    title: "Wise Invest 行动入口",
    description: "注册、领取、开卡、开户、定投和工具都从这里进入。",
    url: siteConfig.url("/get"),
    siteName: siteConfig.name,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Wise Invest 行动入口",
    description: "注册、领取、开卡、开户、定投和工具都从这里进入。",
  },
};

const actionGroups = [
  {
    title: "注册和领取",
    description: "适合已经决定要注册交易所、开卡、开户或领取福利的人。",
    items: [
      { label: "交易所返佣福利", href: "/perk/crypto", note: "Binance、OKX、Bybit、Bitget、Gate" },
      { label: "虚拟 U 卡资料库", href: "/card", note: "MPCard、Bitget Wallet、SafePal、BenPay" },
      { label: "港美股券商开户", href: "/perk/broker", note: "盈透、嘉信、复星、长桥等" },
      { label: "境外银行入口", href: "/perk/bank", note: "Wise、香港银行、新加坡银行、见证开户" },
    ],
  },
  {
    title: "学习和实操",
    description: "适合还没有完全确定路径，想先看教程和真实记录的人。",
    items: [
      { label: "新手入门路径", href: "/start", note: "不知道先看什么，从这里开始" },
      { label: "虚拟 U 卡教程", href: "/articles/vcard", note: "开卡、KYC、充值、绑定支付" },
      { label: "交易所注册教程", href: "/articles/crypto", note: "注册、KYC、C2C 入金、买币" },
      { label: "BTC / ETH 定投实盘", href: "/practice/dca-investment", note: "收益曲线和定投明细" },
    ],
  },
  {
    title: "计算和检查",
    description: "适合准备投入资金前，先把金额、仓位、成本和风险算清楚的人。",
    items: [
      { label: "复利计算器", href: "/tools/compound-calculator", note: "测算长期定投和年化收益" },
      { label: "仓位管理", href: "/tools/position-calculator", note: "计算单笔风险和仓位大小" },
      { label: "补仓计算器", href: "/tools/average-down", note: "计算补仓后成本和回本涨幅" },
      { label: "合约计算器", href: "/tools/contract-calculator", note: "计算保证金、盈亏和强平价格" },
    ],
  },
];

const howToJsonLd = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  name: "如何使用 Wise Invest 找到教程、福利和工具",
  description: "按目标选择入口，先阅读教程，再进入对应注册链接或工具页面。",
  step: starterPaths.map((path, index) => ({
    "@type": "HowToStep",
    position: index + 1,
    name: path.title,
    text: path.description,
    url: siteConfig.url(path.href),
  })),
};

const actionSteps = [
  {
    step: "01",
    tone: "blue",
    icon: Route,
    title: "选入口",
    desc: "交易所、U 卡、券商、银行、定投和工具先分流。",
    href: "/start",
  },
  {
    step: "02",
    tone: "red",
    icon: BookOpen,
    title: "看教程",
    desc: "进入对应文章，确认注册、KYC、入金、开卡或开户条件。",
    href: "/articles",
  },
  {
    step: "03",
    tone: "orange",
    icon: MousePointerClick,
    title: "去完成",
    desc: "使用站内整理过的链接、邀请码和操作说明。",
    href: "/perk",
  },
  {
    step: "04",
    tone: "green",
    icon: Calculator,
    title: "回头检查",
    desc: "用工具算成本、仓位、收益率，必要时进群反馈。",
    href: "/tools",
  },
];

const heroActions = [
  { label: "交易所福利", href: "/perk/crypto", desc: "买币、USDT、C2C、返佣", icon: ShieldCheck, tone: "red" },
  { label: "虚拟 U 卡", href: "/card", desc: "AI 订阅、Apple Pay、消费", icon: CreditCard, tone: "orange" },
  { label: "港美股开户", href: "/perk/broker", desc: "美股、ETF、港股", icon: Landmark, tone: "blue" },
];

export default function GetPage() {
  return (
    <main className={styles.page}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }}
      />

      <section className={styles.hero}>
        <div>
          <div className={styles.eyebrow}>
            <span className={styles.tile}><Gift aria-hidden /></span>
            Wise Invest 行动入口
          </div>
          <h1>先确认路径，再领取链接和邀请码</h1>
          <p>从选入口、看教程到完成注册，按自己的进度找到对应的产品和工具。</p>
          <div className={styles.actions}>
            <Link href="/start" className={`${styles.button} ${styles.primary}`}>
              先看路线图 <Route aria-hidden />
            </Link>
            <Link href="/perk" className={styles.button}>
              直接看福利 <ArrowRight aria-hidden />
            </Link>
          </div>
        </div>

        <div className={styles.quick}>
          <h2><MousePointerClick aria-hidden /> 快速入口</h2>
          {heroActions.map(({ href, label, desc, icon: Icon, tone }) => (
            <Link key={href} href={href} className={styles.quickRow} data-sample-tone={tone}>
              <span className={styles.tile}><Icon aria-hidden /></span>
              <span><strong>{label}</strong><small>{desc}</small></span>
              <ArrowRight aria-hidden />
            </Link>
          ))}
        </div>
      </section>

      <section className={styles.steps} aria-label="操作流程">
        {actionSteps.map(({ step, title, desc, href, tone, icon: Icon }) => (
          <Link key={step} href={href} className={styles.step} data-sample-tone={tone}>
            <div className={styles.stepTop}>
              <span className={styles.tile}><Icon aria-hidden /></span>
              <span aria-hidden>{step}</span>
            </div>
            <h2>{title}</h2>
            <p>{desc}</p>
          </Link>
        ))}
      </section>

      <div className={styles.directory}>
        <section className={styles.panel} aria-labelledby="entry-goals">
          <h2 id="entry-goals" className={styles.panelTitle}>
            <span className={styles.tile}><Sparkles aria-hidden /></span>
            按目标找入口
          </h2>
          {starterPaths.map((path) => (
            <Link key={path.id} href={path.href} className={styles.row}>
              <span><strong>{path.title}</strong><small>{path.primaryAction}</small></span>
              <ArrowRight aria-hidden />
            </Link>
          ))}
        </section>

        <section className={styles.panel} aria-labelledby="entry-actions">
          <h2 id="entry-actions" className={styles.panelTitle}>
            <span className={styles.tile} data-sample-tone="green"><CheckCircle2 aria-hidden /></span>
            常用动作
          </h2>
          <div className={styles.groups}>
            {actionGroups.map((group) => (
              <div key={group.title} className={styles.group}>
                <h3>{group.title}</h3>
                <p>{group.description}</p>
                {group.items.map((item) => (
                  <Link key={item.href} href={item.href}>{item.label}</Link>
                ))}
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className={styles.help}>
        <div>
          <h2 className={styles.helpTitle}>
            <span className={styles.tile} data-sample-tone="orange"><MessageCircle aria-hidden /></span>
            找不到或者遇到问题
          </h2>
          <p>链接失效、邀请码没绑上、费率变化、开户卡住，可以进群反馈。</p>
        </div>
        <CommunityDialogLauncher>
          加入群聊反馈 <ExternalLink aria-hidden />
        </CommunityDialogLauncher>
      </section>
    </main>
  );
}
