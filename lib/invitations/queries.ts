import type { MembershipTier, Prisma } from "@prisma/client";
import { getPrisma } from "@/lib/prisma";
import { getInvitationRewardCurrency } from "./ledger";
import { getMonthlyInvitationActivity } from "./monthly";
import { getInvitationPayoutContact } from "./payout-contact";

export type InvitationTab = "referrals" | "withdrawals";
type ListOptions = { tab?: InvitationTab; page?: number };
type WithdrawalStatus = "PENDING" | "SETTLED" | "REJECTED";
type ReferralStatus = "REGISTERED" | "AVAILABLE" | "PENDING" | "SETTLED";

type ReferralRow = {
  registeredId: string;
  invitedWiseId: string;
  invitedName?: string | null;
  inviterWiseId: string;
  membershipTier: MembershipTier;
  registeredAt: Date;
  admin?: { invitedUserId: string; inviterId: string; attributedAt: Date };
  approvedAt: Date | null;
  amount: number | null;
  currency: string | null;
  status: ReferralStatus;
  withdrawalId: string | null;
};

type WithdrawalRow = {
  id: string;
  inviterWiseId: string;
  amount: number;
  currency: string;
  status: WithdrawalStatus;
  requestedAt: Date;
  reviewedAt: Date | null;
  reviewerWiseId: string | null;
  note: string | null;
  contact: string | null;
};

type Balance = { currency: string | null; available: number; pending: number; settled: number };
type InvitationReport = {
  tab: InvitationTab; page: number; pageSize: number; total: number;
  vipOnly: boolean;
  referrals: ReferralRow[]; withdrawals: WithdrawalRow[];
};

export function emptyInvitationReport(tab: InvitationTab = "referrals"): InvitationReport {
  return { tab, page: 1, pageSize: 20, total: 0, vipOnly: false, referrals: [], withdrawals: [] };
}

const wiseId = { select: { wiseUserId: true } } as const;

async function readPage(
  tx: Prisma.TransactionClient,
  options: ListOptions,
  referralFilter: Prisma.InvitationWhereInput,
  withdrawalFilter: Prisma.InvitationWithdrawalWhereInput,
  personal: boolean,
) {
  const report = emptyInvitationReport(options.tab);
  const listWithdrawals = report.tab === "withdrawals";
  report.total = listWithdrawals
    ? await tx.invitationWithdrawal.count({ where: withdrawalFilter })
    : await tx.invitation.count({ where: referralFilter });
  const requested = Number.isSafeInteger(options.page) ? (options.page as number) : 1;
  report.page = Math.max(1, Math.min(requested, Math.ceil(report.total / report.pageSize)));
  const pagination = { take: report.pageSize, skip: (report.page - 1) * report.pageSize };
  if (listWithdrawals) {
    const rows = await tx.invitationWithdrawal.findMany({
      where: withdrawalFilter, ...pagination, orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      select: { id: true, amount: true, currency: true, status: true, createdAt: true, reviewedAt: true,
        reviewNote: true, payoutContact: true, user: wiseId, reviewedBy: personal ? false : wiseId },
    });
    report.withdrawals = rows.map((row) => ({
      id: row.id, inviterWiseId: row.user.wiseUserId, amount: Number(row.amount), currency: row.currency,
      status: row.status, requestedAt: row.createdAt, reviewedAt: row.reviewedAt,
      reviewerWiseId: row.reviewedBy?.wiseUserId ?? null, note: row.reviewNote, contact: row.payoutContact,
    }));
    return report;
  }
  const configuredCurrency = getInvitationRewardCurrency();
  const rows = await tx.invitation.findMany({
    where: referralFilter, ...pagination, orderBy: [{ createdAt: "desc" }, { invitedUserId: "desc" }],
    select: { clickId: true, createdAt: true, invitedUserId: !personal, inviterId: !personal,
      invitedUser: { select: { wiseUserId: true, membershipTier: true, name: personal, createdAt: !personal } }, inviter: wiseId,
      reward: { select: { amount: true, currency: true, approvedAt: true, withdrawalId: true,
        withdrawal: { select: { status: true } } } } },
  });
  report.referrals = rows.map((row) => {
    const { reward } = row;
    const payout = reward?.withdrawal?.status;
    const id = row.invitedUser.wiseUserId;
    return {
      registeredId: row.clickId,
      invitedWiseId: personal ? `${id.slice(0, 2)}···${id.slice(-4)}` : id,
      inviterWiseId: row.inviter.wiseUserId,
      membershipTier: row.invitedUser.membershipTier,
      registeredAt: personal ? row.createdAt : row.invitedUser.createdAt,
      ...(personal ? { invitedName: row.invitedUser.name }
        : { admin: { invitedUserId: row.invitedUserId, inviterId: row.inviterId, attributedAt: row.createdAt } }),
      approvedAt: reward?.approvedAt ?? null, amount: reward ? Number(reward.amount) : null,
      currency: reward ? reward.currency ?? configuredCurrency : null, withdrawalId: reward?.withdrawalId ?? null,
      status: !reward ? "REGISTERED" : payout === "SETTLED" || payout === "PENDING" ? payout : "AVAILABLE",
    };
  });
  return report;
}

