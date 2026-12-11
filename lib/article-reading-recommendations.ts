import type { ArticleListItem } from "./articles";
import footerCurationData from "./article-footer-curation.json";

type FooterCuration = {
  mode: string;
  articles: { id: string; label: string; reason: string }[];
  series: { id: string; reason: string }[];
};
const footerCuration: Record<string, FooterCuration> = footerCurationData;
const getFooterCuration = (id: string) => Object.hasOwn(footerCuration, id) ? footerCuration[id] : undefined;
import { articleSeries } from "./article-library";
import { getArticleSeries, getPrimaryArticleSeries, getSeriesArticleHref, getSeriesOverviewHref, getSeriesReadingState } from "./article-series";
import { getSeriesRecommendations } from "./series-recommendations";
import { getSeriesAvailability } from "./article-library-filters";
import { getArticleRoute } from "./article-routes";
import { getArticleLearningProfile, getArticleTags, getArticleTagHref } from "./article-learning-catalog";
import { articleCategoryIcons } from "./article-icons";
import { registrationChannels, type ChannelId } from "./registration-channels";

export type ReadingRecommendation = Pick<ArticleListItem, "id" | "categoryId" | "title" | "summary" | "readTime" | "coverImage"> & {
  iconSrc?: string;
  source: "series-next" | "editorial" | "series-previous" | "related-series" | "tag-match";
  href: string;
  label: string;
  reason: string;
  question: string;
  solution: string;
};

const introductions: Record<string, string> = {
  broker: "继续了解账户选择、开户准备与资金入账。",
  bank: "串起账户准备、跨境收付款与后续使用。",
  crypto: "按自己的需要继续了解注册、账户安全与平台使用。",
  vcard: "继续比较开卡条件、充值方式与支付场景。",
  onchain: "进一步了解产品结构、资金路径与使用条件。",
  predict: "补充交易机制、账户准备与风险认识。",
  index: "把指数概念、购买方式和长期持有串起来看。",
  simcard: "继续了解境外手机号的开通、使用与维护。",
  ai: "接着了解工具选择、账号准备与实际使用。",
  outside: "补齐海外账号、通信与常用工具的准备。",
};

