import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BadgeCheck, LockKeyhole, ShieldCheck } from "lucide-react";
import { WiseIdentityShell } from "@/components/wise-identity-shell";
import { auth } from "@/auth";
import { RegisterForm } from "@/app/register/register-form";
import { isDatabaseConfigured } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "注册 Wise Invest | Wise ID",
  description: "创建 Wise ID，使用 Google、GitHub 或邮箱注册 Wise Invest 账户。",
  robots: {
    index: false,
    follow: false,
  },
};

type RegisterPageProps = {
  searchParams: Promise<{
    callbackUrl?: string;
  }>;
};

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const [{ callbackUrl }, session] = await Promise.all([searchParams, auth()]);
  const safeCallbackUrl = callbackUrl?.startsWith("/") ? callbackUrl : "/account";

  if (session?.user) {
    redirect(safeCallbackUrl);
  }

  return (
    <WiseIdentityShell
      title="创建 Wise ID，继续阅读与收藏"
      description="注册后可访问完整文章，并在账户中找回收藏和阅读记录。VIP 与合作奖励按各自条件开通。"
      formTitle="注册账户"
      formDescription="选择一种方式创建 Wise ID。使用邮箱注册时，先收取验证码，再设置密码。"
      features={[
        { icon: BadgeCheck, tone: "blue", title: "完整阅读", description: "登录后返回原文继续阅读。" },
        { icon: ShieldCheck, tone: "green", title: "VIP 核验", description: "提交合作账户信息后，由团队审核。" },
        { icon: LockKeyhole, tone: "orange", title: "安全账户", description: "使用 Google、GitHub 或邮箱创建账户。" },
      ]}
    >
      <RegisterForm
        callbackUrl={safeCallbackUrl}
        databaseConfigured={isDatabaseConfigured()}
        googleEnabled={Boolean(process.env.AUTH_GOOGLE_ID ?? process.env.GOOGLE_CLIENT_ID)}
        githubEnabled={Boolean(process.env.AUTH_GITHUB_ID ?? process.env.GITHUB_CLIENT_ID)}
      />
    </WiseIdentityShell>
  );
}
