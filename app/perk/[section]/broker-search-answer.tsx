import Link from "next/link";
import type { Perks2Product, Perks2Section } from "../data";
import { createFaqJsonLd, SeoFaqBlock, SeoJsonLd, type SeoFaqItem } from "@/lib/seo-jsonld";

const SKIP_PRODUCT_IDS = new Set([
  "bit-comparison",
  "binance-onchain-stocks",
  "okx-onchain-stocks",
  "bitget-onchain-stocks",
]);

const TABLE_PRODUCT_IDS = [
  "bit-account-guide",
  "bbae",
  "futu",
  "chief-securities",
  "tengda-securities",
  "longbridge",
  "diyi-securities",
  "china-galaxy",
  "stablestock",
  "usmart",
] as const;

function formatCondition(product: Perks2Product): string {
  const policy = product.benefitPolicy;
  if (policy?.items?.length) {
    const first = policy.items[0];
    const heading = [first.value, first.label].filter(Boolean).join(" ");
    const body = first.condition?.trim();
    if (heading && body) return `${heading}：${body}`;
    if (body) return body;
    if (heading) return heading;
  }
  if (policy?.period) return policy.period;
  return product.description;
}

function formatBenefit(product: Perks2Product): string {
  const highlight = product.highlightValue?.trim();
  const summary = product.benefit?.trim();
  if (highlight && summary && !summary.includes(highlight)) {
    return `${highlight} · ${summary}`;
  }
  return summary || highlight || "见下方产品卡";
}

function collectBrokerProducts(section: Perks2Section): Perks2Product[] {
  const byId = new Map<string, Perks2Product>();
  for (const subcategory of section.subcategories) {
    for (const product of subcategory.products ?? []) {
      if (SKIP_PRODUCT_IDS.has(product.id)) continue;
      if (!byId.has(product.id)) byId.set(product.id, product);
    }
  }
  const ordered: Perks2Product[] = [];
  for (const id of TABLE_PRODUCT_IDS) {
    const product = byId.get(id);
    if (product) ordered.push(product);
  }
  return ordered;
}

export const brokerPerkFaqs: SeoFaqItem[] = [
  {
    question: "证券开户福利怎么领取？",
    answer:
      "先在本页选定券商，打开对应产品卡，按卡上的邀请码或专属注册入口开户；再按卡内写明的净入金、留存天数或交易任务完成条件。多数福利要开户并达标后才能领，不是点开链接就到账。",
  },
  {
    question: "谁能开这些港美股或 A 股账户？",
    answer:
      "资格以各券商申请页和教程为准：有的接受内地身份证远程开港股账户，有的要护照或境外地址材料，A 股则按国内券商规则办理。本页只汇总入口和可见福利，不替代券商审核。",
  },
  {
    question: "活动和邀请入口在哪看？",
    answer:
      "就在本页下方各券商产品卡：可见福利、邀请码、注册／开户按钮和「去学习」教程都在卡上。需要核对期限与条件时，展开卡内「查看福利条件与期限」，或以教程／官方活动页为准。资料按 2026 年 12 月页内展示整理。",
  },
];

export function BrokerSearchAnswer({ section }: { section: Perks2Section }) {
  const products = collectBrokerProducts(section);
  const benefitTypes = Array.from(
    new Set(
      products
        .map((product) => product.benefitLabel?.trim() || product.benefitPolicy?.title?.trim())
        .filter((value): value is string => Boolean(value))
    )
  ).slice(0, 6);
  const representatives = products
    .slice(0, 6)
    .map((product) => product.title)
    .join("、");

  return (
    <>
      <SeoJsonLd data={createFaqJsonLd({ faqs: brokerPerkFaqs })} />
      <section className="mb-5 overflow-hidden rounded-[24px] border border-amber-200/80 bg-white/95 p-5 shadow-[0_18px_54px_rgba(15,23,42,0.07)] ring-1 ring-amber-100/80 dark:border-amber-900/50 dark:bg-slate-900/95 dark:ring-amber-950/40 md:p-6">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">
          搜索直接答 · 2026 年 12 月核对
        </p>
        <h2 className="mt-2 text-xl font-black text-slate-950 dark:text-white md:text-2xl">
          证券开户福利这页看什么？
        </h2>
        <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
          这页用来对照港美股及相关券商的<strong>开户福利</strong>和<strong>邀请入口</strong>。2026 年 12
          月页内能看到的主要福利类型包括：{benefitTypes.join("、") || "入金奖励、免佣、赠股与渠道邀请权益"}。
          代表券商有 {representatives || "BIT、BBAE、复星、致富、腾达、长桥"} 等。数字和条件都来自下方产品卡当时展示，不另编优惠额。
          选定后，再到对应卡片办理开户或进入教程。
        </p>

        <div className="mt-5 overflow-x-auto rounded-2xl border border-slate-200/90 dark:border-slate-800">
          <table className="min-w-[720px] w-full border-separate border-spacing-0 text-left text-sm">
            <thead>
              <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-[0.12em] text-slate-400 dark:bg-slate-950">
                <th className="border-b border-slate-200 px-3 py-3 dark:border-slate-800">券商</th>
                <th className="border-b border-slate-200 px-3 py-3 dark:border-slate-800">当前可见福利</th>
                <th className="border-b border-slate-200 px-3 py-3 dark:border-slate-800">主要条件</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="align-top">
                  <td className="border-b border-slate-100 px-3 py-3 font-black text-slate-950 dark:border-slate-800 dark:text-white">
                    <a href={`#product-${product.id}`} className="underline-offset-2 hover:underline">
                      {product.title}
                    </a>
                    {product.tutorialLink ? (
                      <div className="mt-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                        <Link href={product.tutorialLink} className="hover:underline">
                          开户教程
                        </Link>
                      </div>
                    ) : null}
                  </td>
                  <td className="border-b border-slate-100 px-3 py-3 text-xs font-semibold leading-5 text-slate-700 dark:border-slate-800 dark:text-slate-300">
                    {formatBenefit(product)}
                  </td>
                  <td className="border-b border-slate-100 px-3 py-3 text-xs font-semibold leading-5 text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    {formatCondition(product)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-500 dark:text-slate-400">
          表内链接指向下方产品卡或站内教程。活动会变档，办理前再对一次卡上「查看福利条件与期限」。
        </p>
      </section>
    </>
  );
}

export function BrokerSearchFaq() {
  return <SeoFaqBlock items={brokerPerkFaqs} title="证券开户福利常见问题" />;
}
