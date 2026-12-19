import type { Metadata } from "next";
import { siteConfig } from "@/lib/config";
import { requiresLoginForContent } from "@/lib/content-access";
import { roadmaps } from "@/lib/roadmaps-data";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const roadmap = roadmaps.find(item => item.id === id);
  const path = `/roadmap/${id}`;
  if (!roadmap || requiresLoginForContent(path)) {
    return { robots: { index: false }, alternates: { canonical: null }, openGraph: null };
  }
  const { title, description } = roadmap;
  const url = siteConfig.url(path);
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
