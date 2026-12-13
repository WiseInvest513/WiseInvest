"use client";

import Image from "next/image";
import Link from "next/link";
import { fundHref, fundMapPath, fundMenu, fundSelection } from "@/lib/fund-flow-menu";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Banknote,
  ChevronDown,
  CreditCard,
  Landmark,
  Loader2,
  LockKeyhole,
  Maximize,
  Minus,
  Network,
  Plus,
  Route,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ProtectedContentLink, useContentAccessGate } from "@/components/content-access-gate";
import { getLockedContentHint } from "@/lib/content-access";
import { getMapArticleSeries, getSeriesReadingState, type SeriesArticle } from "@/lib/article-series";
import { getRegistrationChannel, type ChannelId } from "@/lib/registration-channels";
import { RoadmapLearning } from "@/components/roadmap-learning";
import { VipDiscoveryCard } from "@/components/vip-discovery-card";
import styles from "./capital-flow-map.module.css";

type NodeKind =
  | "domestic-bank"
  | "transfer-card"
  | "hk-bank"
  | "us-bank"
  | "us-broker"
  | "hk-broker"
  | "a-broker"
  | "onchain-broker"
  | "exchange"
  | "u-card"
  | "payment"
  | "process";

type Point = {
  x: number;
  y: number;
};

type FlowNode = Point & {
  id: string;
  label: string;
  subtitle: string;
  kind: NodeKind;
  icon?: string;
  href?: string;
  showInOverview?: boolean;
};

type GroupTone = Exclude<NodeKind, "process">;

type FlowGroup = {
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  tone: GroupTone;
  variant?: "section" | "sub";
};

type StageLabel = Point & {
  label: string;
};

type GuidePath = {
  id: string;
  points: Point[];
};

type RouteCategoryId = "overview" | "onchain-investment" | "traditional-investment" | "capital-flow";

type RoutePreset = {
  id: string;
  label: string;
  description: string;
  category: RouteCategoryId;
  tone: keyof typeof routeTones;
  paths: string[][];
  guidePaths?: GuidePath[];
  steps: string[];
  layout?: Record<string, Point>;
  groups?: FlowGroup[];
  stageLabels?: StageLabel[];
};

const iconBase = "/images/capital-flow";
const graphWidth = 1200;
const graphHeight = 760;
const overviewSize = 1290;

const articleHref = {
  wise: "/articles/wise-account-opening-guide",
  ifast: "/articles/ifast-global-bank-account-opening",
  starryblu: "/articles/starryblu-account-and-card-guide",
  hsbcHk: "/articles/hsbc-one-account-opening-and-fees",
  bochk: "/articles/bank-of-china-hong-kong-account-opening",
  zaBank: "/articles/za-bank-transfers-cards-and-investing",
  airstar: "/articles/elebank-account-opening",
  ibkr: "/articles/interactive-brokers-account-opening",
  schwab: "/articles/charles-schwab-account-opening",
  firstrade: "/articles/firstrade-account-opening",
  fosun: "/articles/fosun-securities-account-opening",
  chief: "/articles/chief-securities-account-opening",
  tengda: "/articles/gigamoney-account-opening-and-funding",
  binance: "/articles/how-to-buy-crypto-on-binance",
  okx: "/articles/how-to-buy-crypto-on-okx",
  bitgetExchange: "/articles/bitget-registration-and-funding",
  bybit: "/articles/bybit-registration-and-eligibility",
  bitgetWallet: "/articles/bitget-wallet-card-eligibility-and-application",
  safepal: "/articles/safepal-fiat24-card-guide",
  biyapay: "/articles/biyapay-stock-trading-and-remittance",
  stockcoin: "/articles/stockcoin-hong-kong-ipo-guide",
} as const;

const nodeKinds: Record<
  NodeKind,
  { label: string; color: string; bg: string; dot: string; icon: LucideIcon }
> = {
  "domestic-bank": {
    label: "中国境内银行卡",
    color: "text-red-700",
    bg: "bg-red-50 border-red-200",
    dot: "#ef4444",
    icon: Landmark,
  },
  "transfer-card": {
    label: "中转银行卡",
    color: "text-violet-700",
    bg: "bg-violet-50 border-violet-200",
    dot: "#8b5cf6",
    icon: CreditCard,
  },
  "hk-bank": {
    label: "港资银行卡",
    color: "text-sky-700",
    bg: "bg-sky-50 border-sky-200",
    dot: "#0ea5e9",
    icon: Landmark,
  },
  "us-bank": {
    label: "美资银行卡",
    color: "text-blue-700",
    bg: "bg-blue-50 border-blue-200",
    dot: "#2563eb",
    icon: Landmark,
  },
  "us-broker": {
    label: "美资券商",
    color: "text-emerald-700",
    bg: "bg-emerald-50 border-emerald-200",
    dot: "#10b981",
    icon: Banknote,
  },
  "hk-broker": {
    label: "港资券商",
    color: "text-teal-700",
    bg: "bg-teal-50 border-teal-200",
    dot: "#14b8a6",
    icon: Banknote,
  },
  "a-broker": {
    label: "A 股券商",
    color: "text-rose-700",
    bg: "bg-rose-50 border-rose-200",
    dot: "#f43f5e",
    icon: Banknote,
  },
  "onchain-broker": {
    label: "链上美股平台",
    color: "text-blue-700",
    bg: "bg-blue-50 border-blue-200",
    dot: "#f59e0b",
    icon: Network,
  },
  exchange: {
    label: "交易所",
    color: "text-orange-700",
    bg: "bg-orange-50 border-orange-200",
    dot: "#f97316",
    icon: Network,
  },
  "u-card": {
    label: "虚拟 U 卡 / 钱包",
    color: "text-blue-700",
    bg: "bg-blue-50 border-blue-200",
    dot: "#f59e0b",
    icon: WalletCards,
  },
  payment: {
    label: "国内支付消费",
    color: "text-rose-700",
    bg: "bg-rose-50 border-rose-200",
    dot: "#e11d48",
    icon: CreditCard,
  },
  process: {
    label: "流程节点",
    color: "text-blue-700",
    bg: "bg-blue-50 border-blue-200",
    dot: "#f59e0b",
    icon: Route,
  },
};

const routeTones = {
  overview: { stroke: "#5672b4", label: "总览" },
  bank: { stroke: "#f97316", label: "跨境通道" },
  broker: { stroke: "#10b981", label: "入券商" },
  return: { stroke: "#64748b", label: "资金回流" },
  crypto: { stroke: "#f59e0b", label: "加密路径" },
  consume: { stroke: "#e11d48", label: "直接消费" },
  direct: { stroke: "#2563eb", label: "美元直连" },
  onchain: { stroke: "#f59e0b", label: "链上投资" },
  traditional: { stroke: "#2563eb", label: "传统投资" },
  ipo: { stroke: "#e11d48", label: "打新路径" },
};

const routeCategories: { id: RouteCategoryId; label: string; description: string }[] = [
  { id: "overview", label: "总览", description: "完整资金地图" },
  { id: "onchain-investment", label: "链上投资", description: "链上美股和链上打新" },
  { id: "traditional-investment", label: "传统投资", description: "传统美股、传统打新和 A 股打新" },
  { id: "capital-flow", label: "资金通道", description: "银行卡、U 卡和回流路径" },
];

function channelNode(channelId: ChannelId, node: Omit<FlowNode, "label" | "icon" | "href">): FlowNode {
  const channel = getRegistrationChannel(channelId);
  return { ...node, label: channel.name, icon: channel.iconSrc, href: channel.tutorial };
}

