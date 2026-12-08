/** Display-only groups for article-card keywords. These do not change taxonomy,
 * canonical URLs, or the domain/topic/task/concept facets on the reading page.
 * Add new editorial labels here so the same keyword keeps its meaning and color.
 */
export const articleTopicGroups = {
  asset: { label: "资产与指数", tone: "blue" },
  entity: { label: "平台与工具", tone: "violet" },
  action: { label: "操作与学习", tone: "green" },
  research: { label: "研究与原理", tone: "teal" },
  caution: { label: "费用与风险", tone: "amber" },
  benefit: { label: "福利与权益", tone: "rose" },
} as const;

type TopicGroup = keyof typeof articleTopicGroups;
const labels: Record<TopicGroup, string> = {
  asset: "美股|代币化美股|现货|纳指|标普500|比特币|USDC|港股|纳斯达克|QQQ|稳定币|加密货币|USDT|BTC|ETH|合约|欧元|美元|ETF|A股|纳斯达克100|指数基金|基金|数字证券|链上产品|链上资产|港美股|美股投资|QDII|指数投资|A/C 份额|股票|国债|链上美股|IPO|ANT",
  entity: "SpaceX|Anthropic|Gate|U卡|ChatGPT|纳瓦尔|巴菲特|海力士|AWS|Azure|致富|复星|腾达|BIT|BBAE|Kraken|Google|Gmail|Apple ID|Telegram|手机号|SIM|eSIM|XeSIM|BeeSIM|giffgaff|海妖|交易所|iFAST|众安|嘉信|IBKR|盈透|盈立|支付宝|银河|券商|钱包|DEX|币安|Wise Witness|SafePal|Fiat24|ZA Bank|银河证券|盈透证券|腾达证券|GigaMoney|复星证券|SGB银行|香港银行|汇立银行|建行亚洲|平安数字银行|众安银行|StockCoin|StableStock|Wise VIP|社群|Wise 网站|工具卡|手机卡|MPCard|Gate Card|Bitget Wallet|StarryBlu|UU Wallet|BenPay|虚拟 U 卡|汇丰|港美券商|Bybit|BiyaPay|虚拟卡|Binance|Bitget|OKX|美联储|致富证券|Schwab|澳门蚂蚁银行|Predict|沉浸式翻译|Bybit Card|Apple 账号|Firstrade|香港蚂蚁银行|汇丰 One|天星银行|中银香港|Wise|GamsGo|AI 工具|MPI|盈立新加坡|uSMART SG|bStocks|Claude|信用卡|研究工具|数据工具",
  action: "注册|订阅|买币教程|核验条件|开户|入金|出海|应用下载|旅行流量|出金|券商对比|换汇|链上交易查账|综合练习与复盘|恢复|第一笔现货买卖|卖币|法币出金|钱包创建|收发|钱包授权|购买渠道|C2C|P2P|订单|链上转账|Memo|到账|保管|见证开户|银行对比|网点查询|限价单|市价单|结算|出入金|入门|跨境汇款|结汇|集合打新|新股申购|配号|收益分配|平台对比|投资路径|交易准备|账户准备|银行转账|材料准备|转账|身份验证|消费|链上打新|申购|交易流程|学习|投资学习|使用指南|使用教程|申请|绑定|激活|保号|日常维护|充值开卡|支付绑定|账户注册|卡片申请|地址证明|账户申请|转账使用|日常支付|订阅支付|U 卡对比|港卡怎么选|银行开户|开户材料|账户启用|券商入金|同名账户|收款资料|汇款附言|银行入金|KYC|资金流转|C2C 入金|资格判断|补绑|官方入口|换绑|联系 Wise|问答第二期|资金配置|申请材料|账户审核|账户使用|双语字幕|网页翻译|长期定投|认证|充值激活|美区注册|地区设置|基金购买|问答第一期|定投|基金选择|审核|身份认证|信息填写|账户设置|申请资料|跨境收款|订阅使用|支付账户对比|开户前核对|护照|开卡材料|官方订阅|选卡|账单地址|付款|身份证开户",
  research: "AI|演讲|商业航天|公司研究|HBM|资本开支|投研|存储|DRAM|NAND|AI 芯片|GPU|ASIC|云与平台|AI 基础设施|硬件|服务|回购|电商|广告|搜索广告|云服务|汽车|储能|ARR|AI 付费|零售|同店销售|会员费|财报|三张报表|公司指引|实际业绩|市场预期|指数权重|基金持仓|人民币净值|季度跟踪|定制芯片|网络|基础设施软件|计算|价格、市值与流动性|稳定币与美元区别|券商账户|境外账户|现金账户|保证金账户|购买力|币种|交易时段|资金状态|证券账户|中期选举|投资策略|历史回测|产品认识|账户|基础功能|资金路径|两地账户|投资|服务体系|蓝牙|套餐|支付账户|净到账|利率|资产定价|市场手记|估值|复利|投资周期|场内场外|品类澄清|股东权利|银行账户",
  caution: "市场回调|杠杆|费用|账户安全|成本|盈亏核算|防骗|冻卡|银行风控|司法冻结|保证金|强平|佣金|交易费用|开卡费|消费成本|月费|汇款费用|中转费|账号安全|风险理解|持有成本|安全设置",
  benefit: "12月福利|返佣|免五|开户福利|返现|邀请码",
};

const normalize = (value: string) => value.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
const groupsByLabel = new Map<string, TopicGroup>();
for (const group of Object.keys(labels) as TopicGroup[]) {
  for (const label of labels[group].split("|")) groupsByLabel.set(normalize(label), group);
}

export function getArticleTopicAppearance(label: string) {
  const group = groupsByLabel.get(normalize(label));
  // Uncatalogued future topics remain readable without guessing a category.
  return group ? { group, ...articleTopicGroups[group] } : { group: "general", label: "文章主题", tone: "blue" };
}
