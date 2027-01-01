import Link from "next/link";
import { virtualCardProducts } from "./data";
import styles from "./card.module.css";
import { getArticleRoute } from "@/lib/article-routes";
import { createFaqJsonLd, SeoFaqBlock, SeoJsonLd, type SeoFaqItem } from "@/lib/seo-jsonld";

const chatgptFlowHref = getArticleRoute({ id: "ucard-subscribe-chatgpt" });

const tutorialProducts = new Map(virtualCardProducts.filter(card => card.tutorialLink).map(card => [card.tutorialLink, card.id]));

const steps = [
  {
    title: "选卡（先对照资格）",
    body: "人在大陆先核自己能不能申请，再比开卡成本和消费费率。不要只看返现数字。",
    links: [
      { href: "/articles/crypto/payment-card-comparison", label: "七款 U 卡对照：资格与费用" },
      { href: "/articles/crypto/gate-card", label: "Gate Card 开卡教程" },
      { href: "/articles/crypto/bitget-wallet-card", label: "Bitget Wallet Card 教程" },
      { href: "/articles/crypto/bybit-card", label: "Bybit Card 资格与申请" },
    ],
  },
  {
    title: "KYC / 认证",
    body: "按发卡方要求提交真实居住地与证件。交易所已认证，不等于卡片一定能过。",
    links: [
      { href: "/articles/crypto/gate-card", label: "Gate：账户与开卡认证怎么分" },
      { href: "/articles/crypto/bybit-card", label: "Bybit：居住国与卡片核验" },
      { href: "/articles/crypto/mpcard", label: "MPCard 注册与 KYC" },
    ],
  },
  {
    title: "充值稳定币",
    body: "把 USDT / USDC 充到卡片能消费的余额里。钱包有币，不代表卡上已有额度。",
    links: [
      { href: "/articles/crypto/gate-card", label: "Gate 充值与费用核对" },
      { href: "/articles/crypto/bitget-wallet-card", label: "Bitget Wallet 充值路径" },
      { href: "/articles/crypto/transfer-networks", label: "转币网络、地址与到账检查" },
    ],
  },
  {
    title: "激活并绑定支付或订阅",
    body: "开卡成功后，再绑 Apple Pay / 支付宝等，或去官网订阅。订 ChatGPT 可走完整流程文。",
    links: [
      { href: chatgptFlowHref, label: "怎么用 U 卡订阅 ChatGPT" },
      { href: "/articles/ai/chatgpt-subscription", label: "ChatGPT 结账与账单地址" },
      { href: "/articles/crypto/payment-card-comparison", label: "回对照表再核费率与绑定" },
    ],
  },
] as const;

export const cardPageFaqs: SeoFaqItem[] = [
  {
    question: "U卡是什么？",
    answer:
      "U 卡就是一张虚拟支付卡：先把 USDT、USDC 这类稳定币充进去，再拿它去刷卡消费。大家平时说的「U」，指的就是 USDT 这种美元稳定币，所以 USDT卡、加密卡说的其实是一类东西。用法大概三步：先把 U 充到卡里，发卡方帮你换成卡里能花的法币余额，然后在支持的场景刷卡就行。",
  },
  {
    question: "U卡、USDT卡、加密卡是不是一回事？",
    answer:
      "基本是同一类：用加密资产／稳定币充值后再消费的虚拟卡。名字不同，办理前仍要以各卡申请页的资格、费用和支付绑定为准。",
  },
  {
    question: "大陆用户现在还能申请吗？",
    answer:
      "不一定。先打开你要办的那张卡的申请页，核居住地和材料要求。Bitget、Bybit、Gate 等资格并不相同，也不能用改地址或换 IP 去硬过。对照可看站内七款卡比较文。",
  },
  {
    question: "开卡之后怎么充值？",
    answer:
      "按教程把稳定币充到发卡方指定的卡片／支付余额，并核对网络与到账。充进交易所现货账户，不等于卡片已经能刷。",
  },
  {
    question: "怎么用来订阅 ChatGPT？",
    answer:
      "卡可用且余额够之后，在 ChatGPT 官网升级页填写卡号、有效期、安全码和账单资料。完整顺序见「怎么用 U 卡订阅 ChatGPT」；结账字段细节见官方结账教程。付款能否过，仍以 OpenAI 与发卡方当日规则为准。",
  },
];

export function CardSearchAnswer() {
  return (
    <>
      <SeoJsonLd data={createFaqJsonLd({ faqs: cardPageFaqs })} />
      <section className={styles.guide}>
        <h2 className="text-xl font-bold text-slate-950 dark:text-white">
          办卡可以按这四步
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-500 dark:text-slate-400">
          U卡、USDT卡、加密卡是同一类产品。人在大陆先核自己能不能申请，再比开卡成本和消费费率。每步链到站内教程，上面的列表继续用来对照选卡。
        </p>
        <ol className="mt-5 grid gap-x-8 gap-y-5 md:grid-cols-2">
          {steps.map((step, index) => (
            <li key={step.title} className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {index + 1}. {step.title}
              </h3>
              <p className="mt-1.5 text-xs leading-6 text-slate-500 dark:text-slate-400">{step.body}</p>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
                {step.links.map((link) => (
                  <Link
                    key={link.href + link.label}
                    data-perk-product={tutorialProducts.get(link.href)}
                    data-perk-action={tutorialProducts.has(link.href) ? "tutorial" : undefined}
                    href={link.href}
                    className="text-xs font-medium text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-blue-700 dark:text-slate-300 dark:decoration-slate-600 dark:hover:text-blue-300"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}

export function CardSearchFaq() {
  return <SeoFaqBlock items={cardPageFaqs} title="虚拟 U 卡常见问题" />;
}
