import Link from "next/link";
import { getBrandSiblings, getBrandWallet, getParentCollection } from "@/lib/platform-navigation";
import { getPlatformHref, type Platform } from "@/lib/platforms";
import { getPlatformTags } from "@/lib/platform-tags";
import styles from "./platform-tags.module.css";

const labels = { brand: "品牌", type: "产品类型", field: "所属领域", attribute: "产品特征" } as const;

function destination(platform: Platform, tag: ReturnType<typeof getPlatformTags>[number]) {
  if (tag.kind === "brand") return getBrandSiblings(platform).length || getBrandWallet(platform) ? "#same-brand" : undefined;
  const parent = getParentCollection(platform);
  // Link to a curated comparison only where the product and label both match.
  if (tag.name === "跨境支付") return getPlatformHref("cross-border-payments");
  if (parent && (
    (tag.kind === "type" && ["exchanges", "cards"].includes(platform.categoryId)) ||
    (tag.kind === "attribute" && ["banks", "us-brokers", "hk-brokers"].includes(platform.categoryId)) ||
    tag.name === "链上投资"
  )) return getPlatformHref(parent.slug);
  return { pathname: "/platforms", query: { q: tag.name } };
}

export function PlatformTags({ platform, linked = false }: { platform: Platform; linked?: boolean }) {
  return <span className={styles.tags} role="group" aria-label="产品标签">
    {getPlatformTags(platform).map(tag => {
      const href = linked && destination(platform, tag);
      const label = <><span className="sr-only">{labels[tag.kind]} </span>{tag.name}</>;
      return href
        ? <Link key={tag.kind} href={href} prefetch={false} data-sample-tone={tag.tone}>{label}</Link>
        : <span key={tag.kind} data-sample-tone={tag.tone}>{label}</span>;
    })}
  </span>;
}