const nodes: FlowNode[] = [
  { id: "domestic-hub", label: "国内银行卡", subtitle: "起点 / 承接", kind: "domestic-bank", icon: `${iconBase}/ccb.jpeg`, x: 140, y: 390 },
  { id: "cib", label: "兴业", subtitle: "启动", kind: "domestic-bank", icon: `${iconBase}/cib.jpeg`, x: 190, y: 250 },
  { id: "ccb", label: "建行", subtitle: "承接", kind: "domestic-bank", icon: `${iconBase}/ccb.jpeg`, x: 190, y: 500 },
  { id: "cmb", label: "招商", subtitle: "承接", kind: "domestic-bank", icon: `${iconBase}/cmb.jpeg`, x: 280, y: 620 },

  { id: "ifast", label: "iFast", subtitle: "中转", kind: "transfer-card", icon: `${iconBase}/ifast.jpeg`, href: articleHref.ifast, x: 420, y: 125 },
  { id: "wise", label: "Wise", subtitle: "中转", kind: "transfer-card", icon: `${iconBase}/wise.jpeg`, href: articleHref.wise, x: 560, y: 95 },
  { id: "starryblu", label: "StarryBlu", subtitle: "中转 / U 卡", kind: "transfer-card", icon: `${iconBase}/starryblu.jpeg`, href: articleHref.starryblu, x: 700, y: 125 },

  { id: "hsbc-hk", label: "汇丰香港", subtitle: "港卡", kind: "hk-bank", icon: `${iconBase}/hsbc-hk.jpeg`, href: articleHref.hsbcHk, x: 380, y: 260 },
  { id: "bochk", label: "中银香港", subtitle: "港卡", kind: "hk-bank", icon: `${iconBase}/bochk.jpeg`, href: articleHref.bochk, x: 505, y: 285 },
  { id: "za-bank", label: "众安", subtitle: "微信支付", kind: "hk-bank", icon: `${iconBase}/za-bank.jpeg`, href: articleHref.zaBank, x: 630, y: 285 },
  { id: "airstar", label: "天星", subtitle: "港卡", kind: "hk-bank", icon: `${iconBase}/airstar.jpeg`, href: articleHref.airstar, x: 755, y: 260 },

  { id: "east-west", label: "华美", subtitle: "美卡", kind: "us-bank", icon: `${iconBase}/east-west.jpeg`, x: 870, y: 125 },
  { id: "hsbc-us", label: "汇丰美国", subtitle: "美卡", kind: "us-bank", icon: `${iconBase}/hsbc-us.jpeg`, x: 1010, y: 190 },

  { id: "ibkr", label: "盈透", subtitle: "美资券商", kind: "us-broker", icon: `${iconBase}/ibkr.jpeg`, href: articleHref.ibkr, x: 930, y: 335 },
  { id: "schwab", label: "嘉信", subtitle: "美资券商", kind: "us-broker", icon: `${iconBase}/schwab.jpeg`, href: articleHref.schwab, x: 1040, y: 420 },
  { id: "firstrade", label: "第一", subtitle: "美资券商", kind: "us-broker", icon: `${iconBase}/firstrade.jpeg`, href: articleHref.firstrade, x: 930, y: 505 },
  channelNode("bbae", { id: "bbae", subtitle: "美资券商", kind: "us-broker", x: 1050, y: 505 }),

  { id: "tiger", label: "老虎", subtitle: "港资券商", kind: "hk-broker", icon: `${iconBase}/tiger.jpeg`, x: 810, y: 365 },
  { id: "futu", label: "富途", subtitle: "港资券商", kind: "hk-broker", icon: `${iconBase}/futu.jpeg`, x: 860, y: 470 },
  { id: "longbridge", label: "长桥", subtitle: "港资券商", kind: "hk-broker", icon: `${iconBase}/longbridge.jpeg`, x: 790, y: 575 },
  { id: "fosun", label: "复星", subtitle: "港资券商", kind: "hk-broker", icon: `${iconBase}/fosun.jpeg`, href: articleHref.fosun, x: 670, y: 650 },
  { id: "chief", label: "致富", subtitle: "港资券商", kind: "hk-broker", icon: `${iconBase}/chief.jpeg`, href: articleHref.chief, x: 540, y: 670 },
  { id: "tengda", label: "腾达", subtitle: "港资券商", kind: "hk-broker", icon: `${iconBase}/tengda.jpeg`, href: articleHref.tengda, x: 410, y: 650 },
  { id: "usmart", label: "盈立", subtitle: "港资券商", kind: "hk-broker", icon: `${iconBase}/usmart.jpeg`, x: 330, y: 560 },

  { id: "binance", label: "币安", subtitle: "交易所", kind: "exchange", icon: `${iconBase}/binance.jpeg`, href: articleHref.binance, x: 305, y: 670 },
  { id: "okx", label: "欧易", subtitle: "交易所", kind: "exchange", icon: `${iconBase}/okx.jpeg`, href: articleHref.okx, x: 445, y: 690 },
  { id: "bitget-exchange", label: "Bitget", subtitle: "交易所", kind: "exchange", icon: `${iconBase}/bitget.jpeg`, href: articleHref.bitgetExchange, x: 585, y: 690 },
  { id: "bybit", label: "Bybit", subtitle: "交易所", kind: "exchange", icon: `${iconBase}/bybit.jpeg`, href: articleHref.bybit, x: 725, y: 670 },
  channelNode("kraken", { id: "kraken", subtitle: "交易所", kind: "exchange", x: 870, y: 670 }),
  channelNode("gate", { id: "gate", subtitle: "交易所", kind: "exchange", x: 1015, y: 670 }),

  { id: "binance-stock", label: "币安", subtitle: "链上美股", kind: "onchain-broker", icon: `${iconBase}/binance.jpeg`, href: articleHref.binance, x: 760, y: 615, showInOverview: false },
  channelNode("bit", { id: "bit", subtitle: "美股账户", kind: "onchain-broker", x: 805, y: 665 }),
  { id: "biyapay", label: "BiyaPay", subtitle: "链上美股", kind: "onchain-broker", icon: `${iconBase}/biyapay.jpeg`, href: articleHref.biyapay, x: 865, y: 695 },
  { id: "stockcoin", label: "StockCoin", subtitle: "链上美股 / 打新", kind: "onchain-broker", icon: `${iconBase}/stockcoin.jpeg`, href: articleHref.stockcoin, x: 925, y: 675 },

  { id: "bitget-wallet", label: "Bitget Wallet", subtitle: "虚拟 U 卡", kind: "u-card", icon: `${iconBase}/bitget-wallet.jpeg`, href: articleHref.bitgetWallet, x: 900, y: 620 },
  { id: "safepal", label: "SafePal", subtitle: "虚拟 U 卡", kind: "u-card", icon: `${iconBase}/safepal.jpeg`, href: articleHref.safepal, x: 1030, y: 585 },
  { id: "neverless", label: "Neverless", subtitle: "回流工具", kind: "u-card", icon: `${iconBase}/neverless.jpeg`, x: 1090, y: 520 },

  { id: "galaxy", label: "银河证券", subtitle: "A 股打新", kind: "a-broker", icon: `${iconBase}/china-galaxy.jpeg`, x: 1035, y: 600 },
  { id: "ipo-pool", label: "集合打新", subtitle: "IPO 入口", kind: "process", href: "/ipo", x: 1035, y: 665, showInOverview: false },

  { id: "wechat", label: "微信", subtitle: "支付", kind: "payment", icon: `${iconBase}/wechat.jpeg`, x: 1080, y: 300 },
  { id: "alipay", label: "支付宝", subtitle: "支付", kind: "payment", icon: `${iconBase}/alipay.jpeg`, x: 1120, y: 390 },
  { id: "taobao", label: "淘宝", subtitle: "消费", kind: "payment", icon: `${iconBase}/taobao.jpeg`, x: 1110, y: 660 },
  { id: "meituan", label: "美团", subtitle: "消费", kind: "payment", icon: `${iconBase}/meituan.jpeg`, x: 980, y: 680 },

  { id: "cross-border-pay", label: "跨境支付通", subtitle: "港币 / 美元", kind: "process", x: 410, y: 380, showInOverview: false },
  { id: "usd-exchange", label: "美元换汇", subtitle: "电汇 / ACH", kind: "process", x: 420, y: 380, showInOverview: false },
  { id: "crypto-rail", label: "链上转账", subtitle: "USDT / USDC", kind: "process", x: 420, y: 380, showInOverview: false },
  { id: "return-rail", label: "回流通道", subtitle: "出金 / 消费", kind: "process", x: 420, y: 380, showInOverview: false },
];

const overviewRings = [
  {
    // Crypto exchanges first, followed by wallets and U cards clockwise.
    radius: 250,
    startDeg: -90,
    ids: ["binance", "okx", "bitget-exchange", "bybit", "kraken", "gate", "bitget-wallet", "safepal", "starryblu"],
  },
  {
    // Core banking and brokerage accounts stay together by product type.
    radius: 410,
    startDeg: -86,
    ids: [
      "domestic-hub",
      "wise",
      "ifast",
      "hsbc-hk",
      "bochk",
      "za-bank",
      "airstar",
      "ibkr",
      "bbae",
      "schwab",
      "firstrade",
      "chief",
      "fosun",
      "tengda",
      "futu",
      "tiger",
      "longbridge",
      "usmart",
    ],
  },
  {
    // Supplementary accounts and payment / return tools, not measured usage rankings.
    radius: 565,
    startDeg: -94,
    ids: ["cib", "ccb", "cmb", "east-west", "hsbc-us", "bit", "biyapay", "stockcoin", "galaxy", "neverless", "wechat", "alipay", "taobao", "meituan"],
  },
];

function pointOnCircle(index: number, total: number, radius: number, startDeg: number): Point {
  const angle = ((startDeg + (360 / total) * index) * Math.PI) / 180;
  const center = overviewSize / 2;
  return {
    x: center + Math.cos(angle) * radius,
    y: center + Math.sin(angle) * radius,
  };
}

const overviewPointById = new Map<string, Point>(
  overviewRings.flatMap((ring) => ring.ids.map((id, index) => [id, pointOnCircle(index, ring.ids.length, ring.radius, ring.startDeg)] as const))
);

