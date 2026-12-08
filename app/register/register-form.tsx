"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import Image from "next/image";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import identityStyles from "@/components/wise-identity-shell.module.css";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { notifyNavSessionChanged } from "@/lib/auth/nav-session-client";

type RegisterFormProps = {
  callbackUrl: string;
  databaseConfigured: boolean;
  googleEnabled: boolean;
  githubEnabled: boolean;
};

export function RegisterForm({ callbackUrl, databaseConfigured, googleEnabled, githubEnabled }: RegisterFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<"email" | "register">("email");
  const [message, setMessage] = useState("");
  const [devCode, setDevCode] = useState("");
  const [isPending, startTransition] = useTransition();

  const emailReady = useMemo(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()), [email]);
  const passwordRules = [
    { label: "长度大于 8 位", ok: password.length > 8 },
    { label: "包含大写字母", ok: /[A-Z]/.test(password) },
    { label: "包含小写字母", ok: /[a-z]/.test(password) },
    { label: "包含数字", ok: /\d/.test(password) },
  ];
  const passwordReady = passwordRules.every((rule) => rule.ok);
  const codeReady = /^\d{6}$/.test(code.trim());

  const handleOAuth = (provider: "google" | "github") => {
    startTransition(() => {
      void signIn(provider, { callbackUrl });
    });
  };

  const requestOtp = () => {
    if (!databaseConfigured) return;
    if (!emailReady) {
      setMessage("请输入有效邮箱地址。");
      return;
    }

    setMessage("");
    setDevCode("");
    startTransition(async () => {
      const response = await fetch("/api/auth/email-otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as { ok: boolean; message?: string; devCode?: string };

      if (!response.ok || !result.ok) {
        setMessage(result.message ?? "验证码发送失败，请稍后再试。");
        return;
      }

      setStep("register");
      setDevCode(result.devCode ?? "");
      setMessage("验证码已发送，请查看邮箱。");
    });
  };

  const registerWithEmail = () => {
    if (!emailReady || !codeReady || !passwordReady || !databaseConfigured) return;

    setMessage("");
    startTransition(async () => {
      const response = await fetch("/api/auth/register/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          code,
          password,
        }),
      });
      const result = (await response.json()) as { ok: boolean; message?: string };

      if (!response.ok || !result.ok) {
        setMessage(result.message ?? "注册失败，请稍后再试。");
        return;
      }

      const loginResult = await signIn("password", {
        email,
        password,
        redirect: false,
        callbackUrl,
      });

      if (loginResult?.error) {
        router.push(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
        router.refresh();
        return;
      }

      notifyNavSessionChanged();
      router.push(callbackUrl);
      router.refresh();
    });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <Button
          type="button"
          variant="outline"
          className={identityStyles.provider}
          disabled={!databaseConfigured || !googleEnabled || isPending}
          onClick={() => handleOAuth("google")}
        >
          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Image src="/images/auth/google.jpg" alt="" width={20} height={20} className="mr-2 h-5 w-5 rounded-md object-cover" />}
          使用 Google 注册
        </Button>
        <Button
          type="button"
          variant="outline"
          className={identityStyles.provider}
          disabled={!databaseConfigured || !githubEnabled || isPending}
          onClick={() => handleOAuth("github")}
        >
          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Image src="/images/auth/github.jpg" alt="" width={20} height={20} className="mr-2 h-5 w-5 rounded-md object-cover" />}
          使用 GitHub 注册
        </Button>
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-[var(--sample-line)]" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-[var(--sample-paper)] px-3 text-[var(--sample-muted)]">邮箱注册</span>
        </div>
      </div>

      <div className={identityStyles.formBlock + " space-y-3"}>
        <Input
          type="email"
          autoComplete="email"
          value={email}
          disabled={!databaseConfigured || step === "register" || isPending}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="输入邮箱"
          aria-label="输入邮箱"
          className={identityStyles.control}
        />

        {step === "email" ? (
          <Button
            type="button"
            className={identityStyles.action}
            disabled={!emailReady || !databaseConfigured || isPending}
            onClick={requestOtp}
          >
            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
            接收验证码
          </Button>
        ) : (
          <div className="space-y-3">
            <Input
              inputMode="numeric"
              value={code}
              disabled={isPending}
              onChange={(event) => setCode(event.target.value)}
              placeholder="输入 6 位验证码"
              aria-label="输入 6 位验证码"
              autoComplete="one-time-code"
              className={identityStyles.control + " tracking-[0.3em]"}
            />
            <PasswordInput
              autoComplete="new-password"
              value={password}
              disabled={isPending}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="设置密码"
              aria-label="设置密码"
              className={identityStyles.control}
            />
            <div className="grid gap-2 text-xs text-slate-500 dark:text-slate-400 sm:grid-cols-2">
              {passwordRules.map((rule) => (
                <span key={rule.label} className={rule.ok ? "font-bold text-emerald-600 dark:text-emerald-300" : ""}>
                  {rule.ok ? "✓" : "·"} {rule.label}
                </span>
              ))}
            </div>
            <Button
              type="button"
              className={identityStyles.action}
              disabled={!codeReady || !passwordReady || isPending}
              onClick={registerWithEmail}
            >
              {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <CheckCircle2 className="mr-2 h-4 w-4" />}
              完成注册
            </Button>
          </div>
        )}
      </div>

      {!databaseConfigured && (
        <p className={identityStyles.note}>
          当前环境还没有配置数据库，注册和登录需要 `DATABASE_URL` 后才能创建真实 Wise ID。
        </p>
      )}
      {message && <p className="text-sm text-[var(--sample-ink)]" role="status">{message}</p>}
      {devCode && (
        <p className="rounded-xl bg-slate-100 px-4 py-3 font-mono text-sm text-slate-700 dark:bg-slate-900 dark:text-slate-200">
          本地开发验证码：{devCode}
        </p>
      )}

      <div className="border-t border-[var(--sample-line)] pt-4 text-center text-sm text-[var(--sample-muted)]">
        已经有 Wise 账户？
        <Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} className="ml-1 font-black text-[var(--sample-link)] hover:underline">
          去登录
        </Link>
      </div>
    </div>
  );
}
