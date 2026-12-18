import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";
import { authors, directoryHref, documentHref, resolveLocation, type Query } from "@/lib/anthology/catalog";
import { searchAnthology } from "@/lib/anthology/search";
import { getReaderDocument } from "@/lib/anthology/reader-document";
import { Library } from "./library";

type Props = { searchParams: Promise<Query> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { entry, filters, invalid, year } = resolveLocation(await searchParams);
  const person = authors.find(author => author.id === filters.person);
  const subject = invalid ? "资料未找到" : entry
    ? year ? year + " 年巴菲特致股东的信" : entry.title
    : person ? person.name + "文集" : "大师智慧库｜股东信、演讲与访谈";
  const description = entry && !invalid
    ? "阅读" + entry.author + "的" + entry.kind + "《" + subject + "》，查找同一作者的相关资料与延伸阅读。"
    : person ? person.name + "文集，按年份、篇名或正文关键词查找" + person.topic + "相关资料。"
    : "按作者、年份或正文关键词检索巴菲特、查理·芒格、段永平和李录的股东信、演讲、访谈和问答。";
  const url = siteConfig.url(invalid ? "/anthology" : entry
    ? documentHref(entry, year) : directoryHref({ person: person?.id }));
  const title = subject + " - " + siteConfig.name;
  const filtered = !entry && (filters.q || filters.saved || filters.kind || filters.category || filters.page);
  return {
    title, description, alternates: { canonical: url },
    robots: { index: !invalid && !filtered, follow: true },
    openGraph: { title, description, url, type: entry && !invalid ? "article" : "website" },
    twitter: { card: "summary", title, description },
  };
}

export default async function AnthologyPage({ searchParams }: Props) {
  const location = resolveLocation(await searchParams);
  const { filters, invalid, entry, year } = location;
  const [matches, document] = await Promise.all([
    !invalid && filters.q ? searchAnthology(filters.q).catch(() => null) : undefined,
    !invalid && entry ? getReaderDocument(entry.id, year) : undefined,
  ]);
  return <Library location={location} matches={matches} initialContent={document?.content} />;
}
