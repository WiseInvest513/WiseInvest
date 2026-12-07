import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";
import { virtualCardProducts } from "./data";
import CardPageClient from "./card-page-client";
import { CardSearchAnswer, CardSearchFaq } from "./card-search-answer";

export const metadata: Metadata = {
  title: "虚拟 U 卡（U卡）资料库：大陆开卡、支付绑定与费率对照 - Wise Invest",
  description: "U卡、USDT卡、加密卡是同一类。人在大陆先核能不能申请，再比开卡成本和消费费率；按选卡、KYC、充值、绑定订阅四步办理，并对照各卡教程。",
  keywords: ["虚拟 U 卡", "U卡", "U card", "U 卡申请", "大陆用户虚拟卡", "AI 订阅卡", "Apple Pay", "支付宝", "微信支付", "MPCard", "Bitget Wallet Card", "SafePal Card", "BenPay"],
  alternates: {
    canonical: siteConfig.url("/card"),
  },
  openGraph: {
    title: "虚拟 U 卡（U卡）资料库：大陆开卡、支付绑定与费率对照 - Wise Invest",
    description: "U卡、USDT卡、加密卡是同一类。人在大陆先核能不能申请，再比开卡成本和消费费率；按选卡、KYC、充值、绑定订阅四步办理，并对照各卡教程。",
    url: siteConfig.url("/card"),
    siteName: siteConfig.name,
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "虚拟 U 卡（U卡）资料库：大陆开卡、支付绑定与费率对照 - Wise Invest",
    description: "U卡、USDT卡、加密卡是同一类。人在大陆先核能不能申请，再比开卡成本和消费费率；按选卡、KYC、充值、绑定订阅四步办理，并对照各卡教程。",
  },
};

export default function CardPage() {
  const cardJsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "虚拟 U 卡（U卡）资料库：大陆开卡、支付绑定与费率对照",
    description: "对照各类虚拟 U 卡（U卡）的开卡条件、邀请码、支付绑定和费率，并按选卡、认证、充值、绑定四步进入教程。",
    url: siteConfig.url("/card"),
    itemListElement: virtualCardProducts.map((product, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: product.name,
      description: `${product.issuer}：${product.usage}`,
      url: siteConfig.url("/card"),
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(cardJsonLd) }}
      />
      <div className="relative min-h-screen bg-slate-50 dot-grid dot-grid-light dark:bg-slate-950">
        <div className="relative z-[1] mx-auto max-w-7xl px-4 pt-6 md:px-6 md:pt-8">
          <CardSearchAnswer />
        </div>
        <CardPageClient />
        <CardSearchFaq />
      </div>
    </>
  );
}
