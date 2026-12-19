import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeftRight, ArrowRight, BookOpen, ChartNoAxesCombined, Check, ChevronRight, CircleHelp,
  Landmark, MessagesSquare, Plus, ShieldCheck,
} from "lucide-react";
import { BindingForm } from "@/app/account/vip/binding-form";
import vipEntry from "@/components/vip-entry.module.css";
import { vipApplyPath } from "@/lib/article-vip-invitation";
import { getCurrentWiseUser } from "@/lib/identity/current-user";
import { getRegistrationBrand } from "@/lib/registration-brands";
import { getVipApplicationOptions } from "@/lib/vip/application-options";
import { VIP_FREE_MEMBERSHIP_NOTE } from "@/lib/vip/membership-copy";
import { PlatformList } from "./platform-list";
import styles from "./apply.module.css";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  robots: { index: false, follow: true }, alternates: { canonical: null }, openGraph: null,
  title: "免费加入 Wise VIP", description: VIP_FREE_MEMBERSHIP_NOTE,
};

type Partner = Awaited<ReturnType<typeof getVipApplicationOptions>>[number];

const requirements = {
  broker: "通过 Wise 渠道开户，完成入金并激活账户。",
  kraken: "完成 Wise 渠道邀请任务后，提交账户 UID。",
  exchange: "已绑定 Wise 邀请关系，入金 1000U 并完成 10000U 合约交易。",
  other: "提供平台或产品名称，说明使用的合作渠道，由工作人员核实申请资格。",
};
const tradingNote = "合约交易风险较高，平台费用另计。请根据自身需求决定是否参与。";

function Steps({ current }: { current: 1 | 2 | 3 }) {
  return <div className={styles.progress}>
    <ol aria-label="VIP 申请步骤">
      {["选择平台", "填写资料", "等待核验"].map((label, index) => (
        <li key={label} aria-current={current === index + 1 ? "step" : undefined} data-done={index + 1 < current}>
          <span>{index + 1 < current ? <Check size={15} aria-label="已完成" /> : index + 1}</span>{label}
        </li>
      ))}
    </ol>
    {current !== 3 && <Link href="/account/vip" aria-label="查看申请进度">查看进度<ChevronRight size={14} aria-hidden="true" /></Link>}
  </div>;
}

function LastApplication({ user, selected }: {
  user: NonNullable<Awaited<ReturnType<typeof getCurrentWiseUser>>>;
  selected?: Partner;
}) {
  const latest = user.partnerAccounts.find(account => !selected || account.partner.slug === selected.slug);
  if (!latest || latest.status === "NOT_CONNECTED") return null;
  const info = {
    PENDING: "正在核验，无需重复提交同一账户。",
    NEEDS_REVIEW: "需要补充资料，请先查看审核意见。",
    REJECTED: "未通过核验，请查看原因后再申请。",
    VERIFIED: "已通过核验，可以前往会员中心查看权益。",
  }[latest.status];
  return <p className={styles.lastApplication}>
    <span>上次提交的{latest.partner.name}账户{info}</span>
    <Link href="/account/vip">查看记录 <ArrowRight size={14} aria-hidden="true" /></Link>
  </p>;
}

function AccountRequirements({ partner }: { partner: Partner }) {
  const type = partner.type === "BROKERAGE" ? "broker" : partner.type === "OTHER" ? "other"
    : partner.slug === "kraken" ? "kraken" : "exchange";
  return <div className={styles.selected}>
    <div className={styles.selectedTitle}>
      {partner.iconSrc && <Image src={partner.iconSrc} width={36} height={36} alt="" />}
      <h2>{partner.name}</h2>
      <Link href="/vip/apply#application" prefetch={false}>更换平台</Link>
    </div>
    <div className={styles.requirement}>
      <h3><ShieldCheck size={17} aria-hidden="true" />申请条件</h3>
      <p>{requirements[type]}</p>
      {type === "exchange" && <p className={styles.note}>{tradingNote}</p>}
      {(partner.referralCode || partner.tutorialHref) && <div className={styles.references}>
        {partner.referralCode && <span>Wise 邀请码 <strong>{partner.referralCode}</strong></span>}
        {partner.tutorialHref && <Link href={partner.tutorialHref} target="_blank" rel="noopener noreferrer">
          <BookOpen size={15} aria-hidden="true" />查看{type === "broker" ? "开户" : "注册"}教程
        </Link>}
      </div>}
    </div>
  </div>;
}

function LoginPrompt({ partner }: { partner: Partner }) {
  const callback = encodeURIComponent(vipApplyPath(partner.slug));
  const accountInfo = partner.type === "BROKERAGE" ? "券商账户 ID、开户时间和渠道"
    : partner.type === "EXCHANGE" ? "交易所 UID、注册时间和渠道" : "平台名称、账户标识、注册时间和渠道";
  return <div className={styles.login}>
    <h3>填写前准备好</h3>
    <p>{accountInfo}，以及用于审核联系的个人微信号和所在城市。</p>
    <Link className={`${styles.primary} ${vipEntry.solid} ${vipEntry.motion}`} href={`/login?callbackUrl=${callback}`}>
      登录 Wise ID，继续申请 <ArrowRight size={16} aria-hidden="true" />
    </Link>
    <p className={styles.note}>登录后会保留所选平台。还没有 Wise ID？<Link href={`/register?callbackUrl=${callback}`}>免费注册</Link></p>
  </div>;
}

