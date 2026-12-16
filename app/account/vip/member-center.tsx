import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, ArrowUpRight, BookOpen, Calculator, CalendarDays, CandlestickChart, ChartPie,
  ChevronRight, Crown, MessagesSquare, Mic2, NotebookText, ShieldCheck, UserRound, Wrench,
} from "lucide-react";
import { CommunityDialogButton } from "@/components/community-dialog-button";
import { CopyTextButton } from "@/components/copy-text-button";
import { vipApplyPath } from "@/lib/article-vip-invitation";
import { calendarEvents, getBeijingTodayKey, sortCalendarEvents } from "@/lib/calendar-events";
import type { requireWiseUser } from "@/lib/identity/current-user";
import { getMarketDayPath, MARKET_CALENDAR_VIP_URL } from "@/lib/market-calendar";
import { getEventStory, imagePath, marketStories, noteTime, stages } from "@/lib/market-notes";
import { getEntitlementDisplay, getPartnerAccountStatusLabel, getPublicTierLabel, maskIdentifier } from "@/lib/vip/display";
import { partnerTypeLabels } from "@/lib/vip/status";
import styles from "./member-center.module.css";

type Member = Awaited<ReturnType<typeof requireWiseUser>>;
type MemberProps = {
  tier: "VIP" | "VIP_PLUS";
  accounts: Member["partnerAccounts"];
  entitlements: Member["entitlements"];
  partners: { slug: string; name: string; qualificationRules: { metricType: string; threshold: string | null } | null }[];
  contact: ReactNode;
  preview?: boolean;
};

const tools = [
  { href: "/tools/portfolio-tracker", label: "持仓跟踪", Icon: ChartPie },
  { href: "/tools/average-down", label: "补仓计算", Icon: Calculator },
  { href: "/tools/contract-calculator", label: "合约计算", Icon: Wrench },
  { href: "/practice/dca-investment", label: "定投记录", Icon: CandlestickChart },
  { href: "/book/nasdaq", label: "纳指策略", Icon: BookOpen },
];

const expirationTime = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hour12: false,
});

function WeeklyAgenda() {
  const today = getBeijingTodayKey();
  const events = sortCalendarEvents(calendarEvents.filter(event => event.date >= today && event.impact === "high")).slice(0, 3);
  return (
    <section className={`${styles.panel} ${styles.weekly}`} aria-labelledby="weekly-title">
      <div className={styles.feature}>
        <div>
          <h2 id="weekly-title">VIP 周度观点</h2>
          <p>每周六晚更新下周的宏观与财报观察。</p>
          <a className={styles.primary} href={MARKET_CALENDAR_VIP_URL} target="_blank" rel="noopener noreferrer">
            阅读周度观点<ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
        <Image unoptimized src="/images/articles/category-icons/strategy-ivory.webp" width={88} height={88} alt="" />
      </div>
      <div className={styles.agenda}>
        <div className={styles.heading}>
          <h3>重点日程 <span>北京时间</span></h3>
          <Link href="/market-calendar#calendar-agenda">市场日历<ArrowRight /></Link>
        </div>
        {events.map(event => (
          <Link className={styles.event} key={event.id} href={getEventStory(event)?.href ?? getMarketDayPath(event.date)}>
            <time dateTime={event.date}>{event.date === today ? "今天" : event.date.slice(5).replace("-", "/")}<small>{event.time}</small></time>
            <span>{event.title}</span>
          </Link>
        ))}
        {!events.length && <p className={styles.empty}>暂无新日程，可在日历中回看往期事件。</p>}
      </div>
    </section>
  );
}

function MarketReading() {
  const now = Date.now();
  const stories = marketStories.filter(story => Date.parse(story.latest.recordedAt) <= now).slice(0, 3);
  if (!stories.length) return null;
  return (
    <section className={styles.panel} aria-labelledby="notes-title">
      <div className={styles.heading}>
        <h2 id="notes-title"><NotebookText />最新市场手记</h2>
        <Link href="/daily">全部手记<ArrowRight /></Link>
      </div>
      {stories.map(({ href, slug, lead, latest }) => (
        <Link className={styles.story} key={slug} href={href}>
          <Image unoptimized src={imagePath(slug, lead, "cover")} width={128} height={72} alt="" />
          <div>
            <span>{stages[lead.stage]} <time dateTime={latest.recordedAt}>{noteTime(latest)}</time></span>
            <h3>{lead.title}</h3>
          </div>
        </Link>
      ))}
    </section>
  );
}

