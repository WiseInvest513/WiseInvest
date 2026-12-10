import type { ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, IdCard, LockKeyhole, LogOut, Mail, Pencil, type LucideIcon } from "lucide-react";
import { getPublicTierLabel } from "@/lib/vip/display";
import { AccountProfileAvatar } from "./account-profile-avatar";
import { SignOutButton } from "./sign-out-button";
import styles from "./account-profile-summary.module.css";

const registrationDate = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "long",
  day: "numeric",
});

const actions = [
  { Icon: Pencil, title: "编辑资料", href: "/account/settings#profile-details", preview: "登录自己的 Wise ID 后，可以在设置中修改昵称和头像。" },
  { Icon: LockKeyhole, title: "修改密码", href: "/account/settings#account-password", preview: "登录自己的 Wise ID 后，可以在账户安全中设置或修改邮箱密码。" },
];

function ProfileField({ label, Icon, tone, children }: { label: string; Icon: LucideIcon; tone: "blue" | "green" | "orange"; children: ReactNode }) {
  return (
    <div className={styles.field}>
      <dt className={styles.term}>
        <span className={styles.icon} data-tone={tone}><Icon size={16} strokeWidth={1.7} aria-hidden="true" /></span>
        {label}
      </dt>
      <dd className={styles.value}>{children}</dd>
    </div>
  );
}

export function AccountProfileSummary({ name, wiseUserId, email, createdAt, image, membershipTier = "MEMBER", preview = false }: {
  name: string;
  wiseUserId: string;
  email?: string | null;
  createdAt?: Date | null;
  image?: string | null;
  membershipTier?: string;
  preview?: boolean;
}) {
  return (
    <section className={styles.profile} aria-labelledby="account-profile-title">
      <div className={styles.body}>
        <div className={styles.identity} data-tier={membershipTier}>
          <div className={styles.heading}>
            <AccountProfileAvatar key={image} name={name} image={image} />
            <div className={styles.name}>
              <h2 id="account-profile-title">{name}</h2>
              <p>{getPublicTierLabel(membershipTier)}</p>
            </div>
          </div>
          <div className={styles.actions}>
            {actions.map(({ Icon, title, href, preview: explanation }) => preview ? (
              <details key={href} name="account-profile-preview-actions" className={styles.previewAction}>
                <summary className={styles.action}><Icon size={15} strokeWidth={1.7} aria-hidden="true" />{title}</summary>
                <p>{explanation}</p>
              </details>
            ) : (
              <Link key={href} className={styles.action} href={href} prefetch={false}><Icon size={15} strokeWidth={1.7} aria-hidden="true" />{title}</Link>
            ))}
            {preview ? (
              <details name="account-profile-preview-actions" className={styles.previewAction}>
                <summary className={styles.action}><LogOut size={15} aria-hidden="true" />退出登录</summary>
                <p>登录自己的 Wise ID 后，可从这里退出当前主站登录。</p>
              </details>
            ) : <SignOutButton className={`${styles.action} ${styles.signOut}`} />}
          </div>
        </div>
        <dl className={styles.fields}>
          <ProfileField label="Wise ID" Icon={IdCard} tone="blue">{wiseUserId}</ProfileField>
          <ProfileField label="邮箱地址" Icon={Mail} tone="green">{email || "未绑定邮箱"}</ProfileField>
          <ProfileField label="注册时间" Icon={CalendarDays} tone="orange">
            {createdAt ? <time dateTime={createdAt.toISOString()}>{registrationDate.format(createdAt)}</time> : "暂无记录"}
          </ProfileField>
        </dl>
      </div>
    </section>
  );
}
