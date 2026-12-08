import { Suspense } from "react";
import CapitalFlowMap from "@/components/CapitalFlowMap";
import { getAllArticles } from "@/lib/articles";
import styles from "./roadmap.module.css";

export default function RoadmapPage() {
  const articles = getAllArticles().map(({ id, categoryId }) => ({ id, categoryId }));
  return (
    <div className={styles.overview}>
      <h1 className="sr-only">路线中心</h1>
      <Suspense fallback={<div className="min-h-[calc(100vh-64px)]" />}>
        <CapitalFlowMap articles={articles} />
      </Suspense>
    </div>
  );
}
