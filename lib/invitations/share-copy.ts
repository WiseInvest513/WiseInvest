import { SHARE_SITE_ORIGIN } from "@/lib/auth/acquisition-source";
import { VIP_JOIN_LABEL } from "@/lib/vip/membership-copy";
import { buildPersonalInvitationUrl } from "./links";

export type InvitationShareUpdate = {
  kind?: "published" | "updated" | "benefit" | "vip";
  title: string;
  summary?: string;
  audience?: string;
  href?: string;
  date?: string | null;
};

export type InvitationShareCopyOptions = {
  invitationCode?: string;
  origin?: string;
} & (
  { variant: "register" }
  | { variant: "vip"; services?: InvitationShareUpdate | null }
  | { variant: "update"; update: InvitationShareUpdate }
);

function publicSource(href?: string) {
  if (!href?.startsWith("/") || href.startsWith("//") || /[\\\s]/.test(href)) return null;
  const url = new URL(href, SHARE_SITE_ORIGIN);
  const isPublic = url.pathname.startsWith("/articles/") || url.pathname === "/vip" || url.pathname === "/vip/apply";
  return url.origin === SHARE_SITE_ORIGIN && isPublic ? url.href : null;
}

function updateParagraph(update: InvitationShareUpdate) {
  const intro = update.kind === "benefit" ? "Wise Invest 整理了这项当期活动"
    : update.kind === "vip" ? (update.date ? "Wise VIP 发布了这条动态" : "来看看 Wise VIP 的常规服务")
      : update.kind === "published" ? "Wise Invest 刚发布了"
        : "Wise Invest 最近更新了";
  const audience = update.audience?.trim();
  const reader = audience && (audience.startsWith("适合") ? audience : "适合" + audience);
  return [
    intro + "「" + update.title.trim() + "」。",
    update.summary?.trim(),
    reader && reader.replace(/[。！？]?$/, "。"),
    publicSource(update.href),
  ].filter(Boolean).join("\n");
}

const vipApplication = SHARE_SITE_ORIGIN + "/vip/apply";

export function buildInvitationShareCopy(options: InvitationShareCopyOptions) {
  const { invitationCode, origin } = options;
  const paragraphs: string[] = [];
  if (!invitationCode) paragraphs.push("分享文案示例（注册链接仅供演示）");

  if (options.variant === "vip") {
    const services = options.services;
    const benefits = services && !services.date && services.summary?.trim()
      ? services.summary.trim()
      : "会员可以在群里交流市场问题，跟进每周观察清单，参加月度对谈。";
    paragraphs.push(
      "如果你最近在看财报，想找人一起交流判断、回顾关键市场事件，可以了解一下 Wise VIP。" + benefits,
      `Wise VIP 不收取会员费。已有符合条件的 Wise 合作账户，可以提交核验，审核通过后开通会员。\n${VIP_JOIN_LABEL} ${vipApplication}`,
    );
  } else if (options.variant === "update") {
    paragraphs.push(
      updateParagraph(options.update),
      options.update.kind === "vip"
        ? `如果这正是你关注的主题，可以先看会员权益和免费加入的条件。\n${VIP_JOIN_LABEL} ${vipApplication}`
        : "如果想把这类内容留着慢慢看，可以免费注册 Wise ID，收藏文章并保存学习进度。",
    );
  } else {
    paragraphs.push(
      "刚开始看 ETF，或想弄懂美股开户流程？Wise Invest 有公开的教程和学习路线，可以从你眼下最关心的问题开始。",
      "免费注册 Wise ID，就能收藏文章、保存学习进度，下次接着读。",
    );
  }

  const url = invitationCode ? buildPersonalInvitationUrl(invitationCode, origin) : "https://example.invalid/register?ref=ABCDEF";
  paragraphs.push((options.variant === "vip" ? "还没有 Wise ID？可以先用我的链接注册" : "我的注册链接") + "\n" + url);
  return paragraphs.join("\n\n");
}
