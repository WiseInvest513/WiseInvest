import { getArticleLearningProfile } from "./article-learning-catalog";
import { articleUrlRegistry, getArticleRoute } from "./article-routes";
import { guideChapter } from "./guide-intent";
import { getPlatform, getPlatformsForArticle } from "./platforms";

const jump = (label: string, heading: RegExp) => ({ label, heading });
const read = (label: string, articleId: string, brand?: string) => ({ label, articleId, brand });
type Shortcut = ReturnType<typeof jump | typeof read>;
const paths = new Map<string, { shortcuts: Shortcut[]; next: string[] }>();
function path(id: string, shortcuts: Shortcut[], next: string[]) {
  paths.set(id, { shortcuts, next });
}

// A shortcut answers a question on this page. Continuations start after that task
// and skip backtracking to a brand review, even when the reader has finished a guide.
function exchange(slug: string, options: {
  focus: Shortcut;
  guide: Shortcut[];
  code: [RegExp, Shortcut];
  fees: [RegExp, RegExp];
  afterRegistration: string[];
  afterFees: ReturnType<typeof read>;
}) {
  const main = getPlatform(slug)?.mainArticleId;
  if (!main) return;
  const code = slug + "-referral-code";
  const fees = slug + "-fee";
  const signup = read("注册教程", main);
  const invite = read("邀请码", code);
  const cost = read("手续费", fees);
  const [newUser, existingUser] = options.code;
  const [rates, rebate] = options.fees;
  const { afterRegistration, afterFees } = options;
  path(slug + "-review", [signup, invite, cost, options.focus], [main, code, fees]);
  path(main, [...options.guide, invite], afterRegistration);
  path(code, [jump("新户填码", newUser), existingUser, signup, cost], [fees, afterFees.articleId]);
  path(fees, [jump("费率说明", rates), jump("返佣核对", rebate), invite, afterFees],
    [afterFees.articleId, "crypto-cost-and-profit"]);
}

const sharedCode = "okx-bybit-missing-referral-code";
exchange("binance", {
  focus: read("注册资格", "binance-mainland-eligibility"),
  guide: [jump("注册认证", /币安怎么注册/), jump("首次入金", /第一次入金/), jump("现货买入", /买第一笔 BTC/)],
  code: [/在哪一步输入邀请码/, read("老户补绑", "binance-referral")],
  fees: [/现货的 maker/, /返佣作用在哪/],
  afterRegistration: ["binance-first-deposit", "binance-referral-code", "binance-fee"],
  afterFees: read("入金费用", "binance-deposit-fee-breakdown"),
});
exchange("okx", {
  focus: read("注册资格", "okx-mainland-eligibility"),
  guide: [jump("注册认证", /欧易怎么注册/), jump("C2C 买币", /C2C 怎么买/), jump("现货买入", /用 USDT 买 BTC/)],
  code: [/手动填邀请码/, read("老户补填", sharedCode, "okx")],
  fees: [/等级按什么升/, /返佣什么时候到账/],
  afterRegistration: ["okx-c2c-buy-usdt", "okx-referral-code", "okx-fee"],
  afterFees: read("C2C 买币", "okx-c2c-buy-usdt"),
});
exchange("bitget", {
  focus: read("地址证明", "bitget-proof-of-address"),
  guide: [jump("注册认证", /注册认证和安全/), jump("充值入金", /外部交易所或钱包转入/), jump("买卖转出", /买卖和转出/)],
  code: [/注册时怎么填邀请码/, read("老户补填", "bitget-referral")],
  fees: [/等级按什么升/, /返佣怎么算/],
  afterRegistration: ["bitget-proof-of-address", "bitget-signup-reward-status", "bitget-referral-code", "bitget-fee"],
  afterFees: read("奖励查询", "bitget-signup-reward-status"),
});
exchange("bybit", {
  focus: read("入金资格", "bybit-deposit-eligibility"),
  guide: [jump("注册认证", /注册认证和安全验证/), jump("链上入金", /链上入金/), jump("现货买卖", /现货买卖和转出/)],
  code: [/确认码已经填好/, read("老户补填", sharedCode, "bybit")],
  fees: [/现货和合约的费率/, /返佣怎么折算/],
  afterRegistration: ["bybit-deposit-eligibility", "bybit-referral-code", "bybit-fee"],
  afterFees: read("账户余额", "bitget-bybit-uta-balances"),
});
exchange("gate", {
  focus: jump("产品区别", /Gate Wallet 和 Gate Card/),
  guide: [jump("注册认证", /注册流程怎么走/), jump("转入 USDT", /USDT 怎么转/), jump("卖出提币", /卖出和提币/)],
  code: [/注册表单里怎么填邀请码/, jump("老户漏填", /老账户漏填/)],
  fees: [/等级按什么升/, /返佣没到账/],
  afterRegistration: ["gate-referral-code", "gate-fee", "crypto-transfer-basics"],
  afterFees: read("转账费用", "usdt-transfer-fees"),
});
exchange("kraken", {
  focus: read("银行提现", "kraken-bank-withdrawal"),
  guide: [jump("注册认证", /注册与实名认证/), jump("充值入金", /银行入金/), jump("银行提现", /提现到众安/)],
  code: [/邀请码应该填在/, jump("老户漏填", /老账户还能补/)],
  fees: [/现货、保证金/, /返佣后等效成本/],
  afterRegistration: ["kraken-referral-code", "kraken-bank-withdrawal", "kraken-fee"],
  afterFees: read("银行提现", "kraken-bank-withdrawal"),
});

