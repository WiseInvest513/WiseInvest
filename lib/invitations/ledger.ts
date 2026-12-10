import type { InvitationRewardSource, MembershipTier, Prisma, PrismaClient } from "@prisma/client";
import { INVITATION_REWARD_AMOUNT } from "./constants";

export { INVITATION_REWARD_AMOUNT };

export class InvitationLedgerError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 409) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

const currencyCode = /^[A-Z][A-Z0-9]{1,11}$/;

export function getInvitationRewardCurrency(): string | null {
  const value = process.env.INVITATION_REWARD_CURRENCY?.trim().toUpperCase();
  return value && currencyCode.test(value) ? value : null;
}

// Both admin review paths lock the same user before reading their previous tier.
export async function lockInvitationMembership(tx: Prisma.TransactionClient, userId: string) {
  const [user] = await tx.$queryRaw<{ tier: MembershipTier }[]>`
    SELECT membership_tier AS tier FROM users WHERE id = ${userId} FOR UPDATE
  `;
  if (!user) throw new InvitationLedgerError("USER_NOT_FOUND", "未找到用户。", 404);
  return user.tier;
}

export async function recordApprovedVipInvitation(
  tx: Prisma.TransactionClient,
  approval: {
    userId: string;
    previousTier: MembershipTier;
    newTier: MembershipTier;
    adminUserId: string;
    source: InvitationRewardSource;
  },
) {
  if (approval.previousTier !== "MEMBER" || approval.newTier === "MEMBER") return;
  const invitation = await tx.invitation.findUnique({
    where: { invitedUserId: approval.userId },
    select: { invitedUserId: true },
  });
  if (!invitation) return;

  // The primary key is the new member, even when multiple partners or admins approve.
  await tx.invitationReward.createMany({
    data: [{
      invitedUserId: approval.userId,
      approvedById: approval.adminUserId,
      source: approval.source,
      amount: INVITATION_REWARD_AMOUNT,
      currency: getInvitationRewardCurrency(),
    }],
    skipDuplicates: true,
  });
}

export async function requestInvitationWithdrawal(
  db: PrismaClient,
  { userId, requestKey, currency, contact }: { userId: string; requestKey: string; currency?: string; contact?: string },
) {
  if (typeof requestKey !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(requestKey)) {
    throw new InvitationLedgerError("INVALID_REQUEST_KEY", "申请凭据无效，请刷新后重试。", 400);
  }
  const requested = currency?.trim().toUpperCase();
  if (currency !== undefined && (!requested || !currencyCode.test(requested))) {
    throw new InvitationLedgerError("INVALID_CURRENCY", "请选择一种有效的结算币种。", 400);
  }

  return db.$transaction(async (tx) => {
    // Serialize separate keys and retries for the same applicant, including first requests.
    await tx.$queryRaw`SELECT id FROM users WHERE id = ${userId} FOR UPDATE`;
    const previous = await tx.invitationWithdrawal.findUnique({ where: { userId_requestKey: { userId, requestKey } } });
    if (previous) {
      if (requested && previous.currency !== requested) {
        throw new InvitationLedgerError("REQUEST_KEY_CONFLICT", "该申请凭据已用于另一个币种。");
      }
      return previous;
    }

    const configured = getInvitationRewardCurrency();
    const unit = requested ?? configured;
    if (!unit) throw new InvitationLedgerError("CURRENCY_UNSET", "奖励的结算币种尚待确认。");
    const pending = await tx.invitationWithdrawal.findFirst({ where: { userId, currency: unit, status: "PENDING" }, select: { id: true } });
    if (pending) throw new InvitationLedgerError("ALREADY_PENDING", "该币种已有待处理的提现申请。");

    // Previously denominated rewards keep their currency even if the policy changes.
    const eligible: Prisma.InvitationRewardWhereInput = {
      invitation: { inviterId: userId },
      withdrawalId: null,
      OR: configured === unit ? [{ currency: unit }, { currency: null }] : [{ currency: unit }],
    };
    const rewards = await tx.invitationReward.findMany({ where: eligible, select: { invitedUserId: true, amount: true } });
    if (rewards.length === 0) throw new InvitationLedgerError("NO_AVAILABLE_REWARDS", "该币种暂无可申请的奖励。");

    const withdrawal = await tx.invitationWithdrawal.create({
      data: {
        userId, requestKey, currency: unit,
        amount: rewards.reduce((total, reward) => total + reward.amount, 0),
        payoutContact: contact?.trim() || null,
      },
    });
    const invitedUserIds = rewards.map((reward) => reward.invitedUserId);
    const reserved = await tx.invitationReward.updateMany({
      where: { ...eligible, invitedUserId: { in: invitedUserIds } },
      data: { currency: unit, withdrawalId: withdrawal.id },
    });
    if (reserved.count !== rewards.length) throw new InvitationLedgerError("BALANCE_CHANGED", "余额已更新，请重新申请。");
    await tx.invitationWithdrawalItem.createMany({
      data: invitedUserIds.map((invitedUserId) => ({ withdrawalId: withdrawal.id, invitedUserId })),
    });
    return withdrawal;
  });
}

export async function reviewInvitationWithdrawal(
  db: PrismaClient,
  { id, adminUserId, decision, note }: { id: string; adminUserId: string; decision: "SETTLED" | "REJECTED"; note?: string },
) {
  if (decision !== "SETTLED" && decision !== "REJECTED") {
    throw new InvitationLedgerError("INVALID_DECISION", "请选择有效的处理结果。", 400);
  }
  const reviewNote = note?.trim() || null;
  if (reviewNote && reviewNote.length > 500) {
    throw new InvitationLedgerError("NOTE_TOO_LONG", "处理备注最多 500 个字符。", 400);
  }
  return db.$transaction(async (tx) => {
    const admin = await tx.user.findUnique({ where: { id: adminUserId }, select: { role: true } });
    if (admin?.role !== "ADMIN") throw new InvitationLedgerError("FORBIDDEN", "当前账户没有结算权限。", 403);

    // The conditional write decides the winner when reviewers act at the same time.
    const updated = await tx.invitationWithdrawal.updateMany({
      where: { id, status: "PENDING" },
      data: { status: decision, reviewedById: adminUserId, reviewedAt: new Date(), reviewNote },
    });
    const withdrawal = await tx.invitationWithdrawal.findUnique({ where: { id } });
    if (!withdrawal) throw new InvitationLedgerError("NOT_FOUND", "未找到该提现申请。", 404);
    if (withdrawal.status !== decision) throw new InvitationLedgerError("ALREADY_REVIEWED", "该申请已有其他处理结果。");
    if (updated.count && decision === "REJECTED") {
      await tx.invitationReward.updateMany({ where: { withdrawalId: id }, data: { withdrawalId: null } });
    }
    return withdrawal;
  });
}
