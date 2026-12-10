import { randomUUID } from "node:crypto";
import Link from "next/link";
import { ArrowDown, CircleHelp, Crown, Gift, Link2, Wallet, Info } from "lucide-react";
import { INVITATION_REWARD_AMOUNT } from "@/lib/invitations/constants";
import type { getAccountInvitations } from "@/lib/invitations/queries";
import type { AccountSiteUpdate, getAccountSiteUpdates } from "@/lib/account-site-updates";
import { InvitationCopyLibrary } from "./invitation-copy-library";
import { InvitationActivity } from "./invitation-activity";
import { accountReportUrl, Amount } from "./presentation";
import { InvitationRecordList } from "./invitation-record-list";
import { ShareLink } from "./share-link";
import { WithdrawalForm } from "./withdrawal-form";
import styles from "./invitations.module.css";

export type AccountInvitationReport = Awaited<ReturnType<typeof getAccountInvitations>>;

function isPublishedUpdate(update: AccountSiteUpdate | null | undefined):
  update is AccountSiteUpdate & { kind: Exclude<AccountSiteUpdate["kind"], "planned"> } {
  return update != null && update.kind !== "planned";
}

export function AccountInvitationsView({ report, invitationCode, appliedId, siteUpdates, path = "/account/invitations" }: {
  report: AccountInvitationReport;
  invitationCode?: string;
  appliedId?: string;
  siteUpdates?: ReturnType<typeof getAccountSiteUpdates>;
  path?: "/account/invitations" | "/dev/preview/account/invitations";
}) {
  const preview = !invitationCode;
  const activity = report.monthly.current;
  const suggestSharing = activity.clicks >= 12 && activity.registrations <= 3;
  const copyUpdates = [
    ...(siteUpdates?.recent ?? []), siteUpdates?.vip?.date ? siteUpdates.vip : null, siteUpdates?.benefit,
  ].filter(isPublishedUpdate).sort((first, second) => (second.date ?? "").localeCompare(first.date ?? ""));
  const vipServices = siteUpdates?.vip;

  return (
    <>
      <header className={styles.introduction}>
        <div><Gift size={23} aria-hidden className={styles.gift} /><h1>邀请好友</h1>{preview && <small>本地演示</small>}</div>
        <div className={styles.introActions}>
          <p>好友通过你的链接注册并首次通过 VIP 审核后，每位奖励 <strong>{INVITATION_REWARD_AMOUNT}{report.configuredCurrency && ` ${report.configuredCurrency}`}</strong>。{!report.configuredCurrency && "结算单位待配置。"}</p>
          <Link className={styles.secondary} href={accountReportUrl(path, "referrals", 1, true)}>
            <Crown size={16} aria-hidden="true" />查看已成为 VIP 的好友
          </Link>
        </div>
      </header>
      <div className={styles.dashboard}>
        <div className={styles.pairedPanels}>
          <section className={styles.overviewPanel} aria-label="邀请链接和转化">
            <h2 className={styles.panelTitle}><span><Link2 aria-hidden size={17} /></span>分享邀请</h2>
            <ShareLink invitationCode={invitationCode} />
            {suggestSharing && <p className={styles.sharingTip}>本月有 {activity.clicks} 次点击、{activity.registrations} 人注册。可以先挑一篇好友正用得上的教程，再附上注册链接。</p>}
            <a className={styles.link} href="#invitation-copy">挑选并复制邀请文案 <ArrowDown size={14} aria-hidden /></a>
            <details className={styles.countRules}>
              <summary><CircleHelp size={13} aria-hidden />邀请如何计数？</summary>
              <p>同一浏览器每天点击同一邀请链接只计一次。新注册用户归属最近 30 天内的首次有效邀请。</p>
              {!preview && <p>好友也可以<Link href="/i" className={styles.link}>填写邀请码</Link>后注册。</p>}
            </details>
          </section>
          <section className={styles.overviewPanel} aria-label="奖励余额">
            <h2 className={styles.panelTitle}><span className={styles.walletIcon}><Wallet aria-hidden size={17} /></span>奖励余额</h2>
            {report.balances.length === 0 && <p className={styles.empty}>暂无奖励入账。</p>}
            {report.balances.map(balance => (
              <div className={styles.balance} key={balance.currency ?? ""}>
                <dl>
                  <div className={styles.available}><dt>可申请提现</dt><dd><Amount amount={balance.available} currency={balance.currency} /></dd></div>
                  <div className={styles.balanceLine}><dt><i aria-hidden />等待结算</dt><dd><Amount amount={balance.pending} currency={balance.currency} /></dd></div>
                  <div className={styles.balanceLine}><dt><i aria-hidden />已结算</dt><dd><Amount amount={balance.settled} currency={balance.currency} /></dd></div>
                </dl>
                {!preview && report.contactConfigured && balance.available > 0 && <div className={styles.controls}>
                  {!balance.currency && <p className={styles.sub}>结算单位配置完成后即可申请。</p>}
                  {balance.pending > 0 && <p className={styles.sub}>当前申请处理完成后可再次申请。</p>}
                  {balance.currency && balance.pending === 0 &&
                    <WithdrawalForm requestKey={randomUUID()} currency={balance.currency} />}
                </div>}
              </div>
            ))}
            <p className={styles.balanceHelp}><Info size={14} aria-hidden /><span>{report.contactConfigured
              ? "提交后可在「提现申请」查看结算联系人和进度。"
              : "结算联系人尚未配置，暂时无法提交新申请。已有申请可在下方查看。"}</span></p>
          </section>
        </div>
        <InvitationCopyLibrary invitationCode={invitationCode} updates={copyUpdates}
          vipServices={isPublishedUpdate(vipServices) ? vipServices : undefined} />
        <div className={styles.pairedPanels}>
          <InvitationActivity report={report} />
          <InvitationRecordList report={report} path={path} appliedId={appliedId} preview={preview} />
        </div>
      </div>
    </>
  );
}
