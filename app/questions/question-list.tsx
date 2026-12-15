import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import type { DirectoryQuestion } from "@/lib/question-directory";
import styles from "./questions.module.css";

export function QuestionList({ items, byTask = false }: { items: DirectoryQuestion[]; byTask?: boolean }) {
  return <div className={styles.entries}>
    {items.map(item => <details className={styles.row} key={item.id} id={"question-" + item.id} data-domain={item.domain}>
      <summary data-list-lift="row"><span>{byTask ? item.task : item.subject}</span>{item.question}<ChevronDown size={17} aria-hidden /></summary>
      <div className={styles.answer}>
        <p>{item.solution}</p>
        <Link href={item.href} prefetch={false}>
          {item.title === item.question ? "阅读完整教程" : item.title}<ArrowRight size={15} aria-hidden />
        </Link>
      </div>
    </details>)}
  </div>;
}
