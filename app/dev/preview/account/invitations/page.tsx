import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccountInvitationsView } from "@/app/account/invitations/account-invitations-view";
import { getInvitationPreviewReport } from "@/app/account/invitations/preview-data";
import { getAccountReportOptions, type InvitationSearchParams } from "@/app/account/invitations/presentation";
import { isDevPreviewEnabled } from "@/lib/identity/dev-preview";
import { getAccountSiteUpdates } from "@/lib/account-site-updates";
import { AccountSectionShell } from "@/app/account/account-section-shell";
import { accountPreviewPerson } from "../preview-person";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "邀请奖励预览 | Wise Invest", robots: { index: false, follow: false } };

export default async function AccountInvitationsPreview({ searchParams }: { searchParams: Promise<InvitationSearchParams> }) {
  if (process.env.NODE_ENV !== "development" || !isDevPreviewEnabled()) notFound();
  const { tab, vipOnly } = getAccountReportOptions(await searchParams);
  return (
    <AccountSectionShell person={accountPreviewPerson} active="invitations" preview>
      <AccountInvitationsView path="/dev/preview/account/invitations"
        report={getInvitationPreviewReport(tab, vipOnly)} siteUpdates={getAccountSiteUpdates()} />
    </AccountSectionShell>
  );
}