function createOverviewPositions() {
  // All three rings stay circular. Vary angular spacing to accommodate the
  // upright labels without stretching either axis or shrinking the cards.
  return new Map(overviewRings.flatMap((ring, ringIndex) => {
    const cardWidth = ringIndex === 0 ? 148 : ringIndex === 1 ? 108 : 132;
    const cardHeight = 144;
    const samples = [{ angle: ring.startDeg, distance: 0 }];
    let previous = pointOnCircle(0, 1, ring.radius, ring.startDeg);
    for (let step = 1; step <= 720; step++) {
      const angle = ring.startDeg + step / 2;
      const point = pointOnCircle(0, 1, ring.radius, angle);
      samples.push({ angle, distance: samples[step - 1].distance + Math.max(
        Math.abs(point.x - previous.x) / cardWidth,
        Math.abs(point.y - previous.y) / cardHeight,
      ) });
      previous = point;
    }
    return ring.ids.map((id, index) => {
      const distance = samples[720].distance * index / ring.ids.length;
      const sample = samples.find(sample => sample.distance >= distance)!;
      const point = pointOnCircle(0, 1, ring.radius, sample.angle);
      return [id, point] as const;
    });
  }));
}

const overviewPositions = createOverviewPositions();

const routes: RoutePreset[] = [
  {
    id: "overview",
    label: "完整资金环形总览",
    description: "从内到外依次查看加密交易所与 U 卡、常用银行与券商、补充账户与支付回流工具。选择具体路线后，产品会重组为从左到右的资金链路。",
    category: "overview",
    tone: "overview",
    paths: [],
    steps: ["内圈：加密交易所、钱包与 U 卡", "中圈：常用银行、中转账户与券商", "外圈：补充账户、消费支付与回流工具", "点击产品可阅读教程，选择路线可查看资金链路"],
  },
  {
    id: "onchain-us-stocks",
    label: "链上美股",
    description: "支付宝、微信等国内平台资金先进入币安 / 欧易；币安可直接购买链上美股，也可以和欧易一起给 Bitget、Bit、BiyaPay、StockCoin 等产品充值购买美股。",
    category: "onchain-investment",
    tone: "onchain",
    paths: [
      ["wechat", "binance", "binance-stock"],
      ["alipay", "okx", "bitget-exchange"],
      ["binance", "bit"],
      ["okx", "biyapay"],
      ["binance", "stockcoin"],
      ["okx", "stockcoin"],
    ],
    guidePaths: [{ id: "onchain-us-stocks-main", points: [{ x: 210, y: 390 }, { x: 325, y: 390 }, { x: 555, y: 390 }] }],
    steps: ["支付宝 / 微信作为国内平台起点", "资金先进入币安和欧易", "币安可以直接购买链上美股", "币安 / 欧易也可以给 Bitget、Bit、BiyaPay、StockCoin 充值购买美股"],
    layout: {
      wechat: { x: 125, y: 330 },
      alipay: { x: 125, y: 460 },
      binance: { x: 405, y: 330 },
      okx: { x: 405, y: 460 },
      "binance-stock": { x: 665, y: 265 },
      "bitget-exchange": { x: 815, y: 330 },
      bit: { x: 665, y: 420 },
      biyapay: { x: 815, y: 490 },
      stockcoin: { x: 665, y: 575 },
    },
    groups: [
      { label: "国内平台", x: 55, y: 250, width: 150, height: 280, tone: "payment", variant: "section" },
      { label: "币安 / 欧易", x: 325, y: 250, width: 160, height: 280, tone: "exchange", variant: "section" },
      { label: "链上美股产品", x: 575, y: 180, width: 330, height: 455, tone: "onchain-broker", variant: "section" },
    ],
    stageLabels: [
      { label: "国内平台", x: 125, y: 145 },
      { label: "交易所入口", x: 405, y: 145 },
      { label: "链上美股", x: 735, y: 145 },
    ],
  },
  {
    id: "onchain-ipo",
    label: "链上打新",
    description: "支付宝、微信资金进入币安 / 欧易后，再充值到 StockCoin，用链上资金参与打新。",
    category: "onchain-investment",
    tone: "ipo",
    paths: [
      ["wechat", "binance", "stockcoin"],
      ["alipay", "okx", "stockcoin"],
    ],
    guidePaths: [{ id: "onchain-ipo-main", points: [{ x: 210, y: 390 }, { x: 350, y: 390 }, { x: 625, y: 390 }] }],
    steps: ["支付宝 / 微信作为国内平台起点", "资金充值到币安或欧易", "币安 / 欧易再充值到 StockCoin", "通过 StockCoin 参与链上打新"],
    layout: {
      wechat: { x: 125, y: 330 },
      alipay: { x: 125, y: 460 },
      binance: { x: 430, y: 330 },
      okx: { x: 430, y: 460 },
      stockcoin: { x: 720, y: 390 },
    },
    groups: [
      { label: "国内平台", x: 55, y: 250, width: 150, height: 280, tone: "payment", variant: "section" },
      { label: "交易所入口", x: 350, y: 250, width: 160, height: 280, tone: "exchange", variant: "section" },
      { label: "链上打新", x: 640, y: 285, width: 160, height: 210, tone: "onchain-broker", variant: "section" },
    ],
    stageLabels: [
      { label: "国内平台", x: 125, y: 145 },
      { label: "币安 / 欧易", x: 430, y: 145 },
      { label: "StockCoin 打新", x: 720, y: 145 },
    ],
  },
  {
    id: "traditional-us-stocks",
    label: "传统美股",
    description: "国内银行卡资金通过 iFast、Wise、StarryBlu、港卡或美卡中转，再进入盈透、嘉信、第一、腾达、复星、致富等券商，适合传统美股交易。",
    category: "traditional-investment",
    tone: "traditional",
    paths: [
      ["cib", "ifast", "ibkr"],
      ["ccb", "wise", "schwab"],
      ["cmb", "starryblu", "firstrade"],
      ["cib", "hsbc-hk", "tengda"],
      ["ccb", "bochk", "fosun"],
      ["cmb", "za-bank", "chief"],
      ["cib", "east-west", "ibkr"],
      ["ccb", "hsbc-us", "schwab"],
    ],
    guidePaths: [{ id: "traditional-us-stocks-main", points: [{ x: 240, y: 390 }, { x: 280, y: 390 }, { x: 800, y: 390 }, { x: 820, y: 390 }] }],
    steps: ["兴业 / 建行 / 招商准备资金", "资金可进入 iFast、Wise、StarryBlu、港卡或美卡", "再汇入盈透、嘉信、第一、腾达、复星、致富等券商", "适合传统美股买卖路径"],
    layout: {
      cib: { x: 140, y: 280 },
      ccb: { x: 140, y: 390 },
      cmb: { x: 140, y: 500 },
      ifast: { x: 382, y: 310 },
      wise: { x: 482, y: 310 },
      starryblu: { x: 432, y: 410 },
      "hsbc-hk": { x: 622, y: 310 },
      bochk: { x: 722, y: 310 },
      "za-bank": { x: 672, y: 410 },
      "east-west": { x: 500, y: 575 },
      "hsbc-us": { x: 610, y: 575 },
      ibkr: { x: 860, y: 315 },
      schwab: { x: 970, y: 315 },
      firstrade: { x: 1080, y: 315 },
      tengda: { x: 860, y: 475 },
      fosun: { x: 970, y: 475 },
      chief: { x: 1080, y: 475 },
    },
    groups: [
      { label: "国内资金", x: 45, y: 225, width: 190, height: 330, tone: "domestic-bank", variant: "section" },
      { label: "中转卡 / 港卡 / 美卡", x: 280, y: 155, width: 520, height: 500, tone: "transfer-card", variant: "section" },
      { label: "中转银行卡", x: 310, y: 235, width: 230, height: 235, tone: "transfer-card", variant: "sub" },
      { label: "港资银行卡", x: 560, y: 235, width: 230, height: 235, tone: "hk-bank", variant: "sub" },
      { label: "美资银行卡", x: 425, y: 505, width: 270, height: 135, tone: "us-bank", variant: "sub" },
      { label: "券商", x: 820, y: 225, width: 330, height: 330, tone: "us-broker", variant: "section" },
    ],
    stageLabels: [
      { label: "国内资金", x: 140, y: 145 },
      { label: "中转卡 / 港卡 / 美卡", x: 530, y: 125 },
      { label: "券商", x: 965, y: 145 },
    ],
  },
  {
    id: "traditional-ipo",
    label: "传统打新",
    description: "国内资金可通过中转卡、港卡或美卡作为桥梁，再进入致富、复星、腾达等打新券商，用于传统港股 / 美股打新。",
    category: "traditional-investment",
    tone: "traditional",
    paths: [
      ["cib", "ifast", "chief"],
      ["ccb", "wise", "fosun"],
      ["cmb", "starryblu", "tengda"],
      ["cib", "hsbc-hk", "chief"],
      ["ccb", "bochk", "fosun"],
      ["cmb", "za-bank", "tengda"],
      ["cib", "east-west", "chief"],
      ["ccb", "hsbc-us", "fosun"],
    ],
    guidePaths: [{ id: "traditional-ipo-main", points: [{ x: 240, y: 390 }, { x: 280, y: 390 }, { x: 800, y: 390 }, { x: 820, y: 390 }] }],
    steps: ["国内银行卡准备资金", "资金进入中转卡、港卡或美卡", "再进入致富、复星、腾达等打新券商", "用于传统打新和港美股交易"],
    layout: {
      cib: { x: 140, y: 280 },
      ccb: { x: 140, y: 390 },
      cmb: { x: 140, y: 500 },
      ifast: { x: 382, y: 310 },
      wise: { x: 482, y: 310 },
      starryblu: { x: 432, y: 410 },
      "hsbc-hk": { x: 622, y: 310 },
      bochk: { x: 722, y: 310 },
      "za-bank": { x: 672, y: 410 },
      "east-west": { x: 500, y: 575 },
      "hsbc-us": { x: 610, y: 575 },
      chief: { x: 880, y: 390 },
      fosun: { x: 970, y: 390 },
      tengda: { x: 1060, y: 390 },
    },
    groups: [
      { label: "国内资金", x: 45, y: 225, width: 190, height: 330, tone: "domestic-bank", variant: "section" },
      { label: "中转卡 / 港卡 / 美卡", x: 280, y: 155, width: 520, height: 500, tone: "transfer-card", variant: "section" },
      { label: "中转银行卡", x: 310, y: 235, width: 230, height: 235, tone: "transfer-card", variant: "sub" },
      { label: "港资银行卡", x: 560, y: 235, width: 230, height: 235, tone: "hk-bank", variant: "sub" },
      { label: "美资银行卡", x: 425, y: 505, width: 270, height: 135, tone: "us-bank", variant: "sub" },
      { label: "打新券商", x: 820, y: 285, width: 300, height: 210, tone: "hk-broker", variant: "section" },
    ],
    stageLabels: [
      { label: "国内资金", x: 140, y: 145 },
      { label: "中转卡 / 港卡 / 美卡", x: 530, y: 125 },
      { label: "传统打新券商", x: 970, y: 145 },
    ],
  },
  {
    id: "a-share-ipo",
    label: "A 股打新",
    description: "国内银行卡资金进入 A 股券商账户，用于 A 股新股申购；也可以进入 WiseInvest 集合打新入口查看专属业务。",
    category: "traditional-investment",
    tone: "ipo",
    paths: [
      ["ccb", "galaxy"],
      ["cmb", "ipo-pool"],
    ],
    guidePaths: [{ id: "a-share-ipo-main", points: [{ x: 240, y: 390 }, { x: 500, y: 390 }] }],
    steps: ["国内银行卡准备资金", "资金进入 A 股券商账户", "使用银河证券等账户参与 A 股打新", "也可以点击集合打新进入 /ipo 专属业务"],
    layout: {
      ccb: { x: 145, y: 330 },
      cmb: { x: 145, y: 460 },
      galaxy: { x: 610, y: 325 },
      "ipo-pool": { x: 610, y: 475 },
    },
    groups: [
      { label: "国内资金", x: 60, y: 250, width: 170, height: 280, tone: "domestic-bank", variant: "section" },
      { label: "A 股打新", x: 500, y: 245, width: 230, height: 320, tone: "a-broker", variant: "section" },
    ],
    stageLabels: [
      { label: "国内银行卡", x: 145, y: 145 },
      { label: "A 股打新", x: 610, y: 145 },
    ],
  },
  {
    id: "domestic-to-hk-card",
    label: "国内银行卡 → 港卡",
    description: "从兴业、建设、招商等国内银行卡出发，通过跨境支付通转入香港银行卡；汇丰、中银是实体港卡，众安和天星属于虚拟银行，需要单独识别。",
    category: "capital-flow",
    tone: "bank",
    paths: [
      ["cib", "cross-border-pay", "hsbc-hk"],
      ["ccb", "cross-border-pay", "bochk"],
      ["cmb", "cross-border-pay", "za-bank"],
      ["cmb", "cross-border-pay", "airstar"],
    ],
    guidePaths: [{ id: "domestic-to-hk-main", points: [{ x: 245, y: 380 }, { x: 410, y: 380 }, { x: 610, y: 380 }] }],
    steps: ["起始端是国内银行卡", "中间通过跨境支付通完成跨境转账", "接收端是香港银行账户", "众安和天星按虚拟银行单独框出"],
    layout: {
      cib: { x: 158, y: 245 },
      ccb: { x: 158, y: 380 },
      cmb: { x: 158, y: 515 },
      "cross-border-pay": { x: 410, y: 380 },
      "hsbc-hk": { x: 730, y: 315 },
      bochk: { x: 730, y: 455 },
      "za-bank": { x: 950, y: 315 },
      airstar: { x: 950, y: 455 },
    },
    groups: [
      { label: "国内资金", x: 55, y: 180, width: 205, height: 420, tone: "domestic-bank", variant: "section" },
      { label: "港资银行卡", x: 600, y: 165, width: 485, height: 420, tone: "hk-bank", variant: "section" },
      { label: "实体银行卡", x: 635, y: 240, width: 190, height: 290, tone: "hk-bank", variant: "sub" },
      { label: "虚拟银行卡", x: 855, y: 240, width: 190, height: 290, tone: "hk-bank", variant: "sub" },
    ],
    stageLabels: [
      { label: "起始端", x: 158, y: 125 },
      { label: "跨境支付通", x: 410, y: 125 },
      { label: "接收端（香港银行）", x: 815, y: 125 },
    ],
  },
  {
    id: "transfer-to-us-broker",
    label: "国内 → 中转卡 → 美资券商",
    description: "适合用 Wise / iFast / StarryBlu 作为桥梁，再把资金汇入盈透、嘉信、第一证券。",
    category: "capital-flow",
    tone: "broker",
    paths: [
      ["cib", "ifast", "ibkr"],
      ["ccb", "wise", "schwab"],
      ["cmb", "starryblu", "firstrade"],
    ],
    guidePaths: [{ id: "transfer-to-us-broker-main", points: [{ x: 260, y: 380 }, { x: 455, y: 380 }, { x: 735, y: 380 }] }],
    steps: ["国内银行换汇或汇出", "资金进入 iFast / Wise / StarryBlu", "中转卡汇入美资券商", "后续可继续走回流路径"],
    layout: {
      cib: { x: 158, y: 245 },
      ccb: { x: 158, y: 380 },
      cmb: { x: 158, y: 515 },
      ifast: { x: 455, y: 245 },
      wise: { x: 455, y: 380 },
      starryblu: { x: 455, y: 515 },
      ibkr: { x: 860, y: 245 },
      schwab: { x: 860, y: 380 },
      firstrade: { x: 860, y: 515 },
    },
    groups: [
      { label: "国内资金", x: 55, y: 180, width: 205, height: 420, tone: "domestic-bank", variant: "section" },
      { label: "中转银行卡", x: 350, y: 180, width: 210, height: 420, tone: "transfer-card", variant: "section" },
      { label: "美资券商", x: 735, y: 180, width: 250, height: 420, tone: "us-broker", variant: "section" },
    ],
    stageLabels: [
      { label: "起始端", x: 158, y: 125 },
      { label: "中转银行卡", x: 455, y: 125 },
      { label: "美资券商", x: 860, y: 125 },
    ],
  },
  {
    id: "hk-card-to-hk-broker",
    label: "国内 → 港卡 → 港资券商",
    description: "适合使用汇丰香港、中银香港、众安、天星等港卡进入港资券商，用于港股、美股和打新场景。",
    category: "capital-flow",
    tone: "broker",
    paths: [
      ["cib", "hsbc-hk", "tiger"],
      ["ccb", "bochk", "futu"],
      ["cmb", "airstar", "longbridge"],
      ["ccb", "za-bank", "tengda"],
      ["hsbc-hk", "fosun"],
      ["bochk", "chief"],
    ],
    guidePaths: [{ id: "hk-card-to-broker-main", points: [{ x: 245, y: 390 }, { x: 650, y: 390 }, { x: 690, y: 390 }] }],
    steps: ["国内银行卡准备资金", "资金进入港资银行卡", "港卡入金港资券商", "适合港股、美股和打新"],
    layout: {
      cib: { x: 140, y: 255 },
      ccb: { x: 140, y: 390 },
      cmb: { x: 140, y: 525 },
      "hsbc-hk": { x: 385, y: 340 },
      bochk: { x: 385, y: 460 },
      "za-bank": { x: 535, y: 340 },
      airstar: { x: 535, y: 460 },
      tiger: { x: 725, y: 390 },
      futu: { x: 805, y: 390 },
      longbridge: { x: 885, y: 390 },
      fosun: { x: 965, y: 390 },
      chief: { x: 1045, y: 390 },
      tengda: { x: 1125, y: 390 },
    },
    groups: [
      { label: "国内资金", x: 45, y: 200, width: 190, height: 380, tone: "domestic-bank", variant: "section" },
      { label: "港资银行卡", x: 290, y: 220, width: 360, height: 350, tone: "hk-bank", variant: "section" },
      { label: "实体银行卡", x: 320, y: 270, width: 135, height: 255, tone: "hk-bank", variant: "sub" },
      { label: "虚拟银行卡", x: 470, y: 270, width: 135, height: 255, tone: "hk-bank", variant: "sub" },
      { label: "港资券商", x: 690, y: 285, width: 470, height: 210, tone: "hk-broker", variant: "section" },
    ],
    stageLabels: [
      { label: "国内资金", x: 140, y: 125 },
      { label: "港资银行卡", x: 415, y: 125 },
      { label: "港资券商", x: 900, y: 125 },
    ],
  },
  {
    id: "us-bank-direct",
    label: "国内 → 美卡 → 美资券商",
    description: "美元体系路径：国内换汇到华美银行或汇丰美国，再连接盈透、嘉信、第一证券。",
    category: "capital-flow",
    tone: "direct",
    paths: [
      ["domestic-hub", "usd-exchange", "east-west", "ibkr"],
      ["domestic-hub", "usd-exchange", "hsbc-us", "schwab"],
      ["cmb", "usd-exchange", "east-west", "firstrade"],
    ],
    guidePaths: [{ id: "us-bank-direct-main", points: [{ x: 230, y: 385 }, { x: 390, y: 385 }, { x: 570, y: 385 }, { x: 845, y: 385 }] }],
    steps: ["国内换汇成美元", "资金进入华美银行或汇丰美国", "美卡直接汇入美资券商", "资金留在美元体系周转"],
    layout: {
      "domestic-hub": { x: 140, y: 320 },
      cmb: { x: 140, y: 455 },
      "usd-exchange": { x: 390, y: 385 },
      "east-west": { x: 665, y: 310 },
      "hsbc-us": { x: 665, y: 460 },
      ibkr: { x: 955, y: 265 },
      schwab: { x: 955, y: 385 },
      firstrade: { x: 955, y: 505 },
    },
    groups: [
      { label: "国内资金", x: 45, y: 245, width: 190, height: 270, tone: "domestic-bank", variant: "section" },
      { label: "美资银行卡", x: 570, y: 220, width: 190, height: 330, tone: "us-bank", variant: "section" },
      { label: "美资券商", x: 845, y: 205, width: 220, height: 380, tone: "us-broker", variant: "section" },
    ],
    stageLabels: [
      { label: "国内资金", x: 140, y: 145 },
      { label: "美元换汇", x: 390, y: 145 },
      { label: "美卡 / 美资券商", x: 800, y: 145 },
    ],
  },
  {
    id: "hk-card-u-card-consume",
    label: "港卡 → U 卡 / 微信消费",
    description: "资金不一定要回国：港卡可以进入 StarryBlu U 卡，也可以用众安直接绑定国内微信支付。",
    category: "capital-flow",
    tone: "consume",
    paths: [
      ["hsbc-hk", "starryblu", "wechat"],
      ["bochk", "starryblu", "alipay"],
      ["hsbc-hk", "za-bank", "wechat"],
      ["bochk", "za-bank", "wechat"],
    ],
    guidePaths: [{ id: "hk-u-card-consume-main", points: [{ x: 225, y: 372 }, { x: 465, y: 372 }, { x: 780, y: 372 }] }],
    steps: ["港卡资金进入 StarryBlu 或众安", "StarryBlu 作为虚拟 U 卡直接消费", "众安可绑定国内微信支付", "资金不必先回到国内银行卡"],
    layout: {
      "hsbc-hk": { x: 155, y: 290 },
      bochk: { x: 155, y: 455 },
      starryblu: { x: 468, y: 290 },
      "za-bank": { x: 468, y: 455 },
      wechat: { x: 865, y: 290 },
      alipay: { x: 865, y: 455 },
    },
    groups: [
      { label: "港卡资金", x: 70, y: 220, width: 170, height: 290, tone: "hk-bank", variant: "section" },
      { label: "U 卡 / 支付绑定", x: 380, y: 205, width: 175, height: 330, tone: "u-card", variant: "section" },
      { label: "国内平台", x: 780, y: 220, width: 170, height: 290, tone: "payment", variant: "section" },
    ],
    stageLabels: [
      { label: "港卡资金", x: 155, y: 150 },
      { label: "U 卡 / 绑定支付", x: 468, y: 150 },
      { label: "国内消费", x: 865, y: 150 },
    ],
  },
  {
    id: "crypto-u-card-consume",
    label: "国内平台 → 交易所 → 虚拟 U 卡 → 国内消费",
    description: "支付宝、微信等国内平台作为启动入口，资金进入币安 / 欧易等交易所，再转入 Bitget Wallet 或 SafePal，最后通过虚拟 U 卡在国内消费。",
    category: "capital-flow",
    tone: "crypto",
    paths: [
      ["alipay", "binance", "bitget-wallet", "taobao"],
      ["wechat", "okx", "safepal", "meituan"],
      ["alipay", "bitget-exchange", "bitget-wallet", "taobao"],
      ["wechat", "bybit", "safepal", "meituan"],
    ],
    guidePaths: [{ id: "crypto-u-card-consume-main", points: [{ x: 235, y: 390 }, { x: 355, y: 390 }, { x: 540, y: 390 }, { x: 840, y: 390 }] }],
    steps: ["支付宝 / 微信作为境内平台起点", "资金进入币安、欧易、Bitget 或 Bybit", "加密资产转入 Bitget Wallet / SafePal", "虚拟 U 卡可直接用于淘宝、美团等消费"],
    layout: {
      wechat: { x: 145, y: 295 },
      alipay: { x: 145, y: 445 },
      binance: { x: 350, y: 230 },
      okx: { x: 350, y: 350 },
      "bitget-exchange": { x: 350, y: 470 },
      bybit: { x: 350, y: 590 },
      "bitget-wallet": { x: 635, y: 320 },
      safepal: { x: 635, y: 465 },
      taobao: { x: 935, y: 320 },
      meituan: { x: 935, y: 465 },
    },
    groups: [
      { label: "国内平台", x: 55, y: 230, width: 180, height: 290, tone: "payment", variant: "section" },
      { label: "交易所", x: 275, y: 170, width: 150, height: 470, tone: "exchange", variant: "section" },
      { label: "虚拟 U 卡", x: 540, y: 235, width: 190, height: 320, tone: "u-card", variant: "section" },
      { label: "国内消费", x: 840, y: 245, width: 190, height: 260, tone: "payment", variant: "section" },
    ],
    stageLabels: [
      { label: "国内平台", x: 145, y: 135 },
      { label: "交易所", x: 350, y: 135 },
      { label: "虚拟 U 卡 / 国内消费", x: 780, y: 135 },
    ],
  },
  {
    id: "crypto-to-us-broker",
    label: "国内平台 → 交易所 → U 卡 → 美资券商 / 美卡",
    description: "支付宝、微信等国内平台先进入币安 / 欧易，再通过 Bitget Wallet / SafePal 衔接盈透、嘉信，也可以转向华美银行、汇丰美国。",
    category: "capital-flow",
    tone: "crypto",
    paths: [
      ["alipay", "binance", "bitget-wallet", "east-west", "ibkr"],
      ["wechat", "okx", "safepal", "hsbc-us", "schwab"],
      ["alipay", "okx", "safepal", "hsbc-us", "schwab"],
    ],
    guidePaths: [{ id: "crypto-to-us-broker-main", points: [{ x: 190, y: 395 }, { x: 315, y: 395 }, { x: 520, y: 395 }, { x: 745, y: 395 }, { x: 900, y: 395 }] }],
    steps: ["支付宝 / 微信是境内平台起点", "币安 / 欧易作为加密资金入口", "资金进入 Bitget Wallet / SafePal", "资金可落到美卡或继续进入盈透、嘉信"],
    layout: {
      wechat: { x: 115, y: 330 },
      alipay: { x: 115, y: 460 },
      binance: { x: 315, y: 330 },
      okx: { x: 315, y: 460 },
      "bitget-wallet": { x: 530, y: 330 },
      safepal: { x: 530, y: 460 },
      "east-west": { x: 745, y: 300 },
      "hsbc-us": { x: 745, y: 490 },
      ibkr: { x: 978, y: 330 },
      schwab: { x: 978, y: 460 },
    },
    groups: [
      { label: "国内平台", x: 40, y: 245, width: 150, height: 285, tone: "payment", variant: "section" },
      { label: "交易所", x: 240, y: 245, width: 150, height: 285, tone: "exchange", variant: "section" },
      { label: "虚拟 U 卡", x: 455, y: 245, width: 150, height: 285, tone: "u-card", variant: "section" },
      { label: "美资银行卡", x: 670, y: 220, width: 150, height: 350, tone: "us-bank", variant: "section" },
      { label: "美资券商", x: 900, y: 245, width: 155, height: 285, tone: "us-broker", variant: "section" },
    ],
    stageLabels: [
      { label: "国内平台", x: 115, y: 145 },
      { label: "交易所 / 虚拟 U 卡", x: 415, y: 145 },
      { label: "美卡 / 美资券商", x: 850, y: 145 },
    ],
  },
  {
    id: "return-home",
    label: "券商 → 回流工具 → 国内消费",
    description: "券商资金可以回到 Wise / iFast、港卡或 Neverless，再回到国内银行，最后进入支付消费。",
    category: "capital-flow",
    tone: "return",
    paths: [
      ["ibkr", "ifast", "ccb", "wechat"],
      ["schwab", "wise", "cmb", "alipay"],
      ["futu", "bochk", "ccb", "taobao"],
      ["ibkr", "neverless", "cmb", "meituan"],
    ],
    guidePaths: [{ id: "return-home-main", points: [{ x: 285, y: 390 }, { x: 600, y: 390 }, { x: 620, y: 390 }, { x: 850, y: 390 }] }],
    steps: ["券商出金到中转卡、港卡或 Neverless", "资金回到建设银行 / 招商银行", "国内银行卡再进入支付消费", "适合投资资金回到日常消费场景"],
    layout: {
      ibkr: { x: 170, y: 285 },
      schwab: { x: 170, y: 390 },
      futu: { x: 170, y: 495 },
      ifast: { x: 410, y: 300 },
      wise: { x: 520, y: 300 },
      bochk: { x: 410, y: 480 },
      neverless: { x: 520, y: 480 },
      ccb: { x: 700, y: 330 },
      cmb: { x: 700, y: 455 },
      wechat: { x: 910, y: 310 },
      alipay: { x: 1020, y: 310 },
      taobao: { x: 910, y: 480 },
      meituan: { x: 1020, y: 480 },
    },
    groups: [
      { label: "券商出金", x: 55, y: 215, width: 230, height: 355, tone: "us-broker", variant: "section" },
      { label: "中转 / 回流", x: 330, y: 205, width: 270, height: 370, tone: "transfer-card", variant: "section" },
      { label: "国内银行卡", x: 620, y: 270, width: 160, height: 245, tone: "domestic-bank", variant: "section" },
      { label: "国内支付消费", x: 850, y: 230, width: 235, height: 340, tone: "payment", variant: "section" },
    ],
    stageLabels: [
      { label: "券商出金", x: 170, y: 125 },
      { label: "中转 / 回流", x: 465, y: 125 },
      { label: "国内银行卡", x: 700, y: 125 },
      { label: "国内支付消费", x: 970, y: 125 },
    ],
  },
];