// Existing accounts need to verify their original relationship, not register again.
path("binance-referral", [
  jump("查邀请人", /有没有上级邀请人/), jump("新户漏填", /走哪种补绑/),
  jump("重新绑定", /Rebind/), jump("账户召回", /Recall/),
], ["binance-fee", "binance-referral-code"]);
path("bitget-referral", [
  jump("查邀请人", /查原账户/), jump("补填条件", /原账户还能补/),
  jump("确认生效", /确认生效/), read("返佣核对", "bitget-fee"),
], ["bitget-fee", "bitget-signup-reward-status"]);
path(sharedCode, [
  jump("查邀请人", /谁邀请了你/), jump("OKX 补填", /OKX 已注册/),
  jump("Bybit 补填", /Bybit 注册后/), jump("核对结果", /原账户确认结果/),
], ["okx-referral-code", "bybit-referral-code"]);

path("binance-mainland-eligibility", [
  jump("注册资格", /注册资格/), jump("证件选择", /证件签发地/),
  jump("地址证明", /地址证明/), jump("资料更新", /搬家或证件到期/),
], ["kyc-failed", "biance-guide"]);
path("okx-mainland-eligibility", [
  jump("账户状态", /新开户/), jump("认证失败", /实名认证失败/),
  jump("改居住地", /改一次居住地/), jump("联系支持", /怎么问客服/),
], ["kyc-failed", "okx-guide"]);
path("bitget-proof-of-address", [
  jump("材料用途", /哪个页面/), jump("账单要求", /哪一张账单/),
  jump("提交位置", /哪里提交/), jump("退回修改", /退回/),
], ["kyc-failed", "bitget-signup-reward-status"]);
path("bitget-signup-reward-status", [
  jump("参与资格", /奖励和你有关/), jump("任务进度", /没有计入/),
  jump("领取记录", /点了领取/), jump("奖励未到", /奖励还没出现/),
], ["bitget-referral-code", "bitget-referral"]);

