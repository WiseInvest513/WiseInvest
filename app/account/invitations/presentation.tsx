import Link from "next/link";
import { formatRegistrationTimestamp } from "@/lib/identity/registration-stats";
import styles from "./invitations.module.css";

export function readPageParam(value: string | string[] | undefined) {
  if (typeof value !== "string" || !/^\d{1,8}$/.test(value)) return 1;
  return Math.max(1, Number(value));
}

export function RecordTime({ value }: { value: Date | string }) {
  const date = typeof value === "string" ? new Date(value) : value;
  const stamp = formatRegistrationTimestamp(date);
  return <time dateTime={date.toISOString()}>{stamp.date} {stamp.time}（北京时间）</time>;
}

export function Pagination({ page, total, pageSize, href }: {
  page: number;
  total: number;
  pageSize: number;
  href: (page: number) => string;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages === 1 && page === 1) return null;
  return (
    <nav className={styles.pager} aria-label="记录分页">
      <span className={styles.sub}>共 {total} 条 · 第 {page} 页</span>
      {page > 1 && <Link className={styles.secondary} href={href(Math.min(page - 1, pages))}>上一页</Link>}
      {page < pages && <Link className={styles.secondary} href={href(page + 1)}>下一页</Link>}
    </nav>
  );
}

export type InvitationTab = "referrals" | "withdrawals";
export type InvitationSearchParams = Record<string, string | string[] | undefined>;

export function getReportTab(value: InvitationSearchParams[string]): InvitationTab {
  return value === "withdrawals" ? "withdrawals" : "referrals";
}

export function getAccountReportOptions(params: InvitationSearchParams) {
  const tab = getReportTab(params.tab);
  return { tab, page: readPageParam(params.page), vipOnly: tab === "referrals" && params.vip === "1" };
}

export function reportUrl(path: string, tab: InvitationTab, page: number, search = "") {
  const query = new URLSearchParams({ tab });
  if (page > 1) query.set("page", String(page));
  if (search) query.set("q", search);
  return path + "?" + query.toString();
}

export function accountReportUrl(path: string, tab: InvitationTab, page: number, vipOnly: boolean) {
  const url = reportUrl(path, tab, page);
  const filter = tab === "referrals" && vipOnly ? "&vip=1" : "";
  return `${url}${filter}#invitation-records`;
}

export const referralLabels = {
  REGISTERED: "已注册",
  AVAILABLE: "奖励已入账",
  PENDING: "结算中",
  SETTLED: "已结算",
};

export const withdrawalLabels = {
  PENDING: "待人工结算",
  SETTLED: "已结算",
  REJECTED: "已退回",
};

export function ReportTabs({ tab, path, search = "", vipOnly }: {
  tab: InvitationTab;
  path: string;
  search?: string;
  vipOnly?: boolean;
}) {
  const links = vipOnly === undefined ? [
    { label: "邀请记录", current: tab === "referrals", href: reportUrl(path, "referrals", 1, search) },
    { label: "提现申请", current: tab === "withdrawals", href: reportUrl(path, "withdrawals", 1, search) },
  ] : [
    { label: "全部邀请", current: tab === "referrals" && !vipOnly, href: accountReportUrl(path, "referrals", 1, false) },
    { label: "已成为 VIP", current: tab === "referrals" && vipOnly, href: accountReportUrl(path, "referrals", 1, true) },
    { label: "提现申请", current: tab === "withdrawals", href: accountReportUrl(path, "withdrawals", 1, false) },
  ];
  return (
    <nav aria-label="邀请记录分类" className={styles.tabs}>
      {links.map(link => (
        <Link key={link.label} className={styles.tab} aria-current={link.current ? "page" : undefined}
          href={link.href}>{link.label}</Link>
      ))}
    </nav>
  );
}

export function Amount({ amount, currency }: { amount: number; currency: string | null }) {
  return <>{amount.toLocaleString("zh-CN")} <small>{currency || "单位待配置"}</small></>;
}
