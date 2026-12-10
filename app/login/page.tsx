import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Bookmark, Crown, Globe2, Route } from "lucide-react";
import { auth } from "@/auth";
import { LoginForm } from "@/app/login/login-form";
import { isDatabaseConfigured } from "@/lib/prisma";
import { getLoginDestination } from "./login-destination";
import styles from "./login.module.css";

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
      message: "暂时无法连接第三方登录服务，请稍后重试，或使用已设置的邮箱密码登录。",
    };
  }

  return {
    title: "登录没有完成",
    message: "请换一种登录方式重试。如果仍然失败，可以使用邮箱密码登录，或先进入注册页创建 Wise ID。",
  };
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const [{ callbackUrl, error }, session] = await Promise.all([searchParams, auth()]);
  const safeCallbackUrl = getLoginDestination(callbackUrl);
  const loginError = error ? getLoginErrorMessage(error) : null;

  if (session?.user) {
    redirect(safeCallbackUrl);
  }

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <section className={styles.formCard} aria-labelledby="login-title">
          <header className={styles.formHeader}>
            <h1 id="login-title">欢迎回来</h1>
            <p>登录 Wise Invest，继续你的学习。</p>
          </header>
          {loginError && (
            <div className={styles.notice} role="alert">
              <strong>{loginError.title}</strong>
              <p>{loginError.message}</p>
            </div>
          )}
          <LoginForm
            callbackUrl={safeCallbackUrl}
            databaseConfigured={isDatabaseConfigured()}
            googleEnabled={Boolean(process.env.AUTH_GOOGLE_ID ?? process.env.GOOGLE_CLIENT_ID)}
            githubEnabled={Boolean(process.env.AUTH_GITHUB_ID ?? process.env.GITHUB_CLIENT_ID)}
          />
        </section>

        <section className={styles.intro} aria-labelledby="login-benefits-title">
          <h2 id="login-benefits-title">
            把值得的内容，
            <span>留在你的学习路上。</span>
          </h2>
          <p className={styles.description}>
            收藏、学习进度与会员服务，<br />
            都在你的 Wise 账户里。
          </p>
          <ul className={styles.features}>
            {[
              { Icon: Bookmark, tone: "blue", title: "收藏，随时回来读", description: "文章、系列与分类，按自己的节奏整理。" },
              { Icon: Route, tone: "green", title: "接着上次的位置学", description: "查看阅读记录与系列进度，继续下一步。" },
              { Icon: Crown, tone: "gold", title: "管理你的 Wise VIP", description: "查看会员状态、申请进度与账户信息。" },
              { Icon: Globe2, tone: "blue", title: "一个账户，连接 Wise 产品", description: "在支持 Wise ID 的网站中使用同一账户。" },
            ].map(({ Icon, tone, title, description }) => (
              <li key={title}>
                <span className={styles.featureIcon} data-tone={tone}><Icon size={24} strokeWidth={1.8} aria-hidden="true" /></span>
                <div><h3>{title}</h3><p>{description}</p></div>
              </li>
            ))}
          </ul>
          <p className={styles.membershipNote}>普通账户即可收藏与记录学习；VIP 权益单独申请。</p>
        </section>
      </div>
    </div>
  );
}
