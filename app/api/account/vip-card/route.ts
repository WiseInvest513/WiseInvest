import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma } from "@/lib/prisma";
import { getVipCardStatus } from "@/lib/vip/card";

// Display only. Never send identifiers, contact information or review notes.
export async function GET() {
  const session = await auth();
  const user = session?.user;
  const tier = user?.membershipTier ?? "MEMBER";
  const accounts = user?.id && tier === "MEMBER"
    ? await getPrisma().partnerAccount.findMany({
        where: {
          userId: user.id, status: { in: ["PENDING", "NEEDS_REVIEW", "REJECTED"] },
          partner: { enabled: true, vipEligible: true },
        },
        select: { status: true },
      })
    : [];
  return NextResponse.json({ status: getVipCardStatus(tier, accounts.map(a => a.status)) }, {
    headers: { "Cache-Control": "private, no-store" },
  });
}