export async function getAccountInvitations(userId: string, options: ListOptions & { vipOnly?: boolean } = {}) {
  // The caller supplies the authenticated session's user id. No URL parameter selects an account.
  return getPrisma().$transaction(async (tx) => {
    const asOf = new Date();
    const referral = { inviterId: userId };
    const withdrawal = { userId };
    const vipOnly = options.tab !== "withdrawals" && options.vipOnly === true;
    const referralFilter: Prisma.InvitationWhereInput = vipOnly
      ? { ...referral, invitedUser: { membershipTier: { in: ["VIP", "VIP_PLUS"] } } }
      : referral;
    const report = await readPage(tx, options, referralFilter, withdrawal, true);
    const clicks = await tx.invitationClick.count({ where: referral });
    const registrations = report.tab === "referrals" && !vipOnly ? report.total : await tx.invitation.count({ where: referral });
    const vips = await tx.invitationReward.count({ where: { invitation: referral } });
    const monthly = await getMonthlyInvitationActivity(tx, userId, asOf);
    const unclaimed = await tx.invitationReward.groupBy({
      by: ["currency"], where: { invitation: referral, withdrawalId: null }, _sum: { amount: true },
    });
    const claimed = await tx.invitationWithdrawal.groupBy({
      by: ["currency", "status"], where: { ...withdrawal, status: { in: ["PENDING", "SETTLED"] } },
      _sum: { amount: true },
    });
    const configuredContact = getInvitationPayoutContact();
    const hasRequest = report.tab === "withdrawals" ? report.total > 0
      : Boolean(await tx.invitationWithdrawal.findFirst({ where: withdrawal, select: { id: true } }));
    const configuredCurrency = getInvitationRewardCurrency();
    const balances = new Map<string | null, Balance>();
    function balance(currency: string | null) {
      const existing = balances.get(currency);
      if (existing) return existing;
      const row = { currency, available: 0, pending: 0, settled: 0 };
      balances.set(currency, row);
      return row;
    }
    for (const row of unclaimed) balance(row.currency ?? configuredCurrency).available += Number(row._sum.amount);
    for (const row of claimed) {
      if (row.status === "PENDING") balance(row.currency).pending = Number(row._sum.amount);
      if (row.status === "SETTLED") balance(row.currency).settled = Number(row._sum.amount);
    }
    return {
      ...report, vipOnly, clicks, registrations, vips, monthly, configuredCurrency,
      balances: [...balances.values()].sort((a, b) => (a.currency ?? "").localeCompare(b.currency ?? "")),
      contactConfigured: configuredContact !== null,
      contact: hasRequest ? configuredContact : null,
    };
  }, { isolationLevel: "RepeatableRead" });
}

export async function getAdminInvitations(options: ListOptions & { q?: string } = {}) {
  const q = options.q?.trim().slice(0, 100);
  const identifier = { contains: q, mode: "insensitive" } as const;
  const referral: Prisma.InvitationWhereInput = q
    ? { OR: [{ inviter: { wiseUserId: identifier } }, { invitedUser: { wiseUserId: identifier } },
      { reward: { items: { some: { withdrawalId: identifier } } } }] } : {};
  const withdrawal: Prisma.InvitationWithdrawalWhereInput = q
    ? { OR: [{ id: identifier }, { user: { wiseUserId: identifier } }] } : {};
  return getPrisma().$transaction((tx) => readPage(tx, options, referral, withdrawal, false),
    { isolationLevel: "RepeatableRead" });
}
