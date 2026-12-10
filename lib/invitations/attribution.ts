import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import type { Prisma, PrismaClient } from "@prisma/client";
import { cookies } from "next/headers";

export const INVITATION_COOKIE = "wi_invitation";
export const INVITATION_WINDOW_SECONDS = 30 * 86400;
const ticketLifetimeSeconds = 10 * 60;
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/;

type InvitationTouch = {
  visitorId: string;
  clickId: string;
  issuedAt: number;
  firstCode: string;
  checkedCode: string;
  checkedDay: string;
};
const nowSeconds = () => Math.floor(Date.now() / 1000);

function secret() {
  return process.env.AUTH_SECRET ??
    (process.env.NODE_ENV !== "production" ? "wise-invest-local-auth-secret" : undefined);
}

function sign(purpose: string, message: string) {
  const key = secret();
  if (!key) return null;
  return createHmac("sha256", key).update(`wise-invitation-v1:${purpose}:${message}`).digest();
}

function token(purpose: string, fields: string[]) {
  const message = fields.join(".");
  const mac = sign(purpose, message);
  return mac ? `${message}.${mac.toString("base64url")}` : null;
}

function verifiedFields(purpose: string, value?: string | null) {
  if (!value || value.length > 320) return null;
  const fields = value.split(".");
  const digest = fields.pop() ?? "";
  if (!/^[\w-]{43}$/.test(digest)) return null;
  const expected = sign(purpose, fields.join("."))?.toString("base64url");
  return expected && timingSafeEqual(Buffer.from(digest), Buffer.from(expected)) ? fields : null;
}

function withinWindow(timestamp: string, now: number, ttl: number) {
  if (!/^\d{1,12}$/.test(timestamp)) return false;
  const age = now - Number(timestamp);
  return age >= 0 && age < ttl;
}

export function issueInvitationTicket(code: string, now = nowSeconds()) {
  return token("landing", [code, randomUUID(), String(now)]);
}

export function verifyInvitationTicket(code: string, value: string, now = nowSeconds()) {
  const fields = verifiedFields("landing", value);
  if (fields?.length !== 3 || fields[0] !== code || !uuid.test(fields[1]) ||
      !withinWindow(fields[2], now, ticketLifetimeSeconds)) return null;
  return fields[1];
}

export function readInvitationTouch(value?: string | null, now = nowSeconds()): InvitationTouch | null {
  const fields = verifiedFields("first-touch", value);
  if (fields?.length !== 6 || !uuid.test(fields[0]) || !uuid.test(fields[1]) ||
      !withinWindow(fields[2], now, INVITATION_WINDOW_SECONDS) ||
      !/^[A-Z]{6}$/.test(fields[3]) || !/^[A-Z]{6}$/.test(fields[4]) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(fields[5])) return null;
  return {
    visitorId: fields[0], clickId: fields[1], issuedAt: Number(fields[2]),
    firstCode: fields[3], checkedCode: fields[4], checkedDay: fields[5],
  };
}

function shanghaiDay(now: number) {
  return new Date((now + 8 * 3600) * 1000).toISOString().slice(0, 10);
}

export function visitAlreadyConfirmed(touch: InvitationTouch | null, code: string, now = nowSeconds()) {
  return touch?.checkedCode === code && touch.checkedDay === shanghaiDay(now);
}

// One opaque click per inviter, browser cookie and Shanghai calendar day. The
// first valid inviter stays fixed for the cookie lifetime, including on later visits.
export async function recordInvitationVisit(
  db: Pick<PrismaClient, "invitationCode" | "invitationClick">, code: string, landingVisitor: string,
  prior: InvitationTouch | null, now = nowSeconds(),
) {
  const inviter = await db.invitationCode.findUnique({ where: { code }, select: { userId: true } });
  if (!inviter) return { status: "unknown" } as const;
  const visitorId = prior?.visitorId ?? landingVisitor;
  const day = shanghaiDay(now);
  const digest = sign("daily-click", `${visitorId}.${code}.${day}`);
  if (!digest) return { status: "unavailable" } as const;
  const id = Buffer.from(digest.subarray(0, 16));
  id[6] = (id[6] & 0x0f) | 0x80; // A name-derived UUIDv8.
  id[8] = (id[8] & 0x3f) | 0x80;
  const hex = id.toString("hex");
  const clickId = [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
  await db.invitationClick.createMany({ data: { id: clickId, inviterId: inviter.userId }, skipDuplicates: true });
  // Updating the last checked share lets the register page open after confirmation
  // without changing the first credited click or extending its 30-day lifetime.
  const issuedAt = prior?.issuedAt ?? now;
  const cookie = token("first-touch", [visitorId, prior?.clickId ?? clickId, String(issuedAt), prior?.firstCode ?? code, code, day]);
  return { status: "recorded", cookie, maxAge: issuedAt + INVITATION_WINDOW_SECONDS - now } as const;
}

export function isInvitationPreview(headers: Headers) {
  return headers.has("next-router-prefetch") || /prefetch|prerender/i.test(
    [headers.get("purpose"), headers.get("sec-purpose"), headers.get("x-purpose")].join(" "),
  ) || /bot\b|crawler|spider|facebookexternalhit|slack-imgproxy|^whatsapp[ /]|preview|unfurl|curl\/|wget\//i.test(
    headers.get("user-agent") ?? "",
  );
}

export async function clearRequestInvitation() {
  const jar = await cookies();
  if (jar.has(INVITATION_COOKIE)) jar.delete(INVITATION_COOKIE);
}

export async function createUserWithInvitation(db: PrismaClient, data: Prisma.UserCreateInput) {
  // Also usable by background/user provisioning code with no HTTP request.
  let touch: InvitationTouch | null = null;
  try {
    touch = readInvitationTouch((await cookies()).get(INVITATION_COOKIE)?.value);
  } catch { /* Outside a request there is no referral. */ }
  if (!touch) return db.user.create({ data });

  const clickId = touch.clickId;
  return db.$transaction(async (tx) => {
    const user = await tx.user.create({ data });
    const click = await tx.invitationClick.findUnique({ where: { id: clickId }, select: { inviterId: true, createdAt: true } });
    const earliest = Date.now() - INVITATION_WINDOW_SECONDS * 1000;
    if (click && click.inviterId !== user.id && click.createdAt.getTime() > earliest) {
      // A replayed cookie cannot attribute a second account or replace its first inviter.
      await tx.invitation.createMany({
        data: { invitedUserId: user.id, inviterId: click.inviterId, clickId },
        skipDuplicates: true,
      });
    }
    return user;
  });
}
