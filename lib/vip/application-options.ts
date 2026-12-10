import { getProductVipApplyHref, vipApplyPath } from "@/lib/article-vip-invitation";
import { canonicalArticleHref } from "@/lib/article-routes";
import { registrationChannels } from "@/lib/registration-channels";
import { perks } from "@/lib/perks-data";
import { additionalBindingPartners, OTHER_BINDING_SLUG } from "./binding-platforms";
import { getEnabledVipPartners, getPartnerDisplayConfig } from "./partners";

/** The public application and local preview use the same enabled platform catalogue. */
export async function getVipApplicationOptions() {
  const partners = await getEnabledVipPartners();
  return partners.filter(partner => partner.type !== "OTHER" || partner.slug === OTHER_BINDING_SLUG).map(partner => {
    const channel = Object.values(registrationChannels).find(item => getProductVipApplyHref(item.name) === vipApplyPath(partner.slug));
    const display = getPartnerDisplayConfig(partner);
    const tutorial = channel?.tutorial ?? additionalBindingPartners.find(item => item.slug === partner.slug)?.tutorialHref
      ?? (partner.type === "EXCHANGE" ? perks.find(item => item.category === "Crypto" && item.id === partner.slug)?.tutorialLink : null);
    return {
      slug: partner.slug, name: partner.name, type: partner.type,
      referralCode: channel && "code" in channel ? channel.code : partner.referralCode,
      identifierLabel: display.identifierLabel, identifierPlaceholder: display.identifierPlaceholder,
      tutorialHref: tutorial ? canonicalArticleHref(tutorial) : null,
      iconSrc: channel?.iconSrc,
    };
  });
}