function Group({ svip, preview }: { svip: boolean; preview: boolean }) {
  return (
    <section className={`${styles.panel} ${styles.group}`} aria-labelledby="group-title">
      <div>
        <div className={styles.heading}>
          <h2 id="group-title"><MessagesSquare />VIP 交流群</h2>
        </div>
        <p className={styles.description}>要买就买十年</p>
      </div>
      <div>
        <ul className={styles.rhythm}>
          <li><CalendarDays /><span>每周日</span>群内同步下周观察清单</li>
          <li><Mic2 /><span>每月 1–2 场</span>线上直播对谈</li>
        </ul>
        <p className={styles.note}>对谈主题与时间见群公告。</p>
        {svip && <p className={styles.description}>SVIP 可联系 Wise 讨论工具定制与资源对接需求。</p>}
      </div>
      {preview ? <p className={styles.note}>正式会员可在这里复制进群联系人的微信号。</p> : (
        <div className={styles.contact}>
          <div><small>添加微信申请进群</small><strong>WiseInvest520</strong></div>
          <CopyTextButton value="WiseInvest520" className="rounded-lg px-3 py-2 text-xs">复制微信号</CopyTextButton>
        </div>
      )}
    </section>
  );
}

function Membership({ accounts, tier, entitlements, partners, contact, preview }: MemberProps) {
  const svip = tier === "VIP_PLUS";
  const eligible = partners.some(partner => accounts.some(account => account.status === "VERIFIED" && account.partner.slug === partner.slug));
  const now = new Date();
  const active = entitlements.filter(e => e.startsAt <= now && (!e.expiresAt || e.expiresAt > now) && (svip || e.key !== "vip_plus"));
  return (
    <section className={styles.panel} id="member-benefits" aria-labelledby="management-title">
      <div className={styles.heading}>
        <h2 id="management-title"><ShieldCheck />合作账户</h2>
        <Link href={preview ? "/dev/preview/account/vip#application" : vipApplyPath()}>提交账户核验<ArrowRight /></Link>
      </div>
      {accounts.map(account => {
        const action = account.status === "REJECTED" || account.status === "NEEDS_REVIEW";
        return (
          <div key={account.id} className={styles.binding}>
            <strong>{account.partner.name} <small>{partnerTypeLabels[account.partner.type]}</small></strong>
            <details>
              <summary>{maskIdentifier(account.externalIdentifier)} <span>查看标识</span></summary>
              <p>{account.externalIdentifier}</p>
            </details>
            <div>
              <span data-status={account.status}>{getPartnerAccountStatusLabel(account.status)}</span>
              {action && <Link href={vipApplyPath(account.partner.slug)}>重新提交</Link>}
            </div>
            {account.reviewNote && <p>审核备注 · {account.reviewNote}</p>}
          </div>
        );
      })}
      {!accounts.length && <p className={styles.empty}>{preview ? "本地演示不读取真实账户。" : "暂无合作账户记录。"}</p>}
      <details className={styles.disclosure}>
        <summary><Crown />{svip ? "我的 SVIP 权益" : "我的权益与 SVIP 升级"}<ChevronRight /></summary>
        <div>
          {active.map(item => (
            <p key={item.id}>{getEntitlementDisplay(item.key).title}{item.expiresAt && ` · 有效至 ${expirationTime.format(item.expiresAt)}（北京时间）`}</p>
          ))}
          <p>新增符合当前等级的权益会同步到你的 Wise ID，无需重复提交已通过的账户。</p>
          {!svip && (
            <>
              <p>{eligible && "已有支持 SVIP 核验的合作账户。"}交易量尚未自动同步，当前资格由人工核验。也可单独申请付费升级。</p>
              {partners.map(({ name, slug, qualificationRules: rules }) => (
                <p key={slug}>{name} · {rules?.threshold ? `${rules.metricType}门槛 ${rules.threshold}` : "联系 Wise 核对门槛"}，统计周期及交易范围请向渠道确认。</p>
              ))}
            </>
          )}
          <Link href="/vip#svip">查看 SVIP 服务说明 <ArrowUpRight size={14} /></Link>
          {!preview && <CommunityDialogButton className="text-sm">免费群二维码</CommunityDialogButton>}
        </div>
      </details>
      <details className={styles.disclosure}>
        <summary><UserRound />会员联系信息<ChevronRight /></summary>
        {contact}
      </details>
    </section>
  );
}

export function VipMemberCenter(props: MemberProps) {
  const { tier, accounts, preview = false } = props;
  const verified = accounts.filter(a => a.status === "VERIFIED").length;
  const attention = accounts.some(a => a.status === "REJECTED" || a.status === "NEEDS_REVIEW");
  return (
    <div className={styles.center}>
      <header className={styles.title}>
        <h1>会员中心 <span><Crown size={15} />{getPublicTierLabel(tier)}</span></h1>
        <Link href="#member-benefits" prefetch={false}><ShieldCheck size={16} />{attention ? "核验待处理" : verified ? `已核验 ${verified} 个账户` : "管理会员资料"}<ChevronRight size={15} /></Link>
      </header>
      <div className={styles.columns}>
        <MarketReading />
        <WeeklyAgenda />
      </div>
      <Group svip={tier === "VIP_PLUS"} preview={preview} />
      <nav className={styles.tools} aria-label="常用工具与阅读">
        {tools.map(({ href, label, Icon }) => <Link key={href} href={href}><Icon size={18} />{label}</Link>)}
        <Link href="/account/vip/content">VIP 内容中心<ArrowRight size={15} /></Link>
      </nav>
      <Membership {...props} />
    </div>
  );
}
