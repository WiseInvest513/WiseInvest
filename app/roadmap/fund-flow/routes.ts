import {
  ArrowDownLeft, ArrowUpRight, Banknote, BookOpenCheck, Building2, ChartNoAxesCombined,
  CircleCheck, ClipboardCheck, Coins, FileCheck2, Globe2, GraduationCap, Landmark,
  Link2, ReceiptText, Repeat2, Smartphone, WalletCards, type LucideIcon,
} from "lucide-react";
import { getArticleRoute } from "@/lib/article-routes";

export const groups = {
  outbound: { title: "内地汇出", icon: ArrowUpRight, ink: "#2f53c0", line: "#5273db", tint: "#edf3ff", border: "#c8d8ff" },
  inbound: { title: "汇回内地", icon: ArrowDownLeft, ink: "#08755f", line: "#16977c", tint: "#e7f8f2", border: "#b8e6da" },
  fund: { title: "境内资金", icon: ChartNoAxesCombined, ink: "#7140b8", line: "#9366cf", tint: "#f4efff", border: "#e0d0fb" },
  broker: { title: "境外资金", icon: Globe2, ink: "#a84b15", line: "#d47331", tint: "#fff3e7", border: "#f5d6b8" },
};
export type Group = keyof typeof groups;
export const groupIds = Object.keys(groups) as Group[];
export const stages = ["资金起点", "办理渠道", "收款去向", "结果核对"] as const;

type Mark = LucideIcon | "ccb" | "bochk" | "cmb" | "wise" | "ibkr";
export type Step = { title: string; caption: string; mark: Mark; check: string };
export type Route = {
  id: string;
  group: Group;
  purpose: string;
  condition: string;
  steps: [Step, Step, Step, Step];
  actions: [string, string, string];
  guide: { title: string; href: string };
  source: { title: string; href: string };
  reversal?: { labels: [string, string]; actions: [string, string, string]; steps: [Step, Step, Step, Step] };
};
const paymentConnect = { title: "香港金管局 · 跨境支付通", href: "https://www.hkma.gov.hk/gb_chi/smart-consumers/payment-connect/" };
const fxService = { title: "外汇局 · 留学及薪酬用汇", href: "https://www.safe.gov.cn/safe/2021/0402/21905.html" };
const guide = (id: string, title: string) => ({ title, href: getArticleRoute({ id }) });
const step = (mark: Mark, title: string, caption: string, check: string): Step => ({ mark, title, caption, check });
const mainland = step("ccb", "内地银行账户", "人民币 · CNY", "先确定收款人和真实用途，再向银行核实所需材料、币种及汇款资格。");
const costGuide = guide("bank-fx-transfer-cost", "换汇与汇款成本怎么算");
const broker = step("ibkr", "盈透证券 IBKR", "本人证券账户", "在 IBKR 的转账记录中核对入账金额和币种，再看账户现金余额。");
const wise = step("wise", "Wise 本人账户", "境外可投资资金", "确认余额来源、居住地和账户实体允许这笔投资，并核实两边的账户都属于本人。");
const qdii = step(Globe2, "QDII 基金", "由基金投资境外市场", "查基金合同里的投资范围、计价币种和份额类别，核对实际买入的基金代码。");

