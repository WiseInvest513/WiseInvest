import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BadgeCheck, Globe2, ShieldCheck } from "lucide-react";
import { WiseIdentityShell } from "@/components/wise-identity-shell";
import identityStyles from "@/components/wise-identity-shell.module.css";
import { auth } from "@/auth";
import { LoginForm } from "@/app/login/login-form";
import { isDatabaseConfigured } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "登录 Wise Invest | Wise ID",
  description: "使用 Google、GitHub 或邮箱密码登录 Wise Invest，进入账户中心与 Wise VIP 服务。",
  robots: {
    index: false,
    follow: false,
  },
};

type LoginPageProps = {
  searchParams: Promise<{
    callbackUrl?: string;
    error?: string;
  }>;
};

function getLoginErrorMessage(error: string) {
  if (error === "OAuthAccountNotLinked") {
    return {
      title: "这个邮箱已经注册过",
      message: "请使用你第一次注册 Wise ID 时的登录方式进入账户。后续可以在账户中心绑定其他登录方式。",
    };
  }

  if (error === "OAuthCallback" || error === "OAuthSignin") {
    return {
      title: "第三方登录没有完成",
      message: "请确认 OAuth 回调地址配置正确；如果是本地测试，也要确认代理和网络可以访问对应登录服务。",
    };
  }

  return {
    title: "登录没有完成",
    message: "请换一种登录方式重试。如果仍然失败，可以使用邮箱密码登录，或先进入注册页创建 Wise ID。",
  };
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [{ callbackUrl, error }, session] = await Promise.all([searchParams, auth()]);
  const safeCallbackUrl = callbackUrl?.startsWith("/") ? callbackUrl : "/account";
  const loginError = error ? getLoginErrorMessage(error) : null;

  if (session?.user) {
    redirect(safeCallbackUrl);
  }

  return (
    <WiseIdentityShell
      title="一个账户，连接 Wise 旗下产品"
      description="Wise ID 统一管理你的账户、会员身份与合作账户核验。"
      formTitle="登录账户"
      formDescription="可以使用 Google、GitHub 或邮箱密码登录。"
      features={[
        { icon: BadgeCheck, tone: "blue", title: "统一身份", description: "登录后使用同一个 Wise User ID。" },
        { icon: ShieldCheck, tone: "green", title: "安全核验", description: "只提交必要标识，请勿提供交易账户凭据。" },
        { icon: Globe2, tone: "orange", title: "跨产品登录", description: "在支持 Wise ID 的产品中沿用同一账户。" },
      ]}
    >
      {loginError && (
        <div className={identityStyles.note + " mb-4"} role="alert">
          <p className="font-bold">{loginError.title}</p>
          <p className="mt-1">{loginError.message}</p>
        </div>
      )}
      <LoginForm
        callbackUrl={safeCallbackUrl}
        databaseConfigured={isDatabaseConfigured()}
        googleEnabled={Boolean(process.env.AUTH_GOOGLE_ID ?? process.env.GOOGLE_CLIENT_ID)}
        githubEnabled={Boolean(process.env.AUTH_GITHUB_ID ?? process.env.GITHUB_CLIENT_ID)}
      />
    </WiseIdentityShell>
  );
}