const connections: Record<string, { id: string; label: string; reason: string }[]> = {
  "binance-referral-code": [
    { id: "biance-guide", label: "尚未注册 · 币安操作图解", reason: "本人服务资格已确认、准备注册时，对照账户创建与实名步骤，核对邀请信息和账户状态。" },
    { id: "binance-referral", label: "已有账户 · 查询补绑", reason: "注册后才发现漏填时，用原账户查邀请归属，再按使用记录选择适用入口，不重新开户。" },
    { id: "binance-fee", label: "核对返现 · 成交与费用", reason: "已有成交时，分开查实际扣费和返现记录，核对币种与发放时间，不拿入金金额计算返佣。" },
    { id: "crypto-account-security", label: "注册完成后 · 保护原账户", reason: "核对邀请信息后，配置登录验证、提币保护与备用恢复方式，避免把账户凭证交给代办人员。" },
  ],
  "bitget-referral-code": [
    { id: "bitget-exchange", label: "准备注册 · 核对交易所账户", reason: "确认本人地区和所用实体允许后，继续看 Bitget 交易所的认证、资金记录与现货入口。" },
    { id: "bitget-referral", label: "漏填或填错 · 查原 UID", reason: "已有账户先请官方核对现有邀请人和可用处理入口，分清工单受理与归属实际更新。" },
    { id: "bitget-fee", label: "已有成交 · 核对返佣成本", reason: "用成交明细和实际返还记录算成本，区分手续费返佣、服务群门槛及其他费用。" },
    { id: "bitget-signup-reward-status", label: "若查的是新人奖励", reason: "邀请关系确认后，若仍找不到新手券或任务奖励，分别核对领取资格、任务状态和奖励去向。" },
  ],
  "okx-referral-code": [
    { id: "okx-guide", label: "新账户 · 欧易注册与认证", reason: "确认所属实体及本人资格后，对照欧易注册、身份认证和资金账户的具体步骤。" },
    { id: "okx-bybit-missing-referral-code", label: "已经注册 · 进入 OKX 分支", reason: "先查原账户归属，再核普通推荐与地区联盟入口；不套用文中 Bybit 的补填条件。" },
    { id: "okx-fee", label: "核对权益 · 实际费用", reason: "按本人实体与产品对照成交扣费、返还记录和等效成本，不把其他邀请体系的权益加进来。" },
    { id: "crypto-account-security", label: "账户启用前 · 登录与恢复", reason: "邀请信息核对完成后，检查验证器和备用恢复资料，再使用本人获准的账户功能。" },
  ],
  "bybit-referral-code": [
    { id: "bybit-guide", label: "准备使用 · 资格与账户", reason: "先核本人服务资格，再回原教程找认证、资金账户和活动入口，历史奖励不代表当前可领。" },
    { id: "okx-bybit-missing-referral-code", label: "已有账户 · 进入 Bybit 分支", reason: "依据原注册时间、已有归属与码类型核对联盟入口，提交后仍要查原账户的结果。" },
    { id: "bybit-fee", label: "已有成交 · 分开查费用和券", reason: "对照实际成交手续费与返还记录，不把新手券面值当成现金，也不为核验返佣另做交易。" },
    { id: "bybit-deposit-eligibility", label: "准备转入 · 先核充值资格", reason: "取得邀请码不代表充值获准，转入前还要检查真实居住地、所属实体与原账户当前权限。" },
  ],
  "gate-referral-code": [
    { id: "gate-exchange-guide", label: "继续使用 · Gate 原教程", reason: "符合本人服务条件后，按账户准备、链上入金和现货步骤继续；卡片邀请另按产品核对。" },
    { id: "gate-fee", label: "返还没对上 · 核查原记录", reason: "已有交易时，分别核邀请归属、适用权益和实际费用，保留同一笔成交与返还记录。" },
    { id: "crypto-account-security", label: "账户准备 · 登录与恢复", reason: "需要联系客服或使用资金前，检查官方入口、验证方式和恢复资料，登录凭证由本人保管。" },
    { id: "crypto-cost-and-profit", label: "已有交易 · 复算净结果", reason: "拿已有成交、手续费和资产变化复算实际盈亏，将邀请返还与买卖利润分别记账。" },
  ],
  "kraken-referral-code": [
    { id: "kraken-guide", label: "核对账户 · Kraken 与 Pro", reason: "准备使用账户时，对照注册、认证与资金入口；邀请关系、产品资格和实际功能分别确认。" },
    { id: "kraken-fee", label: "算清成本 · 按实际档位核账", reason: "有成交记录后，按实际产品、扣费与返还记录复算成本，将银行出金费用另行核对。" },
    { id: "crypto-account-security", label: "账户可用后 · 安全准备", reason: "核验合作信息后，检查登录保护和备用恢复方式；密码、验证码和密钥不随 UID 交给他人。" },
    { id: "kraken-bank-withdrawal", label: "需要银行提现时", reason: "确需提取法币且双方账户支持时，另查银行通道与实际到账；手续费返还不等于银行出金免费。" },
  ],
  "okx-bybit-missing-referral-code": [
    { id: "crypto-account-security", label: "处理原账户后 · 检查安全", reason: "归属确认后，检查登录验证、提币保护与换机恢复；查询邀请关系本身不需要转账或下单。" },
    { id: "okx-fee", label: "使用 OKX · 核对费用", reason: "欧易用户依据本人所属实体和已有成交记录，分开核对扣费与实际返还，不把归属更新当作已到账。" },
    { id: "bybit-fee", label: "使用 Bybit · 核对费用", reason: "Bybit 用户按实际产品与账单核对费用、返还和新手券，避免把另一个平台的口径混入。" },
    { id: "crypto-cost-and-profit", label: "费用查清后 · 核实际盈亏", reason: "已有交易时，将扣费、实际返还与买卖损益分开核对，不能仅凭账户总余额判断邀请权益或交易收益。" },
  ],
  "bitget-signup-reward-status": [
    { id: "crypto-cost-and-profit", label: "记录找齐后 · 算清实际盈亏", reason: "将已有成交、手续费和资金变化逐笔对齐，区分奖励入账与交易利润，不按卡券面值估算现金收益。" },
    { id: "bitget-referral", label: "若查的是渠道关系", reason: "如果问题是注册时有没有挂上邀请人，回原 UID 查询与补绑教程；任务未完成不等于没有邀请关系。" },
    { id: "bitget-fee", label: "若查的是手续费返佣", reason: "要核对成交后的手续费返还时，用原成交明细与返还记录算账，不用新人任务进度替代。" },
    { id: "bitget-exchange", label: "找不到入口 · 回查原教程", reason: "需要定位交易所认证、资金账户或活动入口时，回综合教程对照；历史活动画面不代表当前奖励资格。" },
  ],
  "binance-review": [
    { id: "binance-mainland-eligibility", label: "决定是否使用前 · 核对资格", reason: "了解产品后，先按真实居住地、证件与所需功能核对服务范围；能打开页面不等于可以开户。" },
    { id: "crypto-buying-platforms", label: "还在选择 · 比较入口", reason: "按资金来源和资产保管方式比较购买入口，再判断交易所是否符合自己的用途。" },
    { id: "biance-guide", label: "资格明确后 · 注册图解", reason: "本人已确认符合开户与产品条件时，对照币安实拍核对账户创建、实名和安全设置。" },
    { id: "binance-fee", label: "还在比较 · 核对费用口径", reason: "按准备使用的现货、合约或提币功能分别了解费用，再区分名义费率、实际扣费与返现。" },
  ],
  "binance-mainland-eligibility": [
    { id: "biance-guide", label: "资格明确后 · 对照币安账户", reason: "只有本人资格和所需功能已确认时，再对照币安注册认证图；仍受限就留在原账户核验，不转钱测试。" },
    { id: "kyc-failed", label: "可以提交但审核未过", reason: "已确认可申请却收到补件或退回提示时，按证件、人脸和地址分别检查本次材料。" },
    { id: "crypto-account-security", label: "账户可用后 · 安全准备", reason: "先检查验证器、通行密钥与换机恢复，确认自己能持续控制账户，再考虑入金。" },
    { id: "binance-review", label: "先了解产品 · 分清功能", reason: "仍在判断用途时，回看币安的账户、交易与资金功能；产品介绍不能替代本人服务资格核验。" },
  ],
  "binance-first-deposit": [
    { id: "crypto-first-spot-trade", label: "余额可用后 · 第一笔现货", reason: "确认这笔 USDT 已入账且现货余额可用后，继续看限价、市价、部分成交和撤单怎样核对。" },
    { id: "crypto-explorer-reading", label: "已转出但仍未入账", reason: "已有 TxID 时，用同一笔记录核对链上确认和接收平台记账，避免重复转出。" },
    { id: "crypto-c2c-funding", label: "已付款但还没收币", reason: "法币付款订单尚未完成时，回原订单检查放币、付款凭证和申诉入口。" },
    { id: "binance-fee", label: "到账以后 · 分开核费用", reason: "入金完成后，如要交易或再次转出，按对应功能核手续费；充值余额不能用来直接计算交易返佣。" },
  ],
  "okx-guide": [
    { id: "okx-c2c-buy-usdt", label: "需要入金 · 欧易订单核对", reason: "本人地区、账户与付款工具均允许 C2C 时，跟欧易原单核对付款、放币和资金账户到账；已有可用币可直接看现货。" },
    { id: "crypto-first-spot-trade", label: "已有可用余额 · 现货订单", reason: "准备下单或想复核成交时，用独立算例区分挂单、部分成交、撤单和资产变化。" },
    { id: "kyc-failed", label: "实名还未通过", reason: "仍在审核或收到补件要求时，先处理原认证，不因看完注册教程就继续入金。" },
    { id: "okx-fee", label: "准备交易 · 查实际费用", reason: "按所属实体和所用产品检查费率、成交扣费及返还记录，把交易成本与充值金额分开。" },
  ],
  "bybit-guide": [
    { id: "bybit-deposit-eligibility", label: "转入之前 · 核对原账户", reason: "准备向 Bybit 转入时，先确认真实居住地、服务实体和充值权限；旧地址可见也不能代替资格核对。" },
    { id: "crypto-account-security", label: "入金前 · 登录与恢复", reason: "账户符合服务条件后，检查验证器、提币保护和备用恢复方式，不用转账验证安全设置。" },
    { id: "okx-bybit-missing-referral-code", label: "已有账户 · 查询邀请关系", reason: "忘填邀请码时，进入文中的 Bybit 分支，先查原归属，再核联盟码补填条件，不照搬 OKX 的规则。" },
    { id: "bybit-fee", label: "已有订单 · 核查成本", reason: "对照实际产品、订单和扣费记录核对费用；任务券、手续费返还与现金余额分别计算。" },
  ],
  "bybit-deposit-eligibility": [
    { id: "crypto-explorer-reading", label: "已经发出 · 查原笔转账", reason: "已发出加密资产且有 TxID 时，核对链上记录与 Bybit 充值状态；受限账户仍通过原平台处理，不追加转账。" },
    { id: "crypto-account-security", label: "获准使用后 · 安全准备", reason: "尚未转入且资格已经明确时，先检查登录验证和恢复资料，再考虑本人允许的资金操作。" },
    { id: "bybit-guide", label: "需要定位 · 原账户入口", reason: "回 Bybit 综合教程找认证、资金账户和 UTA 的位置，充值权限仍按本人账户逐项确认。" },
    { id: "crypto-transfer-basics", label: "尚未转出 · 核对网络地址", reason: "只有服务资格与充值权限均已确认、确需转入时，再检查两端币种、网络、地址和到账条件。" },
  ],
  "bitget-proof-of-address": [
    { id: "crypto-account-security", label: "核验完成后 · 安全准备", reason: "地址与所需功能都确认可用后，先检查登录、提币保护和备用验证，再考虑入金。" },
    { id: "kyc-failed", label: "仍被退回 · 对照失败原因", reason: "如果材料仍被拒，按证件、人脸和地址分别排查；有待办时继续处理原核验。" },
    { id: "bitget-exchange", label: "回到 Bitget 操作教程", reason: "需要找原账户入口时，对照综合教程里的注册、认证与账户检查画面。" },
    { id: "crypto-transfer-basics", label: "准备充值 · 检查两端信息", reason: "地址核验与充值资格都确认通过后，确需链上转入时再检查网络、充值地址及接收端记录。" },
  ],
  "okx-mainland-eligibility": [
    { id: "okx-guide", label: "资格明确后 · 对照原账户", reason: "仅在本人资格和所需功能已确认时，对照欧易综合教程核对邮箱、身份与账户状态；仍受限就继续原核验。" },
    { id: "kyc-failed", label: "补件仍未通过", reason: "已确认可提交材料却仍被拒时，按本次失败提示检查证件、人脸和地址。" },
    { id: "crypto-account-security", label: "账户可用后的准备", reason: "入金前核对验证器、通行密钥与换机恢复，确认自己能持续控制账户。" },
    { id: "okx-fee", label: "功能获准后 · 了解成本", reason: "确认本人所用实体及产品可用后，再查对应费率、扣费与返还口径；费用说明不代表开户资格。" },
  ],
  "okx-c2c-buy-usdt": [
    { id: "crypto-first-spot-trade", label: "已收到 USDT · 看第一笔现货单", reason: "确认本次资金到账、交易余额可用后，再学习下单、部分成交、撤单与成交记录。" },
    { id: "crypto-c2c-freeze", label: "付款账户受到限制", reason: "如果银行卡或支付账户受限，分清银行限制、平台风控与订单争议，找对应处理入口。" },
    { id: "okx-to-bitget-usdt", label: "需要转到另一平台", reason: "计划把已有 USDT 从欧易转往 Bitget 时，另核两端资格、网络与到账记录。" },
    { id: "okx-fee", label: "已收币后 · 了解后续费用", reason: "准备现货买卖或链上转出时，分别核对应费用，不把 C2C 报价与交易手续费混为一项。" },
  ],
  "gemini-membership": [
    { id: "gamsgo-guide", label: "比较订阅方式", reason: "如果还在比较第三方订阅，先看共享或独立交付、续费与售后如何区别于官方账号。" },
  ],
  "tokenized-us-stocks": [
    { id: "us-stock-platform-comparison", label: "继续比较 · 持有权利", reason: "将代币化产品与券商股票、人民币基金放在一起，比较资产权利和资金路径。" },
  ],
  "collective-ipo-guide": [
    { id: "galaxy-etf-guide", label: "账户准备 · 银河证券", reason: "如需了解银河证券账户，可另查开户材料、申请条件与费用；开户教程不代表取得打新资格。" },
  ],
  "kyc-failed": [
    { id: "bitget-proof-of-address", label: "继续排查 · 地址补件", reason: "卡在地址证明时，用 Bitget 的账单示例检查姓名、地址、日期和上传入口；其他平台需另核材料要求。" },
    { id: "okx-mainland-eligibility", label: "提示地区不支持", reason: "若用的是欧易，先区分服务资格与资料问题，再按新开户、旧账户补件或居住地变更核对。" },
    { id: "crypto-account-security", label: "认证通过以后", reason: "准备入金前，检查登录、提币保护与备用验证，并了解换手机后的恢复方式。" },
    { id: "binance-mainland-eligibility", label: "使用币安 · 核对服务范围", reason: "若币安提示地区或功能限制，按真实居住地、证件和所需服务核资格，不靠反复重传材料解决。" },
  ],
  "ucard-subscribe-chatgpt": [
    { id: "chatgpt-how-to-subscribe", label: "建议下一步 · 官网结账", reason: "卡片准备好后，核对官网付款入口和账单资料。" },
    { id: "chatgpt-which-card", label: "先选好卡", reason: "按申请资格和支付用途选择开卡教程。" },
    { id: "ucard-comparison", label: "算清成本", reason: "把开卡、充值和消费费用放在一起比较。" },
  ],
  "chatgpt-how-to-subscribe": [
    { id: "chatgpt-which-card", label: "核对支付准备", reason: "付款之前检查卡片与资格。" },
    { id: "ucard-comparison", label: "费用比较", reason: "比较订阅所用卡片的实际费用。" },
    { id: "claude-how-to-subscribe", label: "其他 AI 订阅", reason: "需要 Claude 时，再了解其套餐与结账步骤。" },
  ],
  "chatgpt-which-card": [
    { id: "chatgpt-how-to-subscribe", label: "建议下一步 · 官网结账", reason: "选定并备好卡片后，再进入官网订阅。" },
    { id: "ucard-comparison", label: "费用比较", reason: "把长期使用成本一起算清。" },
  ],
  "crypto-first-steps": [
    { id: "how-to-buy-bitcoin", label: "接着操作 · 购买比特币", reason: "理解资产与账户后，对照注册到买入的图解。" },
    { id: "crypto-market-basics", label: "理解价格", reason: "分开认识单价、市值和可成交数量。" },
    { id: "crypto-transfer-basics", label: "转账准备", reason: "已有资产时，学习核对网络、地址与到账。" },
  ],
  "december-2026-account-rewards": [
    { id: "zhifu", label: "开户教程 · 致富", reason: "先看清条件，再阅读长期操作教程。" },
    { id: "futu-broker", label: "开户教程 · 复星", reason: "按账户用途核对申请准备。" },
    { id: "kraken-guide", label: "使用教程 · Kraken", reason: "按实际需要了解认证和资金通道。" },
  ],
  "kraken-december-2026": [
    { id: "kraken-guide", label: "开户与出入金 · Kraken 实拍教程", reason: "从实名认证和资金入口开始，按需要对照稳定币充值或本人银行提现的步骤。" },
  ],
  "bank-account-preparation": [
    { id: "bank-fx-transfer-cost", label: "下一课 · 算清汇款成本", reason: "把账户费用继续拆成汇率、汇出费和途中扣费，用同一笔预算比较。" },
    { id: "hk-bank-comparison", label: "选择账户 · 香港银行", reason: "明确用途和材料后，再比较具体银行的开户方式与服务。" },
  ],
  "bank-fx-transfer-cost": [
    { id: "bank-broker-funding-details", label: "准备入金 · 资料核对", reason: "算清成本后，继续匹配币种、通道、收款主体与附言。" },
  ],
  "bank-broker-funding-details": [
    { id: "ifas-fuxing", label: "配套图解 · 复星入金", reason: "符合账户条件时，对照众安或 iFAST 入金复星的实际步骤。" },
    { id: "us-stock-money-status", label: "查到账 · 资金状态", reason: "区分银行汇出、券商入账、交易可用与可提取，保留对应记录。" },
  ],
  "hk-bank-comparison": [
    { id: "bank-account-preparation", label: "开户准备 · 主体与材料", reason: "选定银行前，核对签约主体、真实申请材料与账户启用条件。" },
    { id: "bank-fx-transfer-cost", label: "费用比较 · 整笔成本", reason: "不只比较月费，把换汇、汇款与净到账放在同一预算下计算。" },
  ],
  "qqq-buying-walkthrough": [
    { id: "us-stock-first-order", label: "下单细节 · 第一笔订单", reason: "继续核对报价、限价、有效期与实际成交记录。" },
    { id: "index-qa-2", label: "买入以后 · 持有检查", reason: "完成购买后，检查投入节奏、资金安排与回撤应对。" },
  ],
  "nasdaq-investment-guide": [
    { id: "qqq-buying-walkthrough", label: "接着操作 · 纳指买入图解", reason: "选好购买路径后，用真实界面串起开户、入金、下单与费用。" },
  ],
  "crypto-buying-platforms": [
    { id: "crypto-account-security", label: "下一课 · 账户安全", reason: "在入金之前，先准备登录保护、备用验证与换机恢复。" },
    { id: "biance-guide", label: "配套图解 · 币安", reason: "符合本人服务资格后，再查阅注册与账户操作图。" },
  ],
  "crypto-c2c-funding": [
    { id: "crypto-first-spot-trade", label: "下一课 · 现货买卖", reason: "用连续的假设账户走完买入、部分成交、撤单与卖出。" },
    { id: "crypto-c2c-freeze", label: "遇到限制 · 冻卡核对", reason: "区分银行或支付账户限制与交易所订单问题，找到对应处理入口。" },
    { id: "crypto-transfer-basics", label: "准备转出 · 到账核对", reason: "需要链上转出时，核对网络、最低金额、手续费和接收条件。" },
  ],
  "crypto-spot-futures": [
    { id: "crypto-first-spot-trade", label: "回到主线 · 现货实操", reason: "分清产品之后，用普通现货订单核对实际成交和余额。" },
    { id: "crypto-first-steps", label: "回看基础 · 资产与账户", reason: "把余额、资产数量和控制权限重新对应起来。" },
  ],
  "crypto-transfer-basics": [
    { id: "crypto-explorer-reading", label: "下一课 · 链上查账", reason: "从交易哈希查状态、接收方、代币与费用，再核对平台记账。" },
    { id: "crypto-buying-platforms", label: "回看入口选择", reason: "按实际资金来源和保管需求重新检查平台与钱包。" },
    { id: "bitget-exchange", label: "配套图解 · 跨平台转入", reason: "用已有平台图解对照充币、提币和到账记录的位置。" },
  ],
  "crypto-market-basics": [
    { id: "crypto-stablecoin-basics", label: "下一课 · 稳定币", reason: "继续区分稳定币的锚定目标、市场价格与赎回条件。" },
  ],
  "crypto-stablecoin-basics": [
    { id: "crypto-buying-platforms", label: "下一课 · 购买入口", reason: "认清要取得的资产，再按资金和资格选择入口。" },
  ],
  "crypto-explorer-reading": [
    { id: "crypto-wallet-first-use", label: "下一课 · 钱包使用", reason: "理解链上记录之后，学习钱包备份、恢复和收发币。" },
  ],
  "crypto-practice-check": [
    { id: "crypto-cost-and-profit", label: "回看 · 盈亏计算", reason: "可用余额与利润混淆时，回到成交金额和费用逐笔核对。" },
    { id: "crypto-wallet-permissions", label: "回看 · 权限判断", reason: "再区分连接、授权和签名改变了哪些权限。" },
  ],
  "crypto-account-security": [
    { id: "crypto-c2c-funding", label: "下一课 · 入金核对", reason: "做好账户与恢复准备后，再学习付款、收币和可用余额。" },
  ],
  "crypto-first-spot-trade": [
    { id: "crypto-cost-and-profit", label: "下一课 · 算清盈亏", reason: "把成交记录里的数量、价格和费用转换成可复算的成本。" },
    { id: "crypto-spot-futures", label: "按需专题 · 产品区别", reason: "遇到保证金或杠杆字段时，先确认是否进入了另一类产品。" },
  ],
  "crypto-cost-and-profit": [
    { id: "crypto-selling-and-cashout", label: "下一课 · 卖币回款", reason: "将 USDT 账面收益与最终法币收款接起来核对。" },
  ],
  "crypto-selling-and-cashout": [
    { id: "kraken-guide", label: "银行出金 · Kraken 图解", reason: "准备把加密资产换成法币并转至本人银行时，对照注册、入金和众安／iFAST 提现步骤。" },
    { id: "crypto-transfer-basics", label: "下一课 · 链上转账", reason: "需要移动资产时，学习网络、地址和发送到接收的三段记录。" },
    { id: "crypto-c2c-freeze", label: "遇到限制 · 账户排查", reason: "法币账户异常时，分清银行限制与平台订单争议。" },
  ],
  "crypto-wallet-first-use": [
    { id: "crypto-wallet-permissions", label: "下一课 · 钱包权限", reason: "收发币之后，再分清连接网站、授权与签名各自改变什么。" },
  ],
  "crypto-wallet-permissions": [
    { id: "crypto-practice-check", label: "下一课 · 综合练习", reason: "用新的算账和权限场景检查能否独立核对结果。" },
    { id: "crypto-wallet-first-use", label: "回看 · 钱包恢复", reason: "重新检查哪些凭证能控制账户，以及备份覆盖哪些地址。" },
  ],
  "us-stock-account-basics": [
    { id: "us-stock-first-order", label: "下一课 · 第一笔订单", reason: "看懂资金后，继续核对报价、订单条件与成交状态。" },
    { id: "us-stock-money-status", label: "资金问题 · 到账与结算", reason: "区分账户记账、可交易与可提取，查清资金停在哪一步。" },
  ],
  "us-stock-first-order": [
    { id: "us-stock-money-status", label: "下一课 · 资金状态", reason: "把成交后的结算与银行回款接起来看。" },
    { id: "us-stock-account-basics", label: "下单准备 · 购买力", reason: "出现资金不足或借款提示时，回到账户和币种明细。" },
  ],
  "us-stock-money-status": [
    { id: "us-guide", label: "回到全流程", reason: "把资金状态与开户、入金、下单及退出连接起来。" },
    { id: "us-stock-account-basics", label: "配套基础 · 账户余额", reason: "分清账上资产、实际现金与可交易额度。" },
  ],
  "us-guide": [
    { id: "us-stock-platform-comparison", label: "先选路线 · 平台比较", reason: "比较证券账户、人民币基金和链上产品的资产权利与资金要求。" },
    { id: "bit-account-guide", label: "配套操作 · BIT 开户与入金", reason: "按图查看证券开户、银行电汇与稳定币划转的入口。" },
    { id: "BBAE", label: "配套操作 · 美资券商", reason: "继续核对 BBAE 的开户材料、同名入金和渠道奖励条件。" },
    { id: "ifas-fuxing", label: "配套操作 · 港资券商入金", reason: "查看众安与 iFAST 资金转入复星的具体图解。" },
  ],
  "us-stock-platform-comparison": [{ id: "us-guide", label: "配套实操 · 美股投资", reason: "选定账户后，把银行入金、首笔订单与卖出出金接起来。" }],
  "bit-account-guide": [{ id: "bit-comparison", label: "接着读 · BIT 系列第二篇", reason: "比较不同券商的费用、资金路径与适用场景。" }],
  "bit-comparison": [{ id: "bit-account-guide", label: "配套教程 · BIT 开户", reason: "选好平台后，按图了解开户、认证和入金步骤。" }],
  "futu-broker": [{ id: "ifas-fuxing", label: "配套教程 · 复星入金", reason: "接着查阅众安与 iFAST 转账到复星的步骤。" }],
  "ifas-fuxing": [{ id: "futu-broker", label: "开户准备", reason: "尚未开通证券账户时，先核对开户材料与条件。" }],
  "biance-guide": [
    { id: "binance-first-deposit", label: "账户准备好后 · 第一笔入金", reason: "资格、实名与安全准备都完成后，按钱所在的位置选择法币、外部 USDT 或站内划转，并核对可用余额。" },
    { id: "crypto-first-spot-trade", label: "已经到账 · 核对现货订单", reason: "现货已有可用余额时，直接学习限价、市价与成交记录，不必重复入金。" },
    { id: "kyc-failed", label: "认证仍未通过", reason: "收到材料退回或补件提示时，先在原认证中核对原因，再判断账户功能是否可用。" },
    { id: "crypto-account-security", label: "操作前 · 检查账户保护", reason: "注册认证完成后，再检查登录验证、提币保护和备用恢复方式，避免换机时失去账户控制。" },
  ],
  "binance-referral": [
    { id: "binance-fee", label: "归属明确后 · 查实际费用", reason: "原账户确认归属后，再用已有成交和返现记录核对适用权益，不把申请回执当成返现到账。" },
    { id: "binance-first-deposit", label: "尚未入金 · 选择本人路径", reason: "仅在补绑结果、服务资格和账户准备已明确且确有资金需求时，按钱所在位置继续核对第一笔入金。" },
    { id: "crypto-account-security", label: "继续使用前 · 安全检查", reason: "保存原申请结果后，检查验证器与备用恢复资料，不为证明绑定成功专门交易。" },
    { id: "crypto-cost-and-profit", label: "已有交易 · 分清返现与利润", reason: "把原账户的买入成本、卖出收入和实际手续费分别核对，不将补绑后的返现直接当作交易盈利。" },
  ],
  "bitget-exchange": [
    { id: "crypto-first-spot-trade", label: "入账可用后 · 核对现货成交", reason: "账户与资金均确认可用后，用独立算例核对订单、部分成交、撤单和余额，不把提交成功当作买入完成。" },
    { id: "okx-to-bitget-usdt", label: "资金在欧易 · 查转入步骤", reason: "确需从本人欧易账户转入 Bitget 时，先核两端资格，再对充值网络、发送记录与实际入账。" },
    { id: "bitget-proof-of-address", label: "遇到补件 · 地址证明", reason: "Bitget 要求地址材料时，先核姓名、地址、出具日期和允许的文件，再从原审核入口提交。" },
    { id: "bitget-fee", label: "已有成交 · 对照费用记录", reason: "在原成交明细中核对手续费及实际返还，区分交易所账户费用与其他产品的收费。" },
  ],
  "gate-exchange-guide": [
    { id: "crypto-cost-and-profit", label: "完成成交后 · 算清实际成本", reason: "拿已有成交数量、均价与实际费用复算成本和盈亏，区分买卖结果与充值造成的余额增加。" },
    { id: "crypto-explorer-reading", label: "遇到问题 · 充值没到账", reason: "链上已经成功时，再用 TxID 和接收端记录定位到账环节。" },
    { id: "crypto-first-spot-trade", label: "继续练习 · 现货订单", reason: "用独立示例理解限价、市价、部分成交和撤单。" },
    { id: "gate-fee", label: "核对账单 · Gate 费用", reason: "已有 Gate 记录时，按交易、提现及其他产品分别查费用，避免把卡片收费或返还混入现货账单。" },
  ],
  "bitget-referral": [
    { id: "bitget-fee", label: "归属查明后 · 对照原费用", reason: "用同一 UID 的已有成交和返还记录检查实际权益，工单已受理不代表返佣已生效。" },
    { id: "bitget-signup-reward-status", label: "还在找新人奖励", reason: "若想查的是新手礼或任务券，另到福利中心核资格、领取状态和奖励去向，不与邀请归属混查。" },
    { id: "crypto-account-security", label: "保留原账户 · 检查安全", reason: "联系支持后复核登录与恢复方式，密码、验证码和验证器密钥继续由本人保管。" },
    { id: "crypto-cost-and-profit", label: "已有交易 · 对齐成本记录", reason: "归属与返还记录确认后，再用原成交数量、价格和费用算实际盈亏，避免把转入资金算作利润。" },
  ],
  "kraken-guide": [
    { id: "kraken-bank-withdrawal", label: "需要回银行 · 逐笔核对提现", reason: "有可提现法币且平台与本人银行均支持这条路线时，对照众安美元或 iFAST 欧元记录，查最终实收。" },
    { id: "bank-fx-transfer-cost", label: "转账前 · 比较成本", reason: "把兑换价差、提现费和收款扣费放在同一笔转账里核对。" },
    { id: "crypto-transfer-basics", label: "加密入金 · 核对到账", reason: "从其他平台转入前，核对两端网络、地址与实际到账记录。" },
    { id: "kraken-fee", label: "交易与兑换 · 核实际成本", reason: "在进入银行提现前，先区分 Kraken 与 Pro 的费用口径、实际成交和返还，避免重复计入成本。" },
  ],
  "kraken-bank-withdrawal": [
    { id: "bank-fx-transfer-cost", label: "收到款项后 · 核对总成本", reason: "将兑换、平台提现和银行扣款放到同一笔账核对，区分报价、预计汇出与银行实收，避免重复计算费用。" },
    { id: "kraken-guide", label: "回查入口 · Kraken 原教程", reason: "需要定位原来的账户、兑换或提现入口时，再对照综合教程；历史界面不代替当前功能与资格。" },
    { id: "crypto-selling-and-cashout", label: "补齐基础 · 卖出与到账", reason: "若还分不清币已卖出、法币可提和银行入账，先把这三个结果与各自记录对应起来。" },
    { id: "kraken-fee", label: "回查上游 · 兑换与交易费", reason: "银行实收之外，若还要核对先前卖币或兑换成本，回 Kraken 费用教程查对应产品和原成交记录。" },
  ],
};

