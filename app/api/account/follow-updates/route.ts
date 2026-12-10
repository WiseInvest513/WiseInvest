import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getAccountFollowSnapshot, isAccountFollowTopic } from "@/lib/account-follow-updates";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, {
  status,
  headers: { "Cache-Control": "private, no-store" },
});
const signedOut = () => json({ ok: false, message: "请登录后管理关注主题。" }, 401);
const unavailable = () => json({ ok: false, message: "暂时无法读取关注，请稍后重试。" }, 503);

export async function GET() {
  const userId = (await auth())?.user?.id;
  if (!userId) return signedOut();
  if (!isDatabaseConfigured()) return unavailable();

  try {
    const followed = await getPrisma().userTopicFollow.findMany({
      where: { userId },
      select: { topicId: true },
    });
    return json({ ok: true, ...getAccountFollowSnapshot(followed.map(item => item.topicId)) });
  } catch {
    return unavailable();
  }
}

export async function PATCH(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) return signedOut();
  if (!isDatabaseConfigured()) return unavailable();
  const contentType = request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") return json({ ok: false, message: "关注请求格式不正确。" }, 400);
  const data = await request.json().catch(() => null) as { topicId?: unknown; followed?: unknown } | null;
  if (!isAccountFollowTopic(data?.topicId) || typeof data.followed !== "boolean") {
    return json({ ok: false, message: "请选择一个可以关注的主题。" }, 400);
  }

  try {
    const topicId = data.topicId;
    const prisma = getPrisma();
    const [, followed] = await prisma.$transaction([
      data.followed
        ? prisma.userTopicFollow.createMany({ data: [{ userId, topicId }], skipDuplicates: true })
        : prisma.userTopicFollow.deleteMany({ where: { userId, topicId } }),
      prisma.userTopicFollow.findMany({ where: { userId }, select: { topicId: true } }),
    ]);
    return json({ ok: true, ...getAccountFollowSnapshot(followed.map(item => item.topicId)) });
  } catch {
    return json({ ok: false, message: "暂时无法更新关注，请稍后重试。" }, 503);
  }
}
