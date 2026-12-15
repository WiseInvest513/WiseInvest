"use client";

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { List } from "lucide-react";
import { parseFilters, queryString } from "@/lib/daily-directory";

export function ReturnToStories({ slug, page }: { slug: string; page: number }) {
  const params = useSearchParams();
  const query = queryString(parseFilters(Object.fromEntries(params ?? [])));
  const location = query || (page > 1 ? "?page=" + page : "");
  return <Link href={"/daily" + location + "#story-" + slug}>
    <List size={16} aria-hidden />{query ? "返回筛选结果" : "全部手记"}
  </Link>;
}
