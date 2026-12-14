import type { Metadata } from "next";
import Image from "next/image";
import styles from "./apply.module.css";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BookOpen, ChartNoAxesCombined, MessagesSquare, Plus } from "lucide-react";
import vipEntry from "@/components/vip-entry.module.css";
import { BindingForm } from "@/app/account/vip/binding-form";
import { getCurrentWiseUser } from "@/lib/identity/current-user";
import { getVipApplicationOptions } from "@/lib/vip/application-options";
import { VIP_FREE_MEMBERSHIP_NOTE, VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "免费加入 Wise VIP", description: VIP_FREE_MEMBERSHIP_NOTE };

const benefits = [
  { icon: MessagesSquare, tone: "blue", title: "社群交流", text: "在会员群讨论财报和市场事件，交流各自的判断与疑问。" },
  { icon: BookOpen, tone: "red", title: "市场投研", text: "阅读公司研究与市场手记，跟进同一主题的后续复盘。" },
  { icon: ChartNoAxesCombined, tone: "green", title: "研究工具", text: "用观察清单和点位工具记录标的，跟踪价格与关注条件。" },
];

export default async function VipApplyPage({ searchParams }: { searchParams: Promise<{ partner?: string | string[] }> }) {
  const [params, user, options] = await Promise.all([searchParams, getCurrentWiseUser(), getVipApplicationOptions()]);
  const requested = typeof params.partner === "string" ? params.partner : "";
  const selected = options.find(p => p.slug === requested);
  return <div className={styles.page}>
    <div className={styles.wrap}>
      <header className={styles.hero}>
        <Image src="/images/websites/wise-vip-silver.webp" alt="" fill priority sizes="(max-width: 700px) 100vw, 680px" className={styles.heroArt} />
        <div className={styles.heroCopy}>
          <h1>免费加入 <span>Wise VIP</span></h1>
          <p>{VIP_FREE_MEMBERSHIP_NOTE}</p>
          <div className={styles.actions}>
            <a href="#application" className={`${styles.primary} ${vipEntry.solid} ${vipEntry.motion}`} aria-label={selected ? `${VIP_JOIN_LABEL}，使用${selected.name}账户` : undefined}>{VIP_JOIN_LABEL}<ArrowRight size={16} aria-hidden="true" /></a>
            <Link href="/vip" className={styles.secondary}>了解全部权益 <ArrowUpRight size={15} /></Link>
          </div>
        </div>
      </header>
      <section aria-label="会员权益" className={styles.benefits}>
        {benefits.map(({ icon: Icon, tone, title, text }) => <div key={title} data-sample-tone={tone}>
          <h2><Icon size={20} strokeWidth={1.5} aria-hidden="true" />{title}</h2>
          <p>{text}</p>
        </div>)}
      </section>
      <div className={styles.application} id="application">
        <div className={styles.guide}>
          <h2>哪些账户可以申请？</h2>
          <p>选用你已通过 Wise 合作渠道注册的账户。开户、入金及交易要求和相关费用以合作平台的规则为准，满足对应条件后可提交资料进行人工核验。</p>
          <dl>
            <dt>券商账户</dt><dd>通过合作渠道开户，完成入金并激活账户。提交券商账户 ID 和开户时间。</dd>
            <dt>交易所账户</dt><dd>海妖账户完成<Link href="/articles/crypto/kraken-register">渠道邀请任务</Link>后即可提交 UID。其他交易所需绑定 Wise 邀请关系，入金 1000U 并完成 10000U 合约交易。</dd>
          </dl>
          <details><summary>提交后在哪里看进度？<Plus size={14} /></summary>
            <p>登录<Link href="/account/vip">我的 VIP 中心</Link>查看审核状态。如需补充资料，可在记录旁重新提交。通过后即可查看会员权益与进群方式。</p>
          </details>
          <details><summary>如何核对已有账户的邀请关系？<Plus size={14} /></summary>
            <p>先在对应平台核对邀请记录。交易所账户可以查看<Link href="/guide/exchange-referral">邀请码绑定说明</Link>，了解是否支持补绑。</p>
          </details>
        </div>
        <section className={styles.form} aria-labelledby="apply-title">
          <div className={styles.formHeading}>
            <h2 id="apply-title">提交会员申请</h2>
            <Link href="/account/vip">查看进度 <ArrowUpRight size={13} /></Link>
          </div>
          {requested && !selected && <p role="status" className={styles.unavailable}>这个平台暂未开放申请。你可以选择下方其他已开户的平台。</p>}
          <BindingForm key={requested} partners={options} signedIn={Boolean(user)} initialPartnerSlug={selected?.slug}
            initialWechatId={user?.wechatId} initialWechatCity={user?.wechatCity} />
        </section>
      </div>
    </div>
  </div>;
}
