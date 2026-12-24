import { getArticleRoute } from "./article-routes";
import { channelBenefitPolicies, type WealthTier } from "./registration-benefits";
import { registrationChannels, type ChannelId } from "./registration-channels";
import type { WealthItem } from "./wealth";

type StepImage = { after: number; src: string; alt: string };
type Notes = {
  intro: string;
  officialGuide?: { title: string; href: string };
  originalTitle?: string;
  images?: StepImage[];
  steps: [string, string][];
  walkthrough?: {
    title: string;
    image: StepImage;
    entryLabel?: string;
  };
  caution: string;
  feeNote?: string;
  tiers?: WealthTier[];
  question?: string;
  initial?: number;
  rules?: string;
  apply?: string;
};

const inkTitle = "海妖 $INK 积分怎么领？Kraken Pro 每日签到与 xStocks 参与方法";
const notes: Record<string, Notes> = {
  "kraken-ink-points": {
    intro: "Ink Points 是 Kraken Pro 记录账户活跃度的积分。只想免费签到的用户，看到本次分数和下次可领取时间就完成了。交易、持仓和限时任务是其他积累方式，积分本身不保证获得 INK 代币。",
    originalTitle: inkTitle,
    officialGuide: { title: "Kraken 官方帮助 · Ink Points 计分、等级和赛季", href: "https://support.kraken.com/articles/ink-points" },
    question: "只签到要花钱吗？",
    rules: "https://support.kraken.com/articles/ink-points",
    tiers: [
      { label: "每日签到", value: "免费", detail: "在 Kraken Pro 的 Daily free points 里点 Claim，按钮旁的数字就是今天可领的积分。" },
      { label: "日常交易", value: "有手续费", detail: "符合条件的 Kraken Pro 交易可计分，API 交易除外。手续费和成交价可在成交明细里查看。" },
      { label: "持有资产", value: "占用资金", detail: "持有合资格资产或参与质押也可能计分。资产价格会波动，质押还要查看退出条件。" },
      { label: "Boosts", value: "限时加成", detail: "打开任务看适用操作和结束时间。部分任务给固定积分，部分按倍数增加符合条件的积分。" },
    ],
    caution: "Ink 公布的 50% 生态份额包含合作伙伴和其他项目。个人能否获得代币、能换多少仍未确定。",
    feeNote: "原文提到的私信返佣需单独核实，交易前请查看账户实际费率。",
    walkthrough: {
      title: "在 Kraken Pro 怎么签到领积分？",
      image: { after: 2, src: "/images/articles/kraken-ink-points/ink-points-daily.webp", alt: "从左到右依次为积分概览、签到领取结果和可选加成任务" },
    },
    steps: [
      ["打开奖励页，切到 Ink Points", "登录 Kraken Pro，打开 Rewards（奖励）。在顶部标签栏找到 Ink Points，点进去。看到「您已累计」和「概述」，就到了左图所示的积分页。"],
      ["向下滑，领取每日免费积分", "找到 Daily free points（每日免费积分），点 Claim（领取）。如果已经显示下次可领的倒计时，就等倒计时结束再来。"],
      ["核对本次领到的分数", "在「您的每日积分」弹窗里看本次分数和下次领取时间，再点「完成」。中图这次领到 60 分，左图的 9,625 分是账户累计值。"],
      ["想看额外任务，再打开加成奖励", "只签到，完成上一步就可以退出。右图的 Boosts（加成奖励）里有交易和闪兑任务，点开前先看条件和费用。若找不到签到入口，先核对是否使用 Pro 版本，再查看账户开放的任务。"],
    ],
  },
  "xstocks-xpoints": {
    intro: "xStocks 是跟踪股票或 ETF 价格的链上代币。xPoints 记录关联钱包的合资格活动，和海妖账户里的 Ink Points 分开计算。已经持有的人可以先核对钱包和资产，无需为了查分去借贷或提供流动性。",
    originalTitle: inkTitle,
    officialGuide: { title: "xStocks 官方说明 · xPoints 的参与资格与计分规则", href: "https://defi.xstocks.fi/points/terms-and-conditions" },
    question: "三种参与方式各有什么成本？",
    rules: "https://defi.xstocks.fi/points/terms-and-conditions",
    tiers: [
      { label: "持有", value: "占用本金", detail: "在已关联的钱包持有支持的 xStocks。买入和转账可能产生费用，还要承担价格波动和发行方风险。" },
      { label: "借贷", value: "协议风险", detail: "先查借贷市场是否计分。存入资产会增加智能合约风险，抵押借款还涉及利息和清算风险。" },
      { label: "提供流动性", value: "无常损失", detail: "核对支持的资金池和交易对。两种资产的相对价格变化时，退出后可能比单独持有的价值更低。" },
    ],
    caution: "xPoints 没有现金价值，持有积分也不保证获得代币。交易所内的持仓不会自动出现在自托管钱包里。",
    walkthrough: {
      title: "怎么绑定钱包并查看 xPoints？",
      entryLabel: "通过邀请打开 xStocks 积分页",
      image: { after: 3, src: "/images/articles/kraken-ink-points/xpoints-tiers.webp", alt: "从左到右为持有、借贷和提供流动性，三种方式任选其一" },
    },
    steps: [
      ["准备钱包，打开积分页", "先核对官方条款里的地区限制，再打开 defi.xstocks.fi。准备你持有 xStocks 的自托管钱包，例如 Solana 上的 Phantom，或 EVM 网络上的 MetaMask。"],
      ["连接钱包，核对地址", "选择连接钱包（Connect Wallet），在钱包里选好账户。核对域名和登录签名内容，若提示转账或授权代币，先取消。回到 Dashboard（控制面板），对照钱包地址的开头和末尾。"],
      ["找到「如何获得 xPoints」", "已有合资格的 xStocks，先看左侧「持有」一栏，核对资产和网络是否支持。只在交易所里买过的，先查看已绑定钱包里的余额。中间的借贷和右侧的流动性是额外选择，持有计分无需完成这两项。"],
      ["回到 Dashboard 核对积分", "查看当前地址的 xPoints 和加成记录。若余额已到账但积分没变，先核对地址、网络、资产和最近更新时间。涉及链上转账时保留交易哈希，方便查询，别重复转账。"],
    ],
  },
  "kraken-channel-2026-12": {
    intro: "这项注册礼面向通过 Wise 邀请入口开通 Kraken 的新用户。先确认邀请关系，再核对充值和成交两笔记录。交易手续费返佣和 VIP 申请各有条件。",
    question: "怎样确认达到了邀请奖励门槛？",
    images: [
      { after: 1, src: "/images/articles/kraken-guide/05.webp", alt: "Kraken Pro 邮箱注册、邀请码和邮箱验证位置" },
      { after: 2, src: "/images/articles/kraken-guide/08.webp", alt: "Kraken Pro 身份验证流程及提交后的状态" },
    ],
    caution: "转账可能产生网络费，交易也有手续费和价格波动。渠道未说明固定到账日期，审核进度可凭 UID 查询。",
    steps: [
      ["注册前核对邀请关系", "从本页 Kraken 注册入口进入，用邮箱注册。对照下图检查邀请码再提交，完成邮箱验证。已有账户先向渠道核对绑定状态。"],
      ["完成个人身份审核", "按账户提示提交本人资料，回到账户查看审核结果。确认已开放充值和交易功能后再继续。"],
      ["分开查充值和交易记录", "按本页所列门槛核对 USDC 净到账数量。再打开成交历史，查看已成交金额。仅有挂单或钱包余额还不能确认交易任务完成。"],
      ["核对奖励入账", "在账户记录中查看邀请奖励。若达标后未显示，保留 UID、充值回执、成交时间和金额，向 Wise 渠道查询。"],
    ],
  },
  "kraken-apac-2026-12": {
    intro: "这是 Kraken 面向受邀亚太期货用户的排名赛。成交额决定能否上榜，最终名次决定个人奖金。已参赛的用户可以用报名时间、合约成交明细和最终排名核对 USDG 入账。",
    images: [
      { after: 3, src: "/images/articles/kraken-december-2026/kraken-prizes.webp", alt: "Kraken 官方排名与奖金表，末档为多人平分" },
    ],
    question: "按最终名次，个人能分到多少？", initial: 3,
    rules: "https://www.kraken.com/legal/vipsuite-10kusdg-futures-trading-competition-12-26-terms",
    apply: "https://pro.kraken.com/app/promos/trading-competitions/vipsuite-10kusdg-futures-trading-competition-12-26",
    tiers: [
      { label: "1–5 名", value: "700 USDG", detail: "每人 700 USDG。前三名另有演唱会门票安排，需留意邮件确认。" },
      { label: "6–10 名", value: "300 USDG", detail: "这一档有 5 个名额，满足领取条件后每人可得 300 USDG。" },
      { label: "11–20 名", value: "150 USDG", detail: "例如最终排名第 18 名，满足资格后可得 150 USDG。" },
      { label: "21–50 名", value: "35 USDG", detail: "例如最终排名第 30 名且通过核验，可得 35 USDG。仅达到成交额门槛无法确定名次。" },
      { label: "51 名及以后", value: "平分 2,450 USDG", detail: "按本档合资格人数平分。例如本档有 100 人时，每人获 24.5 USDG。" },
    ],
    caution: "1 万美元指累计成交额。假设综合费率为 0.05%，成交 1 万美元约产生 5 美元手续费。实际费率、滑点、资金费用和亏损都要单独核算。",
    steps: [
      ["找出报名时间和邀请记录", "在活动邀请邮件或 Kraken Pro 活动记录中找到这场亚太交易赛，核对账户、所在地区和报名时间。只统计报名成功后、活动截止前的合格成交。"],
      ["用成交明细复核排名资格", "按美元名义金额合计合资格的期货开仓和平仓成交。主账户和子账户合并计算，累计至少 1 万美元才有排名资格。现货、模拟交易和代币化股票相关期货不计入。"],
      ["用最终排名查奖金表", "下图左侧是名次，右侧为对应奖金。第 51 名及以后符合条件的用户共享一笔奖金。例如有 50 人参与平分，每人可分到 49 USDG。"],
      ["核对账户发奖记录", "核对 12 月 21 日前的身份验证状态，再查 12 月 28 日前的 USDG 入账。超过发放时间仍未收到时，带报名记录、成交订单和名次联系 Kraken 客服。"],
    ],
  },
  "kraken-prop-2026-12": {
    intro: "这次 Kraken Prop 抽奖有免费提交和购买考核两条路径。买考核是在付费使用模拟交易服务，抽奖机会取决于有效提交或合资格订单，考核成绩不影响中奖概率。",
    images: [
      { after: 1, src: "/images/articles/kraken-december-2026/wise-draw-enrolled.webp", alt: "当期活动页的已注册状态，图中购买按钮是历史入口" },
    ],
    apply: "https://pro.kraken.com/app/promos/overview/propsweeps1226",
    question: "免费参与和购买考核有什么区别？",
    rules: "https://www.kraken.com/legal/pro-prop-eval-sweepstakes-12-26-terms",
    tiers: [
      { label: "免费通道", value: "$0 参与费", detail: "从官方规则第 4(c) 条进入 Sweeppea，有效提交最多计 3 次机会。免费参加无需先开海妖账户。" },
      { label: "购买考核", value: "每次购买 1 次", detail: "先报名，再确认购买符合要求的考核，费用按所选方案收取。最多计 3 次，免费或使用抵用券的考核不计入。" },
    ],
    caution: "两种方式合计最多 6 次机会。交易表现不增加中奖概率，购买考核也不保证中奖。",
    steps: [
      ["找出自己使用的报名通道", "免费参加者查看 Sweeppea 的提交回执。付费参加者检查 Kraken 活动页的「已注册」状态，记录时间，再对照订单。"],
      ["逐笔核对有效次数", "付费订单要求报名后、截止前确认付款。代金券兑换、Kraken Funded 和 Breakout 不计入。免费提交和合格购买各最多计 3 次。"],
      ["检查中奖邮件和回复期限", "查收报名邮箱及垃圾邮件。已有账户者收到通知后有 14 天回应并验证，免费参加且没有账户者有 30 天回应、开户和验证。"],
      ["查美元入账", "通过核验后，从中奖资格确认日起算 30 天核对 Kraken 账户美元记录。超过期限时保留确认邮件和回执向官方查询。"],
    ],
  },
  "chief-2026-12": {
    intro: "致富证券把入金、留存和交易分开计奖。只准备入金并持有的读者，先看自己那一档的入金券和留存券。海报上的总额还含开户股票券和高资产客户的费用减免额度。",
    images: [
      { after: 1, src: "/images/articles/december-2026-account-rewards/chief-december-original.jpg", alt: "致富证券当期海报，开户、入金、交易、留存和尊享卡各有条件" },
    ],
    initial: 1, question: "入金、留存和交易加起来，能领多少券？",
    caution: "券面值不能直接提现。交易会产生费用和亏损风险，按自己的投资计划核对即可，无需为领券交易期权。",
    steps: [
      ["从开户成功日开始记时间", "在开户确认邮件或账户通知里找成功日期，核对是否属于当期新客。对照下图，先找「入金」和「留存」两行。"],
      ["核对开户后 30 天的净入金", "汇总账户实际入账和转出记录，再与活动页的累计净入金对照。达到更高一档时按累计券额计算，低档奖励已经包括在内。"],
      ["查留存记录与生效日期", "留存期间逐日核对资产是否达标。满 30 天后查看每张券的面值、适用市场及生效月份，分月生效的券要按各自日期使用。"],
      ["按市场查有效成交", "到成交历史按港股、美股、美股期权分别筛选，核对截至 2027 年 1 月 31 日的有效笔数。若任务进度不符，保留订单号和券记录向客服核实。"],
    ],
  },
  "gigamoney-2026-12": {
    intro: "腾达证券的开户礼分两次发放 ANT.US 赠股。适合能在账户里持续留存资金的新客。先按每日可维持的金额选档，再看两次领取时间。货币基金补贴是另一项活动。",
    images: [
      { after: 1, src: "/images/articles/december-2026-account-rewards/gigamoney-december-original.jpg", alt: "腾达证券当期赠股表，按同一档位横向查看两次领取数量" },
      { after: 2, src: "/content/articles/broker/腾达/8.webp", alt: "腾达入金示例，银行扣款和证券账户资金记录分开核对" },
    ],
    question: "按净入资档位，合计可领多少赠股？",
    caution: "每天都要维持相应门槛。各档是累计数量，不能相加。赠股市价会变化。",
    steps: [
      ["确认新客资格和资金档位", "查看开户回执与活动页的净入资记录，对照下图中间的 ANT.US 表格。每一行列出两个留存节点及合计股数。"],
      ["记录达标日并检查余额", "以活动页记录的达标日安排第 30 天和第 90 天两次核对。每天查看资金是否维持在档位内，出金前先查对后续资格的影响。"],
      ["分别领取两次赠股", "打开腾达 App 的「我的」→「我的卡券」，查找当期股票奖励。每次达标后查看领取期限，领取并留存状态截图。"],
      ["查看证券持仓", "从每次领取日起，在 10 个工作日内查看 ANT.US 股数。卡券显示已领取但持仓未增加时，用领取记录和资金流水向客服查询。"],
    ],
  },
  "fosun-2026-12-boost": {
    intro: "本期是复星证券面向指定渠道新客的限时现金券加码。核对资格要同时看开户、净入资和连续留存。长期免佣或其他交易奖励有各自的规则。",
    images: [
      { after: 1, src: "/content/articles/broker/fuxing/8.jpeg", alt: "复星证券开户流程示意，用于查找申请和审核环节" },
    ],
    question: "这次加码可以领什么？",
    caution: "其他免佣、交易任务与本期加码的资格和期限分别计算。",
    steps: [
      ["对照开户和渠道记录", "查看星财富的开户成功通知，并用当时的邀请信息核对渠道。下图用于辨认开户流程，实际资格要看当期账户记录。"],
      ["检查资金的实际入账日", "在账户资金明细里找入金日期，扣除同期转出后核对净入资。银行发出汇款与证券账户实际入账可能跨日。"],
      ["核对连续留存与奖励状态", "从达标后核对连续 5 个工作日的每日记录，再看现金券的面值、领取状态和有效期。未显示时，将开户日期和资金流水交给渠道核验。"],
    ],
  },
  "bit-2026-12": {
    intro: "BIT 的新人礼包包含平台费抵扣卡、证券入金券和交易任务券。这里重点核对证券账户入金。资产只到平台钱包时，证券任务可能尚未开始计时。",
    images: [
      { after: 1, src: "/content/articles/broker/BIT/01-app-account.webp", alt: "BIT 证券账户认证入口，先查美股账户的审核状态" },
      { after: 2, src: "/content/articles/broker/BIT/09-deposit-benefits.webp", alt: "BIT 福利中心的入金任务进度示例，金额按当期档位核对" },
    ],
    question: "不同净入金档位对应哪张股票现金卡？",
    caution: "达标后留存 30 天。主动出金导致跌破门槛会取消该档资格，重新入金也不恢复。卡券不可直接提现。",
    steps: [
      ["确认首次证券入金", "进入 BIT 证券页查看账户认证状态和首次入金记录。若只有钱包充值成功记录，先按证券入金教程检查资金是否已进入证券账户。"],
      ["在福利中心查看达标进度", "打开「福利中心」的「入金」页，对照下图查看累计金额和各档进度条。首次入金后 14 个自然日内达到对应档位，记下达标日期。"],
      ["从达标日计算留存期", "连续留存 30 天。期间主动转出导致净入金跌破门槛，会取消该档奖励，补回资金也无法恢复。"],
      ["查发券时间与有效期", "完成留存后 14 个工作日内查看股票现金卡，有效期 60 天。若记录不符，带首次入金、达标截图和留存流水向平台查询。"],
    ],
  },
  "superteam-earn": {
    intro: "Superteam Earn 汇集 Solana 生态的悬赏和自由职业项目。Bounties 要先提交作品再评选，Projects 先申请、入选后才开始交付。第一次尝试可以从已有作品能覆盖的任务开始。",
    officialGuide: { title: "Superteam Earn FAQ · 投稿、申请与领奖", href: "https://docs.superteam.fun/the-superteam-handbook/community/faqs/superteam-earn-faq" },
    caution: "先核对个人奖金、获选名额和交付工时，预估未获选时的时间成本。",
    steps: [
      ["完成个人资料", "用邮箱注册并完成验证，填写技能、联系信息和作品集。用未登录窗口打开作品链接，确认评审可以访问。"],
      ["分清投稿和申请", "在 Bounties 或 Projects 中选一个任务，读清地区、截止时区、交付格式和获奖名额。写作任务还要核对语言、字数和发布要求。"],
      ["提交作品或方案", "悬赏用 Submit Now 提交作品链接，项目用 Apply 提交申请。例如申请翻译项目时，可以附一份同主题样稿、可交付时间和报价。"],
      ["核对邮件回执和评选结果", "查看验证邮箱里的提交确认。若没有回执，先查垃圾邮件和任务状态。获选后跟随主办方通知完成核验和收款手续。"],
    ],
  },
  "ethereum-grants": {
    intro: "以太坊生态资助支持解决社区实际问题的项目。这里以以太坊基金会 ESP 为例，适合能交付原型、工具或研究成果的团队。不同资助方独立评审，预算与付款节点在获批后确认。",
    officialGuide: { title: "Ethereum Foundation ESP · 申请与评审指南", href: "https://esp.ethereum.foundation/applicants" },
    caution: "资助须经评审，提交申请不代表获批。",
    steps: [
      ["选择开放的资助方向", "打开 ESP 申请指南。Wishlist 列出希望改善的方向，RFP 列出更具体的交付要求。先核对申请窗口、范围和成果要求。"],
      ["把目标写成可验收的成果", "例如开发一款开源工具，列出第一版支持的功能、测试办法和公开仓库。按里程碑写出负责人、工期和预算依据。"],
      ["提交申请并保存回执", "从所选项目进入申请页，填写团队经验、方案、时间表和交付物。提交后查收确认邮件，保留提案版本和联系方式。"],
      ["跟进评审和拨款", "评审可能要求访谈、调整范围或预算。获批后按通知完成身份核验和资助文件，核对每个里程碑的交付条件与付款安排。"],
    ],
  },
  "ethereum-contributing": {
    intro: "以太坊官网的翻译项目目前邀请社区审校术语。熟悉中英文的读者可以从一个词的含义、译法和例句开始。Crowdin 整页翻译提交已暂停，术语审校通过 ETHGlossary 进行。",
    officialGuide: { title: "ethereum.org 翻译项目 · 如何审校术语", href: "https://ethereum.org/zh/contributing/translation-program/" },
    caution: "社区贡献通常用于积累经验和作品，参与本身没有报酬保证。",
    steps: [
      ["选择语言和一个熟悉的词", "打开 ETHGlossary，选择自己熟悉的语言。先找一个能解释清楚的术语，例如 gas，再对照英文定义和已有译法。"],
      ["核对语境", "用实际句子读一遍译文。例如 gas 和 gas fee 分别指资源消耗的计量单位与支付的费用，审阅时检查译法能否分清两者。"],
      ["提交审阅意见", "认可现有译法时可确认；有更合适的译法时，给出替代词和一条社区使用示例。保留词条链接，方便后续查看。"],
      ["回到词条跟进", "查看审阅状态及其他贡献者意见。获采纳的术语可用于后续翻译。若未看到更改，先核对选择的语言和词条。"],
    ],
  },
};

