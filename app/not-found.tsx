import type { Metadata } from "next";
import Link from "next/link";
import { ChevronDown, Gift, House, MessageCircle } from "lucide-react";
import { CopyTextButton } from "@/components/copy-text-button";
import { WechatQrImage } from "@/components/wechat-qr-image";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: "404 · 页面未找到 | Wise Invest",
  description: "这部分内容我们网站还没有哦。返回首页、查看福利，或联系我们提出建议。",
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className={styles.page}>
      <section className={styles.card} aria-labelledby="not-found-title">
        <div className={styles.status}>404<span>页面未找到</span></div>
        <h1 id="not-found-title">你似乎来到了一个荒芜的区域</h1>
        <p className={styles.description}>这部分内容我们网站还没有哦。<br />先回首页逛逛，或者看看为你整理的福利吧。</p>
        <div className={styles.actions}>
          <Link className={`${styles.action} ${styles.primary}`} href="/">
            <House size={17} aria-hidden="true" />返回首页
          </Link>
          <Link className={styles.action} href="/perk">
            <Gift size={17} aria-hidden="true" />查看福利
          </Link>
        </div>
        <div className={styles.feedback}>
          <p>如果你觉得网站应该有这部分内容，欢迎添加我们的联系方式，向我们提出建议。</p>
          <details className={styles.contact}>
            <summary>
              <MessageCircle size={17} aria-hidden="true" />
              添加微信，提出建议
              <ChevronDown size={15} className={styles.chevron} aria-hidden="true" />
            </summary>
            <div className={styles.contactBody}>
              <div className={styles.qr}><WechatQrImage /></div>
              <div className={styles.contactInfo}>
                <p>扫码添加微信，告诉我们<br />你希望看到的内容或功能。</p>
                <span className={styles.wechatId}>WiseInvest520</span>
                <CopyTextButton value="WiseInvest520" className={styles.copyButton}>复制微信号</CopyTextButton>
              </div>
            </div>
          </details>
        </div>
      </section>
    </div>
  );
}
