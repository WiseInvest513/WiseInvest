import Link from "next/link";
import { genUid } from "@/lib/article-uid";
import { createFaqJsonLd, SeoFaqBlock, SeoJsonLd, type SeoFaqItem } from "@/lib/seo-jsonld";

const chatgptFlowHref = `/articles/vcard/${genUid("ucard-subscribe-chatgpt")}`;

const steps = [
  {
    title: "选卡（先对照资格）",
    body: "人在大陆先核自己能不能申请，再比开卡成本和消费费率。不要只看返现数字。",
    links: [
      { href: "/articles/vcard/ACGrkqnQ", label: "七款 U 卡对照：资格与费用" },
      { href: "/articles/vcard/GUhygjYV", label: "Gate Card 开卡教程" },
      { href: "/articles/vcard/WK8p1cCV", label: "Bitget Wallet Card 教程" },
      { href: "/articles/vcard/wYKRLDvK", label: "Bybit Card 资格与申请" },
    ],
  },
  {
    title: "KYC / 认证",
    body: "按发卡方要求提交真实居住地与证件。交易所已认证，不等于卡片一定能过。",
    links: [
      { href: "/articles/vcard/GUhygjYV", label: "Gate：账户与开卡认证怎么分" },
      { href: "/articles/vcard/wYKRLDvK", label: "Bybit：居住国与卡片核验" },
      { href: "/articles/vcard/ou6gFWrn", label: "MPCard 注册与 KYC" },
    ],
  },
  {
    title: "充值稳定币",
    body: "把 USDT / USDC 充到卡片能消费的余额里。钱包有币，不代表卡上已有额度。",
    links: [
      { href: "/articles/vcard/GUhygjYV", label: "Gate 充值与费用核对" },
      { href: "/articles/vcard/WK8p1cCV", label: "Bitget Wallet 充值路径" },
      { href: "/articles/crypto/oWHIVCLt", label: "转币网络、地址与到账检查" },
    ],
  },
  {
    title: "激活并绑定支付或订阅",
    body: "开卡成功后，再绑 Apple Pay / 支付宝等，或去官网订阅。订 ChatGPT 可走完整流程文。",
    links: [
      { href: chatgptFlowHref, label: "怎么用 U 卡订阅 ChatGPT" },
      { href: "/articles/ai/AvKolCFm", label: "ChatGPT 结账与账单地址" },
      { href: "/articles/vcard/ACGrkqnQ", label: "回对照表再核费率与绑定" },
    ],
  },
] as const;

export const cardPageFaqs: SeoFaqItem[] = [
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
      <section className="overflow-hidden rounded-[28px] border border-amber-200/70 bg-white/90 p-5 shadow-[0_18px_52px_rgba(15,23,42,0.07)] backdrop-blur-xl dark:border-amber-900/50 dark:bg-slate-900/90">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-700 dark:text-amber-300">
          怎么办 · 四步走完
        </p>
        <h2 className="mt-2 text-xl font-black text-slate-950 dark:text-white md:text-2xl">
          想办 U 卡，按这四步来
        </h2>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600 dark:text-slate-300">
          U卡、USDT卡、加密卡说的是同一类产品。人在大陆要先核自己能不能申请，再比开卡成本和消费费率。
          下面四步链到站内教程；本页卡片列表仍可用来对照选卡和进入各卡详情。
        </p>
        <ol className="mt-5 grid gap-3 md:grid-cols-2">
          {steps.map((step, index) => (
            <li
              key={step.title}
              className="rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-950/60"
            >
              <div className="text-[11px] font-black uppercase tracking-[0.14em] text-amber-600 dark:text-amber-400">
                步骤 {index + 1}
              </div>
              <h3 className="mt-1 text-sm font-black text-slate-950 dark:text-white">{step.title}</h3>
              <p className="mt-2 text-xs font-semibold leading-5 text-slate-600 dark:text-slate-400">{step.body}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {step.links.map((link) => (
                  <Link
                    key={link.href + link.label}
                    href={link.href}
                    className="inline-flex rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-black text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-900/20 dark:text-amber-300 dark:hover:bg-amber-900/35"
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
