import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { vipApplyPath } from "@/lib/article-vip-invitation";
import styles from "./account-home-membership.module.css";

export type AccountHomeMembershipDetails = {
  latestApplication?: {
    status: string;
    reviewNote?: string | null;
    partner: { slug: string; name: string };
  } | null;
  contactIncomplete?: boolean;
};

type MembershipTask = {
  status: "待处理" | "审核中";
  title: string;
  description: string;
  label: string;
  href: string;
};

function getMembershipTask(
  tier: string, details?: AccountHomeMembershipDetails, previewHref?: string,
): MembershipTask | null {
  const latest = details?.latestApplication;

  if (latest?.status === "NEEDS_REVIEW" || latest?.status === "REJECTED") {
    const rejected = latest.status === "REJECTED";
    return {
      status: "待处理",
      title: rejected ? `${latest.partner.name} 的申请未通过` : `${latest.partner.name} 需要补充资料`,
      description: latest.reviewNote?.trim() || (rejected
        ? "请核对合作渠道和账户标识，再重新提交申请。"
        : "请补充账户标识、开户时间或注册渠道后重新提交。"),
      label: rejected ? "重新提交申请" : "补充申请资料",
      href: previewHref ? `${previewHref}#application` : `${vipApplyPath(latest.partner.slug)}#application`,
    };
  }

  if ((tier === "VIP" || tier === "VIP_PLUS") && details?.contactIncomplete) {
    return {
      status: "待处理",
      title: "完善会员联系信息",
      description: "请补全个人微信号和所在城市，便于后续会员服务联系。",
      label: "填写联系信息",
      href: previewHref ? `${previewHref}#member-benefits` : "#membership-contact",
    };
  }

  if (latest?.status === "PENDING") {
    return {
      status: "审核中",
      title: `${latest.partner.name} 的申请已提交`,
      description: "等待人工核验，可在会员中心查看进度。",
      label: "查看审核进度",
      href: previewHref ?? "/account/vip",
    };
  }

  return null;
}

export function AccountHomeMembership({
  tier, details, previewHref,
}: {
  tier: string;
  details?: AccountHomeMembershipDetails;
  previewHref?: string;
}) {
  const task = getMembershipTask(tier, details, previewHref);
  const destination = task?.href ?? previewHref ?? "/account/vip";
  const label = task?.label ?? "会员中心";
  const action = <>{label}<ArrowRight size={15} aria-hidden="true" /></>;

  return (
    <section className={styles.panel} aria-labelledby="home-membership-heading">
      <span className={styles.icon}><ClipboardList size={21} strokeWidth={1.7} aria-hidden="true" /></span>
      <div className={styles.content}>
        <div className={styles.heading}>
          <h2 id="home-membership-heading">会员待办</h2>
          {task && <span className={styles.status} data-pending={task.status === "审核中"}>{task.status}</span>}
        </div>
        {task ? (
          <p className={styles.task}>
            <strong>{task.title}</strong>
            <span>{task.description}</span>
          </p>
        ) : <p className={styles.empty}>暂无待处理事项</p>}
      </div>
      {destination.startsWith("#")
        ? <a className={styles.action} data-required={task?.status === "待处理"} href={destination}>{action}</a>
        : <Link className={styles.action} data-required={task?.status === "待处理"} prefetch={false} href={destination}>{action}</Link>}
    </section>
  );
}
