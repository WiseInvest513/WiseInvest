import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { getInbox } from "@/lib/account-inbox";
import { getAllArticles } from "@/lib/articles";
import { isAdminStaffRole } from "@/lib/auth/admin-roles";

export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, {
  status, headers: { "Cache-Control": "private, no-store" },
});

async function inbox(request: Request, write: boolean) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return json({ ok: false }, 401);
  if (!isDatabaseConfigured()) return json({ ok: false }, 503);
  const body = write && request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() === "application/json"
    ? await request.json().catch(() => null) : null;
  if (write && (!body || (typeof body.muted !== "boolean" && !Array.isArray(body.read)))) {
    return json({ ok: false }, 400);
  }
  try {
    const db = getPrisma();
    const [topics, favorites, receipts, preferences] = await Promise.all([
      db.userTopicFollow.findMany({ where: { userId }, select: { topicId: true } }),
      db.userContentItem.findMany({ where: { userId, favoritedAt: { not: null }, contentType: { in: ["ARTICLE", "ARTICLE_CATEGORY"] } },
        select: { contentKey: true, favoritedAt: true } }),
      db.userInboxRead.findMany({ where: { userId }, select: { messageKey: true } }),
      db.userInboxPreference.findUnique({ where: { userId }, select: { muted: true } }),
    ]);
    const read = new Set(receipts.map(r => r.messageKey));
    const data = getInbox(topics.length || favorites.length ? getAllArticles() : [],
      topics.map(t => t.topicId), favorites, read, preferences?.muted ?? false, new Date());

    if (write && typeof body.muted === "boolean") {
      await db.userInboxPreference.upsert({ where: { userId }, create: { userId, muted: body.muted }, update: { muted: body.muted } });
      data.muted = body.muted;
    } else if (write) {
      const keys = new Set<string>(body.read);
      // Only acknowledge messages actually displayed to this account, including for "all read".
      const matches = data.messages.filter(m => keys.has(m.key));
      if (!keys.size || matches.length !== keys.size) return json({ ok: false }, 400);
      await db.userInboxRead.createMany({ data: matches.map(m => ({ userId, messageKey: m.key })), skipDuplicates: true });
      for (const m of matches) m.read = true;
    }
    const unread = data.muted ? 0 : data.messages.filter(m => !m.read).length;
    if (!write && new URL(request.url).searchParams.get("summary") === "1") {
      return json({ unread, admin: isAdminStaffRole(session.user.role) });
    }
    return json({ ...data, unread });
  } catch {
    return json({ ok: false }, 503);
  }
}
export function GET(request: Request) { return inbox(request, false); }
export function PATCH(request: Request) { return inbox(request, true); }
