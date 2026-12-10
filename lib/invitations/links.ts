import { SHARE_SITE_ORIGIN } from "@/lib/auth/acquisition-source";

export function normalizeInvitationCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim();
  return /^[A-Za-z]{6}$/.test(code) ? code.toUpperCase() : null;
}

export function buildPersonalInvitationUrl(invitationCode: string, origin = SHARE_SITE_ORIGIN) {
  const code = normalizeInvitationCode(invitationCode);
  if (!code) throw new Error("邀请码应为六位英文字母。");
  const local = /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::[0-9]{1,5})?$/i;
  return new URL(`/register?ref=${code}`, local.test(origin) ? origin : SHARE_SITE_ORIGIN).href;
}