// These reviewed guides are alternatives in a product directory, not consecutive tasks.
// Direct article visits follow their task; an explicitly selected series keeps its order.
const standaloneProductGuides = new Set([
  "biance-guide", "okx-guide", "bitget-exchange", "bybit-guide", "kraken-guide",
  "binance-referral", "bitget-referral",
]);

/** Recommend public metadata only; links still go through normal access checks. */
// Editorial bridges where a shared keyword alone is not a useful learning sequence.
const learningConnections: Record<string, string[]> = {
  "nvidia-business-earnings": ["gpu-asic-industry", "cloud-capex-supplier-revenue", "quarterly-company-checklist"],
  "broadcom-business-earnings": ["gpu-asic-industry", "cloud-capex-supplier-revenue", "quarterly-company-checklist"],
  "micron-business-earnings": ["memory-hbm-dram-nand", "sk-hynix-history", "quarterly-company-checklist"],
  "microsoft-ai-earnings": ["cloud-capex-supplier-revenue", "ai-capex-chain-map", "quarterly-company-checklist"],
  "amazon-business-earnings": ["cloud-capex-supplier-revenue", "us-earnings-reading", "microsoft-ai-earnings"],
  "alphabet-business-earnings": ["meta-business-earnings", "cloud-capex-supplier-revenue", "quarterly-company-checklist"],
  "meta-business-earnings": ["alphabet-business-earnings", "cloud-capex-supplier-revenue", "quarterly-company-checklist"],
  "apple-business-earnings": ["us-earnings-reading", "earnings-expectations-guide", "quarterly-company-checklist"],
  "adobe-business-earnings": ["microsoft-ai-earnings", "earnings-expectations-guide", "quarterly-company-checklist"],
  "costco-business-earnings": ["us-earnings-reading", "buffett-florida-1998-speech", "quarterly-company-checklist"],
  "tesla-business-earnings": ["us-earnings-reading", "earnings-expectations-guide", "quarterly-company-checklist"],
  "sk-hynix-history": ["memory-hbm-dram-nand", "micron-business-earnings", "ai-capex-chain-map"],
  "memory-hbm-dram-nand": ["micron-business-earnings", "sk-hynix-history", "ai-capex-chain-map"],
  "gpu-asic-industry": ["nvidia-business-earnings", "broadcom-business-earnings", "cloud-capex-supplier-revenue"],
  "cloud-capex-supplier-revenue": ["microsoft-ai-earnings", "nvidia-business-earnings", "ai-capex-chain-map"],
  "ai-capex-chain-map": ["cloud-capex-supplier-revenue", "gpu-asic-industry", "memory-hbm-dram-nand"],
  "nasdaq-fund-company-earnings": ["us-earnings-reading", "microsoft-ai-earnings", "nvidia-business-earnings"],
  "quarterly-company-checklist": ["earnings-expectations-guide", "us-earnings-reading", "nasdaq-fund-company-earnings"],
  "earnings-expectations-guide": ["quarterly-company-checklist", "us-earnings-reading", "microsoft-ai-earnings"],
  "space-industry-top10-2026": ["spacex-how-to-buy", "us-earnings-reading", "quarterly-company-checklist"],
  "buffett-florida-1998-speech": ["costco-business-earnings", "us-earnings-reading", "quarterly-company-checklist"],
  "naval-leverage": ["buffett-florida-1998-speech", "easyclaw-ai-research-system"],
  "easyclaw-ai-research-system": ["quarterly-company-checklist", "us-earnings-reading", "immersive-translate-guide"],
  "predict": ["crypto-wallet-first-use", "crypto-transfer-basics", "crypto-cost-and-profit"],
};

