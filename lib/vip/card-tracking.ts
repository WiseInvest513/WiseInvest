import { track } from "@vercel/analytics";
import { isVipCardSource, vipCardCookie, vipCardCookiePath, type VipCardSource } from "./card";

const pendingKey = "wise:vip-card:pending";
type Via = "card" | "dialog";

export function trackVipCard(event: "impression" | "details" | "click" | "arrival", source: VipCardSource, via?: Via) {
  try {
    track("vip_card_" + event, via ? { source, via } : { source });
  } catch {
    // Analytics must never affect navigation or form submission.
  }
}

export function beginVipCardVisit(source: VipCardSource, via: Via) {
  trackVipCard("click", source, via);
  try {
    sessionStorage.setItem(pendingKey, JSON.stringify({ source, via, at: Date.now() }));
  } catch {
    // Storage may be unavailable in private or embedded browsers.
  }
}

// Count a visible, mounted destination only. A click or Next.js prefetch does not qualify.
export function finishVipCardVisit() {
  if (document.hidden || location.pathname !== "/vip/apply") return;
  try {
    const raw = sessionStorage.getItem(pendingKey);
    if (!raw) return;
    sessionStorage.removeItem(pendingKey);
    const { source, via, at } = JSON.parse(raw);
    if (!isVipCardSource(source) || (via !== "card" && via !== "dialog") ||
        !Number.isFinite(at) || at > Date.now() || Date.now() - at > 10 * 60_000) return;
    trackVipCard("arrival", source, via);
    document.cookie = vipCardCookie + "=" + source + "; Path=" + vipCardCookiePath +
      "; Max-Age=1800; SameSite=Lax" + (location.protocol === "https:" ? "; Secure" : "");
  } catch {
    // No attribution if storage is blocked.
  }
}

export function watchVipCard(element: HTMLElement, source: VipCardSource) {
  if (typeof IntersectionObserver === "undefined") return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let visible = false;
  function check() {
    clearTimeout(timer);
    if (!visible || document.hidden) return;
    timer = setTimeout(() => {
      if (!document.hidden && element.isConnected) {
        trackVipCard("impression", source);
        stop();
      }
    }, 1000);
  }
  const observer = new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].intersectionRatio >= 0.5;
    check();
  }, { threshold: 0.5 });
  function stop() {
    clearTimeout(timer);
    observer.disconnect();
    document.removeEventListener("visibilitychange", check);
  }
  document.addEventListener("visibilitychange", check);
  observer.observe(element);
  return stop;
}
