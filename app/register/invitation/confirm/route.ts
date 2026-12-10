import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { getLoginDestination } from "@/app/login/login-destination";
import { getArticleRequestOrigin } from "@/lib/article-request-origin";
import {
  INVITATION_COOKIE, isInvitationPreview, readInvitationTouch,
  recordInvitationVisit, verifyInvitationTicket,
} from "@/lib/invitations/attribution";
import { normalizeInvitationCode } from "@/lib/invitations/links";
import { registerPath } from "@/lib/invitations/registration-path";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";

export const runtime = "nodejs";
const maxBytes = 16_384;

async function readForm(request: NextRequest) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new URLSearchParams(Buffer.concat(chunks).toString("utf8"));
}

export async function POST(request: NextRequest) {
  const origin = getArticleRequestOrigin(request);
  if (request.headers.get("origin") !== origin || request.headers.get("sec-fetch-site") === "cross-site") {
    return new NextResponse(null, { status: 403 });
  }
  if (!/^application\/x-www-form-urlencoded(?:;|$)/i.test(request.headers.get("content-type") ?? "")) {
    return new NextResponse(null, { status: 415 });
  }
  if (Number(request.headers.get("content-length")) > maxBytes) return new NextResponse(null, { status: 413 });
  const form = await readForm(request);
  if (!form) return new NextResponse(null, { status: 413 });
  const code = normalizeInvitationCode(form.get("code"));
  const query = new URLSearchParams(form.get("query") ?? "");
  const reply = (path: string, state?: string) => {
    const target = new URL(path, origin);
    if (state) target.searchParams.set("inviteCheck", state);
    const response = NextResponse.redirect(target, 303);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  };
  if (!code) return reply("/i?error=invalid");
  const path = registerPath(query, code);
  if (!isDatabaseConfigured()) return reply(path, "unavailable");
  if (isInvitationPreview(request.headers) ||
      ["frame", "iframe"].includes(request.headers.get("sec-fetch-dest") ?? "")) return reply(registerPath(query, null));
  const visitor = verifyInvitationTicket(code, form.get("ticket") ?? "");
  if (!visitor) return reply(path, "expired");

  if ((await auth())?.user?.id) return reply(getLoginDestination(query.get("callbackUrl")));
  const prior = readInvitationTouch(request.cookies.get(INVITATION_COOKIE)?.value);
  let visit;
  try {
    visit = await recordInvitationVisit(getPrisma(), code, visitor, prior);
  } catch (error) {
    console.error("[invitations] 无法保存邀请访问", error instanceof Error ? error.name : "database");
    return reply(path, "unavailable");
  }
  if (visit.status === "unknown") return reply(path, "invalid");
  if (visit.status !== "recorded" || !visit.cookie) return reply(path, "unavailable");
  // The readback marker also terminates the flow if the browser blocks cookies.
  const response = reply(path, "readback");
  response.cookies.set(INVITATION_COOKIE, visit.cookie, {
    path: "/", httpOnly: true, secure: origin.startsWith("https:"), sameSite: "lax", maxAge: visit.maxAge,
  });
  return response;
}