// A broad topic such as "exchanges" is not enough to suggest a next task.
// Cross-domain jumps remain possible through an explicit editorial or series link.
const broadTopics = new Set(["topic-exchanges", "topic-banks", "topic-brokers", "topic-accounts", "topic-ucard", "topic-usstocks", "topic-funds"]);
function getNextReadRelevance(currentId: string, candidateId: string) {
  const currentTags = getArticleTags(currentId);
  const candidateTags = new Set(getArticleTags(candidateId).map(tag => tag.id));
  const shared = currentTags.filter(tag => candidateTags.has(tag.id));
  if (!shared.some(tag => tag.level === "domain")) return 0;
  const concept = shared.some(tag => tag.level === "concept");
  const task = shared.some(tag => tag.level === "task");
  const topic = shared.find(tag => tag.level === "topic");
  if (!concept && (!topic || (broadTopics.has(topic.id) && !task))) return 0;
  return (concept ? 20 : 0) + (task ? 6 : 0) + (topic ? 4 : 0);
}

export type ReadingSeriesRecommendation = {
  id: string;
  title: string;
  href: string;
  coverImage?: string;
  reason: string;
  label: string;
  publishedCount: number;
};

const articleSeriesConnections: Record<string, { id: string; reason: string }[]> = {
  "binance-review": [
    { id: "crypto-basics", reason: "先理解资产、账户与购买入口，再判断自己需要哪些功能，不必逐个开通产品。" },
    { id: "binance", reason: "已确认本人资格且选定币安时，进入综合教程核对注册、认证和资金记录。" },
  ],
  "binance-mainland-eligibility": [
    { id: "crypto-basics", reason: "可先阅读资产、账户与安全知识；实际操作仍以本人服务资格为前提。" },
    { id: "binance", reason: "仅在资格明确后，对照币安原有实拍找认证与账户入口，历史画面不代替当前权限。" },
  ],
  "biance-guide": [
    { id: "crypto-basics", reason: "从账户安全接到入金、现货和盈亏核对，按已完成的步骤继续学习。" },
    { id: "binance", reason: "保存币安综合教程入口，后续按认证、资金和订单问题回查对应章节。" },
    { id: "crypto-tools", reason: "需要比较其他工具时再按产品选择；目录里的各家注册教程是备选入口。" },
  ],
  "binance-first-deposit": [
    { id: "crypto-basics", reason: "确认可用余额后，从首笔现货接到成本核算；未入账时先处理原单。" },
    { id: "binance", reason: "需要对照历史付款和链上充值画面时，回币安综合教程定位同一笔记录。" },
  ],
  "okx-guide": [
    { id: "crypto-basics", reason: "按账户安全、收币、现货成交和成本核算继续，补齐每一步的结果检查。" },
    { id: "crypto-tools", reason: "把交易所、钱包和支付工具分开查；需要另一产品时，再选择对应教程。" },
  ],
  "bitget-exchange": [
    { id: "crypto-basics", reason: "从现货订单继续学成本和转账记录；合约、钱包与授权作为不同用途另学。" },
    { id: "crypto-tools", reason: "按真实用途选择平台与钱包教程，Bitget 交易所和 Wallet 分别进入。" },
  ],
  "bybit-guide": [
    { id: "crypto-basics", reason: "先把账户、资产和安全知识补齐；有资格操作时再学入金、现货与转账。" },
    { id: "crypto-tools", reason: "按产品查阅工具教程；交易所账户、钱包和卡片各自核对权限。" },
  ],
  "bybit-deposit-eligibility": [
    { id: "crypto-basics", reason: "沿网络、地址、链上记录和平台入账学习，不把发送成功当作余额可用。" },
    { id: "crypto-tools", reason: "找具体平台入口时按需查阅，所列产品不代表本人已获得服务资格。" },
  ],
  "kraken-guide": [
    { id: "crypto-basics", reason: "补齐交易、卖币与资金转出知识，把加密余额和银行实际入账分开核对。" },
    { id: "hk-stock-funding", reason: "确有银行收款需要时，查阅系列中的银行材料与账户教程；开户不代表一定可收交易所来款。" },
    { id: "crypto-tools", reason: "按实际用途回查交易所与钱包工具，不把开卡或杠杆当作银行提现的前置步骤。" },
  ],
  "kraken-bank-withdrawal": [
    { id: "crypto-basics", reason: "把卖出、可提现余额与银行实收接起来，按已有资金记录复核每一步。" },
    { id: "hk-stock-funding", reason: "需要核对收款账户或后续用途时，再查银行和入金教程；每条通道分别确认本人资格。" },
  ],
  "gate-exchange-guide": [
    { id: "crypto-basics", reason: "从现货成交继续理解成本、卖出与到账；用同一口径检查自己的资金记录。" },
    { id: "crypto-tools", reason: "想了解钱包或卡片时，再从对应产品入口核对资格，不套用交易所账户规则。" },
  ],
  "kyc-failed": [
    { id: "crypto-basics", reason: "认证问题处理后，从账户安全接着学入金、买卖和转账，按顺序补齐基础。" },
    { id: "crypto-tools", reason: "想回到自己使用的平台操作时，按交易所找到注册、认证和账户使用教程。" },
    { id: "binance", reason: "如果使用币安，可回到综合教程，对照注册认证与后续入金的实际步骤。" },
  ],
  "bitget-proof-of-address": [
    { id: "crypto-basics", reason: "核验完成后，按账户安全、入金与买卖的顺序学习，先确认前一步的结果。" },
    { id: "crypto-tools", reason: "需要平台实际入口时，从系列中找到 Bitget 综合教程；钱包与卡片另行选择。" },
  ],
  "okx-mainland-eligibility": [
    { id: "crypto-basics", reason: "先补齐资产、账户与安全知识；涉及操作的章节仍须符合本人服务资格。" },
    { id: "crypto-tools", reason: "从交易所教程核对适用账户与产品，比较资料不代表任一平台已允许本人使用。" },
  ],
  "okx-c2c-buy-usdt": [
    { id: "crypto-basics", reason: "从已收币接到现货订单、成本核算和卖币回款，逐步核对资金状态。" },
    { id: "crypto-tools", reason: "需要查询具体平台的操作位置时，再进入对应交易所教程。" },
  ],
};

