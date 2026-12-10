import { CheckCheck, CircleCheck, Clock3, Crown, ReceiptText, RotateCcw, UserRoundCheck } from "lucide-react";
import { formatRegistrationTimestamp } from "@/lib/identity/registration-stats";
import type { getAccountInvitations } from "@/lib/invitations/queries";
import { accountReportUrl, Amount, Pagination, referralLabels, ReportTabs, withdrawalLabels } from "./presentation";
import styles from "./invitation-record-list.module.css";

type Report = Awaited<ReturnType<typeof getAccountInvitations>>;
type Status = keyof typeof referralLabels | keyof typeof withdrawalLabels;
const statusIcons = {
  REGISTERED: UserRoundCheck,
  AVAILABLE: CircleCheck,
  PENDING: Clock3,
  SETTLED: CheckCheck,
  REJECTED: RotateCcw,
} satisfies Record<Status, typeof Clock3>;

const membershipLabels = { MEMBER: null, VIP: "VIP", VIP_PLUS: "SVIP" } as const;

function StatusLabel({ status, label }: { status: Status; label: string }) {
  const Icon = statusIcons[status];
  return <span className={styles.status} data-status={status}><Icon size={13} aria-hidden="true" />{label}</span>;
}

function RecordDate({ label, value }: { label: string; value: Date }) {
  const stamp = formatRegistrationTimestamp(value);
  return <span>{label} <time dateTime={value.toISOString()}>{stamp.date} {stamp.time}</time></span>;
}

function ReferralRecord({ row, defaultCurrency }: { row: Report["referrals"][number]; defaultCurrency: string | null }) {
  const name = row.invitedName?.trim();
  const tier = row.membershipTier;
  const membership = membershipLabels[tier];
  return (
    <li className={styles.record}>
      <div className={styles.recordHead}>
        <div className={styles.invitee}>
          <h3>{name ? <bdi>{name}</bdi> : "好友"}</h3>
          <bdi className={styles.inviteeId}>{row.invitedWiseId}</bdi>
          {membership && <span className={styles.membership} data-tier={tier}>
            <Crown size={13} aria-hidden="true" />{membership}
          </span>}
        </div>
        <div className={styles.outcome}>
          {row.amount !== null && <strong className={styles.amount}>
            <span className={styles.srOnly}>邀请奖励 </span><Amount amount={row.amount} currency={row.currency ?? defaultCurrency} />
          </strong>}
          <StatusLabel status={row.status} label={referralLabels[row.status]} />
        </div>
      </div>
      <div className={styles.meta}>
        <RecordDate label="注册" value={row.registeredAt} />
        {row.approvedAt && <RecordDate label="VIP 核验通过" value={row.approvedAt} />}
        {row.withdrawalId && <span>提现编号 <bdi className={styles.code}>{row.withdrawalId}</bdi></span>}
      </div>
    </li>
  );
}

function WithdrawalRecord({ row, currentContact, preview }: {
  row: Report["withdrawals"][number]; currentContact: string | null; preview: boolean;
}) {
  const contact = preview ? null : row.contact || currentContact;
  return (
    <li className={styles.record}>
      <div className={styles.recordHead}>
        <h3 className={styles.amount}><span className={styles.srOnly}>提现金额 </span><Amount amount={row.amount} currency={row.currency} /></h3>
        <StatusLabel status={row.status} label={withdrawalLabels[row.status]} />
      </div>
      <div className={styles.meta}>
        <RecordDate label="申请" value={row.requestedAt} />
        {row.reviewedAt && <RecordDate label="处理" value={row.reviewedAt} />}
        <span>申请编号 <bdi className={styles.code}>{row.id}</bdi></span>
      </div>
      {row.note && <p className={styles.note}><strong>处理说明</strong> {row.note}</p>}
      {contact && <p className={styles.note}>
        <strong>{row.contact ? "本笔结算联系人" : "当前结算联系人"}</strong> <bdi>{contact}</bdi> · 联系时请提供申请编号。
      </p>}
      {!preview && !contact && row.status === "PENDING" &&
        <p className={styles.note}>这笔申请没有登记结算联系人。请保留申请编号，在此查看人工结算进度。</p>}
    </li>
  );
}

export function InvitationRecordList({ report, path, appliedId, preview }: {
  report: Report; path: string; appliedId?: string; preview: boolean;
}) {
  const { tab, vipOnly } = report;
  const hasRows = (tab === "referrals" ? report.referrals : report.withdrawals).length > 0;
  const requested = !preview && appliedId && report.withdrawals.some(row => row.id === appliedId);
  return (
    <section id="invitation-records" className={styles.panel} aria-label="我的邀请和提现明细">
      <header className={styles.header}>
        <h2><ReceiptText size={19} aria-hidden="true" />我的明细</h2>
        <ReportTabs tab={tab} path={path} vipOnly={vipOnly} />
      </header>
      {requested && <p role="status" className={styles.notice}>提现申请已提交。请保留编号，按本页指引办理人工结算。</p>}
      {hasRows ? <>
        <p className={styles.timezone}>{vipOnly && "含 VIP 与 SVIP · "}北京时间</p>
        <ul className={styles.records} aria-label={tab === "referrals" ? "好友邀请记录" : "提现申请记录"}>
          {tab === "referrals"
            ? report.referrals.map(row => <ReferralRecord key={row.registeredId} row={row} defaultCurrency={report.configuredCurrency} />)
            : report.withdrawals.map(row => <WithdrawalRecord key={row.id} row={row} currentContact={report.contact} preview={preview} />)}
        </ul>
      </> : <p className={styles.empty}>{tab === "withdrawals" ? "还没有提现申请。" : vipOnly ? "还没有已成为 VIP 或 SVIP 的好友。" : "还没有好友接受邀请并注册。"}</p>}
      <Pagination page={report.page} total={report.total} pageSize={report.pageSize} href={page => accountReportUrl(path, tab, page, vipOnly)} />
    </section>
  );
}
