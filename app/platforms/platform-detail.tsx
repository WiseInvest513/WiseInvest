import Image from "next/image";
import Link from "next/link";
import { WitnessEntry } from "@/components/witness-entry";
import { VipBenefitsCard } from "@/components/vip-benefits-card";
import { ArrowLeft, ArrowRight, ArrowRightLeft, BookOpen, CreditCard, Database, Landmark, Scale, ShieldCheck, Ticket, UserRound, Wallet } from "lucide-react";
import { ArticleCard } from "@/components/article-card";
import { getArticleRoute } from "@/lib/article-routes";
import { guideChapter } from "@/lib/guide-intent";
import type { ArticleListItem } from "@/lib/articles";
import { cryptoLearningHref } from "@/lib/crypto-learning";
import { getPlatformCategory, getPlatformHref, type Platform, type PlatformSection } from "@/lib/platforms";
import { PlatformTags } from "@/components/platform-tags";
import type { PlatformInvitation } from "@/lib/platform-invitation";
import type { PlatformProfile } from "@/lib/platform-profiles";
import { getProductVipApplyHref } from "@/lib/article-vip-invitation";
import { getRegistrationChannel } from "@/lib/registration-channels";
import { getPlatformReview } from "@/lib/platform-reviews";
import { getBrandWallet, getComparisonHref, getParentCollection } from "@/lib/platform-navigation";
import { PlatformStart, PlatformReferral } from "./platform-referral";
import styles from "./platform-detail.module.css";

type PlatformDetailProps = {
  platform: Platform;
  profile: PlatformProfile;
  siblings: Platform[];
  mainHref: string;
  invitation?: PlatformInvitation;
  sections: (PlatformSection & { articles: ArticleListItem[] })[];
  related: Platform[];
  seriesHref?: string;
};

const taskAppearance = {
  registration: { Icon: UserRound, tone: "blue" },
  opening: { Icon: Landmark, tone: "blue" },
  buying: { Icon: Database, tone: "green" },
  funding: { Icon: Wallet, tone: "green" },
  "funding-basics": { Icon: Wallet, tone: "green" },
  receiving: { Icon: Landmark, tone: "green" },
  referral: { Icon: Ticket, tone: "red" },
  "transfer-basics": { Icon: ArrowRightLeft, tone: "violet" },
  "account-basics": { Icon: ArrowRightLeft, tone: "violet" },
  remittance: { Icon: ArrowRightLeft, tone: "violet" },
  comparison: { Icon: Scale, tone: "violet" },
  "compare-cards": { Icon: CreditCard, tone: "violet" },
  security: { Icon: ShieldCheck, tone: "violet" },
  exchange: { Icon: BookOpen, tone: "green" },
};

const launchLabel = {
  exchanges: "看注册教程",
  cards: "看开卡教程",
  banks: "看开户教程",
  "us-brokers": "看开户教程",
  "hk-brokers": "看开户教程",
  "sg-brokers": "看开户教程",
  "cn-brokers": "看开户与费率",
  onchain: "看使用教程",
  transfers: "看账户教程",
};

const binanceLessonSummaries: Record<string, string> = {
  "biance-guide": "按注册实拍核对邮箱或手机验证、身份认证和验证器设置。",
  "binance-review": "分清币安交易所、Web3 钱包与活动入口，各自适合做什么。",
  "crypto-c2c-funding": "从本人付款、商家放币到资金账户入账，逐步确认 USDT 到了哪一步。",
  "how-to-buy-bitcoin": "对照银行卡直购和 USDT 现货买入两条路径，查实际成交数量与扣费。",
  "binance-referral-code": "找到币安注册页的邀请码入口，确认邀请链接是否自动带入。",
  "binance-referral": "先查已有邀请关系，再核对注册后是否还有可用的补绑途径。",
  "binance-fee": "从成交明细核对现货费率、扣费币种和返佣记录。",
  "crypto-transfer-basics": "用一笔转账核对网络、地址与收款记录，确认收款方真正到账。",
  "crypto-selling-and-cashout": "从平台卖出到法币提现，逐项核对订单、提现和银行实际入账。",
};

function getTaskAppearance(section: PlatformSection, category: Platform["categoryId"]) {
  if (section.id === "opening" && category === "cards") return { Icon: CreditCard, tone: "blue" };
  if (section.id === "opening" && category === "transfers") return { Icon: Wallet, tone: "blue" };
  return taskAppearance[section.id as keyof typeof taskAppearance] ?? { Icon: BookOpen, tone: "blue" };
}

function ProductLink({ item }: { item: Platform }) {
  return <li>
    <Link href={getPlatformHref(item.slug)} prefetch={false} data-list-lift="row">
      {item.slug === "antbank-hk"
        ? <span className={styles.relatedMark}><Landmark size={20} strokeWidth={1.7} aria-hidden /></span>
        : <Image src={item.icon} alt="" width={28} height={28} unoptimized />}
      <span>{item.name}</span><ArrowRight size={15} aria-hidden className={styles.arrow} />
    </Link>
  </li>;
}