function resolveRouteId(routeId: string | null) {
  return routes.some((route) => route.id === routeId) ? routeId! : "overview";
}

const nodeById = new Map(nodes.map((node) => [node.id, node]));

function getRouteNodeIds(route: RoutePreset) {
  if (route.id === "overview") {
    return new Set(nodes.filter((node) => node.showInOverview !== false).map((node) => node.id));
  }
  return new Set(route.paths.flat());
}

function getNodePoint(node: FlowNode, route: RoutePreset): Point {
  const overviewPoint = overviewPointById.get(node.id) ?? node;
  return route.id === "overview" ? overviewPoint : route.layout?.[node.id] ?? overviewPoint;
}

function percent(value: number, base: number) {
  return `${Number(((value / base) * 100).toFixed(4))}%`;
}

function pathFor(fromId: string, toId: string, route: RoutePreset) {
  const from = nodeById.get(fromId);
  const to = nodeById.get(toId);
  if (!from || !to) return "";

  const start = getNodePoint(from, route);
  const end = getNodePoint(to, route);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const curve = Math.max(80, Math.min(210, Math.abs(dx) * 0.38 + Math.abs(dy) * 0.1));
  const c1x = start.x + (dx >= 0 ? curve : -curve);
  const c2x = end.x - (dx >= 0 ? curve : -curve);

  return `M ${start.x} ${start.y} C ${c1x} ${start.y}, ${c2x} ${end.y}, ${end.x} ${end.y}`;
}

