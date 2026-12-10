import { BadgeCheck, ChartNoAxesColumnIncreasing, MousePointer2, UserRoundPlus } from "lucide-react";
import type { AccountInvitationReport } from "./account-invitations-view";
import styles from "./invitation-activity.module.css";

const metrics = [
  { key: "clicks", label: "链接点击", unit: "次", Icon: MousePointer2, tone: "blue" },
  { key: "registrations", label: "好友注册", unit: "人", Icon: UserRoundPlus, tone: "green" },
  { key: "vips", label: "首次通过 VIP 审核", unit: "人", Icon: BadgeCheck, tone: "orange" },
] as const;
const compact = new Intl.NumberFormat("zh-CN", { notation: "compact", maximumFractionDigits: 1 });

function dateRange(start: string, end: string) {
  return start.replaceAll("-", "/") + "–" + end.slice(5).replace("-", "/");
}

function comparison(now: number, previous: number, unit: string) {
  if (now === previous) return "持平";
  if (!previous) return `新增 ${now.toLocaleString("zh-CN")} ${unit}`;
  return `${now > previous ? "+" : "−"}${Math.abs(now - previous).toLocaleString("zh-CN")} ${unit}`;
}

function PeriodRing({ current, previous, unit }: { current: number; previous: number; unit: string }) {
  const max = Math.max(1, current, previous);
  const magnitude = 10 ** Math.floor(Math.log10(max));
  const scale = ([1, 2, 5, 10].find(tick => tick * magnitude >= max) ?? 10) * magnitude;
  return <div className={styles.ring} aria-hidden="true">
    <svg viewBox="0 0 104 104" fill="none">
      {[{ radius: 45, value: current }, { radius: 33, value: previous }].map(({ radius, value }) => (
        <g key={radius} transform="rotate(-90 52 52)">
          <circle cx="52" cy="52" r={radius} stroke="var(--sample-soft)" strokeWidth="7" />
          {value > 0 && <circle cx="52" cy="52" r={radius} pathLength="100" stroke="currentColor"
            opacity={radius === 45 ? 1 : .58} strokeWidth="7" strokeDasharray={`${value / scale * 100} 100`}
            strokeLinecap="round" />}
        </g>
      ))}
    </svg>
    <span><strong>{current >= 10000 ? compact.format(current) : current.toLocaleString("zh-CN")}</strong>
      <small>满环 {compact.format(scale)}{unit}</small></span>
  </div>;
}

export function InvitationActivity({ report }: { report: AccountInvitationReport }) {
  const { current, previous } = report.monthly;
  return <section className={styles.panel} aria-label="月度邀请数据">
    <header className={styles.heading}>
      <h2><ChartNoAxesColumnIncreasing size={18} aria-hidden />邀请数据</h2>
      <small>北京时间</small>
    </header>
    <div className={styles.periods}>
      <span>本月 <b>{dateRange(current.startDay, current.endDay)}</b></span>
      <span>上月同期 <b>{dateRange(previous.startDay, previous.endDay)}</b></span>
    </div>
    <div className={styles.metrics}>
      {metrics.map(({ key, label, unit, Icon, tone }) => <figure className={styles.metric} data-tone={tone} key={key}>
        <figcaption><Icon size={15} aria-hidden />{label}</figcaption>
        <PeriodRing current={current[key]} previous={previous[key]} unit={unit} />
        <dl>
          <div><dt>本月</dt><dd>{current[key].toLocaleString("zh-CN")} {unit}</dd></div>
          <div><dt>上月同期</dt><dd>{previous[key].toLocaleString("zh-CN")} {unit}</dd></div>
          <div><dt>变化</dt><dd className={styles.delta}>{comparison(current[key], previous[key], unit)}</dd></div>
          <div><dt>累计</dt><dd>{report[key].toLocaleString("zh-CN")} {unit}</dd></div>
        </dl>
      </figure>)}
    </div>
    <p className={styles.legend}>外环为本月，内环为上月同期。每组两环使用相同刻度。</p>
    <details className={styles.method}><summary>查看统计口径</summary>
      <p>链接点击按有效点击时间统计，好友注册按注册时间统计，VIP 按首次审核通过时间统计。同一位好友的注册和审核可以落在不同月份。</p>
      <p>本月统计到当前时刻，上月取同日同时刻。遇到上月没有的日期，取上月末日结束时。</p>
    </details>
  </section>;
}
