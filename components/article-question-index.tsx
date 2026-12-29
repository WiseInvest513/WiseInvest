import { ArrowRight, BookOpen } from "lucide-react";
import styles from "./article-question-index.module.css";

// Chapter IDs belong to the published book, independent of the article's TOC.
const chapters = [
  ["03", "标普加纳指，是分散还是重复押注？"],
  ["06", "「长期持有」到底是多久？"],
  ["07", "历史回撤全档案：跌多深、跌多久、多久回来？"],
  ["10", "每月工资定投，和把一笔现金分 12 个月投入，是一回事吗？"],
  ["14", "场外定投：A、C、I 份额应该怎样比较？"],
  ["19", "只买标普、只买纳指，还是两个都买？"],
] as const;

export function ArticleQuestionIndex() {
  return <nav data-reading-chrome className={styles.index} aria-label="蓝皮书章节直达">
    <strong><BookOpen size={17} aria-hidden />按问题读蓝皮书</strong>
    <ol>
      {chapters.map(([chapter, label]) => <li key={chapter}>
        <a data-book-chapter={chapter} href={"/book/nasdaq#chapter-" + chapter}>
          <span>第 {chapter} 章</span>{label}<ArrowRight size={15} aria-hidden />
        </a>
      </li>)}
    </ol>
  </nav>;
}
