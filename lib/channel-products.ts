import { getProductVipApplyHref } from "@/lib/article-vip-invitation";
import { getRegistrationChannel, type ChannelId } from "@/lib/registration-channels";
import { getChannelBenefits, type RegistrationBenefits } from "@/lib/registration-benefits";

function formatBenefitItem(item: RegistrationBenefits["items"][number]) {
  const heading = [item.value, item.label].filter(Boolean).join(" ");
  return heading ? `${heading}：${item.condition}` : item.condition;
}

// Getters resolve dates when read, rather than freezing a monthly campaign when
// a long-lived server first imports the catalog. UI presentation stays local.
export function channelProduct<T extends { id: string; tutorialLink?: string | null; riskNote?: string; registerLabel?: string }>(id: ChannelId, display: T) {
  const channel = getRegistrationChannel(id);
  const current = () => getChannelBenefits(channel.name);
  return {
    ...display,
    vipApplyHref: getProductVipApplyHref(channel.name),
    code: channel.code ?? null,
    registerLink: channel.registration ?? channel.tutorial,
    registerLabel: display.registerLabel ?? (channel.registration ? "专属注册" : channel.kind === "exchange" ? "注册指引" : "开户指引"),
    tutorialLink: display.tutorialLink ?? channel.tutorial,
    iconUrl: channel.iconSrc,
    get benefit() { const policy = current(); return policy?.summaryText ?? policy?.items.map(formatBenefitItem).join("；") ?? "专属邀请入口"; },
    get highlightValue() { return (current()?.rebate ?? current()?.highlightValue ?? current()?.items[0]?.value) || "独家福利"; },
    get benefitLabel() { return current()?.title ?? "邀请福利"; },
    get benefitPolicy() { return current(); },
    get lastVerified() { return current()?.updatedAt; },
    get riskNote() { return [display.riskNote, current()?.period, current()?.note].filter(Boolean).join("；"); },
  };
}

export function legacyChannelProduct<T extends { id: string }>(id: ChannelId, display: T) {
  const product = channelProduct(id, display);
  return {
    ...display,
    code: product.code, link: product.registerLink, tutorialLink: product.tutorialLink, iconUrl: product.iconUrl,
    get benefit() { return product.benefit; },
    get highlightValue() { return product.highlightValue; },
    get details() { const policy = product.benefitPolicy; return [policy?.period, ...(policy?.items.map(formatBenefitItem) ?? []), policy?.note].filter((item): item is string => Boolean(item)); },
  };
}