path("binance-first-deposit", [
  jump("付款买币", /付款买的/), jump("转入币安", /怎么转到币安/),
  jump("可用余额", /现货可用余额/), jump("未到账", /入金还没到账/),
], ["binance-deposit-fee-breakdown", "binance-p2p-payment-appeal", "crypto-first-spot-trade"]);
path("binance-deposit-fee-breakdown", [
  jump("谁收费用", /到底是谁收/), jump("实际单价", /实际花了多少钱/),
  jump("转入差额", /欧易转出/), jump("报价比较", /哪份报价/),
], ["binance-fee", "usdt-transfer-fees"]);
path("binance-p2p-payment-appeal", [
  jump("查付款", /付出去没有/), jump("订单状态", /等放币/),
  jump("申诉材料", /申诉时要交/), jump("结案确认", /怎么算结案/),
], ["crypto-c2c-freeze", "crypto-c2c-funding"]);
path("crypto-c2c-funding", [
  jump("付款条件", /付款条件/), jump("收币确认", /从付款到收币/),
  jump("现货余额", /现货页面/), read("申诉流程", "binance-p2p-payment-appeal"),
], ["binance-first-deposit", "binance-p2p-payment-appeal", "crypto-c2c-freeze"]);
path("exchange-yield-mechanics", [
  jump("活期定期", /活期还是定期/), jump("申购确认", /申购前/),
  jump("奖励去向", /奖励发到哪里/), jump("赎回到账", /赎回完成后/),
], ["binance-fee", "crypto-cost-and-profit"]);
path("okx-c2c-buy-usdt", [
  jump("付款方式", /付款方式/), jump("确认付款", /我已付款/),
  jump("现货余额", /现货页还显示/), jump("订单申诉", /从哪儿申诉/),
], ["okx-to-bitget-usdt", "crypto-first-spot-trade", "crypto-c2c-freeze"]);
path("bybit-deposit-eligibility", [
  jump("入金资格", /看到充值地址/), jump("收款地址", /收款地址核到/),
  jump("未到账", /钱已发出/), jump("可用余额", /现货可用/),
], ["bitget-bybit-uta-balances", "crypto-explorer-reading"]);
path("kraken-bank-withdrawal", [
  jump("收款条件", /能提哪种币/), jump("众安美元", /众安收美元/),
  jump("iFAST 欧元", /iFAST 收欧元/), jump("未到账", /银行没到账/),
], ["zhongan-intro", "ifast-guide"]);

// Shared guides have two subjects. Continue the transfer or balance check first.
path("okx-to-bitget-usdt", [
  jump("收款信息", /收款信息/), jump("提币记录", /提币记录/),
  jump("可用余额", /可用余额/), jump("未到账", /还没到账/),
], ["crypto-explorer-reading", "usdt-transfer-fees"]);
path("bitget-vs-bybit-uta", [
  jump("账户余额", /余额显示不足/), jump("保证金模式", /逐仓/),
  jump("核对欠款", /欠款/), read("划转记录", "bitget-bybit-uta-balances"),
], ["bitget-bybit-uta-balances", "crypto-spot-futures"]);
path("bitget-bybit-uta-balances", [
  jump("查余额", /余额分别/), jump("可用金额", /现货只能用/),
  jump("撤单解冻", /撤单后/), jump("划转记录", /划转窗口/),
], ["bitget-vs-bybit-uta", "crypto-first-spot-trade"]);

export const exchangeLearningIds = Array.from(paths.keys());

export function getArticleShortcuts(
  id: string,
  toc: readonly { id: string; level: number; text: string }[],
  articles: readonly { id: string }[],
) {
  return (paths.get(id)?.shortcuts ?? []).flatMap(item => {
    if ("heading" in item) {
      // Resolve against the visible H2s, even if earlier subheadings were moved.
      const heading = toc.find(h => h.level === 2 && item.heading.test(h.text));
      return heading ? [{ label: item.label, href: "#" + heading.id }] : [];
    }
    if (!Object.hasOwn(articleUrlRegistry, item.articleId) || !articles.some(a => a.id === item.articleId)) return [];
    const fragment = item.brand ? guideChapter(item.articleId, item.brand) : "";
    return [{ label: item.label, href: getArticleRoute({ id: item.articleId }) + fragment }];
  });
}

function topic(id: string) {
  return getArticleLearningProfile(id)?.tagIds.find(tag => tag.startsWith("topic-"));
}

export function getProductContinuationIds(articleId: string) {
  const curated = paths.get(articleId);
  if (curated) return [...curated.next];
  // A product page can also list other banks, comparisons and shared lessons.
  // Conversely a single brand can run both a card and an exchange.
  const subject = topic(articleId);
  if (!subject) return [];
  const products = getPlatformsForArticle(articleId).filter(p => topic(p.mainArticleId) === subject);
  if (products.length !== 1) return [];
  const [product] = products;
  const ids = new Set([product.mainArticleId]);
  for (const section of product.sections) {
    if (section.shared || section.id === "offers") continue;
    for (const id of section.articleIds) if (topic(id) === subject) ids.add(id);
  }
  ids.delete(articleId);
  return [...ids];
}
