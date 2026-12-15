"use client";

import { useEffect, useState, useRef } from "react";
import { Twitter, Youtube, Video, Instagram, MessageCircle, ArrowRight, ArrowUpRight, TrendingUp, BookOpen, Crown, Send, Globe2, History, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { siteConfig } from "@/lib/config";
import { WiseSiteLinks } from "@/components/wise-site-links";
import { WiseWordmark } from "@/components/wise-wordmark";
import siteStyles from "@/components/wise-sites.module.css";
import vipEntry from "@/components/vip-entry.module.css";
import { getSafeExternalUrl } from "@/lib/security/external-links";
import { VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import { changelogEntries, formatChangelogDate, getChangelogPath } from "@/lib/changelog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

// ─── 数字滚动动画 ──────────────────────────────────────────
const AnimatedNumber = ({ value }: { value: number }) => {
  const [count, setCount] = useState(0);
  const [trigger, setTrigger] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => { setCount(0); setTrigger(t => t + 1); }, 8000);
    return () => clearInterval(interval);
  }, []);
  useEffect(() => {
    const duration = 2000;
    const startTime = performance.now();
    setCount(0);
    const animate = (currentTime: number) => {
      const progress = Math.min((currentTime - startTime) / duration, 1);
      const easeOut = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setCount(Math.floor(easeOut * value));
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [value, trigger]);
  return <>{count.toLocaleString()}</>;
};

const socialCounts = {
  twitter: 53500,
  youtube: 3390,
  bilibili: 12873,
  xiaohongshu: 28159,
} as const;

const totalFollowersDisplay = "10W+";
const latestSiteMilestone = changelogEntries.find(entry => entry.track === "main" && entry.kind !== "launch");

// ─── 社媒增长数据（从 25年8月 开始） ──────────────────────
const growthData = [
  { month: "25/08", twitter: 0,    youtube: 0,   bilibili: 0,    xiaohongshu: 0    },
  { month: "25/09", twitter: 3000, youtube: 80,  bilibili: 500,  xiaohongshu: 1200 },
  { month: "25/10", twitter: 10000,youtube: 280, bilibili: 1800, xiaohongshu: 4500 },
  { month: "25/11", twitter: 15000,youtube: 520, bilibili: 4200, xiaohongshu: 8000 },
  { month: "25/12", twitter: 20000,youtube: 890, bilibili: 6500, xiaohongshu: 11000},
  { month: "26/01", twitter: 24000,youtube: 1300,bilibili: 8800, xiaohongshu: 13800},
  { month: "26/02", twitter: 30000,youtube: 1650,bilibili: 10500,xiaohongshu: 15800},
  { month: "26/03", twitter: 32000,youtube: 1900,bilibili: 12000,xiaohongshu: 17500},
  { month: "26/04", twitter: 34020,youtube: 2040,bilibili: 12873,xiaohongshu: 18302},
  { month: "26/05", twitter: 36363,youtube: 2310,bilibili: 12873,xiaohongshu: 19528},
  { month: "26/06", twitter: 42670,youtube: 2490,bilibili: 12873,xiaohongshu: 28159},
  { month: "26/08", twitter: 47500,youtube: 3130,bilibili: 12873,xiaohongshu: 28159},
  { month: "26/10", ...socialCounts },
];

// ─── 社媒数据 ──────────────────────────────────────────────
const socials = [
  { name: "Twitter / X",    count: socialCounts.twitter, label: "Followers",          Icon: Twitter,        pngPath: "https://cdn.simpleicons.org/x/000000",          color: "hover:border-slate-500 hover:shadow-slate-200",  cardTone: "border-slate-200 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-900/40",    text: "text-slate-900 dark:text-slate-100", bg: "bg-slate-100 dark:bg-slate-800",       link: siteConfig.personalContacts.x },
  { name: "Little Red Book",count: socialCounts.xiaohongshu, label: "Followers",          Icon: Instagram,      pngPath: "https://cdn.simpleicons.org/xiaohongshu/FF2442", color: "hover:border-rose-500 hover:shadow-rose-100",    cardTone: "border-rose-100 dark:border-rose-800/40 bg-rose-50/35 dark:bg-rose-900/10",       text: "text-rose-500",                      bg: "bg-rose-50",                           link: "https://www.xiaohongshu.com/user/profile/6373a8ba0000000024014988" },
  { name: "YouTube",         count: socialCounts.youtube,  label: "Subscribers",        Icon: Youtube,        pngPath: "https://cdn.simpleicons.org/youtube/FF0000",     color: "hover:border-red-500 hover:shadow-red-100",      cardTone: "border-red-100 dark:border-red-800/40 bg-red-50/35 dark:bg-red-900/10",           text: "text-red-600",                       bg: "bg-red-50",                            link: "https://www.youtube.com/@WiseInvest513" },
  { name: "Bilibili",        count: socialCounts.bilibili, label: "Fans",               Icon: Video,          pngPath: "https://cdn.simpleicons.org/bilibili/00A1D6",    color: "hover:border-blue-400 hover:shadow-blue-100",    cardTone: "border-blue-100 dark:border-blue-800/40 bg-blue-50/35 dark:bg-blue-900/10",       text: "text-blue-500",                      bg: "bg-blue-50 dark:bg-blue-900/20",       link: "https://space.bilibili.com/347066091" },
  { name: "Douyin",          count: 0,     displayValue: "Follow Me",   label: "Fans · 抖音",Icon: Video,          pngPath: "https://cdn.simpleicons.org/tiktok/000000",     color: "hover:border-slate-700 hover:shadow-slate-200",  cardTone: "border-slate-200 dark:border-slate-700/60 bg-slate-50/50 dark:bg-slate-900/40",    text: "text-slate-900 dark:text-slate-100", bg: "bg-slate-100 dark:bg-slate-800",       link: "https://v.douyin.com/WfJLuLqm9k8" },
  { name: "WeChat Group",    count: 0,     displayValue: "Join Group",  label: "Official Community", Icon: MessageCircle, pngPath: "https://cdn.simpleicons.org/wechat/07C160", color: "hover:border-green-500 hover:shadow-green-100",  cardTone: "border-green-100 dark:border-green-800/40 bg-green-50/35 dark:bg-green-900/10",    text: "text-green-600",                     bg: "bg-green-50",                          isModal: true },
] as const;

// ─── 坚持的事 ─────────────────────────────────────────────
type CommitmentItem = {
  icon: LucideIcon;
  color: string;
  bgColor: string;
  borderColor: string;
  title: string;
  since: string;
  desc: string;
  outcome: string;
  action: string;
  href: string;
};

const commitments: CommitmentItem[] = [
  {
    icon: Twitter,
    color: "from-slate-700 to-slate-950",
    bgColor: "bg-slate-50 dark:bg-slate-900/70",
    borderColor: "border-slate-200 dark:border-slate-700",
    title: "文字社媒 · 了解资讯",
    since: "X 与全网社媒持续更新",
    desc: "在 X 等文字社媒平台持续分享市场资讯、公司观察与投资思考。围绕美股、加密货币与资金出海，讲清发生了什么、为什么值得关注，让每一次阅读都成为理解市场的起点。",
    outcome: "从获取信息，到建立自己的判断。",
    action: "关注文字更新",
    href: siteConfig.personalContacts.x,
  },
  {
    icon: Video,
    color: "from-sky-500 to-indigo-600",
    bgColor: "bg-sky-50/60 dark:bg-sky-950/25",
    borderColor: "border-sky-200 dark:border-sky-800/40",
    title: "视频内容 · 深度学习",
    since: "视频平台持续创作",
    desc: "通过 YouTube、B 站等视频平台，把复杂的问题逐层拆开。从投资基础、公司业务到开户与资金操作，用完整讲解和具体案例串起知识，让你既看懂步骤，也理解背后的逻辑。",
    outcome: "从看懂一个问题，到掌握一套方法。",
    action: "观看视频内容",
    href: "https://www.youtube.com/@WiseInvest513",
  },
  {
    icon: Globe2,
    color: "from-orange-400 to-orange-600",
    bgColor: "bg-orange-50/70 dark:bg-orange-950/25",
    borderColor: "border-orange-200 dark:border-orange-800/40",
    title: "网站主站 · 沉淀成长",
    since: "内容与工具持续构建",
    desc: "持续建设 Wise Invest 主站，将分散的内容整理为学习路线、专题文章与实用工具。把美股、加密货币和资金出海的知识连接起来，让每一步学习都有路径，每一次积累都能回看、复习与实践。",
    outcome: "从零散学习，到形成自己的知识体系。",
    action: "进入文章中心",
    href: "/articles",
  },
];

// ─── 使用 IntersectionObserver 触发入场动画 ────────────────
function useFadeIn() {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) setVisible(true); }, { threshold: 0.15 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);
  return { ref, visible };
}

