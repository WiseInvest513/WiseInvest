import Link from "next/link";
import { notFound } from "next/navigation";
import { AccountMembershipPanel, getPreviewMembershipTier } from "@/app/account/account-membership-panel";
import { AccountSectionShell } from "@/app/account/account-section-shell";
import { BindingForm } from "@/app/account/vip/binding-form";
import { isDevPreviewEnabled } from "@/lib/identity/dev-preview";
import { getVipApplicationOptions } from "@/lib/vip/application-options";
import { accountPreviewPerson } from "../preview-person";

export const dynamic = "force-dynamic";
export const metadata = { title: "会员中心本地演示 | Wise Invest", robots: { index: false, follow: false } };

const previewPath = "/dev/preview/account/vip";

export default async function PreviewAccountVip({ searchParams }: { searchParams: Promise<{ tier?: string | string[]; partner?: string | string[] }> }) {
  if (process.env.NODE_ENV !== "development" || !isDevPreviewEnabled()) notFound();
  const params = await searchParams;
  const tier = getPreviewMembershipTier(params.tier);
  const options = tier === "MEMBER" ? await getVipApplicationOptions() : [];
  const selected = options.find(partner => partner.slug === params.partner);
  const person = { ...accountPreviewPerson, membershipTier: tier };
  const entitlementKeys = tier === "VIP_PLUS" ? ["vip_group", "vip_plus"] : tier === "VIP" ? ["vip_group"] : [];
  const currentHref = tier === "MEMBER" ? previewPath : `${previewPath}?tier=${tier === "VIP" ? "vip" : "svip"}`;
  return (
    <AccountSectionShell person={person} active="vip" preview>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">会员中心</h1>
        <nav aria-label="切换会员演示" className="flex flex-wrap gap-1.5">
          {([["普通用户", ""], ["VIP", "?tier=vip"], ["SVIP", "?tier=svip"]] as const).map(([label, query]) => {
            const href = previewPath + query;
            return <Link key={label} href={href} aria-current={currentHref === href ? "page" : undefined}
              className="rounded-lg border border-[var(--sample-line)] bg-[var(--sample-paper)] px-3 py-2 text-sm aria-[current=page]:border-[var(--sample-blue-line)] aria-[current=page]:bg-[var(--sample-blue-tint)] aria-[current=page]:text-[var(--sample-blue-ink)]">{label}</Link>;
          })}
        </nav>
      </header>
      <AccountMembershipPanel tier={tier} details={{ entitlementKeys }} previewHref={currentHref} />
      {tier === "MEMBER" ? (
        <section id="application" className="scroll-mt-24 rounded-2xl border border-[var(--sample-line)] bg-[var(--sample-paper)]">
          <header className="border-b border-[var(--sample-line)] p-5">
            <h2 className="font-bold">会员申请演示</h2>
            <p className="mt-1 text-sm text-[var(--sample-muted)]">可以试填申请资料。此页为本地示例，提交按钮已停用。</p>
          </header>
          <BindingForm key={selected?.slug ?? "choose"} preview signedIn partners={options} initialPartnerSlug={selected?.slug} />
        </section>
      ) : (
        <section id="member-benefits" className="scroll-mt-24 rounded-2xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-5">
          <h2 className="font-bold">会员联系信息</h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-[var(--sample-muted)]">个人微信号</dt><dd className="mt-1 font-semibold">WisePreview520</dd></div>
            <div><dt className="text-[var(--sample-muted)]">所在城市</dt><dd className="mt-1 font-semibold">上海</dd></div>
          </dl>
          <p className="mt-4 text-sm text-[var(--sample-muted)]">正式账户可在个人资料修改联系信息，并在会员中心查看已开通的权益。</p>
        </section>
      )}
    </AccountSectionShell>
  );
}
