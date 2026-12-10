import { accountFollowTopics, buildAccountFollowUpdates } from "@/lib/account-follow-updates";
import { getAllArticles } from "@/lib/articles";
import { AccountFollowUpdatesPanel } from "./account-follow-updates-panel";

export function AccountFollowUpdates({ preview = false }: { preview?: boolean }) {
  const previewData = preview ? {
    followedTopicIds: ["etf", "us-stocks"],
    updates: getPreviewUpdates(),
  } : undefined;

  return <AccountFollowUpdatesPanel topics={accountFollowTopics} previewData={previewData} />;
}

function getPreviewUpdates() {
  const articles = getAllArticles();
  const now = new Date();
  return accountFollowTopics.flatMap(topic => buildAccountFollowUpdates(articles, [topic.id], now))
    .sort((first, second) => second.date.localeCompare(first.date));
}
