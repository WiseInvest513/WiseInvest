import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { normalizeInvitationCode } from "@/lib/invitations/links";

export const metadata: Metadata = { title: "填写好友邀请码 | Wise Invest", robots: { index: false, follow: false } };

const messages = {
  invalid: "这个邀请码无效。请向好友核对六位英文字母后重新输入。",
  expired: "本次验证已过期。请重新输入邀请码，或再次打开好友分享的链接。",
  unavailable: "暂时无法核验邀请码。请稍后重试，或直接注册。",
};

export default async function InvitationEntry({ searchParams }: {
  searchParams: Promise<{ code?: string | string[]; error?: string }>;
}) {
  const query = await searchParams;
  let message: string | null = null;
  if (query.code !== undefined) {
    const code = typeof query.code === "string" && normalizeInvitationCode(query.code);
    if (code) redirect(`/register?ref=${code}`);
    message = messages.invalid;
  } else if (query.error && Object.hasOwn(messages, query.error)) {
    message = messages[query.error as keyof typeof messages];
  }
  return (
    <main className="mx-auto max-w-md px-6 py-20">
      <h1 className="text-2xl font-bold">填写好友邀请码</h1>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">输入好友分享的六位英文字母，验证后继续注册。</p>
      <form action="/i" method="get" className="my-6 space-y-3">
        <label htmlFor="invitation-code" className="block text-sm font-semibold">邀请码</label>
        <input id="invitation-code" name="code" required maxLength={6} pattern="[A-Za-z]{6}" autoCapitalize="characters" spellCheck={false}
          autoComplete="off" aria-describedby={message ? "invitation-error" : undefined}
          className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2.5" />
        {message && <p id="invitation-error" role="alert" className="text-sm text-amber-800 dark:text-amber-300">{message}</p>}
        <button type="submit" className="rounded-lg bg-amber-400 px-5 py-2.5 font-semibold text-slate-950">验证邀请码</button>
      </form>
      <Link href="/register" className="text-sm underline underline-offset-4">直接注册 Wise ID</Link>
    </main>
  );
}
