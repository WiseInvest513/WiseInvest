import CapitalFlowMap from "@/components/CapitalFlowMap";
import { getAllArticles } from "@/lib/articles";
import styles from "./roadmap.module.css";

// Resolve the initial route from its query string before rendering the map.
export const dynamic = "force-dynamic";

export default function RoadmapPage() {
  const articles = getAllArticles().map(({ id, categoryId }) => ({ id, categoryId }));
  return (
    <div className={styles.overview}>
      <h1 className="sr-only">路线中心</h1>
      <CapitalFlowMap articles={articles} />
    </div>
  );
}
