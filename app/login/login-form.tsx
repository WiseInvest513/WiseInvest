"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import styles from "./login.module.css";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { notifyNavSessionChanged } from "@/lib/auth/nav-session-client";

type LoginFormProps = {
  callbackUrl: string;
  databaseConfigured: boolean;
  googleEnabled: boolean;
  githubEnabled: boolean;
};

export function LoginForm({
  callbackUrl,
  databaseConfigured,
  googleEnabled,
  githubEnabled,
}: LoginFormProps) {
  const router = useRouter();
  const [passwordEmail, setPasswordEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [pendingMethod, setPendingMethod] = useState<"google" | "github" | "password" | null>(null);
  const [isPending, startTransition] = useTransition();

  const passwordEmailReady = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(passwordEmail.trim());
  const effectiveGoogleEnabled = databaseConfigured && googleEnabled;
  const effectiveGithubEnabled = databaseConfigured && githubEnabled;

  const handleOAuth = (provider: "google" | "github") => {
    if (isPending) return;
    setMessage("");
    setPendingMethod(provider);
    startTransition(async () => {
      try {
        await signIn(provider, { callbackUrl });
      } catch {
        setMessage("暂时无法连接登录服务，请稍后重试，或使用其他登录方式。");
      } finally {
        setPendingMethod(null);
      }
    });
  };

  const loginWithPassword = () => {
    if (!passwordEmailReady || password.length === 0 || !databaseConfigured || isPending) return;

    setMessage("");
    setPendingMethod("password");
    startTransition(async () => {
      try {
        const result = await signIn("password", {
          email: passwordEmail.trim(),
          password,
          redirect: false,
          callbackUrl,
        });

        if (!result || result.error) {
          setMessage("邮箱或密码不正确，请检查后重试，或通过「忘记密码」重设密码。");
          return;
        }

        notifyNavSessionChanged();
        router.push(callbackUrl);
        router.refresh();
      } catch {
        setMessage("暂时无法连接登录服务，请检查网络后重试。");
      } finally {
        setPendingMethod(null);
      }
    });
  };

  return (
    <div className={styles.formBody} aria-busy={isPending}>
      <div className={styles.providers}>
        <Button
          type="button"
          variant="outline"
          className={styles.provider}
          disabled={!effectiveGoogleEnabled || isPending}
          onClick={() => handleOAuth("google")}
        >
          {isPending && pendingMethod === "google" ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Image src="/images/auth/google.jpg" alt="" width={20} height={20} className="mr-2 h-5 w-5 rounded-md object-cover" />
          )}
          Google 登录
        </Button>
        <Button
          type="button"
          variant="outline"
          className={styles.provider}
          disabled={!effectiveGithubEnabled || isPending}
          onClick={() => handleOAuth("github")}
        >
          {isPending && pendingMethod === "github" ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Image src="/images/auth/github.jpg" alt="" width={20} height={20} className="mr-2 h-5 w-5 rounded-md object-cover" />
          )}
          GitHub 登录
        </Button>
      </div>

      <div className={styles.divider}>或使用邮箱登录</div>
      <form className={styles.passwordForm} onSubmit={(event) => { event.preventDefault(); loginWithPassword(); }}>
        <div className={styles.field}>
          <label htmlFor="login-email">邮箱</label>
          <Input
            id="login-email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={passwordEmail}
            disabled={!databaseConfigured || isPending}
            onChange={(event) => setPasswordEmail(event.target.value)}
            placeholder="name@example.com"
            className={styles.control}
          />
        </div>
        <div className={styles.field}>
          <div className={styles.fieldHeading}>
            <label htmlFor="login-password">密码</label>
            <Link href={`/reset-password?callbackUrl=${encodeURIComponent(callbackUrl)}`} className={styles.textLink}>忘记密码</Link>
          </div>
          <PasswordInput
            id="login-password"
            name="password"
            autoComplete="current-password"
            required
            value={password}
            disabled={!databaseConfigured || isPending}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="输入你的密码"
            className={styles.control}
          />
        </div>
        {message && <p className={styles.notice} role="alert">{message}</p>}
        <Button
          type="submit"
          className={styles.action}
          disabled={!passwordEmailReady || !password || !databaseConfigured || isPending}
        >
          {isPending && pendingMethod === "password" ? <><Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />正在登录…</> : <>登录账户<ArrowRight size={20} aria-hidden="true" /></>}
        </Button>
      </form>

      {!databaseConfigured && (
        <p className={styles.notice} role="status">
          当前登录服务暂不可用，请稍后再试。
        </p>
      )}
      {databaseConfigured && (!effectiveGoogleEnabled || !effectiveGithubEnabled) ? (
        <p className={styles.serviceNote}>
          部分第三方登录暂不可用，你仍可使用邮箱密码登录。
        </p>
      ) : null}
      <p className={styles.register}>
        还没有 Wise 账户？
        <Link href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`} className={styles.textLink}>
          创建账户
        </Link>
      </p>
      <p className={styles.securityNote}><LockKeyhole size={15} aria-hidden="true" /><span>安全登录 · 不需要提供任何交易账户密码</span></p>
    </div>
  );
}
