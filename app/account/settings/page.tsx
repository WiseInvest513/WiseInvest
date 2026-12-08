import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Github, IdCard, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";
import { PasswordSettingsForm } from "@/app/account/settings/password-settings-form";
import { ProfileSettingsForm } from "@/app/account/settings/profile-settings-form";
import { SignOutButton } from "@/app/account/sign-out-button";
import { Button } from "@/components/ui/button";
import { requireWiseUser } from "@/lib/identity/current-user";
import { getPrisma } from "@/lib/prisma";
import { getPublicTierLabel } from "@/lib/vip/display";
import { getLoginProviderLabel } from "@/lib/auth/provider-display";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "账户设置 | Wise Invest",
  description: "查看 Wise ID、登录邮箱和账户安全信息。",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AccountSettingsPage() {
  const user = await requireWiseUser();
  const passwordUser = user.id.startsWith("dev_")
    ? null
    : await getPrisma().user.findUnique({
        where: { id: user.id },
        select: {
          passwordHash: true,
        },
      });
  const linkedProviders = new Set(user.accounts?.map((account) => account.provider) ?? []);
  if (passwordUser?.passwordHash || linkedProviders.has("password")) linkedProviders.add("password");

  const accountRows = [
    {
      label: "昵称",
      value: user.name ?? "未命名用户",
      icon: UserRound,
    },
    {
      label: "Email",
      value: user.email ?? "未绑定邮箱",
      icon: Mail,
    },
    {
      label: "Wise ID",
      value: user.wiseUserId,
      icon: IdCard,
    },
    {
      label: "当前会员",
      value: getPublicTierLabel(user.membershipTier),
      icon: ShieldCheck,
    },
  ];

  return (
    <main className="min-h-[calc(100svh-64px)] bg-[var(--sample-canvas)] text-[var(--sample-ink)]">
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-10">
        <Button asChild variant="outline" className="h-10 rounded-xl border-[var(--sample-line)] bg-[var(--sample-paper)]">
          <Link href="/account">
            <ArrowLeft className="mr-2 h-4 w-4" />
            账户中心
          </Link>
        </Button>

        <section className="p-5 md:p-7" data-site-hero>
          <h1 className="flex items-center gap-3 font-heading text-3xl font-extrabold md:text-4xl">
            <span data-site-tile><LockKeyhole aria-hidden /></span>
            账户设置
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500 dark:text-slate-400">
            这里保留身份、安全和登录方式信息。会员权益和合作账户状态请回到账户中心查看。
          </p>
        </section>

        <section className="overflow-hidden rounded-3xl border border-[var(--sample-line)] bg-[var(--sample-paper)] shadow-sm">
          {accountRows.map((row) => {
            const Icon = row.icon;
            return (
              <div key={row.label} className="grid gap-2 border-b border-slate-100 px-5 py-5 last:border-0 dark:border-slate-800 md:grid-cols-[180px_1fr] md:items-center">
                <div className="flex items-center gap-2 text-sm font-bold text-slate-500 dark:text-slate-400">
                  <span data-site-tile><Icon aria-hidden /></span>
                  {row.label}
                </div>
                <p className="break-all font-mono text-sm font-black text-slate-900 dark:text-slate-100">{row.value}</p>
              </div>
            );
          })}
        </section>

        <section className="rounded-3xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-6 shadow-sm">
          <ProfileSettingsForm name={user.name} email={user.email} image={user.image} />
        </section>

        <section className="rounded-3xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-6 shadow-sm">
          <h2 className="text-xl font-black">登录方式</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { provider: "password", label: "邮箱密码", icon: Mail },
              { provider: "google", label: "Google", icon: ShieldCheck },
              { provider: "github", label: "GitHub", icon: Github },
            ].map((item) => {
              const Icon = item.icon;
              const linked = linkedProviders.has(item.provider);
              return (
                <div
                  key={item.provider}
                  className={`rounded-2xl border p-4 ${
                    linked
                      ? "border-[var(--sample-green-line)] bg-[var(--sample-green-tint)]"
                      : "border-[var(--sample-line)] bg-[var(--sample-canvas)]"
                  }`}
                >
                  <Icon className={`mb-3 h-5 w-5 ${linked ? "text-[var(--sample-green-ink)]" : "text-slate-400"}`} />
                  <p className="font-black">{getLoginProviderLabel(item.provider)}</p>
                  <p className={`mt-1 text-sm font-semibold ${linked ? "text-[var(--sample-green-ink)]" : "text-slate-500 dark:text-slate-400"}`}>
                    {linked ? "已绑定" : "未绑定"}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-3xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-6 shadow-sm">
          <PasswordSettingsForm hasPassword={Boolean(passwordUser?.passwordHash)} />
        </section>

        <section className="flex flex-col gap-4 rounded-3xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-6 shadow-sm md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-black">账户安全</h2>
            <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
              Wise 不会要求你提交券商密码、交易所密码、私钥、助记词或 2FA 密钥。
            </p>
          </div>
          <SignOutButton />
        </section>
      </div>
    </main>
  );
}
