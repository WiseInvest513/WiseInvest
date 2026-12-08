import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { DcaBattingZone } from "@/components/tools/DcaBattingZone";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "DCA - Wise Invest",
  description:
    "持续追踪 BTC、ETH 与 QQQ 的近52周回撤，识别常规定投、击球区与深度击球区。",
  alternates: {
    canonical: siteConfig.url("/DCA"),
  },
  openGraph: {
    title: "DCA - Wise Invest",
    description: "BTC、ETH、QQQ 持续定投与回撤击球区",
    url: siteConfig.url("/DCA"),
  },
};

export default function DcaPage() {
  return (
    <div data-site-canvas className="min-h-screen py-5 md:py-8">
      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <Link
          href="/"
          className="mb-5 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-[var(--sample-link)] transition-colors hover:bg-[var(--sample-blue-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <ArrowLeft className="h-4 w-4" />
          返回首页
        </Link>
        <DcaBattingZone />
      </div>
    </div>
  );
}