function pathFromPoints(points: Point[]) {
  if (points.length === 0) return "";
  const [first, ...rest] = points;
  return rest.reduce((path, end, index) => {
    const start = index === 0 ? first : rest[index - 1];
    const dx = end.x - start.x;
    const curve = Math.max(56, Math.min(180, Math.abs(dx) * 0.42));
    const c1x = start.x + (dx >= 0 ? curve : -curve);
    const c2x = end.x - (dx >= 0 ? curve : -curve);
    return `${path} C ${c1x} ${start.y}, ${c2x} ${end.y}, ${end.x} ${end.y}`;
  }, `M ${first.x} ${first.y}`);
}

function routeLineDescriptors(route: RoutePreset) {
  if (route.guidePaths?.length) {
    return route.guidePaths.map((guidePath) => ({
      id: `${route.id}-${guidePath.id}`,
      d: pathFromPoints(guidePath.points),
    }));
  }

  return route.paths.flatMap((path, pathIndex) =>
    path.slice(0, -1).map((from, index) => ({
      id: `${route.id}-${pathIndex}-${from}-${path[index + 1]}`,
      d: pathFor(from, path[index + 1], route),
    }))
  );
}

function FlowNodeCard({
  node,
  point,
  active,
  dimmed,
  overview,
  largeOverview,
  index,
  canvasWidth,
  canvasHeight,
}: {
  node: FlowNode;
  point: Point;
  active: boolean;
  dimmed: boolean;
  overview: boolean;
  largeOverview: boolean;
  index: number;
  canvasWidth: number;
  canvasHeight: number;
}) {
  const kind = nodeKinds[node.kind];
  const content = node.kind === "process" ? (
    <div className="flex min-w-[150px] items-center justify-center gap-2 rounded-2xl border border-blue-300 bg-blue-50/95 px-4 py-3 text-center shadow-[0_10px_24px_rgba(54,84,167,0.13)] ring-1 ring-white/80 backdrop-blur dark:border-blue-700 dark:bg-blue-900/30">
      <Route className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-300" />
      <div>
        <div className="text-sm font-black leading-5 text-blue-800 dark:text-blue-200">{node.label}</div>
        <div className="text-[10px] font-bold text-blue-600 dark:text-blue-300">{node.subtitle}</div>
      </div>
    </div>
  ) : (
    <div className="flex min-w-[78px] flex-col items-center">
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl border-2 bg-white shadow-[0_14px_30px_rgba(15,23,42,0.14)] ring-4 ring-white/85 dark:ring-slate-950/75",
          kind.bg,
          largeOverview ? "h-[84px] w-[84px]" : overview ? "h-[58px] w-[58px]" : "h-[64px] w-[64px]",
          active && !overview && "shadow-[0_14px_30px_rgba(54,84,167,0.19)] ring-blue-200"
        )}
      >
        {node.icon ? <Image src={node.icon} alt={node.label} fill sizes={largeOverview ? "84px" : "64px"} className="object-cover" /> : null}
      </div>
      <div className={cn("mt-1 rounded-xl bg-white px-1.5 py-0.5 text-center shadow-sm ring-1 ring-slate-100 dark:bg-slate-950 dark:ring-slate-800", largeOverview ? "max-w-[170px]" : "max-w-[112px]")}>
        <div className={cn("whitespace-nowrap font-black text-slate-950 dark:text-white", largeOverview ? "text-[20px] leading-6" : "truncate text-[11px] leading-4")}>{node.label}</div>
        <div className={cn("whitespace-nowrap font-bold", largeOverview ? "text-[16px] leading-5" : "truncate text-[9px] leading-3", kind.color)}>{node.subtitle}</div>
      </div>
    </div>
  );

  return (
    <div
      aria-hidden={dimmed || undefined}
      className={cn(
        "absolute z-10 -translate-x-1/2 -translate-y-1/2 transition-all duration-700 ease-[cubic-bezier(.2,.8,.2,1)]",
        overview && "overview-float",
        active && !overview && "z-20",
        dimmed && "pointer-events-none scale-75 opacity-0 grayscale"
      )}
      style={{
        left: percent(point.x, canvasWidth),
        top: percent(point.y, canvasHeight),
        animationDelay: `${(index % 9) * 130}ms`,
      }}
    >
      {node.href ? (
        <ProtectedContentLink
          href={node.href}
          tabIndex={dimmed ? -1 : undefined}
          aria-label={`打开${node.label}教程`}
          title={`打开${node.label}教程`}
          className="block cursor-pointer rounded-2xl transition-transform duration-200 hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          {content}
        </ProtectedContentLink>
      ) : content}
    </div>
  );
}

