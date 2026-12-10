import type { Prisma } from "@prisma/client";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminShell } from "@/app/admin/admin-shell";
import { MembershipForm } from "@/app/admin/users/[id]/membership-form";
import { CopyButton } from "@/app/admin/vip/copy-button";
import { isAdminAssistantRole } from "@/lib/auth/admin-roles";
import { getLoginProviderLabels } from "@/lib/auth/provider-display";
import { formatAcquisitionAttribution } from "@/lib/auth/acquisition-source";
import { requireAdminStaffUser } from "@/lib/identity/current-user";
import { getDevPreviewUserDetail } from "@/lib/identity/dev-preview-data";
import { formatRegistrationTimestamp } from "@/lib/identity/registration-stats";
import { getPrisma } from "@/lib/prisma";
import { membershipTierLabels, partnerAccountStatusLabels, partnerTypeLabels } from "@/lib/vip/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "用户详情 | Wise Invest",
  description: "Wise Invest 用户详情和会员状态管理。",
  robots: {
    index: false,
    follow: false,
  },
};

type AdminUserDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const userDetailSelect = {
  id: true,
  wiseUserId: true,
  email: true,
  name: true,
  wechatId: true,
  wechatCity: true,
  membershipTier: true,
  role: true,
  acquisitionSource: true,
  acquisitionSite: true,
  acquisitionContent: true,
  createdAt: true,
  accounts: {
    select: {
      provider: true,
      type: true,
    },
  },
  partnerAccounts: {
    select: {
      id: true,
      externalIdentifier: true,
      status: true,
      userNote: true,
      reviewNote: true,
      submittedAt: true,
      verifiedAt: true,
      partner: {
        select: {
          name: true,
          type: true,
        },
      },
    },
    orderBy: { submittedAt: "desc" },
  },
  entitlements: {
    select: {
      id: true,
      key: true,
      source: true,
      startsAt: true,
      expiresAt: true,
    },
    orderBy: { createdAt: "desc" },
  },
  targetAuditLogs: {
    select: {
      id: true,
      action: true,
      metadata: true,
      createdAt: true,
      actorUser: {
        select: {
          email: true,
          wiseUserId: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  },
} satisfies Prisma.UserSelect;

async function readUserDetail(id: string, isAssistant: boolean) {
  const users = getPrisma().user;
  if (isAssistant) {
    const user = await users.findUnique({ where: { id }, select: userDetailSelect });
    return user && { ...user, receivedInvitation: null };
  }
  return users.findUnique({
    where: { id },
    select: {
      ...userDetailSelect,
      receivedInvitation: {
        select: {
          createdAt: true,
          inviter: { select: { id: true, wiseUserId: true, name: true } },
        },
      },
    },
  });
}

export default async function AdminUserDetailPage({ params }: AdminUserDetailPageProps) {
  const adminUser = await requireAdminStaffUser();
  const isAssistant = isAdminAssistantRole(adminUser.role);
  const { id } = await params;
  const user =
    adminUser.id === "dev_mock_user"
      ? getDevPreviewUserDetail(id)
      : await readUserDetail(id, isAssistant);

  if (!user) notFound();

  const invitation = isAssistant ? null : user.receivedInvitation;
  const inviterName = invitation?.inviter.name?.trim();
  const attributedAt = invitation && formatRegistrationTimestamp(invitation.createdAt);

  return (
    <AdminShell role={adminUser.role}>
        <section className="rounded-3xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-6 shadow-sm md:p-8">
          <h1 className="font-heading text-3xl font-black md:text-4xl">{user.name ?? user.email ?? "用户详情"}</h1>
          <p className="mt-2 break-all text-sm text-slate-500 dark:text-slate-400">{user.email ?? "未绑定邮箱"}</p>
          <p className="mt-1 break-all font-mono text-sm text-slate-400">{user.wiseUserId}</p>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            注册来源：<span className="font-black text-slate-950 dark:text-white">{formatAcquisitionAttribution(user)}</span>
          </p>
          {!isAssistant && (
            <dl aria-label="邀请归因" className="mt-4 grid gap-3 border-t border-[var(--sample-line)] pt-4 text-sm sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-xs text-[var(--sample-muted)]">邀请人（上级）</dt>
                <dd className="mt-1">
                  {invitation ? (
                    <Link href={`/admin/users/${encodeURIComponent(invitation.inviter.id)}`} prefetch={false}
                      className="inline-flex flex-wrap items-baseline gap-x-2 break-all font-semibold text-[var(--sample-blue-ink)] hover:underline">
                      {inviterName && <span>{inviterName}</span>}
                      <span className="font-mono">{invitation.inviter.wiseUserId}</span>
                    </Link>
                  ) : <span className="text-[var(--sample-muted)]">暂无邀请记录</span>}
                </dd>
              </div>
              {invitation && attributedAt && (
                <div>
                  <dt className="text-xs text-[var(--sample-muted)]">归因时间（北京时间）</dt>
                  <dd className="mt-1 font-medium tabular-nums">
                    <time dateTime={invitation.createdAt.toISOString()}>{attributedAt.date} {attributedAt.time}</time>
                  </dd>
                </div>
              )}
            </dl>
          )}
        </section>

        <section className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="space-y-6">
            <div className="rounded-2xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-5 shadow-sm">
              <h2 className="text-xl font-black">会员状态</h2>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                当前：<span className="font-black text-slate-950 dark:text-white">{membershipTierLabels[user.membershipTier]}</span>
              </p>
              <div className="mt-4">
                <MembershipForm userId={user.id} currentTier={user.membershipTier} mode={isAssistant ? "vip-only" : "full"} />
              </div>
            </div>

            {!isAssistant && <div className="rounded-2xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-5 shadow-sm">
              <h2 className="text-xl font-black">登录方式</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {getLoginProviderLabels(user.accounts ?? []).length > 0 ? (
                  getLoginProviderLabels(user.accounts ?? []).map((provider) => (
                    <span key={provider} className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      {provider}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-slate-500 dark:text-slate-400">暂无登录方式记录。</span>
                )}
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-400">
                OAuth 登录会自动记录 Google / GitHub；邮箱注册成功后会记录邮箱密码登录方式。
              </p>
            </div>}

            <div className="rounded-2xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-5 shadow-sm">
              <h2 className="text-xl font-black">VIP 联系方式</h2>
              {user.wechatId ? (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[var(--sample-blue-line)] bg-[var(--sample-blue-tint)] px-3 py-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-400">微信号</p>
                    <p className="mt-1 truncate font-mono font-black text-slate-950 dark:text-white">{user.wechatId}</p>
                    <p className="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400">城市：{user.wechatCity ?? "未填写"}</p>
                  </div>
                  <CopyButton value={user.wechatId} />
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">用户暂未填写微信号。</p>
              )}
              <p className="mt-3 text-xs leading-5 text-slate-400">仅用于 VIP 服务联系及未来周边发放前确认收件信息。</p>
            </div>

            {!isAssistant && <div className="rounded-2xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-5 shadow-sm">
              <h2 className="text-xl font-black">权益</h2>
              <div className="mt-4 space-y-3">
                {user.entitlements.map((entitlement) => (
                  <div key={entitlement.id} className="rounded-xl border border-[var(--sample-line)] p-3 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono font-black">{entitlement.key}</span>
                      <span className="text-xs font-bold text-slate-400">
                        {!entitlement.expiresAt || entitlement.expiresAt > new Date() ? "ACTIVE" : "EXPIRED"}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{entitlement.source}</p>
                  </div>
                ))}
                {user.entitlements.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">暂无权益。</p>}
              </div>
            </div>}
          </div>

          <div className="space-y-6">
            {!isAssistant && <div className="rounded-2xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-5 shadow-sm">
              <h2 className="text-xl font-black">合作账户绑定</h2>
              <div className="mt-4 space-y-3">
                {user.partnerAccounts.map((account) => (
                  <div key={account.id} className="rounded-xl border border-[var(--sample-line)] p-4 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-black">{account.partner.name}</p>
                        <p className="mt-1 font-mono text-xs text-slate-400">
                          {partnerTypeLabels[account.partner.type]} · {account.externalIdentifier}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-black text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {partnerAccountStatusLabels[account.status]}
                      </span>
                    </div>
                    {account.reviewNote && <p className="mt-3 text-slate-500 dark:text-slate-400">审核备注：{account.reviewNote}</p>}
                  </div>
                ))}
                {user.partnerAccounts.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">暂无绑定。</p>}
              </div>
            </div>}

            {!isAssistant && <div className="rounded-2xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-5 shadow-sm">
              <h2 className="text-xl font-black">最近审计</h2>
              <div className="mt-4 space-y-3">
                {user.targetAuditLogs.map((log) => (
                  <div key={log.id} className="rounded-xl border border-[var(--sample-line)] p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="font-mono font-black">{log.action}</span>
                      <span className="text-xs text-slate-400">{log.createdAt.toISOString().slice(0, 10)}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">操作人：{log.actorUser?.email ?? log.actorUser?.wiseUserId ?? "System"}</p>
                  </div>
                ))}
                {user.targetAuditLogs.length === 0 && <p className="text-sm text-slate-500 dark:text-slate-400">暂无审计记录。</p>}
              </div>
            </div>}
          </div>
        </section>
    </AdminShell>
  );
}
