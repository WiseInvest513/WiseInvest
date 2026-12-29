// Channel records without a registration URL can fall back to their tutorial.
// WEEX has a single registration URL in both slots, not a separate guide.
export function perkTargets(product: { id: string; tutorialLink?: string | null; registerLink: string }) {
  const same = product.tutorialLink === product.registerLink;
  return {
    tutorial: !!product.tutorialLink && !(same && product.id === "weex"),
    register: !(same && product.id === "gate"),
  };
}
