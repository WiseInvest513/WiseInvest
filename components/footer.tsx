"use client";

import Link from "next/link";
import { siteConfig } from "@/lib/config";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Crown, Send } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import styles from "./footer.module.css";
import { WiseWordmark } from "./wise-wordmark";
import vipEntry from "./vip-entry.module.css";

const learningColumns = [
  [
    ["新手入门", "/start"], ["学习路线", "/roadmap"], ["文章目录", "/articles"], ["市场日历", "/market-calendar"], ["我的市场手记", "/daily"], ["产品平台", "/platforms"],
    ["投资工具", "/tools"],
  ],
  [
    ["产品福利指南", "/get"], ["福利中心", "/perk"], ["财富中心", "/wealth"], ["VIP 中心", "/vip"],
    ["问答中心", "/questions"], ["更新历史", "/changelog"],
  ],
] as const;

const popularTutorials = [
  ["指数投资", "/articles/index"], ["港美股券商开户", "/articles/broker"],
  ["境外银行开户", "/articles/bank"], ["交易所注册入金", "/articles/crypto"], ["虚拟 U 卡教程", "/articles/vcard"],
] as const;

const ecosystem = [
  { name: "WiseTicks", detail: "基金查询、额度与溢价", href: "https://www.wise-etf.com/", icon: "wiseticks-icon.svg" },
  { name: "Wise HOLD", detail: "机构持仓与投资研究", href: "https://www.wise-hold.com/", icon: "wise-hold.svg" },
  { name: "Wise VIP", detail: "会员权益与免费加入方式", href: "https://vip.wise-invest.org/join", vip: true },
];

const social = [
  { name: "X", href: siteConfig.personalContacts.x, icon: "x.svg" },
  { name: "YouTube", href: "https://www.youtube.com/@WiseInvest513", icon: "youtube.svg" },
  { name: "小红书", href: "https://www.xiaohongshu.com/user/profile/6373a8ba0000000024014988", icon: "xiaohongshu.svg" },
  { name: "哔哩哔哩", href: "https://space.bilibili.com/347066091", icon: "bilibili.svg" },
  { name: "Telegram", href: siteConfig.personalContacts.telegram, icon: null },
];

const wechatImage = "/images/footer/qingbian-wechat.png";
const wechatPreview = "/images/footer/qingbian-wechat-preview.webp";

function FooterLinks({ links }: { links: readonly (readonly [string, string])[] }) {
  return links.map(([label, href]) => (
    <li key={href}><Link href={href} prefetch={false} className={styles.link}>{label}</Link></li>
  ));
}

export function Footer() {
  const pathname = usePathname();
  if (pathname === "/admin/point" || pathname?.startsWith("/admin/point/")) return null;

  return (
    <footer id="site-footer" className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.columns}>
          <div className={styles.intro}>
            <Link href="/" aria-label="Wise Invest 首页" className={styles.brand}>
              <img src="/wise-invest-icon.svg?v=orbit-c1" width="36" height="36" alt="" />
              <WiseWordmark />
            </Link>
            <p>从认识指数、读懂美股，到使用加密工具、理清跨境账户与资金路径。</p>
          </div>
          <nav className={styles.learning} aria-labelledby="footer-learning-title">
            <h2 id="footer-learning-title">学习与工具</h2>
            <div className={styles.learningLinks}>
              {learningColumns.map(links => (
                <ul key={links[0][1]}><FooterLinks links={links} /></ul>
              ))}
            </div>
          </nav>
          <nav aria-label="热门教程">
            <h2>热门教程</h2>
            <ul><FooterLinks links={popularTutorials} /></ul>
          </nav>
          <nav aria-label="我的生态" className={styles.ecosystem}>
            <h2>我的生态</h2>
            <ul>{ecosystem.map(site => (
              <li key={site.href}>
                <a href={site.href} className={site.vip ? `${styles.site} ${vipEntry.motion}` : styles.site} target="_blank" rel="noopener noreferrer">
                  {site.vip
                    ? <span className={`${vipEntry.crown} ${styles.vipMark}`} aria-hidden="true"><Crown size={15} /></span>
                    : <img src={`/images/footer/${site.icon}`} width="28" height="28" alt="" loading="lazy" />}
                  <span><strong>{site.name} <ArrowUpRight size={12} aria-hidden="true" /></strong><small>{site.detail}</small></span>
                </a>
              </li>
            ))}</ul>
            <Link href="/website" prefetch={false} className={styles.link}>查看全部网站 <ArrowUpRight size={12} aria-hidden="true" /></Link>
          </nav>
          <nav aria-label="我的社媒平台" className={styles.social}>
            <h2>我的社媒平台</h2>
            <ul>{social.map(item => (
              <li key={item.name}>
                <a href={item.href} className={styles.link} target="_blank" rel="noopener noreferrer">
                  {item.icon ? <img src={`/images/footer/${item.icon}`} width="18" height="18" alt="" loading="lazy" /> : <Send size={18} color="#2585b6" aria-hidden="true" />}
                  {item.name}
                </a>
              </li>
            ))}</ul>
            <Dialog>
              <DialogTrigger asChild>
                <button type="button" className={styles.wechat} aria-label="查看庆辩微信公众号二维码大图">
                  <img src={wechatPreview} width="364" height="133" alt="" loading="lazy" decoding="async" />
                  <span>公众号 · 庆辩 <span>查看大图</span></span>
                </button>
              </DialogTrigger>
              <DialogContent className="w-[calc(100%-2rem)] max-w-xl rounded-xl">
                <DialogHeader>
                  <DialogTitle>微信公众号 · 庆辩</DialogTitle>
                  <DialogDescription>用微信扫描二维码，或搜索「庆辩」关注公众号。</DialogDescription>
                </DialogHeader>
                <img src={wechatImage} width="1710" height="624" alt="庆辩微信公众号二维码" className="h-auto w-full rounded-lg" />
              </DialogContent>
            </Dialog>
          </nav>
        </div>
        <div className={styles.legal}>
          <p>© 2026 WiseInvest 美股、指数、加密、出海一站式学习平台</p>
          <p>内容仅供参考，不构成任何投资建议。</p>
        </div>
      </div>
    </footer>
  );
}
