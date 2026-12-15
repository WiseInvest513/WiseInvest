import Image from "next/image";
import { ArrowUpRight, Crown, Globe2 } from "lucide-react";

import { wiseSites as sites, type WiseSite } from "@/lib/wise-sites";
import { AboutSectionNav } from "@/components/about-section-nav";
import vipEntry from "@/components/vip-entry.module.css";
import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";

export const metadata: Metadata = {
  title: "我的网站 - Wise Invest",
  description: "Wise Invest 的独立产品与网站：指数投资、新股、产业链、加密工具及会员内容。",
  alternates: { canonical: siteConfig.url("/website") },
};

const siteImageSizes = "(min-width: 1280px) 300px, (min-width: 1024px) calc((100vw - 80px) / 3), (min-width: 768px) calc((100vw - 64px) / 2), (min-width: 640px) calc((100vw - 48px) / 2), calc(100vw - 32px)";

function SiteCard({ site, priority }: { site: WiseSite; priority: boolean }) {
  const isVip = site.name === "Wise VIP";
  const card = (
    <div data-site-panel className="overflow-hidden transition-colors group-hover:border-[var(--sample-blue-signal)]">
      <div className="relative aspect-[4/3] border-b border-[var(--sample-line)] bg-white">
        <Image
          src={site.image}
          alt={`${site.name} 产品场景`}
          fill
          priority={priority}
          sizes={siteImageSizes}
          className={`object-contain ${site.comingSoon ? "saturate-[0.82]" : ""}`}
        />
      </div>
      <div className="flex min-h-[112px] items-start justify-between gap-2 p-4">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-[var(--sample-ink)]">{site.name}</h2>
          <p className="mt-1 text-xs leading-5 text-[var(--sample-muted)]">{site.desc}</p>
          {site.comingSoon && (
            <span className="mt-2 inline-block rounded-md border border-[var(--sample-orange-line)] bg-[var(--sample-orange-tint)] px-2 py-0.5 text-[11px] text-[var(--sample-orange-ink)]">
              即将上线
            </span>
          )}
        </div>
        {site.url && (isVip
          ? <span className={vipEntry.crown} aria-hidden="true"><Crown size={16} /></span>
          : <span data-site-tile><ArrowUpRight aria-hidden /></span>)}
      </div>
    </div>
  );

  const wrapperClass = "group block min-w-0 rounded-[var(--site-radius)] focus-visible:outline focus-visible:outline-2";

  if (site.url) {
    return (
      <a href={site.url} target="_blank" rel="noopener noreferrer" className={isVip ? `${wrapperClass} ${vipEntry.motion}` : wrapperClass} aria-label={`访问 ${site.name}：${site.url}`} data-list-lift="card">
        {card}
      </a>
    );
  }

  return (
    <div className={`${wrapperClass} cursor-default`} aria-label={`${site.name}，即将上线`}>
      {card}
    </div>
  );
}

export default function WebsitePage() {
  return (
    <div className="min-h-screen pb-12 pt-6 md:pb-16 md:pt-8" data-site-canvas>

      <div className="relative z-10 mx-auto w-full max-w-[1280px] px-4 md:px-6">
        <AboutSectionNav active="websites" />
        <header data-site-hero className="mb-5 flex items-center gap-4 p-5 md:p-7">
          <span data-site-tile><Globe2 aria-hidden /></span>
          <div>
            <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Wise 系列网站</h1>
            <p className="mt-2 text-sm text-[var(--sample-muted)]">{sites.length} 个 Wise Invest 独立产品</p>
          </div>
        </header>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label="Wise 系列产品">
          {sites.map((site, index) => (
            <SiteCard key={site.name} site={site} priority={index === 0} />
          ))}
        </section>

      </div>
    </div>
  );
}
