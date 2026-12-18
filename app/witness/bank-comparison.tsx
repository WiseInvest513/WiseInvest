import { ArrowUpRight, ChevronRight, Info } from "lucide-react";
import { banks } from "./banks";
import styles from "./witness.module.css";

export function BankMark({ code }: { code: string }) {
  return <span aria-hidden className={styles.mark} data-bank={code} />;
}

function Source({ href, children }: { href: string; children: string }) {
  return <a className={styles.external} href={href} target="_blank" rel="noopener noreferrer">
    {children}<ArrowUpRight size={14} aria-hidden />
  </a>;
}

const views = [
  ["services", "银行服务"],
  ["checks", "预约前核对"],
  ["history", "渠道记录"],
] as const;

export function BankComparison() {
  return (
    <section id="banks" aria-labelledby="banks-title" className={styles.compare}>
      <header className={styles.sectionHead}>
        <h2 id="banks-title"><span aria-hidden>01</span>银行方案对比</h2>
        <div className={styles.picker} role="radiogroup" aria-label="对比内容">
          {views.map(([value, label]) => <label key={value}>
            <input type="radio" name="comparison" value={value} defaultChecked={value === "services"} />
            <span>{label}</span>
          </label>)}
        </div>
      </header>
      <p className={styles.historyNote}><Info size={16} aria-hidden />以下为渠道历史记录，金额为人民币。当前资格和费用请向银行核实。</p>
      <div className={styles.bankGrid}>
        {banks.map(bank => (
          <article className={styles.bank} key={bank.code}>
            <div className={styles.identity}>
              <BankMark code={bank.code} />
              <div><h3>{bank.name}</h3><p>{bank.account}</p></div>
            </div>
            <div className={styles.copy}>
              <p className={styles.services}>{bank.published}</p>
              <p className={styles.checks}>{bank.check}</p>
              <p className={styles.history}>资产安排 <strong>{bank.assets}</strong><br />{bank.fee}</p>
            </div>
            <div className={styles.bankActions}>
              <a href={"/witness?bank=" + bank.code + "#locator"} aria-label={"查询" + bank.name + "的城市和网点"}>
                查网点 · {Object.keys(bank.locations).length} 城<ChevronRight size={15} aria-hidden />
              </a>
              <Source href={bank.source}>官网</Source>
            </div>
          </article>
        ))}
      </div>
      <footer className={styles.compareFoot}>
        <span>银行公开说明核对日期 <time dateTime="2026-12-18">2026 年 12 月 18 日</time></span>
        <Source href="https://www.dbs.com.cn/treasures-sc/international-financial-service.page">星展证件及签证要求</Source>
      </footer>
    </section>
  );
}
