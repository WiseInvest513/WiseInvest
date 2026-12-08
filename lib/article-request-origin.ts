const productionOrigin = "https://www.wise-invest.org";
const localAuthority = /^(?:localhost|127\.0\.0\.1)(?::(\d{1,5}))?$/i;

/** Next may expose a loopback alias in request.url even when the browser used the IP. */
export function getArticleRequestOrigin(request: Request): string {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  const local = localAuthority.exec(host);
  if (local && (!local[1] || Number(local[1]) <= 65535) &&
      localAuthority.test(url.host) && (url.protocol === "http:" || url.protocol === "https:")) {
    return new URL(`${url.protocol}//${host}`).origin;
  }
  return productionOrigin;
}

export function isApexArticleRequest(request: Request): boolean {
  return /^wise-invest\.org(?::\d+)?$/i.test(request.headers.get("host") ?? new URL(request.url).host);
}
