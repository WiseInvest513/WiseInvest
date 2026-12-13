import type { Metadata } from "next";
import { WechatIdForm } from "@/app/account/vip/wechat-id-form";
import { requireWiseUser } from "@/lib/identity/current-user";
import { AccountDashboard } from "./account-dashboard";
import { getAccountDashboardCatalog } from "./account-dashboard-data";
import { accountRecommendationsHref, getAccountSection } from "./account-model";
import styles from "./reading-space.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "个人中心 | Wise Invest",
  description: "管理 Wise ID、会员和账户设置，查看收藏、学习进度与子站授权。",
  robots: { index: false, follow: false },
};

export default async function AccountPage(props: {
  searchParams?: Promise<{ tab?: string | string[]; panel?: string | string[]; focus?: string | string[] }>;
}) {
  const params = await props?.searchParams;
  const section = getAccountSection(params?.tab);
  const panel = params?.panel;
  const destination = section === "profile" && (panel === "inbox" || panel === "following")
    ? "/account?panel=" + panel
    : section === "favorites" && params?.focus === "recommendations" ? accountRecommendationsHref : undefined;
  const user = await requireWiseUser(destination);
  const contact = section === "profile" && (user.membershipTier === "VIP" || user.membershipTier === "VIP_PLUS") ? (
    <details className={styles.contact}>
      <summary>{user.wechatId && user.wechatCity ? "修改会员联系信息" : "完善会员联系信息"}</summary>
      <div id="membership-contact" className="scroll-mt-24">
        <WechatIdForm initialWechatId={user.wechatId} initialWechatCity={user.wechatCity} autoPrompt={false} />
      </div>
    </details>
  ) : undefined;
  const membership = section === "profile" ? {
    latestApplication: user.partnerAccounts[0],
    contactIncomplete: !user.wechatId || !user.wechatCity,
  } : undefined;
  return <AccountDashboard person={user} section={section} data={getAccountDashboardCatalog()} contact={contact} membership={membership} />;
}
