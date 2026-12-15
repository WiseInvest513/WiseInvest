import { formatBindingNote, getAdditionalBindingPartner, getBindingNoteError } from "@/lib/vip/binding-platforms";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/auth";
import { WISE_DEV_PREVIEW_COOKIE, isDevPreviewCookieValue } from "@/lib/identity/dev-preview";
import { getPrisma } from "@/lib/prisma";
import { isVipCardSource, vipCardCookie, vipCardCookiePath } from "@/lib/vip/card";
import { checkVipBindingSubmitLimit } from "@/lib/vip/api-guards";
import { partnerAccountStatusLabels } from "@/lib/vip/status";
import { getPartnerIdentifierError, normalizePartnerIdentifier } from "@/lib/vip/partner-identifier";
import { invalidWechatCityMessage, invalidWechatMessage, normalizeWechatCity, normalizeWechatId } from "@/lib/vip/wechat-contact";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const session = await auth();
  const isDevPreview = isDevPreviewCookieValue(request.cookies.get(WISE_DEV_PREVIEW_COOKIE)?.value);
  const userId = session?.user?.id ?? (isDevPreview ? "dev_mock_user" : null);

  if (!userId) {
    return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  }

  const limitedResponse = await checkVipBindingSubmitLimit(request, userId);
  if (limitedResponse) return limitedResponse;

  const body = (await request.json().catch(() => null)) as {
    partnerSlug?: string;
    externalIdentifier?: string;
    userNote?: string;
    platformName?: string;
    wechatId?: unknown;
    wechatCity?: unknown;
  } | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, message: "请检查提交资料。" }, { status: 400 });
  }

  const partnerSlug = typeof body.partnerSlug === "string" ? body.partnerSlug.trim() : "";
  const rawIdentifier = typeof body.externalIdentifier === "string" ? body.externalIdentifier : "";
  const externalIdentifier = normalizePartnerIdentifier(partnerSlug, rawIdentifier);
  const rawNote = typeof body.userNote === "string" ? body.userNote.trim() : "";

  if (!partnerSlug || !externalIdentifier) {
    return NextResponse.json(
      { ok: false, message: "请选择合作方并填写 UID / 账户标识。" },
      { status: 400 }
    );
  }

  const identifierError = getPartnerIdentifierError(partnerSlug, rawIdentifier);
  if (identifierError) {
    return NextResponse.json(
      { ok: false, message: identifierError },
      { status: 400 }
    );
  }

  const platformName = typeof body.platformName === "string" ? body.platformName.trim() : "";
  const noteError = getBindingNoteError(partnerSlug, rawNote, platformName);
  if (noteError) {
    return NextResponse.json(
      { ok: false, message: noteError },
      { status: 400 }
    );
  }

  const userNote = formatBindingNote(partnerSlug, rawNote, platformName);

  // Older callers may still submit account-only applications.
  const hasContact = Object.hasOwn(body, "wechatId") || Object.hasOwn(body, "wechatCity");
  const wechatId = normalizeWechatId(body.wechatId);
  const wechatCity = normalizeWechatCity(body.wechatCity);
  if (hasContact && !wechatId) {
    return NextResponse.json({ ok: false, message: wechatId === undefined ? invalidWechatMessage : "请填写个人微信号。" }, { status: 400 });
  }
  if (hasContact && !wechatCity) {
    return NextResponse.json({ ok: false, message: wechatCity === undefined ? invalidWechatCityMessage : "请填写所在城市。" }, { status: 400 });
  }

  if (!session?.user?.id) {
    return NextResponse.json({
      ok: true,
      partnerAccount: {
        id: "dev_binding_submitted",
        status: "PENDING",
      },
      preview: true,
    });
  }

  const prisma = getPrisma();
  const additionalPartner = getAdditionalBindingPartner(partnerSlug);
  // Never overwrite a disabled or otherwise edited partner during submission.
  if (additionalPartner) {
    await prisma.partner.upsert({
      where: { slug: partnerSlug },
      update: {},
      create: additionalPartner,
    });
  }
  const partner = await prisma.partner.findUnique({
    where: { slug: partnerSlug },
    select: {
      id: true,
      enabled: true,
      vipEligible: true,
    },
  });

  if (!partner?.enabled || !partner.vipEligible) {
    return NextResponse.json(
      { ok: false, message: "该合作方当前不可提交 VIP 核验。" },
      { status: 400 }
    );
  }

  const existing = await prisma.partnerAccount.findUnique({
    where: {
      userId_partnerId_externalIdentifier: {
        userId,
        partnerId: partner.id,
        externalIdentifier,
      },
    },
    select: {
      id: true,
      status: true,
      reviewNote: true,
    },
  });

  if (existing && existing.status !== "REJECTED" && existing.status !== "NEEDS_REVIEW") {
    return NextResponse.json(
      {
        ok: false,
        message: `这条绑定已经提交过，当前状态：${
          partnerAccountStatusLabels[existing.status as keyof typeof partnerAccountStatusLabels] ?? existing.status
        }`,
      },
      { status: 409 }
    );
  }

  const cardSource = request.cookies.get(vipCardCookie)?.value;
  try {
    const partnerAccount = await prisma.$transaction(async (tx) => {
      const select = { id: true, status: true } as const;
      const account = existing
        ? await tx.partnerAccount.update({
            where: { id: existing.id, status: existing.status },
            data: { userNote, status: "PENDING", submittedAt: new Date(), verifiedAt: null, verifiedById: null },
            select,
          })
        : await tx.partnerAccount.create({
            data: { userId, partnerId: partner.id, externalIdentifier, userNote, status: "PENDING" },
            select,
          });

      if (wechatId && wechatCity) {
        const data = { wechatId, wechatCity };
        await tx.user.update({ where: { id: userId }, data });
        await tx.vipExchangeRecord.updateMany({ where: { userId }, data });
      }

      await tx.auditLog.create({
        data: {
          actorUserId: userId,
          targetUserId: userId,
          action: "PARTNER_ACCOUNT_SUBMITTED",
          metadata: {
            partnerSlug,
            partnerAccountId: account.id,
            ...(!existing && isVipCardSource(cardSource) ? { vipCardSource: cardSource } : {}),
            ...(existing ? { resubmitted: true, previousStatus: existing.status, previousReviewNote: existing.reviewNote } : {}),
          },
        },
      });
      return account;
    });
    const response = NextResponse.json({ ok: true, partnerAccount, ...(existing ? { resubmitted: true } : {}) });
    if (cardSource) response.cookies.set(vipCardCookie, "", { path: vipCardCookiePath, maxAge: 0 });
    return response;
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && (error.code === "P2002" || error.code === "P2025")) {
      return NextResponse.json({ ok: false, message: "申请状态刚刚发生变化，请刷新后查看审核进度。" }, { status: 409 });
    }
    return NextResponse.json({ ok: false, message: "提交失败，请稍后再试。" }, { status: 500 });
  }
}
