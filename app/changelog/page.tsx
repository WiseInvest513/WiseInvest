import { CHANGELOG_PATH } from "@/lib/changelog";
import { changelogMetadata } from "./changelog-metadata";
import { ChangelogReader } from "./changelog-reader";

export const metadata = changelogMetadata(
  "更新历史",
  "回看 Wise Invest 自 2026 年 1 月上线以来的主站改版、文章中心、投资工具和个人中心更新，了解每次改动和现在可以使用的功能。",
  CHANGELOG_PATH,
);

export default function ChangelogPage() {
  return <ChangelogReader />;
}
