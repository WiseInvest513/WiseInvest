import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  Crown,
  CheckCircle2,
  CircleHelp,
  ExternalLink,
  Globe2,
  Landmark,
  MessageCircle,
  Network,
  ShieldCheck,
  Sparkles,
  Star,
  Ticket,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { ResourceIcon } from "@/components/ui/resource-icon";
import { siteConfig } from "@/lib/config";
import { getArticleRoute } from "@/lib/article-routes";
import { VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import {
  getPerks2Section,
  perkSections,
  type Perks2Product,
  type Perks2Section,
  type Perks2Subcategory,
} from "../data";
import { CopyCodeButton } from "./copy-code-button";
import { CexComparisonDialog } from "./cex-comparison-dialog";
import { FeeDetailsDialog } from "./fee-details-dialog";
import { CexRewardDialog, RegisterRewardButton } from "./register-reward-button";
import { WechatContactButton } from "./wechat-contact-button";
import { WechatQrImage } from "@/components/wechat-qr-image";
import { ProtectedContentLink } from "@/components/content-access-gate";
import { isWiseInvestHref } from "@/lib/content-access";
import { VipDiscoveryCard } from "@/components/vip-discovery-card";
import vipEntry from "@/components/vip-entry.module.css";
import styles from "./section-intro.module.css";
import { BrokerSearchAnswer, BrokerSearchFaq } from "./broker-search-answer";

export const dynamicParams = false;
export const dynamic = "force-dynamic";

function ProductVipLink({ product }: { product: Perks2Product }) {
  if (!product.vipApplyHref) return null;
  return <Link href={product.vipApplyHref} prefetch={false} aria-label={`${VIP_JOIN_LABEL}，使用${product.title}账户申请`}
    className={`${styles.vipLink} ${vipEntry.cta} ${vipEntry.motion}`}>
    <span className={vipEntry.crown} aria-hidden="true"><Crown size={14} /></span>{VIP_JOIN_LABEL}
  </Link>;
}

const sectionIcons: Record<string, LucideIcon> = {
  bank: Landmark,
  crypto: Network,
  broker: Building2,
  ipo: TrendingUp,
  "global-access": Globe2,
  "other-resources": Sparkles,
};

const formatCount = (value: number) =>
  value >= 1000 ? `${(value / 1000).toFixed(1)}k` : String(value);

const learningLinkClass = `${styles.secondaryAction} flex-1`;

const isExternalUrl = (url: string) => (url.startsWith("http://") || url.startsWith("https://")) && !isWiseInvestHref(url);

const sectionTrustDefaults: Record<string, Pick<Perks2Product, "lastVerified" | "availability" | "bestFor" | "riskNote">> = {
  crypto: {
    lastVerified: "2026-08-25",
    availability: "待确认",
    bestFor: "交易所注册、C2C 入金、现货买币和返佣绑定",
    riskNote: "活动权益、KYC 和入金通道变化较快，操作前以交易所页面为准。",
  },
  broker: {
    lastVerified: "2026-08-25",
    availability: "已确认",
    bestFor: "港美股开户、美元入金、长期持仓和仓位管理",
    riskNote: "开户资格、佣金和入金路径会变化，提交资料前以券商页面为准。",
  },
  bank: {
    lastVerified: "2026-08-25",
    availability: "待确认",
    bestFor: "跨境收付款、多币种账户、券商入金和资金中转",
    riskNote: "银行开户门槛和审核材料可能调整，办理前需要重新确认。",
  },
  ipo: {
    lastVerified: "2026-08-25",
    availability: "待确认",
    bestFor: "港股打新、美股 IPO 认购和新股信息跟踪",
    riskNote: "新股认购不保证盈利，额度、费用和中签规则以平台说明为准。",
  },
};

function getProductTrustMeta(product: Perks2Product, sectionSlug?: string) {
  const defaults = sectionTrustDefaults[sectionSlug ?? ""] ?? {
    lastVerified: "2026-08-25",
    availability: "待确认" as const,
    bestFor: "按页面教程完成注册、开户、订阅或工具配置",
    riskNote: "费用、活动和可用性会变化，实际操作前以官方页面为准。",
  };

  return {
    lastVerified: product.lastVerified ?? defaults.lastVerified,
    availability: product.availability ?? defaults.availability,
    bestFor: product.bestFor ?? defaults.bestFor,
    riskNote: product.riskNote ?? defaults.riskNote,
  };
}

const witnessHighlights = [
  {
    title: "不用亲赴香港",
    value: "内地网点",
    description: "本人到所在城市的外资银行网点，即可启动香港、新加坡等境外账户申请。",
  },
  {
    title: "核心门槛清晰",
    value: "50万+",
    description: "多数方案需要在国内账户存入 50 万并保持至少 3 个完整自然月，星展通常门槛更高。",
  },
  {
    title: "流程更省时间",
    value: "1趟",
    description: "线下只需本人去网点办理一次，后续通过客户经理、律师视频和国际快递完成。",
  },
];

const witnessBanks = [
  { name: "汇丰", description: "信用卡权益强，适合大额消费和积分需求，但早期转账额度相对低。" },
  { name: "渣打", description: "转账额度和全球转账体验更好，适合资金周转和快进快出。" },
  { name: "东亚", description: "可申请免见证费用，利率较高，但材料要求会更细。" },
  { name: "恒生", description: "家庭账户优势明显，一笔达标资金可覆盖多位直系亲属。" },
  { name: "星展", description: "新加坡账户安全性和私密性更强，更适合高净值需求。" },
];

const witnessSteps = [
  "联系 Wise，对接合适渠道和当地客户经理。",
  "本人前往内地网点，携带身份证和实名手机号完成国内账户流程。",
  "客户经理协助对接律师，后续通过视频见证完成境外账户申请。",
  "等待国际快递收卡并激活，无需本人再跑香港或海外。",
];

const eastWestApplicationChecks = [
  "确认拟申请的账户类型和对应的银行官方入口",
  "按银行清单核对证件、住址证明和资金资料",
  "核对开户后可能涉及的账户维护和转账费用",
];

const eastWestAudience = [
  "正在了解美国银行账户及申请条件的人",
  "准备开户，想先核对证件和账单要求的人",
  "想弄清账户维护与日常收付款成本的人",
];

export function generateStaticParams() {
  return perkSections.map((section) => ({ section: section.slug }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ section: string }> }
): Promise<Metadata> {
  const { section: slug } = await params;
  const section = getPerks2Section(slug);
  if (!section) return {};
  const sectionKeywords: Record<string, string[]> = {
    bank: ["境外银行开户", "香港银行开户", "新加坡银行开户", "Wise 注册", "见证开户"],
    crypto: ["交易所返佣", "币安邀请码", "OKX 邀请码", "Bybit 邀请码", "Bitget 邀请码", "CEX 注册"],
    broker: ["美股券商开户", "BBAE 证券开户", "盈透证券开户", "嘉信证券开户", "港美股开户", "券商入金"],
    ipo: ["港股打新", "美股 IPO", "IPO 申购", "打新教程"],
    "global-access": ["海外手机号", "出海账号", "eSIM", "国际网络", "海外应用注册"],
    "other-resources": ["AI 订阅", "海外工具", "API 中转", "虚拟 U 卡"],
  };

  const pageTitle = section.pageTitle ?? `${section.title}福利`;

  return {
    title: `${pageTitle} - Wise Invest`,
    description: section.summary,
    keywords: ["Wise Invest", section.title, section.eyebrow, ...(sectionKeywords[section.slug] ?? [])],
    alternates: {
      canonical: siteConfig.url(`/perk/${section.slug}`),
    },
    openGraph: {
      title: `${pageTitle} - Wise Invest`,
      description: section.summary,
      url: siteConfig.url(`/perk/${section.slug}`),
      siteName: siteConfig.name,
      type: "website",
    },
    twitter: {
      card: "summary",
      title: `${pageTitle} - Wise Invest`,
      description: section.summary,
    },
  };
}

function ProductCard({
  product,
  sectionSlug,
  wide = false,
}: {
  product: Perks2Product;
  sectionSlug?: string;
  wide?: boolean;
}) {
  const stars = Array.from({ length: 5 });
  const score = product.recommendation === undefined
    ? null
    : Math.max(0, Math.min(5, product.recommendation));
  const tutorialIsExternal = product.tutorialLink ? isExternalUrl(product.tutorialLink) : false;
  const isLongCode = (product.code?.length ?? 0) > 10;
  const trustMeta = getProductTrustMeta(product, sectionSlug);
  const codePanel = product.feeDetails ? (
    <FeeDetailsDialog details={product.feeDetails} productTitle={product.title} variant="panel" />
  ) : (
    <div
      className={`${styles.codePanel} ${
        wide ? "p-2.5" : "p-3"
      }`}
    >
      <div className={`${styles.codeLabel} mb-2`}>
        <Ticket size={15} aria-hidden="true" />
        邀请码
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <div
          className={`${styles.codeValue} flex min-h-9 min-w-0 flex-1 items-center px-2.5 py-1 font-mono font-bold ${
            isLongCode ? "text-xs tracking-[0.03em]" : "text-xs tracking-[0.03em] sm:text-sm sm:tracking-[0.08em]"
          }`}
        >
          <span className="break-all">{product.code ?? "无需填写"}</span>
        </div>
        {product.code && <CopyCodeButton code={product.code} compact={!wide} />}
      </div>
    </div>
  );
  const benefitPanel = (
    <div
      className={`${styles.benefitPanel} ${
        wide ? "p-2.5" : "p-3"
      }`}
    >
      <div className={`flex flex-col justify-between ${wide ? "min-h-[76px]" : "min-h-[92px]"}`}>
        <div>
          <div className={styles.benefitLabel}>
            {product.benefitLabel ?? "福利权益"}
          </div>
          <div
            className={`${styles.benefitValue} mt-1 inline-flex max-w-full items-center font-extrabold leading-none ${
              wide ? "text-[24px]" : "text-[28px]"
            }`}
          >
            <span>{product.highlightValue}</span>
          </div>
        </div>
        <div className={`${styles.benefitCopy} mt-2 text-[13px] font-bold leading-5`}>
          {product.benefit}
        </div>
        {product.benefitPolicy ? <details className="mt-2 text-xs leading-5 text-slate-600 dark:text-slate-300">
          <summary className={`${styles.benefitSummary} cursor-pointer py-1 font-semibold`}>查看福利条件与期限</summary>
          {product.benefitPolicy.period ? <p className="mt-2">{product.benefitPolicy.period}</p> : null}
          <ul className="mt-2 space-y-2">{product.benefitPolicy.items.map(item => <li key={item.label}>{(item.value || item.label) && <><strong>{item.value} {item.label}</strong> · </>}{item.condition}</li>)}</ul>
          {product.benefitPolicy.sourceHref ? <a className="mt-2 inline-block underline underline-offset-2" href={product.benefitPolicy.sourceHref} target="_blank" rel="noopener noreferrer">查看活动来源 ↗</a> : null}
        </details> : null}
      </div>
    </div>
  );
  const renderActions = (stacked = wide) => (
    <div
      className={`flex flex-col gap-2 border-t border-slate-100 pt-3 dark:border-slate-800 ${
        stacked ? `${styles.wideActions} sm:flex-row lg:flex-col lg:border-l lg:border-t-0 lg:pl-3 lg:pt-0` : "sm:flex-row"
      } ${stacked ? "" : "mt-auto"}`}
    >
      {product.tutorialLink && tutorialIsExternal && (
        <a
          href={product.tutorialLink}
          target="_blank"
          rel="noopener noreferrer"
          className={learningLinkClass}
        >
          <BookOpen className="h-4 w-4" />
          去学习
        </a>
      )}
      {product.tutorialLink && !tutorialIsExternal && (
        <ProtectedContentLink
          href={product.tutorialLink}
          className={learningLinkClass}
        >
          <BookOpen className="h-4 w-4" />
          去学习
        </ProtectedContentLink>
      )}
      {product.contactWeChat ? (
        <WechatContactButton
          platform={product.title}
          contactNotice={product.feeDetails ? "添加好友之前请认真看费率，加好友只做对接，不回答问题。" : undefined}
          className={`${styles.primaryAction} flex-1`}
        >
          {product.registerLabel ?? "联系博主"}
          <MessageCircle className="h-4 w-4" />
        </WechatContactButton>
      ) : (
        <RegisterRewardButton
          href={product.registerLink}
          label={product.registerLabel ?? "去注册"}
        />
      )}
      <ProductVipLink product={product} />
    </div>
  );

  return (
    <article
      id={`product-${product.id}`}
      className={`${styles.productCard} group relative flex h-full scroll-mt-28 flex-col p-4 md:p-5 ${
        wide ? "min-h-[176px] lg:col-span-2" : "min-h-[244px]"
      }`}
    >
      <div
        className={`flex shrink-0 items-start justify-between gap-4 ${
          wide ? "mb-3 min-h-[58px]" : "mb-4 min-h-[74px]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className={styles.productIcon}>
            <ResourceIcon
              url={product.iconUrl ?? product.registerLink}
              iconUrl={product.iconUrl}
              name={product.title}
              size={36}
              rounded
            />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-black text-slate-950 dark:text-white">{product.title}</h3>
              {product.badge && (
                <span className={styles.warmPill}>
                  {product.badge}
                </span>
              )}
              <span className={styles.ratingPill}>
                <ShieldCheck className="h-3 w-3" />
                {product.recommendationText}
                {score !== null && (
                  <>
                    <span className={`${styles.ratingDivider} mx-0.5 h-3 w-px`} />
                    {stars.map((_, index) => (
                      <Star
                        key={index}
                        className={`h-3 w-3 ${index < score ? styles.starFilled : styles.starEmpty}`}
                      />
                    ))}
                    {score.toFixed(1)}
                  </>
                )}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500 dark:text-slate-400">
              {product.description}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-black text-slate-500 dark:text-slate-400">
              <span className={styles.neutralPill}>
                {product.benefitPolicy ? "资料更新" : "最后核验"} {trustMeta.lastVerified}
              </span>
              <span className={styles.statusPill} data-status={trustMeta.availability}>
                {trustMeta.availability}
              </span>
            </div>
          </div>
        </div>

        {product.claimedCount && (
          <div className="shrink-0 text-right">
            <div className={`${styles.blueText} flex items-center justify-end gap-1 text-sm font-bold`}>
              <Users className="h-3.5 w-3.5" />
              {formatCount(product.claimedCount)}
            </div>
            <div className="mt-0.5 text-[10px] font-semibold text-slate-400">已领取</div>
          </div>
        )}
      </div>

      {product.imageUrl ? (
        <div className="flex flex-1 flex-col">
          <div className="mb-4 grid gap-3 md:grid-cols-[11rem_minmax(0,1fr)]">
            <div className={`${styles.codePanel} overflow-hidden p-2`}>
              <div className="relative h-40 w-full md:h-full md:min-h-[154px]">
                <Image
                  src={product.imageUrl}
                  alt={product.imageAlt ?? product.title}
                  fill
                  sizes="(min-width: 1024px) 176px, 100vw"
                  className="object-contain"
                />
              </div>
            </div>
            <div className="grid gap-3">
              {codePanel}
              {benefitPanel}
            </div>
          </div>
          <div className={`${styles.trustPanel} mb-4 p-3 text-xs leading-5`}>
            <span className="font-black text-slate-800 dark:text-slate-100">适合人群：</span>{trustMeta.bestFor}
            <span className="mx-2 text-slate-300">|</span>
            <span className="font-black text-slate-800 dark:text-slate-100">风险提示：</span>{trustMeta.riskNote}
          </div>
          {renderActions(false)}
        </div>
      ) : (
        <div className={wide ? `${styles.wideProductDetails} grid gap-3` : "flex flex-1 flex-col"}>
          <div className={`grid gap-3 md:grid-cols-2 ${wide ? "" : "mb-4"}`}>
            {codePanel}
            {benefitPanel}
          </div>
          <div className={`${wide ? "mb-0" : "mb-4"} ${styles.trustPanel} p-3 text-xs leading-5`}>
            <span className="font-black text-slate-800 dark:text-slate-100">适合人群：</span>{trustMeta.bestFor}
            <span className="mx-2 text-slate-300">|</span>
            <span className="font-black text-slate-800 dark:text-slate-100">风险提示：</span>{trustMeta.riskNote}
          </div>
          {renderActions(wide)}
        </div>
      )}
    </article>
  );
}

function ProductSlot({
  section,
  subcategory,
  index,
}: {
  section: Perks2Section;
  subcategory: Perks2Subcategory;
  index: number;
}) {
  const displayIndex = `${section.index}-${String(index + 1).padStart(2, "0")}`;

  return (
    <button className={`${styles.emptySlot} group flex h-full min-h-[244px] flex-col p-4 text-left`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className={`${styles.statusPill} font-mono`}>
          {displayIndex}
        </span>
        <ExternalLink className={`${styles.blueText} h-3.5 w-3.5`} />
      </div>
      <div className="flex-1">
        <h3 className="text-base font-black text-slate-950 dark:text-white">
          {subcategory.title}产品位 {String(index + 1).padStart(2, "0")}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-slate-400">
          这里会承载产品名称、邀请码、福利权益、学习链接、注册链接和推荐指数。
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {["邀请码 + 复制", "福利权益", "学习链接", "注册链接"].map((item) => (
            <span
              key={item}
              className="rounded-lg border border-slate-200/80 bg-slate-50/80 px-2 py-2 text-xs font-bold text-slate-400 dark:border-slate-800 dark:bg-slate-900"
            >
              {item}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800">
        <span className="text-[11px] font-bold text-slate-400">待接入</span>
        <ArrowRight className={`${styles.blueText} h-3.5 w-3.5`} />
      </div>
    </button>
  );
}

function CexComparisonTable({ products }: { products: Perks2Product[] }) {
  if (products.length === 0) return null;

  return (
    <section className="mb-5 overflow-hidden rounded-[24px] border border-slate-200/90 bg-white/95 p-4 shadow-[0_18px_54px_rgba(15,23,42,0.07)] ring-1 ring-white/80 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 dark:ring-white/5">
      <div className={`${styles.blockHeader} flex flex-col gap-2 md:flex-row md:items-end md:justify-between`}>
        <div>
          <div className={`${styles.statusPill} gap-2`}>
            <Sparkles className="h-3.5 w-3.5" />
            CEX 对比
          </div>
          <h2 className="mt-3 text-xl font-black text-slate-950 dark:text-white">
            交易所注册入金怎么选
          </h2>
        </div>
        <p className="max-w-2xl text-xs leading-5 text-slate-500 dark:text-slate-400">
          新手优先看注册、KYC、C2C 入金、现货交易、返佣绑定和后续链上钱包衔接。活动权益以交易所页面显示为准。
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[880px] w-full border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-400">
              {["交易所", "适合场景", "邀请码", "核心权益", "推荐理由", "操作"].map((header) => (
                <th key={header} className="border-b border-slate-200 px-3 py-3 dark:border-slate-800">
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const tutorialIsExternal = product.tutorialLink ? isExternalUrl(product.tutorialLink) : false;
              return (
                <tr key={product.id} className="align-top">
                  <td className="border-b border-slate-100 px-3 py-3 dark:border-slate-800">
                    <div className="font-black text-slate-950 dark:text-white">{product.title}</div>
                    <div className={`${styles.blueText} mt-1 text-xs font-bold`}>{product.recommendationText}</div>
                  </td>
                  <td className="border-b border-slate-100 px-3 py-3 text-xs font-semibold leading-5 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    {product.description}
                  </td>
                  <td className="border-b border-slate-100 px-3 py-3 dark:border-slate-800">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="max-w-[150px] truncate rounded-lg border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs font-black tracking-[0.06em] text-slate-950 dark:border-slate-700 dark:bg-slate-950 dark:text-white">
                        {product.code ?? "无需填写"}
                      </span>
                      {product.code && <CopyCodeButton code={product.code} />}
                    </div>
                  </td>
                  <td className="border-b border-slate-100 px-3 py-3 text-xs font-semibold leading-5 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    <span className={`${styles.warmText} font-bold`}>{product.highlightValue}</span>
                    <span className="ml-1">{product.benefit}</span>
                  </td>
                  <td className="border-b border-slate-100 px-3 py-3 text-xs font-semibold leading-5 text-slate-600 dark:border-slate-800 dark:text-slate-300">
                    {product.badge ?? "补充选择"}
                  </td>
                  <td className="border-b border-slate-100 px-3 py-3 dark:border-slate-800">
                    <div className="flex min-w-[160px] flex-col gap-2">
                      {product.tutorialLink && tutorialIsExternal && (
                        <a href={product.tutorialLink} target="_blank" rel="noopener noreferrer" className={learningLinkClass}>
                          <BookOpen className="h-4 w-4" />
                          教程
                        </a>
                      )}
                      {product.tutorialLink && !tutorialIsExternal && (
                        <ProtectedContentLink href={product.tutorialLink} className={learningLinkClass}>
                          <BookOpen className="h-4 w-4" />
                          教程
                        </ProtectedContentLink>
                      )}
                      <RegisterRewardButton href={product.registerLink} label={product.registerLabel ?? "注册"} />
                      <ProductVipLink product={product} />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function WitnessAccountBlock({
  section,
  subcategory,
}: {
  section: Perks2Section;
  subcategory: Perks2Subcategory;
}) {
  return (
    <section
      id={subcategory.slug}
      className={`${styles.block} scroll-mt-24`}
    >
      <div className={`${styles.blockHeader} flex flex-col gap-2 md:flex-row md:items-end md:justify-between`}>
        <div>
          <div className="mb-1 flex items-center gap-2">
            <CheckCircle2 className={`${styles.blueText} h-4 w-4`} />
            <span className={styles.eyebrow}>
              {section.eyebrow}
            </span>
          </div>
          <h2 className="text-xl font-black text-slate-950 dark:text-white">{subcategory.title}</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500 dark:text-slate-400">
            {subcategory.description}
          </p>
        </div>
        <span className={`${styles.statusPill} w-fit`}>
          详细方案入口
        </span>
      </div>

      <div className={styles.well}>
        <div className={`${styles.specialIntro} p-5`}>
          <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
            <div className="max-w-3xl">
              <p className={styles.eyebrow}>
                Mainland Witness Account Opening
              </p>
              <h3 className="mt-2 text-2xl font-black tracking-tight text-slate-950 dark:text-white">
                在内地完成境外银行卡开户
              </h3>
              <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">
                见证开户适合不方便亲自去香港，或者想同时规划香港、新加坡等境外账户的用户。
                它的核心不是远程代办，而是本人在内地外资银行网点完成见证流程，后续由银行客户经理和律师协助推进境外账户申请。
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/90 px-4 py-3 text-right shadow-inner shadow-white/70 dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-none">
              <div className={`${styles.warmText} text-3xl font-extrabold`}>98%</div>
              <div className="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400">综合下卡率参考</div>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
            {witnessHighlights.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900/80"
              >
                <div className="text-2xl font-black text-slate-950 dark:text-white">{item.value}</div>
                <h4 className="mt-2 text-sm font-black text-slate-950 dark:text-white">{item.title}</h4>
                <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{item.description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_0.9fr]">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_12px_30px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-slate-950">
            <div className="mb-3 flex items-center gap-2">
              <Landmark className={`${styles.blueText} h-4 w-4`} />
              <h3 className="text-base font-black text-slate-950 dark:text-white">五家主要见证银行</h3>
            </div>
            <div className="grid gap-2">
              {witnessBanks.map((bank) => (
                <div
                  key={bank.name}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <div className="text-sm font-black text-slate-950 dark:text-white">{bank.name}</div>
                  <p className="mt-0.5 text-xs leading-5 text-slate-500 dark:text-slate-400">{bank.description}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-[0_12px_30px_rgba(15,23,42,0.06)] dark:border-slate-800 dark:bg-slate-950">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck className={`${styles.blueText} h-4 w-4`} />
              <h3 className="text-base font-black text-slate-950 dark:text-white">办理流程</h3>
            </div>
            <div className="space-y-2">
              {witnessSteps.map((step, index) => (
                <div
                  key={step}
                  className="flex gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <span className={`${styles.stepNumber} flex h-6 w-6 shrink-0 items-center justify-center font-mono text-[11px] font-bold`}>
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <p className="text-xs font-semibold leading-6 text-slate-600 dark:text-slate-300">{step}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <a
          href="https://www.wise-witness.com/"
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.specialCallout} mt-4 grid grid-cols-1 overflow-hidden`}
        >
          <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between md:p-6">
            <div>
              <div className={`${styles.statusPill} mb-2`}>
                见证开户完整页面
              </div>
              <h3 className={`${styles.specialTitle} text-2xl font-extrabold tracking-tight`}>
                查看可办理银行、门槛、费用和对接流程
              </h3>
              <p className={`${styles.specialCopy} mt-2 max-w-3xl text-sm leading-6`}>
                需要更详细的银行对比、适合人群、材料准备和后续安排，可以进入独立页面继续看完整方案。
              </p>
            </div>
            <span className={`${styles.primaryAction} w-full whitespace-nowrap md:w-auto`}>
              打开详细内容
              <ExternalLink className="h-4 w-4" />
            </span>
          </div>
        </a>
      </div>
    </section>
  );
}

function EastWestBankBlock({
  section,
  subcategory,
}: {
  section: Perks2Section;
  subcategory: Perks2Subcategory;
}) {
  const contactNotice = "证件、账单与资金证明请通过华美银行的官方申请入口提交。";

  return (
    <section
      id={subcategory.slug}
      className={`${styles.block} scroll-mt-24`}
    >
      <div className={`${styles.blockHeader} flex flex-col gap-2 md:flex-row md:items-end md:justify-between`}>
        <div>
          <div className="mb-1 flex items-center gap-2">
            <CheckCircle2 className={`${styles.blueText} h-4 w-4`} />
            <span className={styles.eyebrow}>
              {section.eyebrow}
            </span>
          </div>
          <h2 className="text-xl font-black text-slate-950 dark:text-white">{subcategory.title}</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500 dark:text-slate-400">
            {subcategory.description}
          </p>
        </div>
        <span className={`${styles.statusPill} w-fit`}>
          开户咨询
        </span>
      </div>

      <div className={styles.well}>
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_14px_34px_rgba(15,23,42,0.08)] dark:border-slate-800 dark:bg-slate-950">
          <div className="grid gap-0 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="p-5 md:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <ResourceIcon
                    url="https://www.eastwestbank.com"
                    iconUrl="https://www.eastwestbank.com"
                    name="华美银行"
                    size={52}
                    rounded
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-2xl font-black tracking-tight text-slate-950 dark:text-white">
                        华美银行
                      </h3>
                      <span className={styles.warmPill}>
                        美国本土银行
                      </span>
                    </div>
                    <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">
                      申请前可以先核对账户用途、申请条件和相关费用。
                    </p>
                  </div>
                </div>
                <div className={`${styles.benefitPanel} w-fit px-4 py-3 text-left sm:text-right`}>
                  <div className={`${styles.warmText} text-3xl font-extrabold leading-none`}>材料核对</div>
                  <div className="mt-1 text-xs font-bold text-slate-500 dark:text-slate-400">申请前准备</div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-3">
                {[
                  { label: "银行属性", value: "US Bank", desc: "美国本土银行账户" },
                  { label: "提交资料", value: "银行入口", desc: "由银行接收材料并审核" },
                  { label: "联系方式", value: "WeChat", desc: "备注华美银行对接" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/80 p-4 shadow-inner shadow-white/70 dark:border-slate-800 dark:bg-slate-900/70 dark:shadow-none"
                  >
                    <div className={styles.eyebrow}>
                      {item.label}
                    </div>
                    <div className="mt-2 text-xl font-black text-slate-950 dark:text-white">{item.value}</div>
                    <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{item.desc}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  { title: "可以核对什么", items: eastWestApplicationChecks },
                  { title: "适合人群", items: eastWestAudience },
                ].map((group) => (
                  <div
                    key={group.title}
                    className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950"
                  >
                    <h4 className="text-sm font-black text-slate-950 dark:text-white">{group.title}</h4>
                    <div className="mt-3 space-y-2">
                      {group.items.map((item) => (
                        <div key={item} className="flex gap-2">
                          <span className={`${styles.marker} mt-2 h-1.5 w-1.5 shrink-0 rounded-full`} />
                          <p className="text-xs font-semibold leading-6 text-slate-600 dark:text-slate-300">{item}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className={`${styles.specialRail} p-5 md:p-6`}>
              <div className={`${styles.statusPill} mb-4`}>
                联系入口
              </div>
              <h3 className="text-2xl font-black tracking-tight">扫码或点击按钮联系博主</h3>
              <p className={`${styles.specialCopy} mt-2 text-sm leading-6`}>
                在这里点击「联系我」咨询华美银行申请，先核对账户类型、材料和银行的官方提交方式。证件、账单与资金证明请通过银行官方申请入口提交。
              </p>

              <WechatContactButton
                platform="华美银行"
                contactNotice={contactNotice}
                className={`${styles.qrButton} group mt-5 block w-full overflow-hidden p-3 text-left`}
              >
                <div className="mx-auto max-w-[220px] overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <WechatQrImage />
                </div>
                <div className="mt-3 flex items-center justify-center gap-2 text-sm font-black text-slate-950">
                  点击放大二维码
                  <ExternalLink className={`${styles.blueText} h-4 w-4 transition-transform group-hover:translate-x-0.5`} />
                </div>
              </WechatContactButton>

              <WechatContactButton
                platform="华美银行"
                contactNotice={contactNotice}
                className={`${styles.primaryAction} mt-4 w-full`}
              >
                <MessageCircle className="h-4 w-4" />
                联系我
              </WechatContactButton>
              <Link
                href={getArticleRoute({ id: "east-west-bank-guide" })}
                className={`${styles.secondaryAction} mt-2 w-full`}
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                阅读华美银行开户指南
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SubcategoryBlock({
  section,
  subcategory,
}: {
  section: Perks2Section;
  subcategory: Perks2Subcategory;
}) {
  const products = subcategory.products ?? [];
  const emptySlots = Math.max(subcategory.slots - products.length, 0);
  const shouldWidenLastProduct = products.length > 0 && emptySlots === 0 && products.length % 2 === 1;

  if (section.slug === "bank" && subcategory.slug === "witness-account") {
    return <WitnessAccountBlock section={section} subcategory={subcategory} />;
  }

  if (section.slug === "bank" && subcategory.slug === "east-west-bank") {
    return <EastWestBankBlock section={section} subcategory={subcategory} />;
  }

  return (
    <section
      id={subcategory.slug}
      className={`${styles.block} scroll-mt-24`}
    >
      <div className={`${styles.blockHeader} flex flex-col gap-2 md:flex-row md:items-end md:justify-between`}>
        <div>
          <div className="mb-1 flex items-center gap-2">
            <CheckCircle2 className={`${styles.blueText} h-4 w-4`} />
            <span className={styles.eyebrow}>
              {section.eyebrow}
            </span>
          </div>
          <h2 className="text-xl font-black text-slate-950 dark:text-white">{subcategory.title}</h2>
          <p className="mt-1 text-sm leading-6 text-slate-500 dark:text-slate-400">{subcategory.description}</p>
        </div>
        <span className={`${styles.statusPill} w-fit`}>
          {subcategory.slots} 个产品位
        </span>
      </div>

      <div className={styles.well}>
        <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2">
          {products.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              sectionSlug={section.slug}
              wide={shouldWidenLastProduct && index === products.length - 1}
            />
          ))}
          {Array.from({ length: emptySlots }).map((_, index) => (
            <ProductSlot
              key={`${subcategory.slug}-${index}`}
              section={section}
              subcategory={subcategory}
              index={products.length + index}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

export default async function Perks2SectionPage(
  { params }: { params: Promise<{ section: string }> }
) {
  const { section: slug } = await params;
  const section = getPerks2Section(slug);
  if (!section) notFound();

  const Icon = sectionIcons[section.slug] ?? Sparkles;
  const slotCount = section.subcategories.reduce((sum, subcategory) => sum + subcategory.slots, 0);
  const shouldShowCexRewardDialog = section.slug === "crypto";
  const cexProducts = (section.subcategories.find((subcategory) => subcategory.slug === "uex-exchange")?.products ?? [])
    // BIT is a securities account; keep its deposit reward out of the exchange comparison.
    .filter((product) => product.id !== "bit-account-guide")
    .map(({ id, title, recommendationText, description, code, highlightValue, benefit, badge, tutorialLink, registerLink }) => ({
      id,
      title,
      recommendationText,
      description,
      code,
      highlightValue,
      benefit,
      badge,
      tutorialLink,
      registerLink,
    }));

  return (
    <div className={styles.page}>
      {shouldShowCexRewardDialog && <CexRewardDialog />}
      <main className={styles.frame}>
        <div className="mb-4">
          <Link
            href="/perk"
            className={styles.backLink}
          >
            <ArrowLeft className="h-4 w-4" />
            福利中心
          </Link>
        </div>

        <section className={`${styles.hero} mb-6`}>
          <div className={styles.layout}>
            <div className={styles.introduction} data-sample-tone={section.slug === "crypto" ? "orange" : "blue"}>
              <div className={`${styles.heroIcon} mb-5`}>
                <Icon className="h-6 w-6" aria-hidden />
              </div>
              <h1 className={styles.title}>
                {section.pageTitle ?? section.title}
              </h1>
              <p className="mt-3 text-sm leading-7 text-slate-600 dark:text-slate-300">
                {section.summary}
              </p>
              <p className={styles.categoryCount}>{section.subcategories.length} 个方向<span>·</span>{slotCount} 个产品入口</p>
            </div>

            <div className={styles.directions}>
              <div className={styles.directionsHeader}>
                <div>
                  <h2 className="text-xl font-black text-slate-950 dark:text-white">
                    {section.title}产品入口
                  </h2>
                </div>
              </div>

              <div className={styles.directionList} data-columns={section.subcategories.length > 3 ? "two" : "one"}>
                {section.subcategories.map((subcategory) => (
                  <a
                    key={subcategory.slug}
                    href={`#${subcategory.slug}`}
                    className={styles.direction}
                  >
                      <span className={styles.directionNumber} aria-label={`${subcategory.slots} 个产品入口`}>
                        {subcategory.slots}
                      </span>
                      <div className={styles.directionCopy}>
                        <h3>{subcategory.title}</h3>
                        <span>{subcategory.description}</span>
                      </div>
                      <ArrowRight size={16} aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
            <VipDiscoveryCard context={section.slug === "broker" ? "broker" : "products"} variant="rail" className={styles.vip} />
          </div>
        </section>

        {section.slug === "crypto" && (
          <div className="mb-5 flex flex-col justify-end gap-2 sm:flex-row">
            <Link
              href="/guide/exchange-referral"
              className={`${styles.secondaryAction} px-4`}
            >
              <CircleHelp className="h-4 w-4" />
              如果绑定了他人邀请码应该怎么办
            </Link>
            <CexComparisonDialog products={cexProducts} />
          </div>
        )}

        <div className={styles.sections}>
          {section.subcategories.map((subcategory) => (
            <SubcategoryBlock
              key={subcategory.slug}
              section={section}
              subcategory={subcategory}
            />
          ))}
        </div>

        {section.slug === "broker" && <BrokerSearchAnswer section={section} />}
      </main>
      {section.slug === "broker" && <BrokerSearchFaq />}
    </div>
  );
}
