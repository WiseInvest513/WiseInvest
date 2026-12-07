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
      <section className="mt-8 border-t border-slate-200 pt-7 dark:border-slate-800">
        <h2 className="text-xl font-bold text-slate-950 dark:text-white">
          当前可见福利对照
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500 dark:text-slate-400">
          这页对照港美股及相关券商的开户福利和邀请入口。2026 年 12 月页内能看到的主要类型包括
          {benefitTypes.join("、") || "入金奖励、免佣、赠股与渠道邀请权益"}
          ；代表券商有 {representatives || "BIT、BBAE、复星、致富、腾达、长桥"} 等。
          数字和条件都来自上方产品卡当时展示，不另编优惠额。要办理，回到对应卡片或教程。
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="min-w-[720px] w-full border-collapse text-left text-sm">
            <thead>
              <tr className="text-xs font-semibold text-slate-400">
                <th className="border-b border-slate-200 py-2.5 pr-4 font-semibold dark:border-slate-800">券商</th>
                <th className="border-b border-slate-200 py-2.5 pr-4 font-semibold dark:border-slate-800">当前可见福利</th>
                <th className="border-b border-slate-200 py-2.5 font-semibold dark:border-slate-800">主要条件</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="align-top">
                  <td className="border-b border-slate-100 py-3 pr-4 text-sm font-semibold text-slate-900 dark:border-slate-800 dark:text-slate-100">
                    <a href={`#product-${product.id}`} className="underline-offset-2 hover:underline">
                      {product.title}
                    </a>
                    {product.tutorialLink ? (
                      <div className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <Link href={product.tutorialLink} className="hover:underline">
                          开户教程
                        </Link>
                      </div>
                    ) : null}
                  </td>
                  <td className="border-b border-slate-100 py-3 pr-4 text-xs leading-6 text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    {formatBenefit(product)}
                  </td>
                  <td className="border-b border-slate-100 py-3 text-xs leading-6 text-slate-500 dark:border-slate-800 dark:text-slate-400">
                    {formatCondition(product)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-5 text-slate-400">
          表内链接指向上方产品卡或站内教程。活动会变档，办理前再对一次卡上「查看福利条件与期限」。
        </p>
      </section>
    </>
  );
}

export function BrokerSearchFaq() {
  return <SeoFaqBlock items={brokerPerkFaqs} title="证券开户福利常见问题" />;
}
