// Channel records without a registration URL can fall back to their tutorial.
// WEEX has a single registration URL in both slots, not a separate guide.
export function perkTargets(product: { id: string; tutorialLink?: string | null; registerLink: string }) {
  const same = product.tutorialLink === product.registerLink;
  return {
    tutorial: !!product.tutorialLink && !(same && product.id === "weex"),
    register: !!product.registerLink && !(same && product.id === "gate"),
  };
}

// Bank and payment-card rows can carry the same guide in both link slots.
export function guideOnly(product: { tutorialLink?: string | null; registerLink: string | null }) {
  return !!product.tutorialLink && product.tutorialLink === product.registerLink &&
    /^(?:https:\/\/(?:www\.)?wise-invest\.org)?\/articles\//.test(product.tutorialLink);
}
