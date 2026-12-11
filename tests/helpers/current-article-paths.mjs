// Article slugs shortened in the December 11 release after the approved V2 migration.
const shortenedSlugs = new Map([
  ['biance-guide', 'binance-register'],
  ['binance-referral', 'binance-referral-code-changes'],
  ['bitget-exchange', 'bitget-register'],
  ['bybit-guide', 'bybit-register'],
  ['gate-exchange-guide', 'gate-register'],
  ['huifeng-register', 'hsbc-account'],
  ['kraken-guide', 'kraken-register'],
  ['okx-guide', 'okx-register'],
  ['tengda-broker', 'tengda-account'],
]);

export function expectedArticlePath({ articleId, domainId, after }) {
  const slug = shortenedSlugs.get(articleId);
  return slug ? `/articles/${domainId}/${slug}` : after;
}
