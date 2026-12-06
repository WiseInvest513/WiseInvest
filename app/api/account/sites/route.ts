import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { groupConnectedSites } from "@/lib/account-reading";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) =>
  NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return json({ ok: false }, 401);
  if (!isDatabaseConfigured())
    return json({ ok: false, message: "子站授权暂时无法加载。" }, 503);
  try {
    // A successfully exchanged authorization code proves a completed SSO login.
    // Acquisition source, unconsumed codes and provider accounts do not.
    const records = await getPrisma().ssoAuthorizationCode.findMany({
      where: { userId: session.user.id, consumedAt: { not: null } },
      orderBy: { consumedAt: "desc" },
      select: {
        clientId: true,
        redirectUri: true,
        scope: true,
        consumedAt: true,
        client: {
          select: { name: true, enabled: true, allowedRedirectUris: true },
        },
      },
    });
    return json({ ok: true, sites: groupConnectedSites(records) });
  } catch {
    return json(
      { ok: false, message: "子站授权暂时无法加载，请稍后重试。" },
      503,
    );
  }
}
