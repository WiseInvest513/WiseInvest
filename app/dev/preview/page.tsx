import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { PreviewRoleSwitcher } from "@/app/dev/preview/preview-role-switcher";
import { isDevPreviewEnabled } from "@/lib/identity/dev-preview";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "本地身份调试 | Wise Invest",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DevPreviewPage() {
  if (!isDevPreviewEnabled()) notFound();

  return (
    <main className="min-h-[calc(100vh-4rem)] px-4 py-8" data-site-canvas>
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 p-5 md:p-8" data-site-hero>
          <span data-site-tile><FlaskConical aria-hidden /></span>
          <h1 className="mt-4 font-heading text-3xl font-black md:text-4xl">选择本地调试身份</h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-500 dark:text-slate-400">
            三个入口使用本地 mock 数据，不会修改真实用户、会员等级或后台记录。切换身份时会自动清理当前登录会话。
          </p>
        </header>

        <PreviewRoleSwitcher />
      </div>
    </main>
  );
}
