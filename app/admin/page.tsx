import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeDollarSign, ClipboardCheck, FileChartColumnIncreasing, LayoutDashboard, History, Search, ServerCog, Users, Waypoints } from "lucide-react";
import { AdminShell } from "@/app/admin/admin-shell";
import { isAdminAssistantRole } from "@/lib/auth/admin-roles";
import { requireAdminStaffUser } from "@/lib/identity/current-user";
import { devPreviewAuditLogs, devPreviewPartnerAccounts, devPreviewPartners, devPreviewUsers } from "@/lib/identity/dev-preview-data";
import { isDevPreviewAdminSession } from "@/lib/identity/dev-preview-server";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "管理后台 | Wise Invest",
  description: "Wise Invest 管理后台。",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminPage() {
  const adminUser = await requireAdminStaffUser();
  const isAssistant = isAdminAssistantRole(adminUser.role);
  const isMockAdmin = await isDevPreviewAdminSession();
  const [userCount, pendingCount, vipExchangeCount, partnerCount, auditCount] =
    isMockAdmin && !isDatabaseConfigured()
      ? [
          devPreviewUsers.length,
          devPreviewPartnerAccounts.filter((account) => account.status === "PENDING" || account.status === "NEEDS_REVIEW").length,
          2,
          devPreviewPartners.length,
          devPreviewAuditLogs.length,
        ]
      : await Promise.all([
          getPrisma().user.count(),
          getPrisma().partnerAccount.count({ where: { status: { in: ["PENDING", "NEEDS_REVIEW"] } } }),
          getPrisma().vipExchangeRecord.count(),
          getPrisma().partner.count(),
          getPrisma().auditLog.count(),
        ]);

  const cards = [
    { href: "/admin/users", label: isAssistant ? "按邮箱查询用户" : "用户", value: userCount, tone: "blue", icon: isAssistant ? Search : Users },
    { href: "/admin/vip", label: isAssistant ? "处理待审核绑定" : "待处理绑定", value: pendingCount, tone: "orange", icon: ClipboardCheck },
    { href: "/admin/vip-management", label: "交易所 VIP", value: vipExchangeCount, tone: "blue", icon: BadgeDollarSign },
    { href: "/admin/partners", label: "合作方", value: partnerCount, tone: "green", icon: Waypoints },
    { href: "/admin/audit", label: "审计日志", value: auditCount, tone: "red", icon: History },
    { href: "/admin/system", label: "系统检查", value: "ENV", tone: "blue", icon: ServerCog },
  ].filter((card) => !isAssistant || card.href === "/admin/users" || card.href === "/admin/vip");

  return (
    <AdminShell role={adminUser.role}>
        <section className="rounded-3xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-6 shadow-sm md:p-8">
          <h1 className="flex items-center gap-3 font-heading text-3xl font-black md:text-4xl">
            <span data-site-tile><LayoutDashboard aria-hidden size={18} /></span>
            管理后台
          </h1>
          <p className="mt-2 text-sm leading-7 text-slate-500 dark:text-slate-400">
            {isAssistant
              ? "你可以按邮箱查询用户并升级为 Wise VIP，也可以处理新的 VIP 绑定审核。"
              : "管理点位计划、Wise ID、VIP 审核、合作方配置和关键审计记录。"}
          </p>
          {isMockAdmin && !isDatabaseConfigured() && (
            <p className="mt-4 rounded-xl border border-[var(--sample-blue-line)] bg-[var(--sample-blue-tint)] px-4 py-3 text-sm font-bold text-[var(--sample-blue-ink)]">
              当前是本地后台预览，展示 mock 数据；生产环境不会启用。
            </p>
          )}
        </section>
        {!isAssistant && (
          <Link
            href="/admin/point"
            className="group flex flex-col gap-5 rounded-2xl border border-[var(--sample-blue-line)] bg-[var(--sample-blue-tint)] p-5 shadow-sm transition hover:border-[var(--sample-blue-line)] hover:bg-[var(--sample-blue-tint)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sample-blue-signal)] focus-visible:ring-offset-4 sm:flex-row sm:items-center sm:justify-between md:p-6"
          >
            <div className="flex items-center gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--sample-paper)] text-[var(--sample-blue-ink)] ring-1 ring-[var(--sample-blue-line)]">
                <FileChartColumnIncreasing className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-xl font-black">点位管理</h2>
                <p className="mt-1 text-sm leading-6 text-slate-600 dark:text-slate-400">
                  新建、更新 VIP 点位计划，查看历史记录。
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-2 self-start rounded-xl bg-[var(--site-action)] text-white px-4 py-3 text-sm font-bold group-hover:bg-[var(--site-action-hover)] sm:self-auto">
              进入管理
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
        )}
        <section className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.href}
                href={card.href}
                className="rounded-xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-4 shadow-sm transition hover:border-[var(--sample-blue-line)]"
              >
                <span className="mb-3" data-site-tile data-sample-tone={card.tone}><Icon aria-hidden size={18} /></span>
                <p className="text-sm font-bold text-slate-500 dark:text-slate-400">{card.label}</p>
                <p className="mt-2 text-3xl font-black">{isAssistant ? "进入" : card.value}</p>
              </Link>
            );
          })}
        </section>
    </AdminShell>
  );
}