/** Reuse real series and their published inventory; never count planned lessons. */
function getReadingSeries(currentId: string, articles: readonly ArticleListItem[], seriesId?: string, routeId?: string) {
  const publishedIds = new Set(articles.filter(article => article.categoryId).map(article => article.id));
  const result: ReadingSeriesRecommendation[] = [];
  const add = (id: string, reason: string, label = "相关系列") => {
    if (result.length >= 2 || result.some(item => item.id === id)) return;
    const series = getArticleSeries(id);
    if (!series) return;
    const { readableCount } = getSeriesAvailability(series, publishedIds);
    if (!readableCount) return;
    result.push({ id, title: series.title, href: getSeriesOverviewHref(id, id === seriesId ? routeId : undefined),
      coverImage: series.cardArtwork ?? series.cover, reason, label, publishedCount: readableCount });
  };
  const curated = getFooterCuration(currentId)?.series ?? articleSeriesConnections[currentId];
  const selectedSeries = seriesId ? getArticleSeries(seriesId, currentId) : undefined;
  if (selectedSeries) add(selectedSeries.id, selectedSeries.description, "本篇所在系列");
  for (const connection of curated ?? []) add(connection.id, connection.reason);
  // A reviewed selection is complete at one or two entries too; don't pad it with
  // generic product/brand matches from an unrelated learning path.
  if (curated) return result;
  const currentSeries = getArticleSeries(seriesId, currentId) ?? getPrimaryArticleSeries(currentId);
  if (currentSeries) {
    add(currentSeries.id, currentSeries.description, "本篇所在系列");
    for (const related of getSeriesRecommendations(currentSeries, articles).series) add(related.id, related.description);
  }
  // Match concrete problems/products, not a broad domain or a generic task alone.
  const related = articleSeries.map(series => {
    const members = [...series.chapters.flatMap(chapter => chapter.articleId ? [chapter.articleId] : []), ...(series.existingArticleId ? [series.existingArticleId] : [])];
    const matches = members.filter(id => id !== currentId && publishedIds.has(id))
      .map(id => getNextReadRelevance(currentId, id)).filter(score => score >= 20);
    return { series, score: Math.max(0, ...matches) + Math.min(matches.length, 5) };
  }).filter(item => item.score > 0).sort((a, b) => b.score - a.score || a.series.id.localeCompare(b.series.id));
  for (const { series } of related) add(series.id, series.description);
  return result;
}