export function wealthDetails(item: WealthItem) {
  const channel = item.channel ? registrationChannels[item.channel as ChannelId] : undefined;
  const policy = channel && channelBenefitPolicies[channel.name]?.find(p => p.id === item.id);
  const extra = notes[item.id];
  const rules = extra?.rules ?? (policy?.sourceHref.startsWith("https://") ? policy.sourceHref : undefined);
  const tutorials = item.topic === "broker" ? [
    ["hk-bank-comparison", "香港银行卡怎么选"], ["bank-broker-funding-details", "银行转账到券商"], ["bank-fx-transfer-cost", "换汇与汇款成本"],
  ] : item.topic === "exchange" || item.channel === "kraken" ? [
    ["crypto-spot-futures", "现货与合约的区别"], ["crypto-cost-and-profit", "手续费与实际盈亏"],
  ] : [["crypto-wallet-permissions", "钱包授权与签名检查"], ["usdt-transfer-fees", "链上转账成本"]];
  return {
    intro: extra?.intro,
    originalTitle: extra?.originalTitle,
    officialGuide: extra?.officialGuide,
    images: extra?.images ?? (extra?.walkthrough ? [extra.walkthrough.image] : []),
    walkthrough: extra?.walkthrough,
    channel, rules, apply: extra?.apply ?? item.projectHref,
    tiers: policy?.wealth?.tiers ?? extra?.tiers ?? [],
    question: extra?.question ?? "参与条件与奖励",
    initial: extra?.initial ?? 0,
    feeNote: extra?.feeNote,
    caution: extra?.caution ?? policy?.benefits.note ?? "核对参与资格、留存期限和实际使用条件。",
    steps: extra?.steps ?? policy?.benefits.items.map(i => [i.label, i.condition]) ?? [],
    tutorials: tutorials.map(([id, title]) => ({ title, href: getArticleRoute({ id }) })),
  };
}
