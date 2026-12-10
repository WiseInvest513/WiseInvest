"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/identity/current-user";
import { getPrisma } from "@/lib/prisma";
import { InvitationLedgerError, reviewInvitationWithdrawal } from "@/lib/invitations/ledger";

export async function processWithdrawal(_previous: string, data: FormData): Promise<string> {
  const admin = await requireAdminUser();
  if (admin.id === "dev_mock_user") return "预览账户无法处理结算。";
  const id = data.get("withdrawalId");
  const decision = data.get("decision");
  const note = data.get("note");
  if (typeof id !== "string" || !id || id.length > 128 ||
      (decision !== "SETTLED" && decision !== "REJECTED") ||
      typeof note !== "string" || note.trim().length > 500) {
    return "申请记录或处理内容有误，请刷新后核对。";
  }
  try {
    await reviewInvitationWithdrawal(getPrisma(), {
      id,
      adminUserId: admin.id,
      decision,
      note: note.trim() || undefined,
    });
  } catch (error) {
    if (error instanceof InvitationLedgerError) return error.message;
    return "暂时未能确认处理结果，请刷新记录后核对。";
  }
  revalidatePath("/admin/invitations");
  revalidatePath("/account/invitations");
  return decision === "SETTLED" ? "已登记人工结算。" : "提现申请已退回。";
}