function Guide({ selected, options }: { selected?: Partner; options: Partner[] }) {
  const hasBroker = options.some(p => p.type === "BROKERAGE");
  const hasKraken = options.some(p => p.slug === "kraken");
  const hasExchange = options.some(p => p.type === "EXCHANGE" && p.slug !== "kraken");
  return <aside className={styles.guide} aria-label="申请帮助">
    {!selected && (hasBroker || hasKraken || hasExchange) && <section>
      <h2><ShieldCheck size={20} aria-hidden="true" />哪些账户符合条件？</h2>
      <dl>
        {hasBroker && <><dt>券商账户</dt><dd>{requirements.broker}</dd></>}
        {hasKraken && <><dt>Kraken 海妖</dt><dd>{requirements.kraken}</dd></>}
        {hasExchange && <><dt>{hasKraken ? "其他交易所" : "交易所账户"}</dt><dd>{requirements.exchange}</dd></>}
      </dl>
      {hasExchange && <p className={styles.note}>{tradingNote}</p>}
    </section>}
    {!selected && <section className={styles.channels} id="channels">
      <h2><BookOpen size={19} aria-hidden="true" />还没有合作账户？</h2>
      <p>先了解合作渠道和费用，再决定是否开户。</p>
      <Link href="/perk/broker" data-sample-tone="blue" data-list-lift="row"><Landmark size={17} />券商开户指南<ChevronRight size={15} /></Link>
      <Link href="/perk/crypto" data-sample-tone="green" data-list-lift="row"><ArrowLeftRight size={17} />交易所注册指南<ChevronRight size={15} /></Link>
    </section>}
    <section>
      <h2><CircleHelp size={19} aria-hidden="true" />申请常见问题</h2>
      <details><summary data-list-lift="row">已有账户，如何核对邀请关系？<Plus size={15} /></summary>
        <p>在平台核对开户渠道或邀请记录。交易所用户可查看<Link href="/guide/exchange-referral">邀请码绑定说明</Link>，确认是否支持补绑。</p>
      </details>
      <details><summary data-list-lift="row">提交后怎么看进度、加入群聊？<Plus size={15} /></summary>
        <p>打开<Link href="/account/vip">我的 VIP 中心</Link>查看审核状态。如需补充资料，可在记录旁重新提交。通过后即可查看权益和进群方式。</p>
      </details>
      {selected && <details><summary data-list-lift="row">核验时要提供账户密码吗？<Plus size={15} /></summary>
        <p>核验只需账户标识和相关资料。请勿提供密码、验证码、私钥或助记词。</p>
      </details>}
    </section>
  </aside>;
}

export default async function VipApplyPage({ searchParams }: { searchParams: Promise<{ partner?: string | string[] }> }) {
  const [params, user, options] = await Promise.all([searchParams, getCurrentWiseUser(), getVipApplicationOptions()]);
  const requested = typeof params.partner === "string" ? params.partner : "";
  const platforms = options.map(p => ({
    ...p, iconSrc: p.iconSrc ?? getRegistrationBrand(undefined, p.name)?.iconSrc,
  }));
  const selected = platforms.find(p => p.slug === requested);
  const history = user && <LastApplication user={user} selected={selected} />;
  const intro = selected && <><Steps current={2} />{history}<AccountRequirements partner={selected} /></>;
  return <div className={styles.page}>
    <div className={styles.wrap}>
      <header className={styles.hero}>
        <Image src="/images/websites/wise-vip-silver.webp" alt="" fill priority sizes="(max-width: 700px) 160px, 480px" className={styles.heroArt} />
        <h1>免费加入 <span>Wise VIP</span></h1>
        <p>{VIP_FREE_MEMBERSHIP_NOTE}</p>
        <div className={styles.benefits}>
          <span><MessagesSquare size={16} />专属群聊</span>
          <span><BookOpen size={16} />市场投研</span>
          <span><ChartNoAxesCombined size={16} />研究工具</span>
          <Link href="/vip">了解权益 <ArrowRight size={14} /></Link>
        </div>
      </header>
      <div className={styles.application} id="application">
        <section className={styles.panel} aria-label="申请 Wise VIP">
          {!selected ? <>
            <Steps current={1} />
            {history}
            {!platforms.length ? <p role="status" className={styles.notice}>暂时没有开放核验的平台，请稍后再试或联系 Wise。</p> : <>
              {requested && <p role="status" className={styles.notice}>这个平台暂未开放申请，请重新选择。</p>}
              <PlatformList platforms={platforms.map(({ slug, name, type, iconSrc }) => ({
                slug, name, type, iconSrc, href: `${vipApplyPath(slug)}#application`,
              }))} />
            </>}
          </> : user ?
            <BindingForm key={selected.slug} partners={[selected]} signedIn initialPartnerSlug={selected.slug}
              initialWechatId={user.wechatId} initialWechatCity={user.wechatCity}
              application={{ intro, submitted: <Steps current={3} /> }} />
            : <>{intro}<LoginPrompt partner={selected} /></>}
        </section>
        <Guide selected={selected} options={platforms} />
      </div>
    </div>
  </div>;
}
