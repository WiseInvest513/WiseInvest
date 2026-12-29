import type { Metadata } from "next";
import { Inter, Nunito, Playfair_Display } from "next/font/google";
import "./globals.css";
import { VipCardArrival } from "@/components/vip-card-arrival";
import { Navbar } from "@/components/navbar";
import { SiteActions } from "@/components/site-actions";
import { A7sScripts } from "@/components/a7s-scripts";
import { Footer } from "@/components/footer";
import { SiteContent } from "@/components/site-content";
import { Toaster } from "sonner";
import { ThemeProvider } from "@/components/theme-provider";
import Script from "next/script";
// 春节烟花效果，下次春节再启用
// import { SingleFireworkOverlay } from "@/components/effects/Fireworks";
import { siteConfig } from "@/lib/config";
import { Analytics } from "@vercel/analytics/next";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: `${siteConfig.name} - 专业的投资内容平台`,
  description: siteConfig.description,
  metadataBase: new URL(siteConfig.baseUrl),
  applicationName: siteConfig.name,
  authors: [{ name: siteConfig.name, url: siteConfig.baseUrl }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  keywords: [
    "Wise Invest",
    "美股投资",
    "指数基金",
    "ETF",
    "定投",
    "Web3",
    "港美股开户",
    "虚拟 U 卡",
  ],
  alternates: {
    canonical: siteConfig.baseUrl,
    types: {
      "application/rss+xml": siteConfig.url("/feed.xml"),
    },
  },
  icons: {
    icon: [
      { url: "/favicon-32.png?v=orbit-c1", type: "image/png", sizes: "32x32" },
      { url: "/wise-invest-icon.svg?v=orbit-c1", type: "image/svg+xml", sizes: "any" },
    ],
    shortcut: "/wise-invest-icon.svg?v=orbit-c1",
    apple: "/apple-touch-icon.png?v=orbit-c1",
  },
  openGraph: {
    title: `${siteConfig.name} - 专业的投资内容平台`,
    description: siteConfig.description,
    url: siteConfig.baseUrl,
    siteName: siteConfig.name,
    locale: "zh_CN",
    type: "website",
    images: [{ url: siteConfig.defaultOgImage, alt: siteConfig.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteConfig.name} - 专业的投资内容平台`,
    description: siteConfig.description,
    images: [siteConfig.defaultOgImage],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: siteConfig.name,
    url: siteConfig.baseUrl,
    logo: siteConfig.url("/wise-invest-icon.svg"),
    sameAs: ["https://x.com/WiseInvest513", "https://www.youtube.com/@WiseInvest513", "https://t.me/WiseInvest513Chat"],
  };

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: siteConfig.name,
    url: siteConfig.baseUrl,
    inLanguage: "zh-CN",
    description: siteConfig.description,
  };

  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <meta name="referrer" content="strict-origin-when-cross-origin" />
        <A7sScripts />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
        />
      </head>
      <body className={`${inter.variable} ${nunito.variable} ${playfair.variable} font-sans antialiased min-h-screen flex flex-col relative`}>
        {/* Grain Texture Overlay */}
        <div aria-hidden="true" className="fixed inset-0 hidden pointer-events-none z-[9999] opacity-[0.015] dark:opacity-[0.03] md:block" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 400 400' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          backgroundSize: '200px 200px',
        }} />
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange={false}
        >
          {/* 春节烟花：下次春节取消注释 */}
          {/* <SingleFireworkOverlay /> */}
          <Navbar />
          <SiteContent>{children}</SiteContent>
          <Footer />
          <Script id="wise-global-popup-script" src="/wise-popup.js" strategy="afterInteractive" data-site="main" data-config-url="/api/public/popup" />
          <Toaster position="bottom-right" richColors />
          <Analytics />
          <VipCardArrival />
        </ThemeProvider>
        <SiteActions />
      </body>
    </html>
  );
}
