"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CircleCheck, Clock3, ReceiptText, Wallet } from "lucide-react";
import s from "./topic.module.css";

const states = [
  {
    label: "付款前", tone: "violet", icon: Wallet, status: "核对收款人",
    title: "对方发来另一个收款账户，怎么办？",
    text: "假设你准备买 100 USDT，对方在聊天里临时要求换个账户。先暂停付款，回到原订单核对收款信息，并在平台内联系官方客服。",
    action: "查看欧易付款核对步骤", anchor: "h-0",
  },
  {
    label: "已付款，没收到币", tone: "orange", icon: Clock3, status: "等待放币",
    title: "银行已经扣款，为什么还没收到 100 USDT？",
    text: "回到原订单，核对付款状态、收款信息和付款凭证。若已按要求标记付款，超过规定时间仍未放币，保留订单号和转账凭证，在订单内发起申诉。请勿再次转账。",
    action: "查看欧易未放币申诉步骤", anchor: "h-6",
  },
  {
    label: "订单已完成", tone: "green", icon: CircleCheck, status: "核对入账",
    title: "100 USDT 已到账，为什么现货余额是零？",
    text: "先在资产流水查收币账户和实际入账数量，再对照现货账户的可用余额。两处记录可能属于不同账户，已有挂单也可能占用余额。",
    action: "对照欧易收币记录和现货余额", anchor: "h-5",
  },
] as const;

export function OrderExample({ guide }: { guide: string }) {
  const [selected, select] = useState(1);
  const item = states[selected];
  return <>
    <div className={s.options} role="group" aria-label="切换订单状态">
      {states.map(({label, icon: Icon, tone}, i) =>
        <button key={label} type="button" aria-pressed={i === selected} data-sample-tone={tone}
          onClick={() => select(i)}><Icon size={17} aria-hidden />{label}</button>)}
    </div>
    <div className={s.example} data-sample-tone={item.tone} aria-live="polite">
      <div className={s.caption}><ReceiptText size={16} aria-hidden />欧易订单示例 · {item.status}</div>
      <h3>{item.title}</h3>
      <p>{item.text}</p>
      <Link prefetch={false} className={s.action} href={guide + "#" + item.anchor}>{item.action}<ArrowRight size={16} aria-hidden /></Link>
    </div>
    <a className={s.cite} href="https://www.okx.com/zh-hans/help/okx-c2c-trading-rules" target="_blank" rel="noopener noreferrer">查阅欧易 C2C 交易规则<ArrowUpRight size={14} aria-hidden /></a>
  </>;
}

// Historical illustration from BLS Table 1 (Oct 2026 release), series 49104 and 49116.
const months = [
  { month: "9 月", values: [0.8, 0.5], note: "9 月，剔除食品和能源后的涨幅更高，两项相差 0.3 个百分点。" },
  { month: "10 月", values: [0.3, 0.5], note: "和 9 月相比，第一项从 0.8% 降到 0.3%，第二项仍为 0.5%。看到“核心 PPI 放缓”时，先看看报道引用了哪一行。" },
];
export function PriceExample({ storyHref }: { storyHref?: string }) {
  const [selected, select] = useState(1);
  const item = months[selected];
  return <>
    <div className={s.months} role="group" aria-label="选择历史月份">
      {months.map(({month}, i) =>
        <button type="button" key={month} aria-pressed={i === selected} onClick={() => select(i)}>2026 年 {month}</button>)}
    </div>
    <div aria-live="polite" className={s.chart}>
      <div className={s.caption}>历史示例 · 2026 年 {item.month} · 美国最终需求 · 季调环比</div>
      {["剔除食品和能源", "再剔除贸易服务"].map((label, i) =>
        <div key={label} className={s.barRow} data-sample-tone={i === 0 ? "violet" : "teal"}>
          <span>{label}</span><div className={s.track} aria-hidden><div style={{width: item.values[i] * 100 + "%"}} /></div>
          <strong>+{item.values[i]}%</strong>
        </div>)}
      <p>{item.note}</p>
      {storyHref && <Link className={s.action} prefetch={false} href={storyHref}>
        阅读 PPI 市场手记<ArrowRight size={16} aria-hidden />
      </Link>}
    </div>
    <a className={s.cite} href="https://www.bls.gov/news.release/ppi.t01.htm" target="_blank" rel="noopener noreferrer">BLS 表 1 · 49104 与 49116<ArrowUpRight size={14} aria-hidden /></a>
  </>;
}
