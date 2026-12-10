import type { Prisma } from "@prisma/client";
import { formatRegistrationTimestamp, getRegistrationWindows } from "@/lib/identity/registration-stats";

export function getInvitationMonthWindows(asOf: Date) {
  const { monthStart, now } = getRegistrationWindows(asOf);
  const lastPreviousInstant = new Date(monthStart.getTime() - 1);
  const previousStart = getRegistrationWindows(lastPreviousInstant).monthStart;
  // Beijing uses UTC+08:00 year-round. Equal elapsed time gives the same local
  // day and clock time; a shorter previous month ends on its last millisecond.
  const elapsed = now.getTime() - monthStart.getTime();
  const previousEnd = new Date(Math.min(previousStart.getTime() + elapsed, lastPreviousInstant.getTime()));
  return {
    current: { start: monthStart, end: now },
    previous: { start: previousStart, end: previousEnd },
  };
}

export async function getMonthlyInvitationActivity(tx: Prisma.TransactionClient, inviterId: string, asOf: Date) {
  const windows = getInvitationMonthWindows(asOf);
  async function countPeriod({ start, end }: typeof windows.current) {
    const range = { gte: start, lte: end };
    const clicks = await tx.invitationClick.count({ where: { inviterId, createdAt: range } });
    const registrations = await tx.invitation.count({ where: { inviterId, createdAt: range } });
    const vips = await tx.invitationReward.count({ where: { invitation: { inviterId }, approvedAt: range } });
    return {
      startDay: formatRegistrationTimestamp(start).date,
      endDay: formatRegistrationTimestamp(end).date,
      clicks, registrations, vips,
    };
  }
  return { current: await countPeriod(windows.current), previous: await countPeriod(windows.previous) };
}
