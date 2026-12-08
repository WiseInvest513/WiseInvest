import type { Metadata } from "next";
import { BarChart3 } from "lucide-react";
import { AdminShell } from "@/app/admin/admin-shell";
import { DcaEntryHelper } from "@/app/admin/dca/dca-entry-helper";
import { requireAdminUser } from "@/lib/identity/current-user";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "DCA 数据维护 | Wise Invest",
  description: "维护 Wise Invest 定投实盘数据。",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminDcaPage() {
  await requireAdminUser();

  return (
    <AdminShell>
        <section className="rounded-3xl border border-[var(--sample-line)] bg-[var(--sample-paper)] p-6 shadow-sm md:p-8">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[var(--sample-blue-line)] bg-[var(--sample-blue-tint)] px-3 py-1 text-xs font-bold text-[var(--sample-blue-ink)]">
            <BarChart3 className="h-3.5 w-3.5" />
            Admin
          </div>
          <h1 className="font-heading text-3xl font-black md:text-4xl">DCA 数据维护</h1>
          <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500 dark:text-slate-400">
            这页先用于降低每周手动更新错误率。后续如果要做完全后台化，再把 DCA 历史记录迁移到数据库并由页面动态读取。
          </p>
        </section>

        <DcaEntryHelper />
    </AdminShell>
  );
}
