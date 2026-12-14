import type { Platform } from "./platforms";

// Product identity is independent of tutorial topics and of the directory shelf.
// The optional last field distinguishes markets, locations or card families.
type ProductType = "加密交易所" | "支付账户" | "投资账户" | "投资平台" | "券商" | "银行账户" | "支付卡";
type Field = "Web3" | "跨境支付" | "证券投资" | "跨境金融" | "链上投资";
type Attribute = "美股" | "港股" | "A 股" | "香港" | "澳门" | "新加坡" | "英国" | "多币种" | "钱包卡" | "交易所卡" | "虚拟卡";
type Identity = [brand: string, type: ProductType, field: Field, attribute?: Attribute];

const identities: Record<string, Identity> = {
  binance: ["Binance", "加密交易所", "Web3"],
  okx: ["OKX", "加密交易所", "Web3"],
  bitget: ["Bitget", "加密交易所", "Web3"],
  bybit: ["Bybit", "加密交易所", "Web3"],
  gate: ["Gate", "加密交易所", "Web3"],
  kraken: ["Kraken", "加密交易所", "Web3"],

  starryblu: ["StarryBlu", "支付账户", "跨境支付", "多币种"],
  wise: ["Wise", "支付账户", "跨境支付", "多币种"],
  ifast: ["iFAST", "银行账户", "跨境金融", "英国"],
  bit: ["BIT", "投资账户", "链上投资", "美股"],
  biyapay: ["BiyaPay", "支付账户", "跨境支付"],
  stockcoin: ["StockCoin", "投资平台", "链上投资", "港股"],

  ibkr: ["IBKR", "券商", "证券投资", "美股"],
  bbae: ["BBAE", "券商", "证券投资", "美股"],
  schwab: ["Schwab", "券商", "证券投资", "美股"],
  firstrade: ["Firstrade", "券商", "证券投资", "美股"],
  chief: ["致富证券", "券商", "证券投资", "港股"],
  fosun: ["复星证券", "券商", "证券投资", "港股"],
  tengda: ["腾达证券", "券商", "证券投资", "港股"],
  "usmart-sg": ["uSMART", "券商", "证券投资", "新加坡"],
  galaxy: ["银河证券", "券商", "证券投资", "A 股"],

  "hsbc-hk": ["HSBC", "银行账户", "跨境金融", "香港"],
  bochk: ["中银香港", "银行账户", "跨境金融", "香港"],
  "za-bank": ["ZA Bank", "银行账户", "跨境金融", "香港"],
  elebank: ["大象银行", "银行账户", "跨境金融", "香港"],
  "antbank-hk": ["蚂蚁银行", "银行账户", "跨境金融", "香港"],
  "antbank-macau": ["蚂蚁银行", "银行账户", "跨境金融", "澳门"],
  welab: ["WeLab", "银行账户", "跨境金融", "香港"],
  paob: ["PAObank", "银行账户", "跨境金融", "香港"],
  "ccb-asia": ["建行亚洲", "银行账户", "跨境金融", "香港"],
  sgb: ["SGB", "银行账户", "跨境金融"],

  safepal: ["SafePal", "支付卡", "Web3", "钱包卡"],
  "bitget-wallet-card": ["Bitget", "支付卡", "Web3", "钱包卡"],
  "gate-card": ["Gate", "支付卡", "Web3", "交易所卡"],
  "bybit-card": ["Bybit", "支付卡", "Web3", "交易所卡"],
  "mp-card": ["MP Chat", "支付卡", "Web3"],
  "uu-wallet": ["UU Wallet", "支付卡", "Web3", "虚拟卡"],
  benpay: ["BenPay", "支付卡", "Web3"],
};

export const getPlatformBrand = (platform: Platform) => identities[platform.slug][0];

export function getPlatformTags(platform: Platform) {
  const [brand, type, field, attribute] = identities[platform.slug];
  return [
    { kind: "brand", name: brand, tone: "blue" },
    { kind: "type", name: type, tone: "green" },
    { kind: "field", name: field, tone: "yellow" },
    ...(attribute ? [{ kind: "attribute", name: attribute, tone: "red" } as const] : []),
  ] as const;
}
