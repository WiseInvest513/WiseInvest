import { Star } from "lucide-react";
import { wealthTerms, type WealthItem } from "@/lib/wealth";
import { wealthEditorial } from "@/lib/wealth-editorial";
import styles from "./project-rating.module.css";

export function ProjectRating({ item, ended = false }: { item: WealthItem; ended?: boolean }) {
  const rating = wealthEditorial[item.id];
  const label = ended ? "当期推荐" : "推荐";
  return <div className={styles.row}>
    {item.term && <span className={styles.term} data-term={item.term}>{wealthTerms[item.term]}</span>}
    {rating && <span className={styles.rating} role="img" aria-label={label + " " + rating.stars + " 星，满分 5 星"}
      title="Wise 按参与门槛、成本和风险给出的推荐程度，不预测收益">
      <span>{label}</span>
      {[1, 2, 3, 4, 5].map(n => <Star key={n} size={15} aria-hidden="true"
        fill={n <= rating.stars ? "currentColor" : "none"} />)}
    </span>}
  </div>;
}