export function getArticleReadingRecommendations(
  current: Pick<ArticleListItem, "id" | "categoryId" | "subcategoryId">,
  articles: readonly ArticleListItem[],
  seriesId?: string,
  routeId?: string,
) {
  const byId = new Map(articles.filter(article => article.categoryId).map(article => [article.id, article]));
  const result: ReadingRecommendation[] = [];
  const seen = new Set([current.id]);
  const add = (id: string | undefined, label: string, reason: string, href?: string, source: ReadingRecommendation["source"] = "editorial") => {
    if (!id || seen.has(id) || result.length >= 4) return;
    const article = byId.get(id);
    const profile = getArticleLearningProfile(id);
    if (!article || !profile || article.categoryId === "offers") return;
    seen.add(id);
    const { title, summary, readTime, categoryId } = article;
    const topicId = getArticleTags(id).find(tag => tag.level === "topic")?.id.replace(/^topic-/, "");
    const channel = topicId && Object.hasOwn(registrationChannels, topicId) ? registrationChannels[topicId as ChannelId] : undefined;
    // Temporary shared covers should not make distinct recommendations look identical.
    const coverImage = article.coverImage?.includes("placeholder") ? undefined : article.coverImage;
    const iconSrc = channel?.iconSrc ?? articleCategoryIcons[categoryId as keyof typeof articleCategoryIcons];
    result.push({ id, title, summary, readTime, categoryId, coverImage, iconSrc, source, label, reason, question: profile.question, solution: profile.solution,
      href: href ?? getArticleRoute({ id, categoryId }) });
  };
  const series = getArticleSeries(seriesId, current.id) ?? (seriesId ? undefined : getPrimaryArticleSeries(current.id));
  const addSeriesNext = () => {
    if (!series) return;
    const reading = getSeriesReadingState(series, [...articles], current.id, routeId);
    if (reading.next) {
      const unit = series.kind === "topic" ? "下一篇" : series.kind === "path" ? "下一课" : "下一篇";
      add(
        reading.next.articleId,
        `${unit} · ${reading.next.title}`,
        series.kind === "path"
          ? `沿「${series.title}」继续：${reading.next.title}。`
          : `接着阅读「${reading.next.title}」。`,
        reading.next.href,
        "series-next",
      );
    }
  };
  const curated = getFooterCuration(current.id);
  const preferStandaloneTask = !seriesId && (curated?.mode === "task" || standaloneProductGuides.has(current.id));
  if (!preferStandaloneTask) addSeriesNext();
  for (const connection of curated?.articles ?? (Object.hasOwn(connections, current.id) ? connections[current.id] : [])) {
    add(connection.id, connection.label, connection.reason);
  }
  if (preferStandaloneTask) addSeriesNext();
  if (series) {
    const previous = getSeriesReadingState(series, [...articles], current.id, routeId).previous;
    if (previous) add(previous.articleId, "回看准备", `回到「${previous.title}」，核对前置内容。`, previous.href, "series-previous");
  }
  for (const id of learningConnections[current.id] ?? []) {
    add(id, "相关问题", getArticleLearningProfile(id)?.solution ?? "");
  }
  const relatedSeries = articleSeries.filter(item => item.chapters.some(chapter => chapter.articleId === current.id));
  for (const related of relatedSeries) {
    const at = related.chapters.findIndex(chapter => chapter.articleId === current.id);
    const candidates = [...related.chapters.slice(at + 1), ...related.chapters.slice(0, at).reverse()];
    for (const chapter of candidates) {
      const article = chapter.articleId ? byId.get(chapter.articleId) : undefined;
      if (!article) continue;
      add(article.id, related.kind === "path" ? "同路线延伸" : "同系列阅读", related.title,
        getSeriesArticleHref(related.id, article, related.id === series?.id ? routeId : undefined), "related-series");
    }
  }
  const sameTopic = [...byId.values()].map(article => ({ article, score: getNextReadRelevance(current.id, article.id) }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score || a.article.id.localeCompare(b.article.id));
  for (const { article } of sameTopic) add(article.id, "相关问题", getArticleLearningProfile(article.id)?.solution ?? article.summary, undefined, "tag-match");
  const introduction = current.id === "us-guide"
    ? "选定自己的资金路线，再进入对应的账户与入金图解。"
    : Object.hasOwn(introductions, current.categoryId) ? introductions[current.categoryId] : "沿着当前主题，继续了解相关方法与使用场景。";
  return { introduction, articles: result };
}

export type ReadingNextStep = {
  completed: string;
  next: ReadingRecommendation | null;
  supporting: ReadingRecommendation[];
  series: ReadingSeriesRecommendation[];
  topic?: { name: string; href: string };
  stuck: Pick<ReadingRecommendation, "id" | "title" | "href" | "label" | "reason"> | null;
  overviewHref?: string;
  overviewLabel?: string;
};

/** Fixed end-of-article task chain: what you finished, what to read next and why. */
export function getArticleReadingNextStep(
  current: Pick<ArticleListItem, "id" | "categoryId" | "subcategoryId" | "title">,
  articles: readonly ArticleListItem[],
  seriesId?: string,
  routeId?: string,
): ReadingNextStep {
  const recommendations = getArticleReadingRecommendations(current, articles, seriesId, routeId);
  const relatedSeries = getReadingSeries(current.id, articles, seriesId, routeId);
  const series = getArticleSeries(seriesId, current.id) ?? (seriesId ? undefined : getPrimaryArticleSeries(current.id));
  const reading = series ? getSeriesReadingState(series, [...articles], current.id, routeId) : undefined;

  let completed = `读完了「${current.title}」`;
  if (series && reading && reading.currentIndex >= 0) {
    const unit = series.kind === "topic" ? "篇" : "课";
    const chapter = reading.chapters[reading.currentIndex];
    completed = `完成第 ${reading.currentIndex + 1} ${unit}：${chapter.title}`;
  }

  const next = recommendations.articles[0] ?? null;
  const supporting = recommendations.articles.slice(1, 4);
  const tags = getArticleTags(current.id);
  const topicTag = [tags[3], tags[1]].find(tag => tag && articles.some(article => article.id !== current.id && getArticleTags(article.id).some(item => item.id === tag.id)));
  const topic = topicTag ? { name: topicTag.name, href: getArticleTagHref(topicTag.id) } : undefined;
  const stuckCandidate = recommendations.articles[1];
  const stuck = stuckCandidate
    ? {
        id: stuckCandidate.id,
        title: stuckCandidate.title,
        href: stuckCandidate.href,
        label: stuckCandidate.label,
        reason: stuckCandidate.reason,
      }
    : null;

  if (!series || !reading) {
    return { completed, next, stuck, supporting, topic, series: relatedSeries };
  }

  return {
    completed,
    next,
    stuck,
    supporting,
    series: relatedSeries,
    topic,
    overviewHref: reading.overviewHref,
    overviewLabel: series.kind === "path" ? "回路线目录" : "回系列概览",
  };
}