// ─── 自定义 Tooltip ───────────────────────────────────────
const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 shadow-lg text-sm">
      <p className="font-semibold text-slate-700 dark:text-slate-200 mb-2">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-slate-500 dark:text-slate-400">{p.name}:</span>
          <span className="font-semibold text-slate-800 dark:text-slate-100">{p.value.toLocaleString()}</span>
        </div>
      ))}
    </div>
  );
};

export default function AboutMe() {
  const heroFade = useFadeIn();
  const growthFade = useFadeIn();
  const commitFade = useFadeIn();
  const socialFade = useFadeIn();
  const [chartsMounted, setChartsMounted] = useState(false);

  const [wechatGroupOpen, setWechatGroupOpen] = useState(false);
  const [communityChannel, setCommunityChannel] = useState<"telegram" | "wechat">("telegram");

  useEffect(() => {
    setChartsMounted(true);
  }, []);

  const tgSafeUrl = getSafeExternalUrl("https://t.me/WiseInvest513Chat");

  const handleWechatGroupClose = (noShowToday: boolean) => {
    if (noShowToday) {
      const today = new Date().toDateString();
      localStorage.setItem("wechatGroupNoShow", today);
    }
    setWechatGroupOpen(false);
  };

  return (
    <div className="min-h-screen relative overflow-x-hidden" data-site-canvas>

      {/* ══ 微信群聊弹窗 ════════════════════════════════════ */}
      <Dialog open={wechatGroupOpen} onOpenChange={setWechatGroupOpen}>
        <DialogContent className="max-w-md p-0 overflow-hidden rounded-2xl border-0 shadow-2xl">
          {/* 头部 */}
          <DialogHeader className="px-6 pt-6 pb-0">
            <p className="text-[10px] font-bold tracking-[0.2em] uppercase text-green-600 mb-1">WISEINVEST 社区</p>
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">
              欢迎加入 Wise 官方社群
            </DialogTitle>
          </DialogHeader>

          {/* 内容 */}
          <div className="px-6 pb-6 flex flex-col items-center text-center">
            <div className="w-full">
              <div className="mb-4 grid grid-cols-2 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <button
                  onClick={() => setCommunityChannel("telegram")}
                  className={`flex items-center justify-center gap-2 py-2.5 text-xs font-semibold transition-colors ${
                    communityChannel === "telegram"
                      ? "bg-green-500 text-white"
                      : "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Send className="w-4 h-4" />
                  Telegram
                </button>
                <button
                  onClick={() => setCommunityChannel("wechat")}
                  className={`flex items-center justify-center gap-2 py-2.5 text-xs font-semibold transition-colors ${
                    communityChannel === "wechat"
                      ? "bg-green-500 text-white"
                      : "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <MessageCircle className="w-4 h-4" />
                  微信群
                </button>
              </div>

              {communityChannel === "telegram" && (
                <>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                    点击下方按钮，直接加入 Telegram 官方群，和更多投资者一起交流。
                  </p>
                  <a
                    href={tgSafeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex justify-center items-center gap-2 bg-sky-500 hover:bg-sky-600 text-white font-semibold py-3 rounded-xl transition-colors text-sm"
                  >
                    <Send className="w-4 h-4" />
                    进入 Telegram
                  </a>
                </>
              )}

              {communityChannel === "wechat" && (
                <>
                  <img
                    src="/群聊.png"
                    alt="微信群聊二维码"
                    className="w-full rounded-xl mb-4 object-contain"
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                    扫码加入微信群聊，与志同道合的投资者一起交流
                  </p>
                </>
              )}
            </div>

            <button
              onClick={() => handleWechatGroupClose(false)}
              className="w-full mt-4 bg-green-500 hover:bg-green-600 text-white font-semibold py-3 rounded-xl transition-colors text-sm"
            >
              继续浏览
            </button>

            <button
              onClick={() => handleWechatGroupClose(true)}
              className="mt-3 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
            >
              今日不再提示
            </button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ══ SECTION 1: Hero ══════════════════════════════════ */}
      <section className="mx-auto w-[calc(100%-1.5rem)] max-w-6xl overflow-hidden my-4 sm:my-7" data-site-hero>
        <div className="px-4 py-8 sm:p-8 md:p-12">
          <div
            ref={heroFade.ref}
            className={`grid grid-cols-1 items-center gap-10 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-12 transition-all duration-1000 ${heroFade.visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
          >
            {/* 左：图片区域 */}
            <div className="relative flex justify-center">
              <div className="relative aspect-square w-[min(100%,19rem)] lg:w-[min(100%,22rem)]">
                <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-blue-400/20 to-slate-300/25 rotate-3" />
                <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-blue-400/10 to-slate-300/20 -rotate-3" />
                <div className="relative w-full h-full rounded-3xl overflow-hidden border-2 border-white dark:border-slate-800 shadow-lg shadow-blue-200/30 dark:shadow-black/20">
                  <img
                    src="/images/profile/avatar.png"
                    alt="Wise Invest"
                    className="w-full h-full object-cover"
                    onError={e => { e.currentTarget.src = "https://api.dicebear.com/7.x/avataaars/svg?seed=WiseInvest"; }}
                  />
                </div>
                <div className="absolute -bottom-3 -left-2 md:-bottom-4 md:-left-4 bg-white dark:bg-slate-900 rounded-2xl px-3 py-2 md:px-4 md:py-2.5 shadow-lg border border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <span className="text-lg">🚀</span>
                  <div>
                    <div className="text-[10px] md:text-xs text-slate-400">内容创作</div>
                    <div className="text-xs md:text-sm font-bold text-slate-800 dark:text-slate-100">从 2025.08 开始</div>
                  </div>
                </div>
                <div className="absolute -top-3 -right-2 md:-top-4 md:-right-4 bg-white dark:bg-slate-900 rounded-2xl px-3 py-2 md:px-4 md:py-2.5 shadow-lg border border-slate-100 dark:border-slate-800 flex items-center gap-2">
                  <span className="text-lg">📈</span>
                  <div>
                    <div className="text-[10px] md:text-xs text-slate-400">全网粉丝</div>
                    <div className="text-xs md:text-sm font-bold text-slate-800 dark:text-slate-100">{totalFollowersDisplay}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* 右：文字介绍 */}
            <div className="space-y-6">
              <div>
                <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white tracking-tight leading-none mb-4">
                  <WiseWordmark className="!w-[min(100%,23rem)]" />
                </h1>
                <p className="text-base md:text-lg text-slate-500 dark:text-slate-400 leading-relaxed">
                  2025 年 8 月从零开始，专注 Web3 与港美股投资的独立内容创作者。
                </p>
              </div>

              <div className="space-y-3 text-slate-600 dark:text-slate-400 leading-relaxed">
                <p className="text-sm md:text-base">在全网 5 个平台持续输出高质量投资内容，分享理性的投资逻辑、实用的出入金工具，以及 Web3 的前沿机会。</p>
                <p className="text-sm md:text-base">坚信<strong className="text-slate-800 dark:text-slate-200">「普通人也可以通过结构化优势在市场中找到自己的阿尔法」</strong>，并用实盘数据证明这一点。</p>
              </div>

              <div className="grid grid-cols-3 gap-2 md:gap-4 pt-2">
                {[
                  { value: "8", unit: "个月", label: "从零到万粉" },
                  { value: "5", unit: "个平台", label: "同步更新" },
                  { value: totalFollowersDisplay, unit: "", label: "全网粉丝" },
                ].map((stat, i) => (
                  <div key={i} className="p-2.5 md:p-4 text-center" data-site-panel>
                    <div className="text-lg md:text-2xl font-black text-slate-900 dark:text-white">{stat.value}<span className="text-sm font-medium text-slate-400 ml-0.5">{stat.unit}</span></div>
                    <div className="text-[10px] md:text-xs text-slate-400 mt-0.5">{stat.label}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 items-center gap-2 pt-2">
                <a href={getSafeExternalUrl(siteConfig.personalContacts.x)} target="_blank" rel="noopener noreferrer" data-site-action
                  className="inline-flex items-center justify-center whitespace-nowrap gap-2 px-4 py-2 md:py-2.5 rounded-lg font-semibold text-xs md:text-sm transition-colors">
                  <Twitter className="w-4 h-4" /> 关注我
                </a>
                <button
                  onClick={() => setWechatGroupOpen(true)}
                  className="inline-flex items-center justify-center whitespace-nowrap gap-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 px-4 py-2 md:py-2.5 rounded-xl font-semibold text-xs md:text-sm hover:border-green-400 hover:text-green-600 transition-all">
                  <MessageCircle className="w-4 h-4" /> 加入社群
                </button>
                <Link
                  href="/website"
                  className="inline-flex items-center justify-center whitespace-nowrap gap-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 px-4 py-2 md:py-2.5 rounded-xl font-semibold text-xs md:text-sm hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors">
                  <Globe2 className="w-4 h-4" aria-hidden="true" /> 其他网站
                </Link>
                <Link
                  href="/vip/apply"
                  prefetch={false}
                  className={`${vipEntry.cta} ${vipEntry.motion} ${vipEntry.fullWidth} min-h-10 px-4 py-2 md:min-h-11 md:text-sm`}>
                  <span className={vipEntry.crown} aria-hidden="true"><Crown size={15} /></span>{VIP_JOIN_LABEL}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="my-websites" aria-labelledby="my-websites-title" className={siteStyles.section}>
        <div className={siteStyles.sectionInner}>
          <div className={siteStyles.sectionHeader}>
            <div><h2 id="my-websites-title">我的网站</h2><p>把文章里的研究与方法，延伸成可以使用的产品。</p></div>
            <Link href="/website" className={siteStyles.sectionMore}>查看全部网站<ArrowUpRight size={15} aria-hidden="true" /></Link>
          </div>
          <WiseSiteLinks />
          {latestSiteMilestone && (
            <Link
              href={getChangelogPath(latestSiteMilestone.slug)}
              prefetch={false}
              className="group mt-4 flex items-center gap-3 rounded-xl border border-[var(--sample-line)] bg-[var(--sample-paper)] px-3 py-2.5 transition-colors hover:border-[var(--sample-blue-line)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sample-blue-signal)] sm:px-4"
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--sample-blue-tint)] text-[var(--sample-blue-ink)]">
                <History size={17} aria-hidden="true" />
              </span>
              <span className="grid min-w-0 flex-1 gap-0.5">
                <span className="flex flex-wrap items-baseline gap-x-2 text-xs text-[var(--sample-muted)]">
                  <time dateTime={latestSiteMilestone.date}>{formatChangelogDate(latestSiteMilestone.date, false)}</time>
                  <span className="font-semibold text-[var(--sample-blue-ink)]">v{latestSiteMilestone.version}</span>
                </span>
                <span className="text-sm font-semibold leading-snug text-[var(--sample-ink)]">{latestSiteMilestone.title}</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-[var(--sample-link)] group-hover:underline sm:gap-1.5">
                更新历史<ArrowRight size={13} aria-hidden="true" />
              </span>
            </Link>
          )}
        </div>
      </section>

      {/* ══ SECTION 2: 社媒数字 ══════════════════════════════ */}
      <section className="py-10 md:py-20 bg-white dark:bg-slate-900/50">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <div
            ref={socialFade.ref}
            className={`transition-all duration-1000 ${socialFade.visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
          >
            <div className="mb-6 md:mb-10">
              <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mb-3">全网社媒分布</h2>
              <p className="text-slate-500 dark:text-slate-400">点击任意平台卡片，直接访问对应主页</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-6">
              {socials.map((item, idx) => {
                const isModal = "isModal" in item && item.isModal;
                const cardClass = `group relative overflow-hidden p-5 md:p-8 rounded-3xl border ${item.cardTone} transition-all duration-300 hover:-translate-y-1 ${item.color} shadow-sm hover:shadow-xl w-full text-left`;

                const cardInner = (
                  <>
                    <div className="relative z-10">
                      <div className="flex justify-between items-start mb-5 md:mb-8">
                        <div className={`p-3 rounded-2xl transition-colors ${item.bg} ${item.text}`}>
                          <item.Icon className="w-6 h-6" />
                        </div>
                        <div className="flex items-center gap-2">
                          {item.name === "WeChat Group" && (
                            <span className="inline-flex items-center rounded-full bg-green-100 dark:bg-green-900/40 px-2 py-0.5 text-[10px] font-bold tracking-wide text-green-700 dark:text-green-300">LIVE</span>
                          )}
                          <ArrowUpRight className="w-5 h-5 text-slate-300 dark:text-slate-600 group-hover:text-slate-900 dark:group-hover:text-slate-100 transition-colors" />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <div className="text-3xl md:text-4xl font-black text-slate-900 dark:text-slate-50 tracking-tight">
                          {"displayValue" in item && item.displayValue ? (
                            <span className="text-2xl md:text-3xl">{item.displayValue}</span>
                          ) : (
                            <AnimatedNumber value={item.count} />
                          )}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 font-medium flex items-center gap-2">
                          {item.label}
                          {item.name === "WeChat Group" ? (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300 font-semibold">微信扫码进群</span>
                          ) : (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500">{item.name}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    {item.pngPath && (
                      <img src={item.pngPath} alt="" className="absolute -bottom-12 -right-12 w-48 h-48 opacity-[0.08] rotate-12 transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 group-hover:opacity-[0.12] z-0 pointer-events-none grayscale group-hover:grayscale-0" />
                    )}
                  </>
                );

                if (isModal) {
                  return (
                    <button key={idx} onClick={() => setWechatGroupOpen(true)} className={cardClass}>
                      {cardInner}
                    </button>
                  );
                }

                return (
                  <a key={idx} href={getSafeExternalUrl((item as any).link)} target="_blank" rel="noopener noreferrer" className={cardClass}>
                    {cardInner}
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ══ SECTION 3: 增长曲线 ══════════════════════════════ */}
      <section className="py-10 md:py-20 bg-white dark:bg-slate-900/50">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <div
            ref={growthFade.ref}
            className={`transition-all duration-1000 ${growthFade.visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
          >
            <div className="mb-6 md:mb-10">
              <div className="flex items-center gap-2 mb-2">
                <TrendingUp className="w-5 h-5 text-orange-500" />
                <span className="text-orange-500 font-semibold text-sm tracking-widest uppercase">Growth Story</span>
              </div>
              <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mb-3">从零开始的增长轨迹</h2>
              <p className="text-slate-500 dark:text-slate-400">2025 年 8 月从零粉丝起步，目前全网累计 {totalFollowersDisplay} 位关注者</p>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm">
              {chartsMounted ? (
                <ResponsiveContainer width="100%" height={260} minWidth={1}>
                  <LineChart data={growthData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 12, fill: "#94a3b8" }} axisLine={false} tickLine={false} tickFormatter={v => v >= 1000 ? `${v/1000}K` : v} />
                    <Tooltip content={<CustomTooltip />} />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 16 }} />
                    <Line type="monotone" dataKey="twitter" name="Twitter/X" stroke="#0f172a" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
                    <Line type="monotone" dataKey="xiaohongshu" name="小红书" stroke="#ff2442" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
                    <Line type="monotone" dataKey="bilibili" name="Bilibili" stroke="#00a1d6" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
                    <Line type="monotone" dataKey="youtube" name="YouTube" stroke="#ff0000" strokeWidth={2.5} dot={false} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[260px]" aria-hidden="true" />
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 mt-6">
              {[
                { month: "25/09", event: "首月破三千", icon: "🎯" },
                { month: "25/10", event: "Twitter 破万", icon: "🔥" },
                { month: "25/12", event: "Twitter 破两万", icon: "⚡" },
                { month: "26/08", event: "全网突破 9 万", icon: "🚀" },
              ].map((m, i) => (
                <div key={i} className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-4 border border-slate-100 dark:border-slate-700/50 flex items-center gap-3">
                  <span className="text-xl">{m.icon}</span>
                  <div>
                    <div className="text-xs text-slate-400">{m.month}</div>
                    <div className="text-xs md:text-sm font-bold text-slate-800 dark:text-slate-100">{m.event}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══ SECTION 4: 在坚持的事 ════════════════════════════ */}
      <section id="commitments" aria-labelledby="commitments-title" className="py-10 md:py-20">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <div
            ref={commitFade.ref}
            className={`transition-all duration-1000 ${commitFade.visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`}
          >
            <div className="mb-6 md:mb-10">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-orange-500 font-semibold text-sm tracking-widest uppercase">Commitments</span>
              </div>
              <h2 id="commitments-title" className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mb-3">一直在坚持的事</h2>
              <p className="max-w-4xl text-slate-500 leading-relaxed dark:text-slate-400">以文字连接资讯，以视频深化理解，以网站沉淀知识。持续创作、持续构建，陪你从 0 到 1 认识美股、加密货币与资金出海，让学习成为长期成长的力量。</p>
            </div>

            <div className="grid gap-4 md:grid-cols-3 md:gap-4">
              {commitments.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.title} href={item.href}
                    className={`group relative flex h-full w-full flex-col rounded-3xl border ${item.borderColor} ${item.bgColor} p-5 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden`}
                  >
                    <div className="flex items-start gap-3 mb-4">
                      <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${item.color} flex items-center justify-center shadow-lg shrink-0`}>
                        <Icon className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">{item.since}</div>
                        <h3 className="text-base font-black text-slate-900 dark:text-white md:text-lg">{item.title}</h3>
                      </div>
                      <ArrowUpRight className="ml-auto h-4 w-4 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-orange-500 dark:text-slate-600" />
                    </div>
                    <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.desc}</p>
                    <div className="mt-auto border-t border-slate-200/70 pt-4 dark:border-slate-700/70">
                      <p className="text-sm font-medium leading-relaxed text-slate-700 dark:text-slate-200">{item.outcome}</p>
                      <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700 dark:text-orange-400">{item.action}<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" /></span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ══ SECTION 5: 美股投资教程 ══════════════════════════ */}
      <section className="py-10 md:py-20">
        <div className="max-w-6xl mx-auto px-4 md:px-6">
          <div className="mb-6 md:mb-10">
            <div className="flex items-center gap-2 mb-2">
              <BookOpen className="w-5 h-5 text-orange-500" />
              <span className="text-orange-500 font-semibold text-sm tracking-widest uppercase">US Stock Guide</span>
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white mb-3">美股投资教程</h2>
            <p className="text-slate-500 dark:text-slate-400">先选一条适合你的资金路线，再进入学习路线查看完整产品与操作方案</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                step: "01",
                tag: "传统方式",
                tagColor: "bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400",
                title: "传统美股：通过中转卡入金券商",
                desc: "适合习惯使用传统券商的人。先解决资金中转，再把资金汇入美股券商账户。",
                flow: ["国内资金", "中转卡 / 港卡 / 美卡", "美股券商"],
                href: "/roadmap?route=traditional-us-stocks",
                accent: "from-orange-400 to-orange-500",
                border: "border-orange-200 dark:border-orange-800/40",
                bg: "bg-orange-50/50 dark:bg-orange-900/10",
              },
              {
                step: "02",
                tag: "链上方式",
                tagColor: "bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400",
                title: "链上美股：从法币入金到链上产品",
                desc: "适合已经使用加密平台的人。通过 OTC / C2C 完成入金，再选择链上美股产品。",
                flow: ["支付宝 / 微信", "币安 / 欧易 OTC · C2C", "链上美股产品"],
                href: "/roadmap?route=onchain-us-stocks",
                accent: "from-blue-400 to-sky-500",
                border: "border-blue-200 dark:border-blue-800/40",
                bg: "bg-blue-50/50 dark:bg-blue-900/10",
              },
            ].map((item, i) => (
              <Link
                key={i}
                href={item.href}
                className={`group relative rounded-3xl border ${item.border} ${item.bg} p-5 md:p-8 hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden`}
              >
                <div className="flex items-start justify-between mb-5">
                  <div className={`text-4xl md:text-5xl font-black text-transparent bg-clip-text bg-gradient-to-br ${item.accent} opacity-20 select-none leading-none`}>
                    {item.step}
                  </div>
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${item.tagColor}`}>{item.tag}</span>
                </div>
                <h3 className="text-base md:text-lg font-black text-slate-900 dark:text-white leading-snug mb-3 group-hover:text-orange-700 dark:group-hover:text-orange-400 transition-colors">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed mb-6">
                  {item.desc}
                </p>
                <div className="flex flex-wrap items-center gap-2 mb-6" aria-label={`${item.title}资金流程`}>
                  {item.flow.map((flowStep, flowIndex) => (
                    <div key={flowStep} className="contents">
                      <span className="rounded-full border border-white/80 dark:border-slate-700 bg-white/75 dark:bg-slate-900/60 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-sm">
                        {flowStep}
                      </span>
                      {flowIndex < item.flow.length - 1 && (
                        <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">→</span>
                      )}
                    </div>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 text-sm font-semibold text-orange-600 dark:text-orange-400">
                  <span>查看完整学习路线</span>
                  <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ══ SECTION 6: 联系 ══════════════════════════════════ */}
      <section className="py-10 md:py-20 bg-white dark:bg-slate-900/50">
        <div className="max-w-3xl mx-auto px-4 md:px-6 text-center">
          <h3 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-slate-50 mb-3">想要建立商务合作？</h3>
          <p className="mb-6 text-sm leading-relaxed text-slate-500 dark:text-slate-400 sm:text-base">
            无论是项目推广、工具开发还是深度投研，<span className="inline-block">都可以通过推特或 Telegram 联系我。</span>
          </p>
          <div className="mx-auto grid max-w-sm grid-cols-1 gap-3 min-[360px]:grid-cols-2">
            <a href={getSafeExternalUrl(siteConfig.personalContacts.x)} target="_blank" rel="noopener noreferrer"
              data-site-action className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-2 text-sm font-bold transition-colors sm:text-base">
              <Twitter className="h-4 w-4" aria-hidden />
              推特联系我
            </a>
            <a href={getSafeExternalUrl(siteConfig.personalContacts.telegram)} target="_blank" rel="noopener noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-[var(--sample-blue-line)] bg-[var(--sample-blue-tint)] px-2 text-sm font-bold text-[var(--sample-blue-ink)] transition-colors hover:border-[var(--site-action)] sm:text-base">
              <Send className="h-4 w-4" aria-hidden />
              Telegram 联系我
            </a>
          </div>
        </div>
      </section>

    </div>
  );
}