function RouteGroupBox({ group }: { group: FlowGroup }) {
  const kind = nodeKinds[group.tone];
  const section = group.variant !== "sub";
  return (
    <div
      className={cn(
        "absolute rounded-[30px] backdrop-blur-[1px]",
        section
          ? "z-[1] border bg-white/42 shadow-[inset_0_1px_0_rgba(255,255,255,0.75),0_18px_48px_rgba(15,23,42,0.05)] ring-1 ring-white/70"
          : "z-[2] border-2 border-dashed bg-white/24 shadow-inner",
        kind.bg
      )}
      style={{
        left: percent(group.x, graphWidth),
        top: percent(group.y, graphHeight),
        width: percent(group.width, graphWidth),
        height: percent(group.height, graphHeight),
      }}
    >
      <span
        className={cn(
          "absolute left-4 rounded-full border bg-white px-3 py-1 font-black shadow-sm",
          section ? "-top-3.5 text-[11px]" : "-top-3 text-[10px]",
          kind.bg,
          kind.color
        )}
      >
        {group.label}
      </span>
    </div>
  );
}

function StageLabelChip({ label }: { label: StageLabel }) {
  return (
    <div
      className="absolute z-[5] -translate-x-1/2 rounded-full border border-slate-200 bg-white/88 px-3 py-1 text-xs font-black text-slate-500 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-950/80 dark:text-slate-300"
      style={{ left: percent(label.x, graphWidth), top: percent(label.y, graphHeight) }}
    >
      {label.label}
    </div>
  );
}