export const routes: Route[] = [
  {
    id: "living", group: "outbound", purpose: "给在香港的家人汇生活费",
    condition: "南向个人汇款要求汇款人持内地身份证。先确认双方银行提供这项服务，按真实用途办理。",
    steps: [
      mainland,
      step(Smartphone, "跨境支付通", "南向 · 内地身份证", "从参与银行的手机银行进入南向汇款，查看本次可用额度、汇率、费用和预计实收。"),
      step("bochk", "香港个人账户", "如中银香港 · 港元", "按银行支持的方式填写收款账号或已绑定的识别码，提交前与家人核对户名。"),
      step(CircleCheck, "生活费到账", "核对港元实收", "请家人核对账户入账明细。尚未入账时先用交易编号向汇出行查账，避免重复汇款。"),
    ],
    actions: ["生活费", "汇港元", "查入账"], guide: costGuide, source: paymentConnect,
  },
  {
    id: "tuition", group: "outbound", purpose: "给境外学校缴学费",
    condition: "先拿到学校正式缴费通知，确认学校接受银行电汇。按通知指定的币种、收款人和附言付款。",
    steps: [
      mainland,
      step(Landmark, "银行购汇与电汇", "按缴费通知办理", "带上缴费通知等银行要求的材料。问清费用由谁承担，确认学校需要足额收到的金额。"),
      step(GraduationCap, "学校指定账户", "附学号或缴费编号", "按学校官网或正式通知核实户名、账号、银行代码和汇款附言。账户临时变更时向校方复核。"),
      step(BookOpenCheck, "学费核销", "查学校缴费记录", "保存银行回单，登录学校缴费系统确认款项已记到本人名下，检查是否仍有差额。"),
    ],
    actions: ["缴学费", "汇外币", "查账单"], guide: costGuide, source: fxService,
  },
  {
    id: "home", group: "inbound", purpose: "从香港汇生活费回内地",
    condition: "北向跨境支付通要求汇款人持香港身份证。仅有香港银行卡不能据此判断可用。",
    steps: [
      step("bochk", "香港个人账户", "如中银香港 · 港元", "先查汇款人的证件资格，再看开户行是否支持北向个人汇款、适用限额及可用币种。"),
      step(Smartphone, "跨境支付通", "北向 · 香港身份证", "核对银行展示的港元总扣款、汇率和人民币预计入账额，确认用途符合要求。"),
      step("cmb", "内地个人账户", "人民币 · CNY", "核对收款人姓名与银行账号。若使用手机号，请先确认收款账户已开通相应的跨境收款功能。"),
      step(CircleCheck, "人民币到账", "核对收款明细", "对照港元总扣款和人民币实收，计算每一港元实际换到多少人民币，保存汇款编号。"),
    ],
    actions: ["生活费", "汇人民币", "查入账"], guide: guide("hk-bank-home-remittance", "香港账户汇回内地怎么核对"), source: paymentConnect,
  },
  {
    id: "salary", group: "inbound", purpose: "把境外工资汇回本人内地账户",
    condition: "适用于有真实境外工作薪酬的境内个人。先向收款行核对可接收币种、申报要求和薪酬证明。",
    steps: [
      step(Banknote, "境外工资账户", "本人合法薪酬", "留好劳动合同、工资单和账户流水，让收入来源与入账金额能对应起来。"),
      step(Building2, "银行跨境汇款", "按原币汇回", "先向内地收款行取得境外汇入指引，核对英文户名、银行代码、账号、费用和用途。"),
      step(Landmark, "内地外币账户", "同名 · 核实币种", "按银行要求完成收款申报，查看外币入账金额，若与汇出不符可查中间行扣费。"),
      step(Repeat2, "外币入账与结汇", "需人民币再办理结汇", "外币到账与换成人民币分开核对。需要结汇时按银行要求提供资料，核实成交汇率和人民币实收。"),
    ],
    actions: ["汇工资", "收外币", "查余额"], guide: costGuide, source: fxService,
  },
  {
    id: "connect", group: "fund", purpose: "通过跨境理财通投资香港银行产品",
    condition: "银行渠道南向通仅适用于大湾区内地合资格投资者。两个专户须先配对，跨境划款使用人民币，资金只能原路汇回。",
    steps: [
      step(Landmark, "内地汇款专户", "大湾区合资格投资者", "先向参与银行核实本人资格及可合作的香港银行，再开立或指定内地汇款专户。"),
      step(Link2, "跨境理财通", "南向通 · 银行渠道", "确认两地银行已完成专户配对。查剩余额度后，从内地汇款专户汇出人民币。"),
      step(Building2, "香港投资专户", "仅限南向通用途", "到配对的香港投资专户核对入账。资金只可用于南向通允许的投资，不能转到普通账户或其他券商。"),
      step(ClipboardCheck, "核对产品持仓", "限合资格理财产品", "在香港银行核对南向通产品范围、风险和费用。购买后查成交确认、持仓及可赎回日期。"),
    ],
    actions: ["专户配对", "汇人民币", "买入"],
    reversal: {
      labels: ["汇出", "汇回"],
      actions: ["申请汇回", "原路返回", "查入账"],
      steps: [
        step(Building2, "香港投资专户", "核对可汇回余额", "产品到期或赎回后，先核实可用余额，若持有外币需按银行指引兑换为人民币。"),
        step(Link2, "跨境理财通", "南向通 · 原路汇回", "在银行核对收款专户及人民币金额，发起汇回。收款方必须是已配对的内地汇款专户。"),
        step(Landmark, "内地汇款专户", "原配对账户", "比对汇回记录中的户名、账号尾号及入账金额，保留两边的流水。"),
        step(CircleCheck, "核对回款", "核对人民币实收", "用香港投资专户汇出的人民币金额与内地实收核对，再分别查看产品盈亏与换汇成本。"),
      ],
    },
    guide: guide("bank-account-preparation", "银行开户前要准备什么"),
    source: { title: "香港金管局 · 理财通南向通", href: "https://www.hkma.gov.hk/gb_chi/key-functions/international-financial-centre/wealth-management-connect/southbound-scheme/" },
  },
  {
    id: "qdii", group: "fund", purpose: "在境内申购 QDII 基金",
    condition: "以场外人民币份额为例。个人在境内申购基金，由合格境内机构按基金合同投资海外市场。",
    steps: [
      step(WalletCards, "境内人民币", "本人结算账户", "先确认资金用途和风险承受能力，再查基金申购状态、费率与限额。"),
      step(ChartNoAxesCombined, "境内基金销售平台", "选择人民币份额", "在有相应销售资格的平台核实基金名称、份额类别、申购状态和费用，确认订单。"),
      qdii,
      step(FileCheck2, "确认持有份额", "查确认净值与份额", "扣款后查交易确认单，比对确认金额、费用、净值和持有份额，确认日以基金公告为准。"),
    ],
    actions: ["扣款", "申购", "查份额"],
    reversal: {
      labels: ["申购", "赎回"],
      actions: ["赎回", "回款", "查实收"],
      steps: [
        { ...qdii, check: "查看可赎回份额、持有时间及对应的赎回费率。" },
        step(ChartNoAxesCombined, "原销售平台", "提交赎回申请", "核对赎回份额，确认订单状态及基金公告的处理时间。"),
        step(WalletCards, "境内结算账户", "查回款账户", "查看平台列出的实际回款去向，区分赎回确认和资金入账。"),
        step(ReceiptText, "赎回款到账", "核对净额与费用", "对照赎回确认单和账户明细，核对扣除费用后的实收金额。"),
      ],
    },
    guide: guide("etf-how-it-works", "基金份额是怎么运作的"),
    source: { title: "外汇局 · 个人购汇及投资渠道", href: "https://www.safe.gov.cn/safe/2016/1231/6748.html" },
  },
  {
    id: "ibkr", group: "broker", purpose: "用已有的境外可投资资金进出券商",
    condition: "仅适用于具有相应资格、资金来源和用途合规，且 IBKR 后台开放 Wise 选项的账户。个人生活购汇不适用。",
    steps: [
      wise,
      step(Link2, "IBKR 关联 Wise", "从 Wise 余额转入", "在 IBKR 入金页查找 Transfer from Wise balance。首次使用按提示授权，提交前核对源币种、费用与目标金额。"),
      broker,
      step(Coins, "核对可用资金", "区分可交易与可提取", "转账完成后分别查看可交易金额和可提款金额。若存在限制，先查资金状态和账户通知。"),
    ],
    actions: ["授权", "入金", "查余额"],
    reversal: {
      labels: ["入金", "提款"],
      actions: ["申请提款", "转至 Wise", "查实收"],
      steps: [
        { ...broker, check: "先看可提款余额，核实是否有待结算款项或提款限制。" },
        step(Link2, "IBKR 提款", "转至本人 Wise", "提款方式中选择 Transfer to Wise，按页面确认收款账户、币种、报价及费用。未提供该选项时请向平台核实。"),
        { ...wise, caption: "核对收款币种", check: "在 Wise 对应币种的余额明细中查找这笔入账，并与 IBKR 的提款记录比对。" },
        step(ClipboardCheck, "提款到账", "核对币种与实收", "对照两端流水核实最终到账币种、实收金额和费用，保留两侧交易编号。"),
      ],
    },
    guide: guide("bank-broker-funding-details", "银行与券商入金信息怎么核对"),
    source: { title: "IBKR · Wise 入金与提款", href: "https://www.interactivebrokers.com/support/faq/content/deposit-withdraw-funds-via-wise-418894543" },
  },
];
