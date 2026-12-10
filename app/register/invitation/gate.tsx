import type { ReactNode } from "react";
import Link from "next/link";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SHARE_SITE_ORIGIN } from "@/lib/auth/acquisition-source";
import {
  INVITATION_COOKIE, issueInvitationTicket, readInvitationTouch, visitAlreadyConfirmed,
} from "@/lib/invitations/attribution";
import { normalizeInvitationCode } from "@/lib/invitations/links";
import { registerPath, registerSearchParams, type RegisterQuery } from "@/lib/invitations/registration-path";
import { InvitationVisit } from "./visit-form";

const warnings = {
  invalid: "这个邀请码无效。请核对好友分享的六位英文字母。",
  expired: "本次验证已过期，请重新验证邀请码。",
  unavailable: "暂时无法核验邀请码，请稍后重试。",
  readback: "浏览器未保存邀请凭据。请允许本站 Cookie，再重新验证。",
};

export async function RegisterInvitationGate({ query, children }: { query: RegisterQuery; children: ReactNode }) {
  if (query.ref === undefined) return children;
  const code = normalizeInvitationCode(query.ref);
  const params = registerSearchParams(query);
  const path = registerPath(params, code);
  if (code && /^wise-invest\.org(?::\d+)?$/i.test((await headers()).get("host") ?? "")) {
    redirect(new URL(path, SHARE_SITE_ORIGIN).href);
  }
  if (code && query.ref !== code) redirect(path);
  const touch = readInvitationTouch((await cookies()).get(INVITATION_COOKIE)?.value);
  if (code && visitAlreadyConfirmed(touch, code)) {
    if (query.inviteCheck !== undefined) redirect(path);
    return <>
      <p className="mb-4 text-sm text-slate-600 dark:text-slate-300">
        {touch?.firstCode === code ? `好友邀请码 ${code} 已生效。` : `已保留首次生效的好友邀请码 ${touch?.firstCode}。`}
      </p>
      {children}
    </>;
  }

  const ticket = code && issueInvitationTicket(code);
  const marker = typeof query.inviteCheck === "string" ? query.inviteCheck : "";
  const warning = !code ? warnings.invalid : !ticket ? warnings.unavailable
    : Object.hasOwn(warnings, marker) ? warnings[marker as keyof typeof warnings] : null;
  if (warning) return <div className="space-y-4 text-sm">
    <p role="alert">{warning}</p>
    <p className="flex flex-wrap gap-4">
      {code && marker !== "invalid" && <a href={path} className="underline">重新验证</a>}
      <Link href="/i" className="underline">重新填写邀请码</Link>
      <a href={registerPath(params, null)} className="underline">继续注册 Wise ID</a>
    </p>
  </div>;
  if (!code || !ticket) return null;
  return <InvitationVisit code={code} ticket={ticket} query={params.toString()} />;
}
