import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { AdminShell } from "@/app/admin/admin-shell";
import { requireAdminUser } from "@/lib/identity/current-user";
import { devPreviewUsers } from "@/lib/identity/dev-preview-data";
import { emptyInvitationReport, getAdminInvitations } from "@/lib/invitations/queries";
import { membershipTierLabels } from "@/lib/vip/status";
import { Amount, getReportTab, Pagination, readPageParam, RecordTime, referralLabels,
  ReportTabs, reportUrl, withdrawalLabels, type InvitationSearchParams } from "../../account/invitations/presentation";
import styles from "../../account/invitations/invitations.module.css";
import { ReviewForm } from "./review-form";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "邀请与结算 | Wise Invest", robots: { index: false, follow: false } };
const path = "/admin/invitations";

function previewInvitations(tab: ReturnType<typeof getReportTab>, q: string) {
  const report = emptyInvitationReport(tab);
  if (tab === "withdrawals") return report;

  const query = q.toLowerCase();
  report.referrals = devPreviewUsers.flatMap((user) => {
    const invitation = user.receivedInvitation;
    if (!invitation || ![user.wiseUserId, invitation.inviter.wiseUserId].some(id => id.toLowerCase().includes(query))) return [];
    return [{
      registeredId: user.id, invitedWiseId: user.wiseUserId, inviterWiseId: invitation.inviter.wiseUserId,
      membershipTier: user.membershipTier, registeredAt: user.createdAt, approvedAt: null,
      amount: null, currency: null, status: "REGISTERED" as const, withdrawalId: null,
      admin: { invitedUserId: user.id, inviterId: invitation.inviter.id, attributedAt: invitation.createdAt },
    }];
  });
  report.total = report.referrals.length;
  return report;
}

function AdminUserLink({ id, wiseId }: { id?: string; wiseId: string }) {
  return id
    ? <Link className={`${styles.link} ${styles.id}`} href={`/admin/users/${encodeURIComponent(id)}`} prefetch={false}>{wiseId}</Link>
    : <span className={styles.id}>{wiseId}</span>;
}

export default async function AdminInvitationsPage({ searchParams }: { searchParams: Promise<InvitationSearchParams> }) {
  const [admin, params] = await Promise.all([requireAdminUser(), searchParams]);
  const tab = getReportTab(params.tab);
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const preview = admin.id === "dev_mock_user";
  const report = preview ? previewInvitations(tab, q) : await getAdminInvitations({ tab, q, page: readPageParam(params.page) });
  return (
    <AdminShell role={admin.role}>
      <header className={styles.heading}>
        <h1>邀请与结算</h1>
        <p className={styles.sub}>按受邀人或邀请人的 Wise ID 查询注册关系，按提现编号核对奖励明细和结算结果。</p>
      </header>
      {preview && <p className={styles.notice}>本地只读示例。实际邀请记录与结算在正式管理员账户下处理。</p>}
      <section className={styles.panel}>
        <h2>邀请台账</h2>
        <ReportTabs path={path} tab={tab} search={q} />
        <form className={styles.controls} action={path}>
          <input type="hidden" name="tab" value={tab} />
          <input type="search" className={styles.input} name="q" aria-label="按 Wise ID 或提现编号搜索" maxLength={100}
            defaultValue={q} placeholder="Wise ID 或提现编号" />
          <button className={styles.secondary} type="submit"><Search size={16} aria-hidden />查询</button>
          {q && <Link className={styles.link} href={reportUrl(path, tab, 1)}>清除筛选</Link>}
        </form>
        <div className={styles.controls}><span className={styles.sub}>{q ? "筛选结果" : "全部记录"} · {report.total} 条</span></div>
        {tab === "referrals" ? (
          <div className={styles.list}>
            {report.referrals.map(row => <article key={row.registeredId} className={styles.item}>
              <div className={styles.row}>
                <h3>受邀人 <AdminUserLink id={row.admin?.invitedUserId} wiseId={row.invitedWiseId} /></h3>
                <span className={styles.badge}>{referralLabels[row.status]}</span>
              </div>
              <div className={styles.details}>
                <p className={styles.sub}>邀请人（上级） <AdminUserLink id={row.admin?.inviterId} wiseId={row.inviterWiseId} /></p>
                <p className={styles.sub}>受邀人当前会员等级 <strong>{membershipTierLabels[row.membershipTier]}</strong></p>
                <p className={styles.sub}>注册时间 <RecordTime value={row.registeredAt} /></p>
                {row.admin && <p className={styles.sub}>邀请归因时间 <RecordTime value={row.admin.attributedAt} /></p>}
                {row.approvedAt && <p className={styles.sub}>VIP 核验通过于 <RecordTime value={row.approvedAt} /></p>}
                {row.amount !== null && <p>奖励金额 <strong><Amount amount={row.amount} currency={row.currency} /></strong></p>}
                {row.withdrawalId && <p className={styles.sub}>当前关联申请 <Link className={styles.link}
                  href={reportUrl(path, "withdrawals", 1, row.withdrawalId)}>{row.withdrawalId}</Link></p>}
              </div>
            </article>)}
            {!report.referrals.length && <p className={styles.empty}>{q ? "没有找到匹配的邀请关系。" : "还没有邀请关系记录。"}</p>}
          </div>
        ) : (
          <div className={styles.list}>
            {report.withdrawals.map(row => <article key={row.id} className={styles.item}>
              <div className={styles.row}>
                <h3><Amount amount={row.amount} currency={row.currency} /></h3>
                <span className={styles.badge}>{withdrawalLabels[row.status]}</span>
              </div>
              <div className={styles.details}>
                <p className={styles.sub}>申请编号 <span className={styles.id}>{row.id}</span></p>
                <p className={styles.sub}>申请人 <strong className={styles.id}>{row.inviterWiseId}</strong> · <RecordTime value={row.requestedAt} /></p>
                {row.contact && <p className={styles.sub}>申请时的结算联系人　<strong>{row.contact}</strong></p>}
                {row.reviewedAt && <p className={styles.sub}>处理于 <RecordTime value={row.reviewedAt} /> {row.reviewerWiseId && <>· 处理人 <span className={styles.id}>{row.reviewerWiseId}</span></>}</p>}
                {row.note && <p className={styles.sub}>处理说明　{row.note}</p>}
                <Link className={styles.link} href={reportUrl(path, "referrals", 1, row.id)}>查看邀请明细</Link>
              </div>
              {row.status === "PENDING" && !preview && <ReviewForm withdrawalId={row.id} />}
            </article>)}
            {!report.withdrawals.length && <p className={styles.empty}>{q ? "没有找到匹配的提现申请。" : "还没有提现申请。"}</p>}
          </div>
        )}
        <Pagination page={report.page} total={report.total} pageSize={report.pageSize} href={page => reportUrl(path, tab, page, q)} />
      </section>
    </AdminShell>
  );
}
