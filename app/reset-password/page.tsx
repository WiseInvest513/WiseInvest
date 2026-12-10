import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { KeyRound, MailCheck, ShieldCheck } from "lucide-react";
import { WiseIdentityShell } from "@/components/wise-identity-shell";
import { auth } from "@/auth";
import { getLoginDestination } from "@/app/login/login-destination";
import { ResetPasswordForm } from "@/app/reset-password/reset-password-form";
import { isDatabaseConfigured } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "重设密码 | Wise Invest",
  description: "通过邮箱验证码重设 Wise Invest 账户密码。",
  robots: {
    index: false,
    follow: false,
  },
};

type ResetPasswordPageProps = {
  searchParams: Promise<{
    callbackUrl?: string;
  }>;
};

export default async function ResetPasswordPage({ searchParams }: ResetPasswordPageProps) {
  const [{ callbackUrl }, session] = await Promise.all([searchParams, auth()]);
  const safeCallbackUrl = getLoginDestination(callbackUrl);

  if (session?.user) {
    redirect("/account/settings");
  }

  return (
    <WiseIdentityShell
      title="用注册邮箱重设密码"
      description="验证码会发送到你的注册邮箱。验证通过后，可设置新的密码并重新登录。"
      formTitle="重设密码"
      formDescription="输入注册邮箱以接收验证码。"
      features={[
        { icon: MailCheck, tone: "blue", title: "邮箱验证", description: "先验证邮箱归属，再重设密码。" },
        { icon: KeyRound, tone: "orange", title: "密码规则", description: "新密码需包含大小写字母和数字。" },
        { icon: ShieldCheck, tone: "green", title: "敏感信息保护", description: "Wise 不会索要交易账户密码或私钥。" },
      ]}
    >
      <ResetPasswordForm callbackUrl={safeCallbackUrl} databaseConfigured={isDatabaseConfigured()} />
    </WiseIdentityShell>
  );
}
