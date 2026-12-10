"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentWiseUser } from "@/lib/identity/current-user";
import { getPrisma } from "@/lib/prisma";
import { InvitationLedgerError, requestInvitationWithdrawal } from "@/lib/invitations/ledger";
import { getInvitationPayoutContact } from "@/lib/invitations/payout-contact";

export async function requestWithdrawal(_previous: string, data: FormData): Promise<string> {
  const user = await getCurrentWiseUser();
  if (!user) return "登录已过期，请重新登录后申请。";
  if (user.id === "dev_mock_user") return "预览账户无法创建提现申请。";
  const contact = getInvitationPayoutContact();
  if (!contact) return "结算联系人尚未配置，暂时无法提交新申请。已有申请可在「提现申请」中查看。";

  const requestKey = data.get("requestKey");
  const currency = data.get("currency");
  if (typeof requestKey !== "string" || !/^[a-f0-9-]{36}$/i.test(requestKey) ||
      typeof currency !== "string" || !currency.trim() || currency.length > 32) {
    return "申请参数无效，请刷新页面后重试。";
  }
  let id: string;
  try {
    const withdrawal = await requestInvitationWithdrawal(getPrisma(), { userId: user.id, requestKey, currency, contact });
    id = withdrawal.id;
  } catch (error) {
    if (error instanceof InvitationLedgerError) return error.message;
    return "暂时未能确认申请结果。请先查看提现申请记录，再重试。";
  }
  revalidatePath("/account/invitations");
  revalidatePath("/admin/invitations");
  redirect("/account/invitations?tab=withdrawals&applied=" + encodeURIComponent(id) + "#invitation-records");
}
