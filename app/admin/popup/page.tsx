import { MessageCircle } from "lucide-react";
import { AdminShell } from "@/app/admin/admin-shell";
import { requireAdminUser } from "@/lib/identity/current-user";
export const dynamic = "force-dynamic";
export default async function PopupAdminPage() {
  await requireAdminUser();
  return (
    <AdminShell>
      <section className="border p-5 md:p-6" data-site-hero>
        <h1 className="flex items-center gap-3 text-2xl">
          <span data-site-tile><MessageCircle aria-hidden /></span>
          活动弹窗
        </h1>
        <p className="mt-3 text-sm text-[var(--sample-muted)]">活动弹窗已停用，网站现自动展示加入群聊。</p>
      </section>
    </AdminShell>
  );
}
