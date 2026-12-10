import type { ReactNode } from "react";
import Link from "next/link";
import { BarChart3, Bookmark, ChevronDown, Crown, Gift, Link2, Menu, Settings, ShieldCheck, UserRound } from "lucide-react";
import { isAdminStaffRole } from "@/lib/auth/admin-roles";
import { getPublicTierLabel } from "@/lib/vip/display";
import { accountSectionHref } from "./account-model";
import { SignOutButton } from "./sign-out-button";
import styles from "./account-dashboard.module.css";

const directorySections = {
  profile: { label: "个人首页", Icon: UserRound, tone: "blue" },
  favorites: { label: "我的收藏", Icon: Bookmark, tone: "green" },
  progress: { label: "学习进度", Icon: BarChart3, tone: "blue" },
  invitations: { label: "邀请好友", Icon: Gift, tone: "gold" },
  sites: { label: "子站授权", Icon: Link2, tone: "blue" },
  vip: { label: "会员中心", Icon: Crown, tone: "gold" },
  settings: { label: "账户与安全", Icon: Settings, tone: "blue" },
  admin: { label: "管理后台", Icon: ShieldCheck, tone: "blue" },
} as const;

export type AccountDirectorySection = keyof typeof directorySections;
const mainSections: AccountDirectorySection[] = ["profile", "vip", "favorites", "progress", "invitations"];
const extraSections: AccountDirectorySection[] = ["sites", "settings", "admin"];
export type AccountDirectoryPerson = {
  name: string | null;
  email: string | null;
  wiseUserId: string;
  membershipTier: string;
  role: string;
};

export function accountDirectoryLabel(section: AccountDirectorySection) {
  return directorySections[section].label;
}

export function accountDisplayName(person: AccountDirectoryPerson) {
  return person.name?.trim() || person.email?.split("@")[0] || person.wiseUserId;
}

function directoryHref(id: AccountDirectorySection, basePath: string, preview: boolean, person: AccountDirectoryPerson) {
  switch (id) {
    case "admin": return !preview && isAdminStaffRole(person.role) ? "/admin" : null;
    case "vip": {
      if (!preview) return "/account/vip";
      const tier = person.membershipTier === "VIP_PLUS" ? "?tier=svip" : person.membershipTier === "VIP" ? "?tier=vip" : "";
      return `${basePath}/vip${tier}`;
    }
    case "settings": return preview ? null : "/account/settings";
    case "invitations": return `${basePath}/invitations`;
    default: return accountSectionHref(basePath, id);
  }
}

export function AccountSectionShell({
  person, active, preview = false, basePath = preview ? "/dev/preview/account" : "/account", narrow = false, children,
}: {
  person: AccountDirectoryPerson;
  active: AccountDirectorySection;
  preview?: boolean;
  basePath?: string;
  narrow?: boolean;
  children: ReactNode;
}) {
  const renderLink = (id: AccountDirectorySection) => {
    const href = directoryHref(id, basePath, preview, person);
    if (!href) return null;
    const { label, Icon, tone } = directorySections[id];
    return (
      <Link key={id} href={href} aria-current={active === id ? "page" : undefined} data-account-tone={tone}>
        <span><Icon size={17} aria-hidden="true" />{label}</span>
      </Link>
    );
  };

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <aside className={styles.directory} aria-label="账户目录">
          <div className={styles.sidebarIdentity}>
            <span className={styles.avatar} aria-hidden="true"><UserRound size={23} /></span>
            <div><strong>{accountDisplayName(person)}</strong><small>{getPublicTierLabel(person.membershipTier)}</small></div>
          </div>
          <nav aria-label="个人中心" className={`${styles.nav} ${styles.primaryDirectory}`}>
            {mainSections.map(renderLink)}
          </nav>
          <details key={active} className={styles.mobileDirectory} open={extraSections.includes(active) || undefined}>
            <summary aria-controls="account-directory-links">
              <Menu size={15} aria-hidden="true" />更多账户选项
              {extraSections.includes(active) && <span>{accountDirectoryLabel(active)}</span>}
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
          </details>
          <div className={styles.directoryLinks} id="account-directory-links">
            <nav aria-label="账户管理" className={styles.nav}>
              {extraSections.map(renderLink)}
            </nav>
            {!preview && <div className={styles.signOut}><SignOutButton /></div>}
          </div>
        </aside>
        <div className={narrow ? `${styles.content} ${styles.narrowContent}` : styles.content}>
          {children}
        </div>
      </div>
    </div>
  );
}
