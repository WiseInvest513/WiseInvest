import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { articleCategoryIcons, articleLibraryIcons } from "@/lib/article-icons";
import { primaryArticleDomains, auxiliaryArticleDomains, getTaxonomyCounts } from "@/lib/article-taxonomy";
import { getAllArticles } from "@/lib/articles";
import { siteConfig } from "@/lib/config";
import { ArticleLibraryGlyph } from "../article-library-glyph";
import { getArticlePreviewTone } from "../article-preview-palette";
import styles from "../article-library.module.css";

export const metadata: Metadata = {
  title: "文章分类：ETF、美股、加密、跨境投资与 AI - Wise Invest",
  description: "按 ETF、美股、加密资产、跨境投资和 AI 工具五个板块查阅文章，学习机制、研究方法和操作流程；系列另按学习顺序组织。",
  alternates: { canonical: siteConfig.url("/articles/categories") },
  openGraph: { url: siteConfig.url("/articles/categories"), images: [siteConfig.defaultOgImage] },
};
export default function CategoriesPage() {
  const counts = getTaxonomyCounts(getAllArticles());
  return <div className={`${styles.library} ${styles.taxonomyLanding}`}>
    <header className={styles.taxonomyLandingHeader}>
      <div className={styles.libraryIdentity} data-sample-tone="blue">
        <ArticleLibraryGlyph src={articleLibraryIcons.all} size="page" />
        <h1 className={styles.pageTitle}>文章分类</h1>
      </div>
      <p className={styles.categoryDescription}><span className={styles.introEmoji} aria-hidden="true">📚</span><span>从 ETF、美股、加密、跨境投资与 AI 中选择主题。想按步骤学习，可以查看<Link href="/articles?view=series">系列内容</Link>。</span></p>
    </header>
    <div className={styles.articleGrid}>{primaryArticleDomains.map(domain => <Link key={domain.id} href={domain.entryPath} className={styles.taxonomyDomainCard} data-sample-tone={getArticlePreviewTone(domain.id)} data-list-lift="card">
      <div className={styles.categoryIdentity}>
        <ArticleLibraryGlyph src={articleCategoryIcons[domain.iconKey as keyof typeof articleCategoryIcons]} />
        <h2>{domain.title}</h2>
      </div>
      <p>{domain.description}</p><span>{counts[domain.id] ?? 0} 篇文章 <ArrowRight size={15} aria-hidden="true" /></span>
    </Link>)}</div>
    <nav aria-label="更多内容" className={styles.taxonomyAuxiliary}>{auxiliaryArticleDomains.map(domain => <Link key={domain.id} href={domain.entryPath} data-sample-tone={getArticlePreviewTone(domain.id)} data-list-lift="tile">
      <ArticleLibraryGlyph src={articleCategoryIcons[domain.iconKey as keyof typeof articleCategoryIcons]} />{domain.title}<ArrowRight size={14} aria-hidden="true" />
    </Link>)}</nav>
  </div>;
}
