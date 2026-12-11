import fs from "fs";
import path from "path";
import type { Article, ArticleGuideProfile } from "./articles-data";

import { getArticleTaxonomyFields } from "./article-taxonomy";

const CONTENT_ROOT = path.join(process.cwd(), "content", "articles");

/** Reading-guide copy belongs to one article, never to a category template. */
export function parseArticleGuideProfile(meta: Record<string, string>): ArticleGuideProfile | undefined {
  const list = (value = "") => value.split("|").map(item => item.trim()).filter(Boolean);
  const audience = list(meta.guideAudience);
  const outcomes = list(meta.guideOutcomes);
  const prepare = meta.guidePrepare?.trim();
  const status = meta.guideStatus?.trim();
  // Hide incomplete guides instead of silently substituting generic filler.
  if (!audience.length || !outcomes.length || !prepare || !status) return undefined;
  return { audience, outcomes, prepare, status };
}

/** Parse frontmatter from a markdown file */
export function parseFrontmatter(raw: string): { meta: Record<string, string>; content: string } {
  if (!raw.startsWith("---")) return { meta: {}, content: raw };
  const end = raw.indexOf("\n---", 3);
  if (end === -1) return { meta: {}, content: raw };

  const block = raw.slice(4, end);
  const content = raw.slice(end + 4).trimStart();

  const meta: Record<string, string> = {};
  for (const line of block.split("\n")) {
    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const val = line.slice(colon + 1).trim().replace(/^["']|["']$/g, "");
    if (key) meta[key] = val;
  }

  return { meta, content };
}

/** Resolve relative article images to static CDN assets.
 * Do not inspect public/ with fs here: Next.js traces dynamic filesystem paths
 * into every consuming server function, bundling the entire image library.
 */
function resolveImagePaths(content: string, basePath: string): string {
  return content.replace(
    /!\[([^\]]*)\]\(\.\//g,
    `![$1](/content/articles/${basePath}/`
  );
}

/** Walk a directory recursively, return all .md files */
function walkMd(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkMd(full));
    else if (entry.isFile() && entry.name.endsWith(".md") || entry.name.endsWith(".mdx")) results.push(full);
  }
  return results;
}

export interface FsArticle extends Article {
  basePath: string;
}

export function loadFsArticles(): FsArticle[] {
  const files = walkMd(CONTENT_ROOT);
  const results: FsArticle[] = [];

  for (const file of files) {
    try {
      const raw = fs.readFileSync(file, "utf-8");
      const { meta, content } = parseFrontmatter(raw);
      if (!meta.id || !meta.title) continue;

      // basePath = relative path from content/articles, e.g. "broker/fuxing"
      const rel = path.relative(CONTENT_ROOT, path.dirname(file));
      const basePath = rel.split(path.sep).join("/");
      const tocDepth = meta.tocDepth === "2" ? 2 : meta.tocDepth === "3" ? 3 : meta.tocDepth === "4" ? 4 : undefined;

      results.push({
        id: meta.id,
        ...getArticleTaxonomyFields(meta.id),
        slug: meta.slug,
        seoTitle: meta.seoTitle,
        title: meta.title,
        categoryId: meta.categoryId ?? "",
        subcategoryId: meta.subcategoryId,
        date: meta.date ?? "",
        updated: meta.updated,
        readTime: parseInt(meta.readTime ?? "5", 10),
        summary: meta.summary ?? "",
        content: resolveImagePaths(content, basePath),
        imageLayout: meta.imageLayout,
        tocDepth,
        guideProfile: parseArticleGuideProfile(meta),
        basePath,
      });
    } catch {
      // skip unreadable files
    }
  }

  // Deduplicate by id — first file wins (prevents two files sharing the same id from mixing up content)
  const seen = new Set<string>();
  const deduped = results.filter(a => { if (seen.has(a.id)) return false; seen.add(a.id); return true; });

  return deduped.sort((a, b) => (b.date > a.date ? 1 : -1));
}