export function PlatformDetail({ platform, profile, mainHref, invitation, sections, siblings, related, seriesHref }: PlatformDetailProps) {
  const isBinance = platform.slug === "binance";
  const review = getPlatformReview(platform.slug);
  const channel = platform.channelId && getRegistrationChannel(platform.channelId);
  const applyHref = channel && getProductVipApplyHref(channel.name);
  const category = getPlatformCategory(platform.categoryId);
  const benefitSource = platform.channelId ?? (platform.slug === "starryblu" && invitation?.code ? "starryblu" : undefined);
  const lessons = sections.flatMap(section => section.articles);
  const overview = lessons.find(article => article.id === platform.slug + "-review");
  const isKraken = platform.slug === "kraken";
  const { invitationFaq, featuredGuide } = platform;
  const referral = invitationFaq && lessons.find(article => article.id === invitationFaq.articleId);
  const featured = featuredGuide && lessons.find(article => article.id === featuredGuide.articleId);
  // Keep stock literacy and archived offers in the full directory.
  const tasks = platform.categoryId === "exchanges"
    ? sections.filter(section => !["stocks", "offers"].includes(section.id)).slice(0, 4)
    : sections;
  const parent = getParentCollection(platform);
  const wallet = getBrandWallet(platform);
  const launchHref = isBinance ? `${mainHref}#h-1` : mainHref;
  const noteId = isBinance ? "binance-wallet-note" : "platform-note";
  return <>
    <header className={styles.hero}>
      <div className={styles.heroCopy}>
        <div className={styles.identity}>
          <span className={styles.heroMark}>
            {platform.slug === "antbank-hk" ? <Landmark size={30} aria-hidden="true" />
              : <Image src={platform.icon} width={52} height={52} alt="" priority unoptimized />}
          </span>
          <h1>{platform.name}</h1>
          <PlatformTags platform={platform} linked />
        </div>
        <p>{profile.description}</p>
        {invitation && <p className={styles.audience}><strong>适合谁</strong>{profile.audience}</p>}
        <div className={styles.shortcuts}>
          {overview && <Link href={getArticleRoute(overview)} prefetch={false}>{isBinance ? "币安是什么？" : isKraken ? "海妖优缺点" : "产品详解"}</Link>}
          {referral && <Link href={getArticleRoute(referral)} prefetch={false}>邀请码怎么填</Link>}
          {featured && <Link href={getArticleRoute(featured)} prefetch={false}>{featuredGuide.label}</Link>}
          {platform.slug === "starryblu" && <Link href={getArticleRoute({ id: "starryblu-vs-wise" })} prefetch={false}>与 Wise 有什么区别？</Link>}
          {parent && <Link href={getComparisonHref(parent, platform)} prefetch={false}>同类产品对比</Link>}
          <a href="#platform-tutorials">按问题查教程</a>
          {benefitSource && <a href="#platform-benefits">查看福利条件</a>}
        </div>
      </div>
      <PlatformStart platform={platform} invitation={invitation} tutorialHref={launchHref} audience={profile.audience}
        tutorialLabel={platform.slug === "starryblu" || platform.slug === "bit" ? "看开户教程" : launchLabel[platform.categoryId]} />
    </header>
    {parent?.slug === "hong-kong-banks" && <WitnessEntry />}

    <nav className={styles.taskNav} aria-labelledby="reading-route">
      <h2 className={styles.heading} id="reading-route">你现在想做什么？</h2>
      <div className={styles.taskStrip}>
        {tasks.map(section => {
          const { Icon, tone } = getTaskAppearance(section, platform.categoryId);
          const title = isBinance && section.id === "registration" ? "注册与安全" : section.title;
          return <a href={`#${section.id}`} key={section.id} className={styles.task} data-tone={tone} data-list-lift="tile">
            <span className={styles.taskIcon}><Icon size={22} strokeWidth={1.8} aria-hidden="true" /></span>
            <span className={styles.taskCopy}><strong>{title}</strong><span>{section.description}</span></span>
            <ArrowRight size={16} aria-hidden="true" className={styles.arrow} />
          </a>;
        })}
      </div>
    </nav>

    <section className={styles.library} aria-labelledby="platform-tutorials">
      <div className={styles.libraryHeading}>
        {isBinance && <div id="binance-tutorials" className={styles.anchor} aria-hidden="true" />}
        <h2 className={styles.heading} id="platform-tutorials">按问题查教程</h2>
        {seriesHref && <Link href={seriesHref} className={styles.textLink} prefetch={false}>{isBinance ? "完整币安系列" : "查看完整系列"}<ArrowRight size={15} aria-hidden="true" /></Link>}
      </div>
      <div className={styles.columns}>
        <div className={styles.lessons}>
          {sections.map(section => {
            const { Icon, tone } = getTaskAppearance(section, platform.categoryId);
            return <section id={section.id} aria-labelledby={`${section.id}-title`} key={section.id} className={styles.lessonGroup} data-task={section.id} data-tone={tone}>
              <div className={styles.lessonHeading}>
                <h3 id={`${section.id}-title`}><Icon size={19} strokeWidth={1.85} aria-hidden="true" />{section.title}</h3>
                {isBinance && section.id === "buying" && <Link href={`${mainHref}#h-3`} className={styles.textLink} prefetch={false}>第一次入金<ArrowRight size={14} aria-hidden="true" /></Link>}
                {section.shared && !isBinance && !section.title.includes("配套") && <span className={styles.shared}>配套阅读</span>}
              </div>
              <p className={styles.lessonDescription}>{section.description}</p>
              <ul className={styles.lessonList}>
                {section.articles.map(article => {
                  const summary = isBinance ? binanceLessonSummaries[article.id] : undefined;
                  return <li key={article.id}>
                    <ArticleCard
                      article={summary ? { ...article, summary } : article}
                      variant="compact"
                      headingAs="h4"
                      href={article.id === platform.mainArticleId ? launchHref : getArticleRoute(article) + guideChapter(article.id, platform.slug)}
                    />
                  </li>;
                })}
              </ul>
            </section>;
          })}
        </div>

        <div className={styles.rail}>
          <aside aria-label={benefitSource ? "使用说明、邀请福利与相关产品" : "使用说明与相关产品"} className={styles.side}>
            <section className={styles.note} aria-labelledby={noteId}>
              <ShieldCheck size={19} aria-hidden="true" />
              <div>
                <h3 id={noteId}>{isBinance ? "交易所和钱包要分开看" : "使用前先核对"}</h3>
                <p>{isBinance ? "现货订单和平台余额在交易所查。链上地址与授权在 Web3 钱包查，转账前先确认你要收币的是哪一边。" : platform.note}</p>
              </div>
            </section>
            {benefitSource && <PlatformReferral source={benefitSource} />}
            {(siblings.length > 0 || wallet) && <section id="same-brand" className={styles.related} aria-labelledby="brand-title">
              <h3 className={styles.heading} id="brand-title">同品牌产品</h3>
              <ul className={styles.relatedList}>
                {siblings.map(item => <ProductLink key={item.slug} item={item} />)}
                {wallet && <li><Link href={wallet.href} prefetch={false} data-list-lift="row">
                  <span className={styles.relatedMark}><Wallet size={17} aria-hidden /></span>
                  <span>{wallet.name}</span><ArrowRight size={15} aria-hidden="true" className={styles.arrow} />
                </Link></li>}
              </ul>
            </section>}
            {!!related.length && <section className={styles.related} aria-labelledby="related-platforms">
              <h3 className={styles.heading} id="related-platforms">{isBinance ? "其他交易所" : "相关产品"}</h3>
              <ul className={styles.relatedList}>
                {related.map(item => <ProductLink key={item.slug} item={item} />)}
              </ul>
            </section>}
            <section className={styles.faq} aria-labelledby="platform-faq">
              <h3 id="platform-faq" className={styles.heading}>常见问题</h3>
              <h4>{profile.question}</h4>
              <p>{profile.answer}</p>
              {referral && <>
                <h4>{invitationFaq.question}</h4>
                <p>{invitationFaq.answer}</p>
                <p><Link className={styles.textLink} href={getArticleRoute(referral)} prefetch={false}>查看邀请码教程<ArrowRight size={14} aria-hidden /></Link></p>
              </>}
              <Link className={styles.textLink} href={`/platforms/questions#product-${platform.slug}`} prefetch={false}>查看产品问答<ArrowRight size={14} aria-hidden /></Link>
              {review && review.sources.length > 0 && <details className={styles.review}>
                <summary>资料来源</summary>
                {review.sources.map(source => <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" data-list-lift="row">{source.label} ↗</a>)}
              </details>}
            </section>
          </aside>
          <VipBenefitsCard source="platform" partner={applyHref && channel
            ? { href: applyHref + "#application", broker: channel.kind === "broker" }
            : undefined} />
        </div>
      </div>
    </section>

    <nav className={styles.footer} aria-label="专题导航">
      <Link href={parent ? getComparisonHref(parent, platform) : `/platforms#${category.id}`} className={styles.textLink}><ArrowLeft size={15} aria-hidden="true" />{parent ? parent.name + "对比" : "返回" + category.name + "目录"}</Link>
      {platform.categoryId === "exchanges" && <Link href={cryptoLearningHref} className={styles.textLink} prefetch={false}>先了解加密资产<ArrowRight size={15} aria-hidden="true" /></Link>}
    </nav>
  </>;
}