function RouteLines({ route }: { route: RoutePreset }) {
  if (route.id === "overview") {
    const center = overviewSize / 2;
    return (
      <>
        {overviewRings.map((ring, index) => (
          <circle key={ring.radius} cx={center} cy={center} r={ring.radius} fill="none"
            stroke={index === 1 ? "#94a3b8" : "#7c98cd"}
            strokeWidth={index === 2 ? 2.5 : 1.5} strokeDasharray="5 10" opacity="0.25"
            className={index === 1 ? "orbit-line orbit-line-slow" : index === 2 ? "orbit-line" : undefined} />
        ))}
      </>
    );
  }

  const stroke = routeTones[route.tone].stroke;
  const lines = routeLineDescriptors(route).filter((line) => line.d);
  return (
    <>
      {lines.map((line) => (
        <path key={`${line.id}-underlay`} d={line.d} fill="none" stroke={stroke} strokeWidth="15" strokeLinecap="round" opacity="0.12" />
      ))}
      {lines.map((line, index) => (
        <path
          key={line.id}
          id={`flow-${line.id}`}
          d={line.d}
          fill="none"
          stroke={stroke}
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeDasharray="1 16"
          markerEnd={`url(#arrow-${route.tone})`}
          className="flow-line"
          style={{ animationDelay: `${index * 90}ms` }}
        />
      ))}
      {lines.map((line, index) => (
        <circle key={`${line.id}-dot`} r="5.5" fill={stroke} className="flow-particle">
          <animateMotion dur="2.35s" repeatCount="indefinite" begin={`${index * 0.16}s`}>
            <mpath href={`#flow-${line.id}`} />
          </animateMotion>
        </circle>
      ))}
    </>
  );
}

type CapitalFlowMapProps = {
  fundMap?: ReactNode;
  mode?: "full" | "visual";
  articles?: SeriesArticle[];
};

const noArticles: SeriesArticle[] = [];

