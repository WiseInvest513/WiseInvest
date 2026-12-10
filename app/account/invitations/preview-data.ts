import { INVITATION_REWARD_AMOUNT } from "@/lib/invitations/constants";
import type { InvitationTab } from "@/lib/invitations/queries";
import type { AccountInvitationReport } from "./account-invitations-view";

const currency = "演示单位";
const amount = INVITATION_REWARD_AMOUNT;
const inviterWiseId = "本地示例";
const referrals: AccountInvitationReport["referrals"] = [
  { registeredId: "demo-04", invitedWiseId: "YD···0004", invitedName: "周宁", membershipTier: "MEMBER", status: "REGISTERED", registeredAt: new Date("2026-12-10T01:00:00Z"), approvedAt: null, amount: null, currency: null, inviterWiseId, withdrawalId: null },
  { registeredId: "demo-03", invitedWiseId: "YD···0003", invitedName: "李安", membershipTier: "VIP", status: "AVAILABLE", registeredAt: new Date("2026-12-08T07:00:00Z"), approvedAt: new Date("2026-12-09T06:00:00Z"), amount, currency, inviterWiseId, withdrawalId: null },
  { registeredId: "demo-02", invitedWiseId: "YD···0002", invitedName: "陈言", membershipTier: "VIP_PLUS", status: "PENDING", registeredAt: new Date("2026-12-03T05:00:00Z"), approvedAt: new Date("2026-12-05T02:00:00Z"), amount, currency, inviterWiseId, withdrawalId: "示例申请-02" },
  { registeredId: "demo-01", invitedWiseId: "YD···0001", invitedName: null, membershipTier: "VIP", status: "SETTLED", registeredAt: new Date("2026-11-21T02:00:00Z"), approvedAt: new Date("2026-11-23T03:00:00Z"), amount, currency, inviterWiseId, withdrawalId: "示例申请-01" },
];

const withdrawals: AccountInvitationReport["withdrawals"] = [
  { id: "示例申请-02", status: "PENDING", amount, currency, inviterWiseId, requestedAt: new Date("2026-12-06T03:00:00Z"), reviewedAt: null, reviewerWiseId: null, note: null, contact: null },
  { id: "示例申请-01", status: "SETTLED", amount, currency, inviterWiseId, requestedAt: new Date("2026-11-24T08:00:00Z"), reviewedAt: new Date("2026-11-26T06:00:00Z"), reviewerWiseId: null, note: "本地示例：人工结算已登记。", contact: null },
];

export function getInvitationPreviewReport(tab: InvitationTab, vipOnly = false): AccountInvitationReport {
  const filterByVip = tab === "referrals" && vipOnly;
  const matchingReferrals = filterByVip ? referrals.filter(row => row.membershipTier !== "MEMBER") : referrals;
  return {
    tab, page: 1, pageSize: 20, vipOnly: filterByVip,
    total: tab === "referrals" ? matchingReferrals.length : withdrawals.length,
    referrals: tab === "referrals" ? matchingReferrals : [],
    withdrawals: tab === "withdrawals" ? withdrawals : [],
    clicks: 21, registrations: referrals.length, vips: 3,
    monthly: {
      current: { startDay: "2026-12-01", endDay: "2026-12-11", clicks: 14, registrations: 3, vips: 2 },
      previous: { startDay: "2026-11-01", endDay: "2026-11-11", clicks: 5, registrations: 0, vips: 0 },
    },
    balances: [{ currency, available: amount, pending: amount, settled: amount }],
    configuredCurrency: null, contactConfigured: false, contact: null,
  };
}
