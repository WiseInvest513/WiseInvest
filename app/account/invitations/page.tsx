import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentWiseUser } from "@/lib/identity/current-user";
import { getAccountSiteUpdates } from "@/lib/account-site-updates";
import { isDevPreviewEnabled } from "@/lib/identity/dev-preview";
import { getOrCreateInvitationCode } from "@/lib/invitations/codes";
import { getPrisma } from "@/lib/prisma";
import { getAccountInvitations } from "@/lib/invitations/queries";
import { AccountInvitationsView } from "./account-invitations-view";
import { AccountSectionShell } from "../account-section-shell";
import { getInvitationPreviewReport } from "./preview-data";
import { getAccountReportOptions, type InvitationSearchParams } from "./presentation";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "邀请奖励 | Wise Invest", robots: { index: false, follow: false } };

export default async function AccountInvitationsPage({ searchParams }: { searchParams: Promise<InvitationSearchParams> }) {
  const [user, params] = await Promise.all([getCurrentWiseUser(), searchParams]);
  if (!user) redirect("/login?callbackUrl=%2Faccount%2Finvitations");
  const options = getAccountReportOptions(params);
  if (user.id === "dev_mock_user") {
    if (process.env.NODE_ENV !== "development" || !isDevPreviewEnabled()) notFound();
    return (
      <AccountSectionShell person={user} active="invitations">
        <AccountInvitationsView report={getInvitationPreviewReport(options.tab, options.vipOnly)} siteUpdates={getAccountSiteUpdates()} />
      </AccountSectionShell>
    );
  }
  const [report, invitationCode] = await Promise.all([
    getAccountInvitations(user.id, options),
    getOrCreateInvitationCode(getPrisma(), user.id),
  ]);
  return (
    <AccountSectionShell person={user} active="invitations">
      <AccountInvitationsView report={report} invitationCode={invitationCode} siteUpdates={getAccountSiteUpdates()}
        appliedId={typeof params.applied === "string" ? params.applied : undefined} />
    </AccountSectionShell>
  );
}
