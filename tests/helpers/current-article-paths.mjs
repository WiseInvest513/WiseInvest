// Slug changes after the approved V2 migration. Keep each original ID and alias.
const shortenedSlugs = new Map([
  ['idifferentIndex', 'etf-vs-feeder-funds'],
  ['qqq-buying-walkthrough', 'nasdaq-100-buying-guide'],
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
