import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import Link from "next/link";
import { ArrowUpRight, Search, Waypoints } from "lucide-react";
import { AdminShell } from "@/app/admin/admin-shell";
import { CopyButton } from "@/app/admin/vip/copy-button";
import { isAdminAssistantRole } from "@/lib/auth/admin-roles";
import { getLoginProviderLabels } from "@/lib/auth/provider-display";
import { ACQUISITION_SITES, ACQUISITION_SOURCES, formatAcquisitionAttribution, parseAcquisitionSite, parseAcquisitionSource } from "@/lib/auth/acquisition-source";
import { requireAdminStaffUser } from "@/lib/identity/current-user";
import { devPreviewUsers } from "@/lib/identity/dev-preview-data";
import { formatRegistrationTimestamp, getRegistrationWindows } from "@/lib/identity/registration-stats";
import { getPrisma } from "@/lib/prisma";
import { membershipTierLabels } from "@/lib/vip/status";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "用户管理 | Wise Invest",
  description: "Wise Invest 用户搜索和会员状态管理。",
  robots: {
    index: false,
    follow: false,
  },
};

type AdminUsersPageProps = {
  searchParams: Promise<{
    q?: string;
    tier?: string;
    source?: string;
    referral?: string;
  }>;
};

const userRoleLabels = {
  USER: "普通账户",
  ADMIN_ASSISTANT: "管理员助理",
  ADMIN: "管理员",
} as const;

function getUserRoleLabel(role: string) {
  return userRoleLabels[role as keyof typeof userRoleLabels] ?? role;
}

const tierFilters = [
  { key: "ALL", label: "全部用户" },
  { key: "MEMBER", label: "普通用户" },
  { key: "VIP", label: "Wise VIP" },
  { key: "VIP_PLUS", label: "Wise SVIP" },
] as const;

type TierFilterKey = (typeof tierFilters)[number]["key"];
type AdminReferral = { inviter: { id: string; wiseUserId: string; name: string | null } };
type AdminUserRow = {
  id: string;
  wiseUserId: string;
  email: string | null;
  name: string | null;
  wechatId: string | null;
  wechatCity: string | null;
  membershipTier: keyof typeof membershipTierLabels;
  role: string;
  acquisitionSource?: string | null;
  acquisitionSite?: string | null;
  acquisitionContent?: string | null;
  receivedInvitation?: AdminReferral | null;
  createdAt: Date;
  accounts: { provider: string }[];
  _count: {
    partnerAccounts: number;
    entitlements: number;
  };
};
type TierCountRow = {
  membershipTier: keyof typeof membershipTierLabels;
  _count: {
    membershipTier: number;
  };
};
const userListFields = {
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
  accounts: { select: { provider: true } },
  _count: { select: { partnerAccounts: true, entitlements: true } },
} satisfies Prisma.UserSelect;
const userListWithInviter = {
  ...userListFields,
  receivedInvitation: { select: { inviter: { select: { id: true, wiseUserId: true, name: true } } } },
} satisfies Prisma.UserSelect;

const sourceFilters = [
  { key: "ALL", label: "全部来源" },
  ...ACQUISITION_SOURCES.map((item) => ({ key: item.code, label: item.label })),
  ...ACQUISITION_SITES.map((item) => ({ key: item.code, label: item.label })),
  { key: "none", label: "未记录" },
] as const;

type SourceFilterKey = (typeof sourceFilters)[number]["key"];
const referralFilters = [
  { key: "all", label: "全部注册" },
  { key: "invited", label: "受邀注册" },
  { key: "unattributed", label: "无邀请记录" },
] as const;
type ReferralFilterKey = (typeof referralFilters)[number]["key"];

function getUsersFilterHref(query: string, tier: TierFilterKey, source: SourceFilterKey, referral: ReferralFilterKey) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (tier !== "ALL") params.set("tier", tier);
  if (source !== "ALL") params.set("source", source);
  if (referral !== "all") params.set("referral", referral);
  const suffix = params.toString();
  return suffix ? `/admin/users?${suffix}` : "/admin/users";
}

