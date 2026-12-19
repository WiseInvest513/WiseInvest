export type PremiumExample = {
  code: string;
  date: string;
  price: string;
  nav: string;
  iopv: string;
};

function positive(value: string) {
  return /^\d{1,9}(?:\.\d{1,8})?$/.test(value) && Number(value) > 0;
}

export function premiumPercent(price: string, base: string) {
  if (!positive(price) || !positive(base)) return null;
  return Number(((Number(price) / Number(base) - 1) * 100).toFixed(2));
}

// Bind the controls to the same visible records as the article. A partial
// preview, a new table format or mismatched closing prices keep the table only.
export function readPremiumExample(headers: string[], rows: string[][]): PremiumExample | null {
  const key = /^(\d{6}) 的 (\d{4}-\d{2}-\d{2}) 历史比较$/.exec(headers[0]);
  if (!key || headers.slice(1).join("|") !== "收盘价|分母|复算结果" || rows.length !== 2) return null;
  const iopv = rows.find(row => row[0]?.includes("IOPV"));
  const nav = rows.find(row => row[0]?.includes("公布净值"));
  if (!iopv || !nav || nav === iopv || nav[1] !== iopv[1]) return null;
  const yuan = (value: string) => /^(\d+(?:\.\d+)?)\s*元$/.exec(value)?.[1] ?? "";
  for (const row of [iopv, nav]) {
    const computed = premiumPercent(yuan(row[1]), yuan(row[2]));
    if (row.length !== 4 || computed === null || row[3].replace(/^约\s*/, "") !== computed.toFixed(2) + "%") return null;
  }
  return { code: key[1], date: key[2], price: yuan(nav[1]), nav: yuan(nav[2]), iopv: yuan(iopv[2]) };
}
