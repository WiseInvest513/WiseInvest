import Link from "next/link";
import { getPublicPlans, type ContentPlanScope } from "@/lib/content-plans";
import { getArticleRoute } from "@/lib/article-routes";
import styles from "./content-plans.module.css";

export function ContentPlans({ scope, articles = [], compact = false }: { scope: ContentPlanScope; articles?: readonly { id: string; title: string }[]; compact?: boolean }) {
  // Plans whose article has since been published stay in the list for identity checks but are no longer shown as pending.
  const plans = getPublicPlans(scope).filter(plan => plan.status !== "published");
  if (!plans.length) return null;
  const byId = new Map(articles.map(article => [article.id, article]));
  return <details className={styles.plans} data-compact={compact || undefined} data-content-plans>
    <summary>待补充 <span>{plans.length} 项内容规划</span></summary>
    <p className={styles.note}>以下是待整理的问题，尚未发布；已有教程仍可正常阅读。</p>
    <ul>{plans.map(plan => <li key={plan.todoId} data-todo-id={plan.todoId}>
      <div className={styles.title}><strong>{plan.title}</strong><span>待补充</span></div>
      {!compact && <p>{plan.readerQuestion}</p>}
      {!compact && plan.relatedArticleIds.some(id => byId.has(id)) && <div className={styles.available}><span>可以先读</span>{plan.relatedArticleIds.flatMap(id => { const article = byId.get(id); return article ? [<Link key={id} href={getArticleRoute(article)}>{article.title}</Link>] : []; })}</div>}
    </li>)}</ul>
  </details>;
}
