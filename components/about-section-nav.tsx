import Link from "next/link";
import { Globe2, UserRound } from "lucide-react";

export function AboutSectionNav({ active }: { active: "about" | "websites" }) {
  return (
    <nav aria-label="关于我栏目" className="mb-6 flex items-center gap-1 border-b border-slate-200 pb-3 text-sm dark:border-slate-800">
      {[
        { id: "about", label: "关于我", href: "/aboutme", Icon: UserRound },
        { id: "websites", label: "我的网站", href: "/website", Icon: Globe2 },
      ].map(({ id, label, href, Icon }) => (
        <Link key={id} href={href} aria-current={id === active ? "page" : undefined}
          className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-3 font-medium transition-colors ${id === active ? "bg-[var(--sample-blue-tint)] text-[var(--sample-blue-ink)]" : "text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"}`}>
          <Icon size={15} aria-hidden="true" />{label}
        </Link>
      ))}
    </nav>
  );
}
