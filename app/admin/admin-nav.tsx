"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BadgeDollarSign,
  BarChart3,
  ClipboardCheck,
  FileLock2,
  FileChartColumnIncreasing,
  History,
  KeyRound,
  LayoutDashboard,
  ServerCog,
  Share2,
  ShieldCheck,
  Users,
  Waypoints,
} from "lucide-react";
import { isAdminAssistantRole } from "@/lib/auth/admin-roles";
import styles from "./admin.module.css";

const adminGroups = [
  {
    label: "核心管理",
    tone: "blue",
    links: [
      { href: "/admin", label: "总览", icon: LayoutDashboard, exact: true, assistant: true },
      { href: "/admin/point", label: "点位管理", icon: FileChartColumnIncreasing },
      { href: "/admin/vip", label: "VIP 审核", icon: ClipboardCheck, assistant: true },
      { href: "/admin/users", label: "用户查询", icon: Users, assistant: true },
      { href: "/admin/share-links", label: "分享链接", icon: Share2, assistant: true },
      { href: "/admin/vip-management", label: "VIP 管理", icon: BadgeDollarSign },
      { href: "/admin/invitations", label: "邀请与结算", icon: Waypoints },
    ],
  },
  {
    label: "权限与接入",
    tone: "green",
    links: [
      { href: "/admin/content", label: "内容权限", icon: FileLock2 },
      { href: "/admin/sso", label: "SSO Client", icon: KeyRound },
    ],
  },
  {
    label: "运营配置",
    tone: "orange",
    links: [
      { href: "/admin/partners", label: "合作方", icon: Waypoints },
      { href: "/admin/dca", label: "DCA 数据", icon: BarChart3 },
    ],
  },
  {
    label: "系统",
    tone: "red",
    links: [
      { href: "/admin/audit", label: "审计日志", icon: History },
      { href: "/admin/system", label: "系统检查", icon: ServerCog },
    ],
  },
];

export function AdminNav({ role = "ADMIN" }: { role?: string }) {
  const pathname = usePathname() ?? "";
  const isAssistant = isAdminAssistantRole(role);
  const visibleGroups = adminGroups
    .map((group) => ({
      ...group,
      links: isAssistant ? group.links.filter((item) => item.assistant) : group.links,
    }))
    .filter((group) => group.links.length > 0);

  return (
    <nav className={styles.navigation} aria-label="管理后台导航">
      <div className={styles.navHeader}>
        <span className={styles.tile} data-sample-tone="blue"><ShieldCheck size={18} aria-hidden /></span>
        <div>
          <p>管理后台</p>
          <p>{isAssistant ? "用户查询与 VIP 审核" : "账户、权限与运营配置"}</p>
        </div>
      </div>

      <div className={styles.groups}>
        {visibleGroups.map((group) => (
          <div key={group.label} className={styles.navGroup} data-sample-tone={group.tone}>
            <p className={styles.navLabel}>{group.label}</p>
            <div className={styles.navLinks}>
              {group.links.map((item) => {
                const Icon = item.icon;
                const active = item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={styles.navLink}
                  >
                    <span className={styles.tile}><Icon aria-hidden /></span>
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </nav>
  );
}
