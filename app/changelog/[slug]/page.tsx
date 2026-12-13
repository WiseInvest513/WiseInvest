import { notFound } from "next/navigation";
import { changelogEntries, getChangelogPath } from "@/lib/changelog";
import { changelogMetadata } from "../changelog-metadata";
import { ChangelogReader } from "../changelog-reader";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return changelogEntries.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const entry = changelogEntries.find(item => item.slug === slug);
  if (!entry) notFound();
  return changelogMetadata(`${entry.title} · 更新历史`, entry.summary, getChangelogPath(entry.slug));
}

export default async function ChangelogEntryPage({ params }: Props) {
  const { slug } = await params;
  if (!changelogEntries.some(entry => entry.slug === slug)) notFound();
  return <ChangelogReader key={slug} initialSlug={slug} />;
}
