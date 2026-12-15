import Link from "next/link";
import { BookOpen, CalendarDays, ChevronRight, MessagesSquare, NotebookPen } from "lucide-react";
import type { LearningLink } from "@/lib/learning-links";

const labels = {
  story: { icon: NotebookPen, label: "市场手记", tone: "green" },
  day: { icon: CalendarDays, label: "市场日历", tone: "orange" },
  guide: { icon: BookOpen, label: "延伸阅读", tone: "blue" },
};

export function LearningLinks({ links, label = "同主题阅读" }: { links: LearningLink[]; label?: string }) {
  if (!links.length) return null;
  const questions = links.filter(link => link.kind === "question");
  return (
    <nav aria-label={label} data-learning-links="" className="my-4 min-w-0 divide-y divide-[var(--sample-line)] rounded-xl border border-[var(--sample-line)] bg-[var(--sample-paper)] px-4 text-sm text-[var(--sample-ink)]">
      {questions.length > 0 && <div className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5" data-sample-tone="blue">
        <span className="inline-flex items-center gap-1.5 font-semibold">
          <MessagesSquare size={16} aria-hidden className="text-[var(--sample-tone-ink)]" />相关问答
        </span>
        {questions.map(({ title, href }) => <Link key={href} href={href} prefetch={false} data-list-lift="tile"
          className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-lg bg-[var(--sample-tone-tint)] px-2.5 py-1 font-semibold leading-6 text-[var(--sample-tone-ink)]">
          {title}<ChevronRight size={14} aria-hidden className="shrink-0" />
        </Link>)}
      </div>}
      {links.map(({ kind, title, href, meta }) => {
        if (kind === "question") return null;
        const item = labels[kind];
        return <Link key={href} href={href} prefetch={false} data-sample-tone={item.tone} data-list-lift="row"
          className="flex items-center gap-3 py-3 hover:text-[var(--sample-link)]">
          <span data-lift-icon="" className="grid size-8 shrink-0 place-items-center rounded-lg bg-[var(--sample-tone-tint)] text-[var(--sample-tone-ink)]">
            <item.icon size={17} aria-hidden />
          </span>
          <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3 gap-y-0.5 leading-6">
            <span className="text-xs font-medium text-[var(--sample-muted)]">{item.label}{meta && " · " + meta}</span>
            <span className="font-semibold [overflow-wrap:anywhere]">{title}</span>
          </span>
          <ChevronRight size={15} aria-hidden className="shrink-0 text-[var(--sample-muted)]" />
        </Link>;
      })}
    </nav>
  );
}
