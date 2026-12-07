import Link from "next/link";
import { createFaqJsonLd, SeoFaqBlock, SeoJsonLd, type SeoFaqItem } from "@/lib/seo-jsonld";
import styles from "./overview.module.css";

const directoryRows = [
  {
    zone: "券商开户福利",
    purpose: "港美股、美资、数字券商与 A 股开户入口，以及页内当时能看到的邀请／入金福利",
    href: "/perk/broker",
    label: "打开 /perk/broker",
  },
  {
    zone: "交易所返佣",
    purpose: "币安、OKX、Bitget 等合作注册入口与手续费返佣；能否领到以卡上／官方页当时说明为准",
    href: "/perk/crypto",
    label: "打开 /perk/crypto",
    also: { href: "#exchanges", label: "本页「交易所」区" },
  },
  {
    zone: "银行卡",
    purpose: "香港卡、海外账户、见证开户等材料与申请入口",
    href: "/perk/bank",
    label: "打开 /perk/bank",
    also: { href: "#banking", label: "本页「银行卡」区" },
  },
  {
    zone: "虚拟 U 卡",
    purpose: "对照开卡资格、费率和支付绑定，再进各卡教程办理",
    href: "/card",
    label: "打开 /card",
    also: { href: "#cards", label: "本页「虚拟 U 卡」区" },
  },
  {
    zone: "打新",
    purpose: "传统券商、链上与 A 股打新入口和门槛说明",
    href: "/perk/ipo",
    label: "打开 /perk/ipo",
  },
  {
    zone: "出海工具",
    purpose: "境外手机卡、eSIM 与其他订阅／效率工具",
    href: "/perk/global-access",
    label: "打开出海资源",
    also: { href: "#tools", label: "本页「工具」区" },
  },
] as const;

export const perkOverviewFaqs: SeoFaqItem[] = [
  {
    question: "开户福利在哪看？",
    answer:
      "券商开户福利进 /perk/broker，对照各产品卡上的邀请码、可见福利和开户教程。本页是总目录，具体数字和期限以分区页产品卡当时展示为准，不保证活动一直可领。",
  },
  {
    question: "交易所返佣在哪看？",
    answer:
      "本页「交易所」区可先挑入口，完整产品卡与邀请说明在 /perk/crypto。返佣比例、是否绑定成功，以注册后账户邀请关系与官方规则为准。",
  },
  {
    question: "U 卡入口在哪？",
    answer:
      "虚拟 U 卡资料库在 /card，用来对照资格、费率和教程；本页「虚拟 U 卡」区也能跳到 Gate、Bitget Wallet、SafePal 等精选入口。",
  },
];

export function PerkSearchAnswer() {
  return (
    <>
      <SeoJsonLd data={createFaqJsonLd({ faqs: perkOverviewFaqs })} />
      <section className={styles.searchAnswer} aria-labelledby="perk-search-answer-title">
        <p className={styles.searchAnswerLabel}>搜索直接答 · 2026 年 12 月核对</p>
        <h2 id="perk-search-answer-title" className={styles.searchAnswerTitle}>
          开户福利、返佣和 U 卡入口这页怎么走？
        </h2>
        <p className={styles.searchAnswerLead}>
          这页是 Wise 福利中心的<strong>总目录</strong>：集中找券商开户福利、交易所返佣、银行卡和虚拟 U 卡入口。
          某一档活动现在还能不能领，要看对应分区页／产品卡上当时写明的条件与期限——页里没有写的数字，这里也不另编。
          选定方向后，再进下方精选或分区目录办理。
        </p>
        <div className={styles.searchAnswerTableWrap}>
          <table className={styles.searchAnswerTable}>
            <thead>
              <tr>
                <th>分区</th>
                <th>这区看什么</th>
                <th>去哪</th>
              </tr>
            </thead>
            <tbody>
              {directoryRows.map((row) => (
                <tr key={row.zone}>
                  <td>{row.zone}</td>
                  <td>{row.purpose}</td>
                  <td>
                    <Link href={row.href}>{row.label}</Link>
                    {"also" in row && row.also ? (
                      <>
                        <span className={styles.searchAnswerSep}>·</span>
                        <a href={row.also.href}>{row.also.label}</a>
                      </>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

export function PerkSearchFaq() {
  return (
    <div className={styles.searchFaqShell}>
      <SeoFaqBlock items={perkOverviewFaqs} title="福利中心常见问题" />
    </div>
  );
}