export default function CapitalFlowMap({ fundMap, mode = "full", articles = noArticles }: CapitalFlowMapProps) {
  const pathname = usePathname() ?? "/roadmap";
  const router = useRouter();
  const searchParams = useSearchParams();
  const visualOnly = mode === "visual";
  const activeFund = fundMap ? fundSelection(searchParams) : null;
  const requestedRouteId = activeFund ? null : searchParams?.get("route") ?? null;
  const [selectedRouteId, setSelectedRouteId] = useState(() => resolveRouteId(requestedRouteId));
  const [routeMenuOpen, setRouteMenuOpen] = useState(false);
  const routeMenuRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(1);
  const { guardHref, checkingHref, dialog: contentGateDialog } = useContentAccessGate();
  const selectedRoute = routes.find((route) => route.id === selectedRouteId) ?? routes[0];
  const overview = selectedRoute.id === "overview";
  const activeNodeIds = useMemo(() => getRouteNodeIds(selectedRoute), [selectedRoute]);
  const visibleNodes = useMemo(() => {
    return nodes.filter((node) => overview ? node.showInOverview !== false : node.showInOverview !== false || activeNodeIds.has(node.id));
  }, [activeNodeIds, overview]);
  const largeOverview = overview && viewportSize.width >= 800;
  const canvasWidth = overview ? overviewSize : graphWidth;
  const canvasHeight = overview ? overviewSize : graphHeight;
  const fitScale = viewportSize.width && viewportSize.height
    ? Math.min((viewportSize.width - 32) / canvasWidth, (viewportSize.height - 32) / canvasHeight)
    : 0;
  const canvasScale = Math.max(0, fitScale) * zoom;

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(([entry]) => {
      setViewportSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setZoom(1);
  }, [selectedRouteId]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    // Keep the whole map centred after a resize, route change or zoom action.
    viewport.scrollLeft = (viewport.scrollWidth - viewport.clientWidth) / 2;
    viewport.scrollTop = (viewport.scrollHeight - viewport.clientHeight) / 2;
  }, [canvasScale, canvasWidth, canvasHeight]);
  const seriesArticleLinks = useMemo(() => {
    const series = getMapArticleSeries(selectedRoute.id);
    if (!series) return new Map<string, string>();
    const reading = getSeriesReadingState(series, articles, undefined, selectedRoute.id);
    return new Map(reading.chapters.flatMap(chapter => chapter.href ? [[chapter.href.split("?")[0], chapter.href]] : []));
  }, [articles, selectedRoute.id]);
  const relatedArticles = useMemo(() => Array.from(new Map(visibleNodes
    .filter(node => activeNodeIds.has(node.id) && node.href?.startsWith("/articles/"))
    .map(node => [node.href!, { title: `${node.label}教程`, href: node.href! }])).values()), [activeNodeIds, visibleNodes]);

  useEffect(() => {
    setSelectedRouteId(resolveRouteId(requestedRouteId));
  }, [requestedRouteId]);

  const selectRoute = async (routeId: string) => {
    if (checkingHref) return;
    setRouteMenuOpen(false);
    if (!activeFund && routeId === selectedRouteId) return;
    const targetHref = routeId === "overview" ? "/roadmap" : `/roadmap?route=${routeId}`;
    const allowed = await guardHref(targetHref);
    if (!allowed) {
      setRouteMenuOpen(false);
      return;
    }

    if (activeFund) {
      router.push(targetHref);
      return;
    }
    setSelectedRouteId(routeId);
    setRouteMenuOpen(false);

    const params = new URLSearchParams(searchParams?.toString());
    params.delete("view");
    if (routeId === "overview") {
      params.delete("route");
    } else {
      params.set("route", routeId);
    }

    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  };

  useEffect(() => {
    if (!routeMenuOpen) return;

    function handlePointerDown(event: MouseEvent | TouchEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (!routeMenuRef.current?.contains(target)) {
        setRouteMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setRouteMenuOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [routeMenuOpen]);

  return (
    <div
      className={cn(
        "relative overflow-hidden bg-slate-50 dot-grid dot-grid-light dark:bg-slate-950",
        visualOnly ? styles.visual : styles.root
      )}
    >
      {contentGateDialog}
      <div
        className={cn(
          "relative z-[1] grid w-full",
          visualOnly ? styles.visualLayout : styles.layout
        )}
      >
        {fundMap ? (
          <section key={activeFund?.id} aria-label="资金周转图" className={cn(styles.map, styles.expandedMap)}>
            {fundMap}
          </section>
        ) : (
        <section aria-label="资金路径地图" className={cn("relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-[var(--sample-line)] bg-[var(--sample-paper)] shadow-[var(--sample-shadow)]", styles.map)}>
          {!visualOnly ? (
            <div className={styles.vipOrb} data-map-overlay>
              <VipDiscoveryCard variant="orb" className="pointer-events-auto" />
            </div>
          ) : null}
          <div className={cn(styles.toolbar, "border-b border-slate-200/70 dark:border-slate-800")}>
            <span className="min-w-0 text-[11px] text-slate-500 dark:text-slate-400">{zoom === 1 ? "全图展示 · 可放大查看" : "滑动或滚动查看细节"}</span>
            <div role="group" aria-label="地图缩放" className={styles.zoomControls}>
              <button type="button" aria-label="缩小地图" disabled={zoom <= 1} onClick={() => setZoom(value => Math.max(1, value - 0.5))}><Minus size={16} aria-hidden="true" /></button>
              <button type="button" aria-label="恢复全图" onClick={() => setZoom(1)}><Maximize size={14} aria-hidden="true" /><span>全图</span></button>
              <button type="button" aria-label="放大地图" disabled={zoom >= 4} onClick={() => setZoom(value => Math.min(4, value + 0.5))}><Plus size={16} aria-hidden="true" /></button>
            </div>
          </div>
          <div ref={viewportRef} className={styles.viewport} data-map-viewport tabIndex={0} aria-label="资金地图画布，可滚动查看放大后的内容">
          <div className={styles.stage} style={{ width: canvasWidth * canvasScale + 32, height: canvasHeight * canvasScale + 32 }}>
          <div className={styles.scaledBounds} style={{ width: canvasWidth * canvasScale, height: canvasHeight * canvasScale }}>
            <div
              className={styles.canvas}
              data-map-canvas
              style={{ width: canvasWidth, height: canvasHeight, transform: `scale(${canvasScale})`, visibility: fitScale > 0 ? "visible" : "hidden" }}
            >
            <svg
              className="absolute inset-0 z-[3] h-full w-full"
              viewBox={`0 0 ${canvasWidth} ${canvasHeight}`}
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <defs>
                {(Object.keys(routeTones) as RoutePreset["tone"][]).map((tone) => (
                  <marker key={tone} id={`arrow-${tone}`} markerWidth="12" markerHeight="12" refX="9" refY="4" orient="auto" markerUnits="strokeWidth">
                    <path d="M0,0 L0,8 L10,4 z" fill={routeTones[tone].stroke} />
                  </marker>
                ))}
              </defs>
              <RouteLines route={selectedRoute} />
            </svg>

            {selectedRoute.groups?.map((group) => <RouteGroupBox key={group.label} group={group} />)}
            {selectedRoute.stageLabels?.map((label) => <StageLabelChip key={label.label} label={label} />)}

            {overview ? (
              <div className="absolute left-1/2 top-1/2 z-[4] flex h-40 w-40 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full border border-blue-200 bg-white/88 text-center shadow-[0_20px_58px_rgba(15,23,42,0.10)] ring-1 ring-white/90 backdrop-blur-xl dark:border-blue-800/60 dark:bg-slate-950/88">
                <div className="text-xs font-black uppercase tracking-[0.18em] text-blue-600">WiseInvest</div>
                <div className="mt-1 px-5 text-lg font-black leading-6 text-slate-950 dark:text-white">资金路径地图</div>
                <div className="mt-2 text-[11px] font-bold text-slate-400">选择资金路线</div>
              </div>
            ) : null}

            {visibleNodes.map((node, index) => {
              const active = activeNodeIds.has(node.id);
              return (
                <FlowNodeCard
                  key={node.id}
                  node={node.href && seriesArticleLinks.has(node.href) ? { ...node, href: seriesArticleLinks.get(node.href) } : node}
                  point={overview ? overviewPositions.get(node.id) ?? getNodePoint(node, selectedRoute) : getNodePoint(node, selectedRoute)}
                  active={!overview && active}
                  dimmed={!overview && !active}
                  overview={overview}
                  largeOverview={largeOverview}
                  index={index}
                  canvasWidth={canvasWidth}
                  canvasHeight={canvasHeight}
                />
              );
            })}
            </div>
          </div>
          </div>
          </div>
        </section>
        )}

        {!visualOnly && (
        <aside className={styles.sidebar}>
          <div className={cn(styles.routePicker, "rounded-xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-3 shadow-[var(--sample-shadow)]")}>
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>选择资金路线</span>
              <Link href={activeFund ? "/roadmap" : fundMapPath} className="text-[var(--sample-blue-ink)] hover:underline">
                {activeFund ? "环形总览" : "资金周转图"} ↗
              </Link>
            </div>
            <div ref={routeMenuRef} className="relative z-50">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={routeMenuOpen}
                aria-busy={Boolean(checkingHref)}
                disabled={Boolean(checkingHref)}
                onClick={() => setRouteMenuOpen((open) => !open)}
                className="flex h-10 w-full items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-3 text-left text-xs font-black text-blue-800 outline-none transition-colors hover:border-blue-300 focus:border-blue-400 focus-visible:ring-2 focus-visible:ring-blue-300 dark:border-blue-800/60 dark:bg-blue-900/20 dark:text-blue-300"
              >
                <span className="truncate">{checkingHref ? "正在加载路线…" : activeFund?.label ?? selectedRoute.label}</span>
                {checkingHref ? <Loader2 className="ml-2 h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : <ChevronDown className={cn("ml-2 h-4 w-4 shrink-0 text-blue-700 transition-transform dark:text-blue-300", routeMenuOpen && "rotate-180")} />}
              </button>

              {routeMenuOpen ? (
                <div
                  role="listbox"
                  aria-label="选择资金路线"
                  className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 max-h-[min(520px,60dvh)] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_24px_64px_rgba(15,23,42,0.18)] ring-1 ring-white dark:border-slate-800 dark:bg-slate-950 dark:ring-white/5"
                >
                  {routeCategories.map((category, categoryIndex) => {
                    const categoryRoutes = routes.filter((route) => route.category === category.id);
                    if (categoryRoutes.length === 0) return null;

                    return (
                      <div key={category.id} className={cn(categoryIndex > 0 && "mt-1.5")}>
                        <div className="px-2 pb-1 pt-1 text-[10px] font-black text-slate-400">{category.label}</div>
                        <div className="space-y-1">
                          {categoryRoutes.map((route) => {
                            const selected = !activeFund && route.id === selectedRouteId;
                            const lockedHint = getLockedContentHint(route.id === "overview" ? "/roadmap" : `/roadmap?route=${route.id}`);
                            return (
                              <button
                                key={route.id}
                                type="button"
                                role="option"
                                aria-selected={selected}
                                onClick={() => void selectRoute(route.id)}
                                className={cn(
                                  "flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-black transition-colors",
                                  selected
                                    ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200"
                                    : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                                )}
                              >
                                <span
                                  className={cn(
                                    "h-2 w-2 shrink-0 rounded-full",
                                    selected ? "bg-blue-500" : "bg-slate-300 dark:bg-slate-700"
                                  )}
                                />
                                <span className="truncate">{route.label}</span>
                                {lockedHint && (
                                  <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-black text-slate-400 dark:border-slate-800 dark:bg-slate-950">
                                    <LockKeyhole className="h-2.5 w-2.5" />
                                    登录
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {category.id === "overview" && (
                          <div className="mt-1.5 space-y-1">
                            <div className="px-2 pt-1 text-[10px] font-black text-slate-400">资金周转 · 分段查看</div>
                            {fundMenu.map(entry => {
                              const selected = activeFund?.id === entry.id;
                              return (
                                <button key={entry.id} type="button" role="option" aria-selected={selected}
                                  onClick={() => {
                                    setRouteMenuOpen(false);
                                    router.push(fundHref(entry.id));
                                  }}
                                  className={cn("flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[11px] font-black transition-colors",
                                    selected ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200"
                                      : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900")}>
                                  <Route size={13} aria-hidden className="shrink-0 text-[var(--sample-blue-ink)]" />
                                  {entry.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          <div className={cn(styles.learningPanel, "rounded-xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-3 shadow-[var(--sample-shadow)]")}>
          {!overview && <div className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/70">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[10px] font-black text-blue-700 dark:border-blue-800/60 dark:bg-slate-950 dark:text-blue-300">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: routeTones[selectedRoute.tone].stroke }} />
              {routeTones[selectedRoute.tone].label}
            </div>
            <h2 className="text-base font-black leading-6 text-slate-950 dark:text-white">{selectedRoute.label}</h2>
            <p className="mt-2 text-xs font-medium leading-6 text-slate-600 dark:text-slate-300">{selectedRoute.description}</p>
          </div>}

          <RoadmapLearning routeId={selectedRoute.id} articles={articles} relatedArticles={relatedArticles} />

          {!overview && <details className="mt-5 border-t border-slate-200 pt-3 dark:border-slate-800">
          <summary className="cursor-pointer py-2 text-xs font-bold text-slate-600 dark:text-slate-300">图示步骤</summary>
          <div className="mt-2 space-y-2">
            {selectedRoute.steps.map((step, index) => (
              <div key={step} className="flex gap-2 rounded-2xl border border-slate-200/80 bg-white/70 p-2.5 dark:border-slate-800 dark:bg-slate-950/60">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-100 font-mono text-[10px] font-black text-blue-800 dark:bg-blue-900/50 dark:text-blue-200">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <p className="text-[11px] font-semibold leading-5 text-slate-600 dark:text-slate-300">{step}</p>
              </div>
            ))}
          </div>
          </details>}
          <div className={styles.vipInline}><VipDiscoveryCard compact /></div>
          </div>
        </aside>
        )}
      </div>

      <style jsx>{`
        .flow-line {
          animation: flow-dash 1.4s linear infinite;
          filter: drop-shadow(0 8px 10px rgba(15, 23, 42, 0.12));
          opacity: 0.82;
        }

        .flow-particle {
          opacity: 0.96;
          filter: drop-shadow(0 0 10px rgba(245, 158, 11, 0.42)) drop-shadow(0 4px 10px rgba(15, 23, 42, 0.16));
        }

        .orbit-line {
          animation: flow-dash 5.6s linear infinite;
        }

        .orbit-line-slow {
          animation-duration: 8s;
        }

        .overview-float {
          animation-name: node-float;
          animation-duration: 5.6s;
          animation-timing-function: ease-in-out;
          animation-iteration-count: infinite;
        }

        @keyframes flow-dash {
          from {
            stroke-dashoffset: 0;
          }
          to {
            stroke-dashoffset: -50;
          }
        }

        @keyframes node-float {
          0%,
          100% {
            transform: translate(-50%, -50%) translate3d(0, 0, 0);
          }
          50% {
            transform: translate(-50%, -50%) translate3d(0, -8px, 0);
          }
        }
      `}</style>
    </div>
  );
}