function parseSourceFilter(source: string | undefined): SourceFilterKey {
  if (!source || source === "ALL") return "ALL";
  if (source === "none") return "none";
  return parseAcquisitionSource(source) ?? parseAcquisitionSite(source) ?? "ALL";
}

function getAcquisitionFilterWhere(source: SourceFilterKey) {
  if (source === "none") {
    return { acquisitionSource: null, acquisitionSite: null };
  }
  if (source === "ALL") return {};
  if (parseAcquisitionSource(source)) return { acquisitionSource: source };
  if (parseAcquisitionSite(source)) return { acquisitionSite: source };
  return {};
}

function userMatchesSourceFilter(
  user: Pick<AdminUserRow, "acquisitionSource" | "acquisitionSite">,
  source: SourceFilterKey,
) {
  if (source === "ALL") return true;
  if (source === "none") return !user.acquisitionSource && !user.acquisitionSite;
  if (parseAcquisitionSource(source)) return user.acquisitionSource === source;
  if (parseAcquisitionSite(source)) return user.acquisitionSite === source;
  return true;
}

function getTierBadgeClass(tier: string) {
  if (tier === "VIP_PLUS") return "border-[var(--site-action)] bg-[var(--site-action)] text-white ";
  if (tier === "VIP") return "border-[var(--sample-blue-line)] bg-[var(--sample-blue-tint)] text-[var(--sample-blue-ink)]";
  return "border-[var(--sample-line)] bg-[var(--sample-canvas)] text-slate-600 dark:text-slate-300";
}

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  const adminUser = await requireAdminStaffUser();
  const isAssistant = isAdminAssistantRole(adminUser.role);
  const { q, tier, source, referral } = await searchParams;
  const query = q?.trim() ?? "";
  const selectedTier = !isAssistant && tierFilters.some((filter) => filter.key === tier) ? (tier as TierFilterKey) : "ALL";
  const selectedSource = !isAssistant ? parseSourceFilter(source) : "ALL";
  const selectedReferral = !isAssistant ? referralFilters.find((filter) => filter.key === referral)?.key ?? "all" : "all";
  const tierList = tierFilters.filter((filter) => filter.key !== "ALL").map((filter) => filter.key);
  const shouldSearchUsers = !isAssistant || query.length > 0;

  const isMockAdmin = adminUser.id === "dev_mock_user";
  const prisma = isMockAdmin ? null : getPrisma();
  let users: AdminUserRow[] = [];
  let groupedCounts: TierCountRow[] = [];
  const registrationWindows = getRegistrationWindows();
  let monthRegistrations = 0;
  let yesterdayRegistrations = 0;

  if (prisma) {
    const searchFields = query
      ? [
          { email: { contains: query, mode: "insensitive" as const } },
          ...(!isAssistant
            ? [
                { name: { contains: query, mode: "insensitive" as const } },
                { wiseUserId: { contains: query, mode: "insensitive" as const } },
                { wechatId: { contains: query, mode: "insensitive" as const } },
                { wechatCity: { contains: query, mode: "insensitive" as const } },
              ]
            : []),
        ]
      : undefined;

    const listArgs = {
      where: {
        ...(searchFields ? { OR: searchFields } : {}),
        ...(selectedTier !== "ALL" ? { membershipTier: selectedTier } : {}),
        ...getAcquisitionFilterWhere(selectedSource),
        ...(selectedReferral !== "all" ? {
          receivedInvitation: selectedReferral === "invited" ? { isNot: null } : { is: null },
        } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: isAssistant ? 10 : 50,
    } satisfies Prisma.UserFindManyArgs;
    const userRows = !shouldSearchUsers
      ? Promise.resolve([])
      : isAssistant
        ? prisma.user.findMany({ ...listArgs, select: userListFields })
        : prisma.user.findMany({ ...listArgs, select: userListWithInviter });

    [users, groupedCounts, monthRegistrations, yesterdayRegistrations] = await Promise.all([
      userRows,
      !isAssistant
        ? prisma.user.groupBy({
          by: ["membershipTier"],
          _count: { membershipTier: true },
        })
        : Promise.resolve([]),
      !isAssistant
        ? prisma.user.count({
          where: { createdAt: { gte: registrationWindows.monthStart, lte: registrationWindows.now } },
        })
        : Promise.resolve(0),
      !isAssistant
        ? prisma.user.count({
          where: { createdAt: { gte: registrationWindows.yesterdayStart, lt: registrationWindows.todayStart } },
        })
        : Promise.resolve(0),
    ]);
  } else if (shouldSearchUsers) {
    users = devPreviewUsers.filter((user) => {
      const normalizedQuery = query.toLowerCase();
      const matchQuery =
        !query ||
        (isAssistant
          ? [user.email]
          : [user.email, user.name, user.wiseUserId, user.wechatId, user.wechatCity]
        ).some((value) => value?.toLowerCase().includes(normalizedQuery));
      const matchTier = selectedTier === "ALL" || user.membershipTier === selectedTier;
      const matchSource = userMatchesSourceFilter(user as AdminUserRow, selectedSource);
      const matchReferral = selectedReferral === "all" ||
        Boolean(user.receivedInvitation) === (selectedReferral === "invited");
      return matchQuery && matchTier && matchSource && matchReferral;
    });
  }

  const tierCounts = Object.fromEntries(tierList.map((key) => [key, 0])) as Record<(typeof tierList)[number], number>;
  if (prisma && !isAssistant) {
    groupedCounts.forEach((item) => {
      tierCounts[item.membershipTier as keyof typeof tierCounts] = item._count.membershipTier;
    });
  } else if (!isAssistant) {
    devPreviewUsers.forEach((user) => {
      if (user.membershipTier in tierCounts) tierCounts[user.membershipTier as keyof typeof tierCounts] += 1;
      if (user.createdAt >= registrationWindows.monthStart && user.createdAt <= registrationWindows.now) monthRegistrations += 1;
      if (user.createdAt >= registrationWindows.yesterdayStart && user.createdAt < registrationWindows.todayStart) yesterdayRegistrations += 1;
    });
  }
  const allCount = Object.values(tierCounts).reduce((sum, count) => sum + count, 0);

  const getProviders = (accounts: { provider: string }[] = []) => getLoginProviderLabels(accounts);
  const gridClass = isAssistant
    ? "grid-cols-[1.45fr_1.25fr_1fr_0.75fr_0.9fr_0.45fr]"
    : "grid-cols-[1.15fr_1.15fr_0.8fr_0.8fr_0.8fr_1.05fr_0.66fr_0.28fr_0.32fr]";

  return (
    <AdminShell role={adminUser.role}>
        <section className="rounded-3xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-6 shadow-sm md:p-8">
          <h1 className="font-heading text-3xl font-black md:text-4xl">{isAssistant ? "用户查询" : "用户管理"}</h1>
          {isMockAdmin && <p className="mt-2 text-sm text-[var(--sample-muted)]">本地演示数据</p>}
          {isAssistant ? (
            <p className="mt-2 text-sm leading-7 text-slate-500 dark:text-slate-400">
              输入用户邮箱后查询账户，并将符合条件的普通用户升级为 Wise VIP。助理角色不会展示全站用户数量或会员分布。
            </p>
          ) : null}
          {!isAssistant && (
            <div className="mt-5">
              <dl aria-label="注册统计" className="grid grid-cols-2 gap-3">
                {[
                  { label: "本月注册", count: monthRegistrations, period: `${formatRegistrationTimestamp(registrationWindows.monthStart).date} 至今` },
                  { label: "昨日注册", count: yesterdayRegistrations, period: formatRegistrationTimestamp(registrationWindows.yesterdayStart).date },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-[var(--sample-line)] bg-[var(--sample-canvas)] px-4 py-4">
                    <dt className="text-sm font-bold text-slate-500 dark:text-slate-400">{stat.label}</dt>
                    <dd className="mt-2">
                      <span className="flex items-baseline gap-1.5">
                        <span className="text-3xl font-black tabular-nums">{stat.count.toLocaleString("zh-CN")}</span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">人</span>
                      </span>
                      <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{stat.period}</span>
                    </dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">全站注册统计 · 北京时间，不受搜索和会员筛选影响。</p>
            </div>
          )}
          <form className="mt-5 flex flex-col gap-3 sm:flex-row">
            <label className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                name="q"
                defaultValue={query}
                placeholder={isAssistant ? "输入用户邮箱查询" : "搜索邮箱、昵称、Wise User ID 或微信号"}
                className="h-12 w-full rounded-xl border border-[var(--sample-line)] bg-[var(--sample-paper)] pl-10 pr-3 text-sm outline-none focus:border-[var(--sample-blue-line)]"
              />
            </label>
            {selectedTier !== "ALL" ? <input type="hidden" name="tier" value={selectedTier} /> : null}
            {selectedSource !== "ALL" ? <input type="hidden" name="source" value={selectedSource} /> : null}
            {selectedReferral !== "all" ? <input type="hidden" name="referral" value={selectedReferral} /> : null}
            <button className="h-12 rounded-xl bg-[var(--site-action)] text-white px-5 text-sm font-black">
              搜索
            </button>
          </form>
          {!isAssistant && <div className="mt-5 flex flex-wrap gap-2">
            {tierFilters.map((filter) => {
              const active = filter.key === selectedTier;
              const count = filter.key === "ALL" ? allCount : tierCounts[filter.key];
              return (
                <Link
                  key={filter.key}
                  href={getUsersFilterHref(query, filter.key, selectedSource, selectedReferral)}
                  className={`inline-flex h-10 items-center gap-2 rounded-xl border px-3 text-sm font-black transition ${
                    active
                      ? "border-[var(--site-action)] bg-[var(--site-action)] text-white "
                      : "border-[var(--sample-line)] bg-[var(--sample-paper)] text-slate-600 hover:border-[var(--sample-blue-line)] dark:text-slate-300"
                  }`}
                >
                  {filter.label}
                  <span className={`rounded-full px-2 py-0.5 text-xs ${active ? "bg-white/10" : "bg-slate-100 dark:bg-slate-800"}`}>{count}</span>
                </Link>
              );
            })}
          </div>}
          {!isAssistant && <div className="mt-3 flex flex-wrap gap-2">
            {sourceFilters.map((filter) => {
              const active = filter.key === selectedSource;
              return (
                <Link
                  key={filter.key}
                  href={getUsersFilterHref(query, selectedTier, filter.key, selectedReferral)}
                  className={`inline-flex h-10 items-center rounded-xl border px-3 text-sm font-black transition ${
                    active
                      ? "border-[var(--site-action)] bg-[var(--site-action)] text-white "
                      : "border-[var(--sample-line)] bg-[var(--sample-paper)] text-slate-600 hover:border-[var(--sample-blue-line)] dark:text-slate-300"
                  }`}
                >
                  {filter.label}
                </Link>
              );
            })}
          </div>}
          {!isAssistant && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sample-line)] pt-4">
              <nav aria-label="邀请关系筛选" className="flex flex-wrap items-center gap-2">
                <span className="mr-1 inline-flex items-center gap-1.5 text-sm font-semibold">
                  <Waypoints size={16} className="text-[var(--sample-blue-ink)]" aria-hidden />邀请关系
                </span>
                {referralFilters.map((filter) => {
                  const active = selectedReferral === filter.key;
                  return <Link key={filter.key} aria-current={active ? "true" : undefined}
                    href={getUsersFilterHref(query, selectedTier, selectedSource, filter.key)}
                    className={`inline-flex min-h-9 items-center rounded-lg border px-2.5 text-sm font-semibold ${
                      active ? "border-[var(--sample-blue-line)] bg-[var(--sample-blue-tint)] text-[var(--sample-blue-ink)]"
                        : "border-[var(--sample-line)] hover:border-[var(--sample-blue-line)]"
                    }`}>{filter.label}</Link>;
                })}
              </nav>
              <Link href="/admin/invitations" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sample-blue-ink)]">
                查看邀请台账 <ArrowUpRight size={15} aria-hidden />
              </Link>
            </div>
          )}
        </section>

        <section aria-label="用户列表" className="overflow-x-auto rounded-2xl border border-[var(--sample-line)] bg-[var(--sample-paper)] shadow-sm">
          <div className={isAssistant ? "min-w-[1040px]" : "min-w-[1050px]"}>
          <div className={`grid ${gridClass} gap-3 border-b border-slate-200 px-5 py-3 text-xs font-black uppercase text-slate-400 dark:border-slate-800`}>
            <span>用户名 / 微信</span>
            <span>邮箱</span>
            <span>Wise ID</span>
            <span>会员</span>
            {!isAssistant && <span>注册时间<span className="mt-1 block text-[10px] font-normal">北京时间</span></span>}
            <span>{isAssistant ? "来源" : "注册来源 / 邀请人"}</span>
            {!isAssistant && <span>登录方式</span>}
            {!isAssistant && <span>绑定</span>}
            <span>操作</span>
          </div>
          {users.map((user) => {
            const providers = getProviders(user.accounts ?? []);
            const registeredAt = formatRegistrationTimestamp(user.createdAt);
            const inviter = user.receivedInvitation?.inviter;

            return (
            <div key={user.id} className={`grid ${gridClass} items-start gap-3 border-b border-slate-100 px-5 py-4 text-sm last:border-0 dark:border-slate-800`}>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-black">{user.name ?? "未命名用户"}</p>
                  {user.wechatId ? (
                    <div className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-200">
                      <span className="min-w-0 truncate font-mono text-xs font-black">{user.wechatId}</span>
                      <CopyButton value={user.wechatId} label="复制" />
                    </div>
                  ) : null}
                </div>
                {user.wechatCity ? <p className="mt-1 text-xs font-bold text-slate-400">城市：{user.wechatCity}</p> : null}
              </div>
              <p className="break-all text-xs font-bold text-slate-500 dark:text-slate-400">{user.email ?? "未绑定邮箱"}</p>
              <p className="break-all font-mono text-xs font-bold text-slate-400">{user.wiseUserId}</p>
              <div>
                <p className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-black ${getTierBadgeClass(user.membershipTier)}`}>
                  {membershipTierLabels[user.membershipTier]}
                </p>
                {!isAssistant && <p className="mt-1 text-xs text-slate-400">{getUserRoleLabel(user.role)}</p>}
              </div>
              {!isAssistant && <time dateTime={user.createdAt.toISOString()} className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">
                <span className="block whitespace-nowrap">{registeredAt.date}</span>
                <span className="mt-1 block whitespace-nowrap text-slate-400 dark:text-slate-500">{registeredAt.time}</span>
              </time>}
              <div className="min-w-0 text-xs text-slate-500 dark:text-slate-400">
                <p className="font-bold">{formatAcquisitionAttribution(user)}</p>
                {!isAssistant && (inviter ? (
                  <div className="mt-1">
                    <span className="block">邀请人（上级）</span>
                    <Link href={`/admin/users/${encodeURIComponent(inviter.id)}`} prefetch={false}
                      className="block break-all font-semibold text-[var(--sample-blue-ink)] hover:underline">
                      {inviter.name?.trim() && <span className="block">{inviter.name.trim()}</span>}
                      <span className="font-mono">{inviter.wiseUserId}</span>
                    </Link>
                  </div>
                ) : <p className="mt-1">无邀请记录</p>)}
              </div>
              {!isAssistant && <div className="flex flex-wrap gap-1.5">
                {providers.length > 0 ? (
                  providers.map((provider) => (
                    <span key={provider} className="rounded-md border border-[var(--sample-line)] bg-[var(--sample-paper)] px-2 py-1 text-xs font-black leading-none text-slate-600 dark:text-slate-200">
                      {provider}
                    </span>
                  ))
                ) : (
                  <span className="text-xs font-bold text-slate-400">未记录</span>
                )}
              </div>}
              {!isAssistant && <div className="font-bold">{user._count.partnerAccounts}</div>}
              <Link href={`/admin/users/${user.id}`} className="font-black text-[var(--sample-blue-ink)]">
                查看
              </Link>
            </div>
            );
          })}
          {users.length === 0 && (
            <p className="px-5 py-8 text-sm text-slate-500 dark:text-slate-400">
              {isAssistant && !query ? "请输入用户邮箱后查询。" : "没有找到匹配用户。"}
            </p>
          )}
          </div>
        </section>
    </AdminShell>
  );
}
