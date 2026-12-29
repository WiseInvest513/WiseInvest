"use client";
import { useState } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { getTicksHref } from "@/lib/home-journeys";
import styles from "./article-investment-path.module.css";

const paths = [
  { account: "支付宝、银行或基金平台", title: "人民币小额定投", chapter: "三、支付宝场外定投",
    check: "买的是境内基金份额。每次扣款前，核对份额代码、最低申购额和当日限额。", tool: "查纳指基金限额", href: "/today/qdii-limits?index=nasdaq" },
  { account: "A 股账户", title: "场内 ETF 和 LOF", chapter: "四、已有 A 股账户",
    check: "用限价乘以委托份数，另外预留交易费用。比较场内价格与净值时，先看两者日期。", tool: "查纳指 ETF 溢价", href: "/etf?q=纳指100&sort=premium&direction=desc" },
  { account: "港资券商账户", title: "通过港资券商买 QQQ", chapter: "五、港资券商",
    check: "先确认账户有美股交易权限，再把换汇、汇款和交易费用统一折算到预算币种。" },
  { account: "美资券商账户", title: "美股 ETF", chapter: "六、美资券商",
    check: "比较可用美元和每股报价。预算不足一股时，核对券商是否支持该 ETF 的碎股交易。" },
  { account: "链上钱包或交易所", title: "链上代币的权利", chapter: "七、链上",
    check: "核对持有人权利、发行方和赎回条件。除了买入成本，还要查看卖出和提取资金的费用。" },
  { account: "BIT 等数字证券账户", title: "数字证券账户", chapter: "八、BIT",
    check: "先看开户协议中的账户主体和托管安排，再按实际入金路径核算转换与转出费用。" },
];

export function ArticleInvestmentPath({ toc }: { toc: readonly { text: string; id: string; level: number }[] }) {
  const [index, setIndex] = useState(0);
  const [budget, setBudget] = useState("");
  const [fee, setFee] = useState("");
  const path = paths[index];
  const anchor = toc.find(h => h.level === 2 && h.text.startsWith(path.chapter));
  const ratio = Number(fee) / Number(budget) * 100;
  const valid = Number(budget) > 0 && Number(fee) >= 0 && Number.isFinite(ratio);
  return <section data-investment-path="" data-result-ready={budget && fee && valid ? "" : undefined} data-reading-chrome className={styles.path} aria-label="按账户和预算查购买路径">
    <label className={styles.account}>已有账户
      <select value={index} onChange={e => setIndex(Number(e.target.value))}>
        {paths.map((p,i) => <option value={i} key={p.account}>{p.account}</option>)}
      </select>
    </label>
    <div aria-live="polite">
      <p>{path.check}</p>
      <div className={styles.links}>
        {anchor && <a href={"#" + anchor.id}>{path.title}<ArrowDown aria-hidden size={14}/></a>}
        {path.href && <a href={getTicksHref(path.href)} target="_blank" rel="noopener noreferrer">{path.tool}<ArrowUpRight aria-hidden size={14}/></a>}
      </div>
    </div>
    <div className={styles.cost}>
      <label>单次预算<input type="number" min="0" step="any" inputMode="decimal" placeholder="投入金额" value={budget} onChange={e => setBudget(e.target.value)} /></label>
      <label>单次固定费用<input type="number" min="0" step="any" inputMode="decimal" placeholder="同一币种" value={fee} onChange={e => setFee(e.target.value)} /></label>
      <output>{!budget || !fee ? "填入同一币种的金额，算一算固定费用占比。"
        : !valid ? "预算应大于零，费用不能为负数。"
        : ratio > 100 ? "固定费用已超过预算。" : "固定费用占预算 " + (ratio > 0 && ratio < 0.01 ? "不足 0.01" : ratio.toFixed(2)) + "%"}</output>
    </div>
  </section>;
}
