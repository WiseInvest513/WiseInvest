import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Crown, Gift, Settings, ShieldCheck } from "lucide-react";
import { SignOutButton } from "@/app/account/sign-out-button";
import { WechatIdForm } from "@/app/account/vip/wechat-id-form";
import { isAdminStaffRole } from "@/lib/auth/admin-roles";
import { requireWiseUser } from "@/lib/identity/current-user";
import { getPublicTierLabel } from "@/lib/vip/display";
import { getReadingCatalog } from "@/lib/account-reading-server";
import { getAllArticles, getArticleRoute } from "@/lib/articles";
import { ReadingSpace } from "./reading-space";
import styles from "./reading-space.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "我的阅读空间 | Wise Invest",
  description: "管理收藏、查看系列阅读进度和子站登录授权。",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const user = await requireWiseUser();
  const name =
    user.name?.trim() || user.email?.split("@")[0] || user.wiseUserId;
  const articles = getAllArticles();
  const catalog = getReadingCatalog(articles);
  const articleIndex = articles.map((a) => ({
    id: a.id,
    title: a.title,
    href: getArticleRoute(a),
  }));
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <header className={styles.heading}>
          <div>
            <h1>我的阅读空间</h1>
            <p>收藏值得再读的内容，接着上次的进度。</p>
          </div>
          <Link href="/articles" className={styles.browseLink}>
            浏览文章
            <ArrowRight size={16} />
          </Link>
        </header>
        <div className={styles.layout}>
          <aside className={styles.profile} aria-label="我的账户">
            <div className={styles.identity}>
              <div className={styles.avatar} aria-hidden="true">
                {name.slice(0, 1).toUpperCase()}
              </div>
              <div>
                <h2>{name}</h2>
                <Link
                  href="/vip"
                  className={styles.tier}
                  aria-label={`了解${getPublicTierLabel(user.membershipTier)}权益`}
                >
                  {getPublicTierLabel(user.membershipTier)}
                </Link>
              </div>
            </div>
            <p className={styles.wiseId}>Wise ID · {user.wiseUserId}</p>
            <nav className={styles.profileLinks} aria-label="账户管理">
              <Link href="/account/settings">
                <Settings size={17} />
                账户与安全
                <ArrowRight size={15} />
              </Link>
              {isAdminStaffRole(user.role) && (
                <Link href="/admin">
                  <ShieldCheck size={17} />
                  管理后台
                  <ArrowRight size={15} />
                </Link>
              )}
              <Link href="/account/vip">
                <Crown size={17} />
                会员与合作账户
                <ArrowRight size={15} />
              </Link>
              <Link href="/account/invitations">
                <Gift size={17} aria-hidden="true" />
                邀请好友
                <ArrowRight size={15} aria-hidden="true" />
              </Link>
            </nav>
            <div className={styles.signOut}>
              <SignOutButton />
            </div>
          </aside>
          <Suspense
            fallback={
              <div className={styles.loading} role="status">
                正在打开你的阅读空间…
              </div>
            }
          >
            <ReadingSpace catalog={catalog} articleIndex={articleIndex} />
          </Suspense>
        </div>
        {user.membershipTier !== "MEMBER" &&
          (!user.wechatId || !user.wechatCity) && (
            <details className={styles.contact}>
              <summary>完善会员联系信息</summary>
              <WechatIdForm
                initialWechatId={user.wechatId}
                initialWechatCity={user.wechatCity}
                autoPrompt={false}
              />
            </details>
          )}
      </div>
    </div>
  );
}
