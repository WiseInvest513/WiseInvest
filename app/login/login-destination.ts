/** Preserve article/series context, but never redirect to another origin. */
export function getLoginDestination(callbackUrl?: unknown): string {
  if (typeof callbackUrl !== "string" || !callbackUrl.startsWith("/") || callbackUrl.startsWith("//") || /[\\\u0000-\u0020\u007f]/.test(callbackUrl)) {
    return "/account";
  }
  return callbackUrl;
}
