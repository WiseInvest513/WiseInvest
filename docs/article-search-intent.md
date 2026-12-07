# 文章搜索意图审阅（本地待审）

原有 147 篇已配置英文网址；本轮追加的 **128 篇完整阅读与 Google 检索已完成**，另补 2 篇主查询。原批次累计 **150 条实际查询记录**；12 月 8 日的补充检索另记在对应主题下。补齐 Gate 交易所独立教程后，当前共有 **148 篇**本地文章。本轮没有搜索量、关键词难度或 Search Console 点击数据，不能把搜索结果数量当作需求量。

首批 12 篇加密重点页面已有对应 Google 检索记录（含 Gate 卡片与交易所需求的区别）；仍不等于其所有次级查询或时效事实核验完毕。

用户已明确：**加密业务优先，目标是把相关搜索需求接到适用的注册、入金及邀请关系办理入口。** 面向中文读者，标题、摘要与正文保持中文；英文 slug 提供稳定、可读的地址，不替代正文价值与检索验证。

## 加密优先级与文章分工

| 阶段 | 读者在找什么 | 首批承接页 | 下一步 |
| --- | --- | --- | --- |
| 初步了解 | 比特币怎么买、USDT 是什么 | 买比特币总入口、资产基础课 | 按真实资金来源和资格选择平台 |
| 平台选择 | 币安/OKX/Bitget 有什么区别 | 平台比较、各平台教程 | 明确交易所、钱包、卡片区别 |
| 准备注册 | 如何注册、邀请码填哪里、手续费返佣 | 币安、OKX、Bitget 注册主篇 | 在实际注册步骤使用共享邀请卡 |
| 已有账户 | 忘填邀请码、查邀请关系、能否补绑 | 币安补绑、Bitget 换绑独立文章 | 按真实账户状态核对，不强迫重开户 |
| 资金操作 | C2C 买 USDT、转币、银行入金和提现 | P2P、转账基础课、Kraken 全流程 | 核对到账、成本及本人银行路径 |
| 持续使用 | 交易费用、账单、返佣记录 | 平台费用说明、交易与转账课 | 检查实际结果；返佣与投资收益分开 |

邀请码、权益、期限继续由 `lib/registration-channels.ts` 和 `lib/registration-benefits.ts` 统一维护。邀请卡已经带 `rel="sponsored noopener noreferrer"`，正文普通来源链接保留其来源性质。不给所有文章重复堆邀请码、不借竞争页面上的更高比例修改本渠道承诺，也不虚构专属链接。

已新增 **Gate 交易所注册、链上入金与现货教程**，渠道主教程与 Predict 入口已接入；Gate Card 仍是独立开卡教程。OKX 普通邀请与欧洲站联盟换绑分别说明，Gate 老账户补绑缺少通用官方依据，不承诺可办。Bybit 资格与钱包卡仍分别处理。

## Google 实际检索记录

环境：中文 Google，结果页显示香港；结果会随地区与时间变化。记录自然结果的内容类型及相关问题，不采信 AI 概览中的财务、资格或奖励说法。精确记录在 [检索证据 JSON](reviews/seo-google-search-intent-2026-12-07.json)。

### Kraken 海妖 注册 入金 出金

结果同时覆盖注册/KYC、加密入金与银行提现；相关搜索出现众安、美元与港卡。

处理：主标题覆盖注册与出入金；众安、iFAST 是章节细分，不把全文缩成出金单项。

### 如何购买比特币 新手

结果以购买步骤、渠道、钱包保管为主；相关问题涉及地区资格与最低购买量。

处理：保留购买总入口，与平台专篇和 P2P 操作课分工；不把地区资格写成保证。

### 纳斯达克基金 怎么买

结果混合人民币 QDII、场内 ETF、海外账户；存在限购与开户需求。

处理：渠道选择文保留投资入口比较定位；具体下单另由实操篇承接。

### 美股财报 怎么看 营收 现金流

结果有三张表入门、营收/EPS/指引解读与现金流专题。

处理：通用阅读教程从真实材料到财务判断；公司与单一指标文章分别承接后续问题。

### ChatGPT Plus 怎么订阅 支付

结果和相关问题集中在订阅渠道、支付方式与付款失败。

处理：订阅操作文区别于选卡比较及稳定币充值到卡片的完整资金流程。

### 香港银行 开户 资料 预约

主要结果是银行官方预约和开户材料入口；并非投资回报比较。

处理：这是境外开户准备文章的香港需求子集；其余地区需求仍需各自检索。

### HBM DRAM NAND 区别

结果偏向存储分类、用途与原理；现稿重点是 HBM 对 DRAM 硅资源的取舍。

处理：排除将现稿包装为完整存储百科；保留产能主题。主关键词 HBM 挤占 DRAM 产能已补做实际检索，现稿继续聚焦产能取舍。

### 英伟达 财报 分析 毛利率 网络业务

结果含当季财报公告、财报站与毛利率/指引复盘，时效性明显。

处理：现稿定位财报阅读方法与业务理解，不宣称最新季度数字，不机械加入当前年份。

### 博通 靠什么赚钱 ASIC 软件 业务

结果同时关注定制芯片、网络和基础设施软件；相关搜索有公司业务和股票代码。

处理：保留公司商业模式主线；GPU/ASIC 比较专题承担技术选型问题。

### 币安注册教程 新手 入金 现货

2026-12-08 在 Google 实查[这条查询](https://www.google.com/search?q=%E5%B8%81%E5%AE%89%E6%B3%A8%E5%86%8C%E6%95%99%E7%A8%8B+%E6%96%B0%E6%89%8B+%E5%85%A5%E9%87%91+%E7%8E%B0%E8%B4%A7&hl=zh-CN)（简体中文，页脚显示香港，未登录）。自然结果包括币安广场的注册入金实操文，以及慢活夫妻的开户图解，摘要连续覆盖 KYC、2FA、资金划转和首次现货买入。本篇用原稿实拍串起以上步骤，解释支付完成、充值确认中、挂单和实际成交的区别；邀请返佣放进费用章，社群在文末。沿用现有网址。未获取搜索量或排名数据。

### 币安 注册 邀请码 手续费 返佣

出现邀请码注册与返佣查询；大量结果是社区帖及渠道推广，不等于官方规则。

2026-12-08 再查同一查询（Google，简体中文，页脚显示香港，未登录）。自然结果包括币安广场的个人邀请码帖、币安官方邀请返券活动与 UDN 博客；相关搜索出现“币安返佣在哪里看”。本篇据此把填写邀请码、确认邀请关系、查询受邀者返现分别写清。返佣比例取 Wise 渠道政策，返现记录入口取币安官方公告。免费群与 VIP 核验是本站注册后的服务需求，未将其记录为搜索流量数据。

### 币安 邀请码 忘记填 补绑

结果集中于漏填补救、老账户条件与查询邀请关系。

处理：保留独立补绑文和旧账户状态判断；不能将新注册入口当作所有补绑方式。

### Bitget 注册 邀请码 返佣

结果混入交易所、代理商后台和 Wallet Card 消费返佣。

处理：明确交易所账户；钱包卡另设教程，不混用同品牌收益及邀请规则。

2026-12-08 检索 [Bitget 怎么注册 从币安充值 现货买币](https://www.google.com/search?hl=zh-CN&q=Bitget%20%E6%80%8E%E4%B9%88%E6%B3%A8%E5%86%8C%20%E4%BB%8E%E5%B8%81%E5%AE%89%E5%85%85%E5%80%BC%20%E7%8E%B0%E8%B4%A7%E4%B9%B0%E5%B8%81)（Google，简体中文，香港，未登录）。结果同时出现 Bitget Wallet、Raysky 教程和 Invest Nav 注册教程。本篇明确交易所账户的收款入口，演示从币安和欧易转入时的网络选择，再接现货买入与成交记录；钱包和老账户补绑各有独立入口。

### Bitget 邀请码 忘记填 换绑

结果包含不能补填、注销等待、补救绑定等相互冲突说法，还混入钱包卡绑定。

处理：标题用能否补绑的问句；现有渠道反馈与官方条款冲突保留，不能宣传所有账户直接换绑。

### 欧易 OKX 注册 邀请码 手续费返佣

结果既有交易所返佣也有 DEX 邀请计划，相关问题关注邀请码用途和费率。

处理：主篇明确交易所注册/C2C/现货；不把 DEX 钱包邀请规则套入交易所账户。

2026-12-08 检索 [欧易 OKX 注册 C2C 买 USDT 怎么付款](https://www.google.com/search?hl=zh-CN&q=%E6%AC%A7%E6%98%93%20OKX%20%E6%B3%A8%E5%86%8C%20C2C%20%E4%B9%B0%20USDT%20%E6%80%8E%E4%B9%88%E4%BB%98%E6%AC%BE)（Google，简体中文，香港，未登录）。结果包括欧易官方 C2C 帮助与快捷买币页、UDN 操作教程和视频。正文按注册、确认订单、实际付款、等待放币、查资金账户串联，并用历史订单说明估价和最终应付金额的区别。

### Gate 注册 邀请码 返佣

结果混合交易所注册、Gate Wallet 和 Gate Card 推荐计划。

处理：已新增 Gate 交易所独立教程，覆盖资格、注册、充值与现货，修正主教程入口；卡片文章保留原定位。

### 买币选择哪个交易所 手续费 币安 欧易 Bitget

结果集中于平台对比、手续费、安全与交易深度；相关问题包括币安与欧易哪个好、费率及支持国家。

处理：主篇承接选择与成本比较，再进入各平台注册文；没有核验实时费率表，不宣称某家最低。

### C2C 怎么买 USDT 币安 付款 到账

结果包含官方 C2C 买币入口、网站/App 教程，相关搜索关注付款方式、流程图片、转账和价格。

处理：搜索标题补上 P2P 同义词；摘要聚焦订单、付款、放币与划转。冻卡问题由独立文章深入讲，不把它当作每次买币必经步骤。

### USDT 转币 网络 地址 TRC20 ERC20 怎么选

自然结果集中于 ERC20、TRC20、BEP20 的区别、地址和网络选择；相关问题关注地址查询与 USDT 转账。

处理：用 USDT 转账承接入口，正文保留双端兼容、地址/Memo、净到账及确认核对。本文没有完整网络费率横评，标题不承诺哪条链最便宜。

### 怎么卖币 USDT 提现到银行卡

结果包含 P2P 卖币、银行转账与法币退出；相关问题区分港卡、人民币及 USDT 收款，部分标题宣称秒到账。

处理：使用银行提现的自然问法；正文先解释 USDT、平台法币余额和银行入账的区别，再分别衔接 Kraken 与 P2P。保留地区边界，不复制秒到账承诺。

### Gate Card 怎么申请 费用 Apple Pay 支付宝

结果以开卡、资格、费用与移动支付为主；本次检索也出现本站既有 Gate 卡文章。单次结果不代表稳定排名或搜索量。

处理：保留 Gate Card 原有标题和网址定位；交易所注册返佣另记内容缺口，不将这篇卡片教程改装成全功能交易所教程。

## 后续逐篇执行与验收

1. 先读正文，确定文章真正解决的问题；需要改正文的篇目须完整阅读、复核来源并维护导读。
2. 用中文读者的实际说法检索 Google，记下查询、日期、地域、结果类型和相关文章；区分官方帮助与品牌社区帖。必要时用英文查证品牌术语，不把英文地址误当作英文内容。
3. 一篇确定一个主意图，列少量正文确实覆盖的次意图。与本站近似文章分工，发现缺内容先记缺口，不用标题承诺正文没有的东西。
4. 同步检视中文搜索标题、摘要、章节名、FAQ、站内链接与邀请入口；标题和摘要不写未经确认的开户/返佣保证，不凭空加入“最新”年份。
5. slug 上线后默认固定。以后更新内容或中文标题不反复改网址；确需更改时保留旧址直接 308 到最终页。
6. 发布后再用 Search Console 比较页面/查询的展示、点击、CTR、收录与排名；转化侧分别看教程到邀请入口点击、实际绑定和有效账户。本站目前未新增或验证这些业务统计，不能把点击等同于返佣到账。

## 本轮交付与边界

逐篇清单包含正文哈希、实际查询、观察与改动理由。没有强行给已匹配的文章换标题，也没有把历史稿重写成“最新攻略”。事实修正只覆盖本轮核验事项，见 [来源复核记录](reviews/seo-source-checks-2026-12-07.json)；不能据此声称全库每个费率、财务数字和截图已更新。

新稿规范见 [SEO 创作规范](article-seo.md)，已接入 `wise-article-authoring` 和 prepare/finalize 门禁。技术验收及未执行的上线事项见 [本地交付记录](reviews/seo-local-delivery-2026-12-07.md)。

## 148 篇逐篇对照

以下为已核对的目标查询，不是搜索量结论。源码和本地预览均可打开；详见 [完整审阅 JSON](reviews/article-search-intent.json)。

| 文章 | 主查询 | 本地预览 | Google 记录 |
| --- | --- | --- | --- |
| [币安注册与使用教程：从开户认证、入金到第一次现货买币](../content/articles/crypto/biance/biance.md) | 币安注册教程、新手入金与现货操作 | [how-to-buy-crypto-on-binance](http://localhost:3002/articles/how-to-buy-crypto-on-binance) | `binance` |
| [币安忘记填写邀请码怎么办？先查邀请关系，再看三种补绑情况](../content/articles/crypto/binance-referral/binance-referral.md) | 币安忘填邀请码怎么补填 | [add-binance-referral-code-after-registration](http://localhost:3002/articles/add-binance-referral-code-after-registration) | `binance-rebind` |
| [Bitget 怎么注册和入金？从身份认证、转入 USDT 到第一笔现货订单](../content/articles/crypto/Bitget/bitget.md) | Bitget 怎么注册和链上充值 | [bitget-registration-and-funding](http://localhost:3002/articles/bitget-registration-and-funding) | `bitget` |
| [Bitget 忘记填邀请码或想换绑怎么办？先看这两种情况](../content/articles/crypto/bitget-referral/bitget-referral.md) | Bitget 邀请码怎么补绑换绑 | [bitget-referral-code-change-and-binding](http://localhost:3002/articles/bitget-referral-code-change-and-binding) | `bitget-rebind` |
| [第一次买币去哪？大陆资格、手续费对比与交易所入口怎么选](../content/articles/crypto/crypto-buying-platforms/index.md) | 买币选择哪个交易所 | [how-to-choose-a-crypto-exchange](http://localhost:3002/articles/how-to-choose-a-crypto-exchange) | `exchange-comparison` |
| [C2C 怎么买 USDT？币安付款、收币、到账与冻卡注意](../content/articles/crypto/crypto-c2c-funding/index.md) | C2C 怎么买 USDT | [how-to-buy-usdt-with-p2p](http://localhost:3002/articles/how-to-buy-usdt-with-p2p) | `p2p-buy` |
| [卖币以后钱怎么回来？现货卖出、法币出金与到账核对](../content/articles/crypto/crypto-selling-and-cashout/index.md) | 怎么卖币提现到银行 | [how-to-sell-crypto-and-cash-out](http://localhost:3002/articles/how-to-sell-crypto-and-cash-out) | `crypto-cashout` |
| [第一次转币：网络、地址怎么选，怎样确认真正到账？](../content/articles/crypto/crypto-transfer-basics/index.md) | 转币怎么选网络和地址 | [how-to-transfer-crypto](http://localhost:3002/articles/how-to-transfer-crypto) | `crypto-transfer` |
| [Gate 怎么注册和买币？从账户资格、链上入金到现货成交](../content/articles/crypto/gate-exchange-guide/index.md) | Gate 注册 邀请码 返佣 | [gate-registration-deposit-and-spot-trading](http://localhost:3002/articles/gate-registration-deposit-and-spot-trading) | `gate` |
| [比特币怎么买？币安、Bitget 注册到现货买入图解](../content/articles/crypto/how-to-buy-bitcoin/index.md) | 比特币怎么买 | [how-to-buy-bitcoin](http://localhost:3002/articles/how-to-buy-bitcoin) | `bitcoin` |
| [海妖 Kraken Pro 教程：注册认证、入金出金、理财与交易](../content/articles/crypto/Kraken/kraken.md) | Kraken 海妖怎么注册、入金和提现到银行 | [kraken-registration-deposit-withdrawal-guide](http://localhost:3002/articles/kraken-registration-deposit-withdrawal-guide) | `kraken` |
| [OKX 怎么买币？注册认证、C2C 订单与现货成交](../content/articles/crypto/okx/okx.md) | 欧易 OKX 怎么买币 | [how-to-buy-crypto-on-okx](http://localhost:3002/articles/how-to-buy-crypto-on-okx) | `okx` |
| [Gate卡怎么申请？费用、绑支付与 Apple Pay 怎么核对](../content/articles/vcard/Gate/Gate.md) | Gate 卡怎么申请绑定支付宝 Apple Pay | [gate-card-application-and-payments](http://localhost:3002/articles/gate-card-application-and-payments) | `gate-card` |
| [Bybit 还能注册吗？资格、入金与活动规则怎么核对](../content/articles/crypto/bybit/bybit.md) | Bybit 大陆还能注册吗 | [bybit-registration-and-eligibility](http://localhost:3002/articles/bybit-registration-and-eligibility) | `review-bybit-guide` |
| [入金前先做好账户安全：验证器、通行密钥与换手机恢复](../content/articles/crypto/crypto-account-security/index.md) | 交易所 谷歌验证器 换手机 恢复 | [crypto-account-security-and-recovery](http://localhost:3002/articles/crypto-account-security-and-recovery) | `review-crypto-account-security` |
| [C2C 买 U 冻卡怎么办？银行风控与司法冻结怎么分](../content/articles/crypto/crypto-c2c-freeze/index.md) | C2C 买 USDT 银行卡冻结怎么办 | [p2p-crypto-bank-account-freeze](http://localhost:3002/articles/p2p-crypto-bank-account-freeze) | `review-crypto-c2c-freeze` |
| [买币到底赚了多少？成交均价、手续费与实际盈亏怎么算](../content/articles/crypto/crypto-cost-and-profit/index.md) | 加密货币 成本价 手续费 盈亏 怎么算 | [crypto-trading-costs-and-profit-calculation](http://localhost:3002/articles/crypto-trading-costs-and-profit-calculation) | `review-crypto-cost-and-profit` |
| [链上显示成功，币在哪里？用区块浏览器核对一笔转账](../content/articles/crypto/crypto-explorer-reading/index.md) | 链上转账成功 但没到账 TxID 怎么查 | [crypto-transaction-confirmed-but-not-received](http://localhost:3002/articles/crypto-transaction-confirmed-but-not-received) | `review-crypto-explorer-reading` |
| [第一笔现货买卖：从 100 USDT 到买入、撤单与卖出](../content/articles/crypto/crypto-first-spot-trade/index.md) | BTC USDT 现货 限价 市价 买入 撤单 | [bitcoin-spot-limit-and-market-orders](http://localhost:3002/articles/bitcoin-spot-limit-and-market-orders) | `review-crypto-first-spot-trade` |
| [BTC、ETH、USDT 分别是什么？第一次接触加密货币先看这篇](../content/articles/crypto/crypto-first-steps/index.md) | BTC ETH USDT 有什么区别 | [bitcoin-ethereum-and-usdt-explained](http://localhost:3002/articles/bitcoin-ethereum-and-usdt-explained) | `review-crypto-first-steps` |
| [币价低就是便宜吗？市值、流通量与成交深度怎么看](../content/articles/crypto/crypto-market-basics/index.md) | 加密货币 市值 FDV 流通量 怎么看 | [crypto-market-cap-and-liquidity](http://localhost:3002/articles/crypto-market-cap-and-liquidity) | `review-crypto-market-basics` |
| [学完以后会了吗？买卖、转账与钱包权限综合练习](../content/articles/crypto/crypto-practice-check/index.md) | 加密货币 入门 交易 练习题 | [crypto-trading-practice-exercises](http://localhost:3002/articles/crypto-trading-practice-exercises) | `review-crypto-practice-check` |
| [买币和开合约有什么区别？现货、杠杆与强平入门](../content/articles/crypto/crypto-spot-futures/index.md) | 现货和合约有什么区别 杠杆 爆仓 | [crypto-spot-vs-futures-trading](http://localhost:3002/articles/crypto-spot-vs-futures-trading) | `review-crypto-spot-futures` |
| [USDT、USDC 和美元一样吗？稳定币、赎回与多链版本](../content/articles/crypto/crypto-stablecoin-basics/index.md) | USDT USDC 和美元 有什么区别 | [usdt-usdc-and-stablecoins-explained](http://localhost:3002/articles/usdt-usdc-and-stablecoins-explained) | `review-crypto-stablecoin-basics` |
| [第一次使用自管钱包：创建、备份、恢复与收发币](../content/articles/crypto/crypto-wallet-first-use/index.md) | MetaMask 钱包 创建 备份 恢复 教程 | [metamask-wallet-setup-and-recovery](http://localhost:3002/articles/metamask-wallet-setup-and-recovery) | `review-crypto-wallet-first-use` |
| [连接钱包以后发生了什么？授权、签名与常见骗局](../content/articles/crypto/crypto-wallet-permissions/index.md) | 钱包 授权 签名 区别 撤销授权 | [crypto-wallet-approvals-and-signatures](http://localhost:3002/articles/crypto-wallet-approvals-and-signatures) | `review-crypto-wallet-permissions` |
| [Wise VIP 使用指南：内容体系、加入方式与会员权益](../content/articles/VIP/web.md) | WiseInvest VIP 加入 权益 | [wise-vip-membership-guide](http://localhost:3002/articles/wise-vip-membership-guide) | `review-VIP` |
| [Wise VIP 市场手记 Vol.01｜市场没结束，只是进入了估值摩擦期](../content/articles/VIP/001.md) | 2026 下半年美股市场展望 | [market-outlook-2026-second-half](http://localhost:3002/articles/market-outlook-2026-second-half) | `review-VIP001` |
| [从加息预期、政策落地到经济变化，理解美股、BTC和黄金背后的交易机会](../content/articles/VIP/002.md) | 美联储加息降息对美股比特币黄金的影响 | [fed-interest-rates-stocks-bitcoin-gold](http://localhost:3002/articles/fed-interest-rates-stocks-bitcoin-gold) | `review-VIP002` |
| [开完卡怎么订阅 ChatGPT？账单地址怎么填](../content/articles/ai/chatgpt-how-to-subscribe/chatgpt-how-to-subscribe.md) | ChatGPT Plus 怎么订阅账单地址怎么填 | [how-to-subscribe-to-chatgpt-plus](http://localhost:3002/articles/how-to-subscribe-to-chatgpt-plus) | `chatgpt` |
| [ChatGPT 订阅可以用哪些卡？大陆怎么选、怎么开](../content/articles/ai/chatgpt-which-card/chatgpt-which-card.md) | ChatGPT 订阅用什么卡 | [cards-for-chatgpt-subscription](http://localhost:3002/articles/cards-for-chatgpt-subscription) | `review-chatgpt-which-card` |
| [怎么订阅 Claude？用哪些卡付、账单地址怎么填](../content/articles/ai/claude-how-to-subscribe/claude-how-to-subscribe.md) | Claude 怎么订阅账单地址怎么填 | [how-to-subscribe-to-claude](http://localhost:3002/articles/how-to-subscribe-to-claude) | `review-claude-how-to-subscribe` |
| [EasyClaw 是什么？一套会选股、盯盘、追踪逻辑的 AI 投研系统](../content/articles/ai/easyclaw-ai-research-system/index.md) | EasyClaw 怎么做 AI 选股和盯盘 | [easyclaw-ai-investment-research](http://localhost:3002/articles/easyclaw-ai-investment-research) | `review-easyclaw-ai-research-system` |
| [GamsGo 订阅购买指南：套餐区别、交付检查与使用注意事项](../content/articles/ai/gamsgo/gamsgo.md) | GamsGo 是什么怎么买订阅 | [gamsgo-subscription-guide](http://localhost:3002/articles/gamsgo-subscription-guide) | `review-gamsgo-guide` |
| [沉浸式翻译使用教程：网页、视频字幕与输入框翻译](../content/articles/ai/translation/trans.md) | 沉浸式翻译怎么用 | [immersive-translate-guide](http://localhost:3002/articles/immersive-translate-guide) | `review-immersive-translate-guide` |
| [SGB 新加坡海湾银行怎么开户？资格、申请与资金核对](../content/articles/bank/SGB/SGB.md) | SGB 新加坡海湾银行开户 | [singapore-gulf-bank-account-opening](http://localhost:3002/articles/singapore-gulf-bank-account-opening) | `review-SGB-register` |
| [蚂蚁银行（澳门）怎么开户？申请步骤与入资奖励](../content/articles/bank/澳门蚂蚁/aomenmayi.md) | 澳门蚂蚁银行怎么开户 | [ant-bank-macao-account-opening](http://localhost:3002/articles/ant-bank-macao-account-opening) | `review-aomenmayi-register` |
| [开户前先核对什么？银行主体、申请材料与账户启用](../content/articles/bank/bank-account-preparation/index.md) | 境外银行开户需要什么材料 银行和支付账户区别 | [overseas-bank-account-opening-checklist](http://localhost:3002/articles/overseas-bank-account-opening-checklist) | `review-bank-account-preparation` |
| [第一次给券商入金：同名、收款资料与汇款附言怎么核对](../content/articles/bank/bank-broker-funding-details/index.md) | 券商入金收款人和汇款附言怎么填 | [brokerage-deposit-bank-details](http://localhost:3002/articles/brokerage-deposit-bank-details) | `review-bank-broker-funding-details` |
| [零手续费就便宜吗？换汇、汇款与到账总成本怎么算](../content/articles/bank/bank-fx-transfer-cost/index.md) | 跨境汇款换汇总费用怎么算 | [currency-exchange-and-transfer-costs](http://localhost:3002/articles/currency-exchange-and-transfer-costs) | `review-bank-fx-transfer-cost` |
| [港卡怎么选？众安、汇丰、中银与见证开户有什么区别](../content/articles/bank/hk-bank-comparison/hk-bank-comparison.md) | 香港银行卡怎么选 众安 汇丰 中银 | [hong-kong-bank-account-comparison](http://localhost:3002/articles/hong-kong-bank-account-comparison) | `review-hk-bank-comparison` |
| [汇丰香港 HSBC One 怎么开？2026 月费与低结存怎么算](../content/articles/bank/汇丰银行/huifeng.md) | 汇丰 One 开户 月费 2026 | [hsbc-one-account-opening-and-fees](http://localhost:3002/articles/hsbc-one-account-opening-and-fees) | `review-huifeng-register` |
| [汇立银行怎么开户转账？材料、申请与使用检查](../content/articles/bank/汇立银行/huili.md) | 汇立银行开户 转数快 | [welab-bank-account-opening](http://localhost:3002/articles/welab-bank-account-opening) | `review-huili` |
| [iFAST 怎么开户入金？资料准备与汇款核对](../content/articles/bank/ifast/Ifast.md) | iFAST Global Bank 怎么开户入金 | [ifast-global-bank-account-opening](http://localhost:3002/articles/ifast-global-bank-account-opening) | `review-ifast-guide` |
| [建行亚洲 e 账户怎么开？启用状态与跨境转账](../content/articles/bank/建行亚洲/jianhang.md) | 建行亚洲 e账户 开户后无法转账 | [ccb-asia-account-opening](http://localhost:3002/articles/ccb-asia-account-opening) | `review-jianhang` |
| [境外银行见证开户怎么办理？平台比较与材料核对](../content/articles/bank/见证开户/jianzheng.md) | 境外银行见证开户 汇丰 渣打 条件 | [overseas-bank-account-opening-without-travel](http://localhost:3002/articles/overseas-bank-account-opening-without-travel) | `review-jianzheng` |
| [平安数字银行怎么开户？银行账户与投资申请要注意什么](../content/articles/bank/平安数字银行/pingan.md) | 平安数字银行开户 投资账户 | [ping-an-digital-bank-account-opening](http://localhost:3002/articles/ping-an-digital-bank-account-opening) | `review-pingan` |
| [大象银行（原天星）怎么开户？访港准备与账户检查](../content/articles/bank/天星/tianxing.md) | 大象银行原天星银行怎么开户 | [elebank-account-opening](http://localhost:3002/articles/elebank-account-opening) | `review-tianxing-register` |
| [Wise 账户怎么注册？多币种余额、验证与收款资料](../content/articles/bank/Wise/wise.md) | Wise 怎么注册和验证账户 | [wise-account-opening-guide](http://localhost:3002/articles/wise-account-opening-guide) | `review-wise-register` |
| [蚂蚁银行（香港）怎么开户？访港申请与提交后检查](../content/articles/bank/香港蚂蚁/xianggangmayi.md) | 香港蚂蚁银行怎么开户 | [ant-bank-hong-kong-account-opening](http://localhost:3002/articles/ant-bank-hong-kong-account-opening) | `review-xianggangmayi-register` |
| [众安银行怎么用？开户、转账、卡片与投资功能有什么区别](../content/articles/bank/众安介绍/zhongan.md) | 众安银行怎么用 转账 ZA Card 美股 | [za-bank-transfers-cards-and-investing](http://localhost:3002/articles/za-bank-transfers-cards-and-investing) | `review-zhongan-intro` |
| [众安银行怎么开户？被拒怎么办、下一步换哪家](../content/articles/bank/众安/zhongan.md) | 众安银行怎么开户 被拒怎么办 | [za-bank-account-opening](http://localhost:3002/articles/za-bank-account-opening) | `review-zhongan-register` |
| [中银香港怎么开户？访港申请、资料填写与手机银行启用](../content/articles/bank/中银香港/zhongying.md) | 中银香港开户需要什么材料 | [bank-of-china-hong-kong-account-opening](http://localhost:3002/articles/bank-of-china-hong-kong-account-opening) | `review-zhongying-register` |
| [BBAE 必贝怎么开户入金？平台结构、申请步骤与奖励条件](../content/articles/broker/BBAE/IBKR.md) | BBAE 必贝 开户 入金 转仓 | [bbae-account-opening-and-funding](http://localhost:3002/articles/bbae-account-opening-and-funding) | `review-BBAE` |
| [盈透 IBKR 怎么开户入金？资料准备、审核与汇款核对](../content/articles/broker/IBKR/IBKR.md) | 盈透证券 IBKR 开户 入金 | [interactive-brokers-account-opening](http://localhost:3002/articles/interactive-brokers-account-opening) | `review-IBKR` |
| [Anthropic 股票怎么买？ANT 上市后的三条路径](../content/articles/broker/anthropic-how-to-buy/index.md) | Anthropic 股票怎么买 ANT | [how-to-buy-anthropic-stock](http://localhost:3002/articles/how-to-buy-anthropic-stock) | `review-anthropic-how-to-buy` |
| [BBAE、嘉信理财和 IBKR 怎么选？背景、费用与入出金对比](../content/articles/broker/bbae-schwab-ibkr-comparison/bbae-schwab-ibkr-comparison.md) | BBAE 嘉信 盈透 费用 对比 | [bbae-schwab-interactive-brokers-comparison](http://localhost:3002/articles/bbae-schwab-interactive-brokers-comparison) | `review-bbae-schwab-ibkr-comparison` |
| [Crypto 用户如何投资真正的美股？BIT 产品介绍、开户与入金指南](../content/articles/broker/BIT/bit-account-guide.md) | BIT 美股开户 USDT 入金 | [bit-stock-account-opening-and-funding](http://localhost:3002/articles/bit-stock-account-opening-and-funding) | `review-bit-account-guide` |
| [BIT 值不值得用？链上美股、港资券商、美资券商全面对比](../content/articles/broker/BIT/bit-comparison.md) | BIT 美股靠谱吗 和盈透 对比 | [bit-stock-trading-review-and-comparison](http://localhost:3002/articles/bit-stock-trading-review-and-comparison) | `review-bit-comparison` |
| [第一证券 Firstrade 怎么开户？材料准备与申请流程](../content/articles/broker/第一证券/diyi.md) | 第一证券 Firstrade 怎么开户 | [firstrade-account-opening](http://localhost:3002/articles/firstrade-account-opening) | `review-diyi` |
| [复星证券怎么开户？材料、权限选择与申请步骤](../content/articles/broker/fuxing/fuxing.md) | 复星证券 星财富 怎么开户 | [fosun-securities-account-opening](http://localhost:3002/articles/fosun-securities-account-opening) | `review-futu-broker` |
| [复星、致富、盈立、腾达怎么选？背景、费用与入出金完整对比](../content/articles/broker/hk-sg-broker-comparison/hk-sg-broker-comparison.md) | 复星 致富 盈立 腾达 费用 对比 | [hong-kong-singapore-broker-fees-comparison](http://localhost:3002/articles/hong-kong-singapore-broker-fees-comparison) | `review-hk-sg-broker-comparison` |
| [众安与 iFAST 如何入金复星证券：eDDA、汇款与到账核对](../content/articles/broker/复星入金/fuxing-deposit.md) | 复星证券入金 众安 iFAST | [fund-fosun-securities-with-za-bank-and-ifast](http://localhost:3002/articles/fund-fosun-securities-with-za-bank-and-ifast) | `review-ifas-fuxing` |
| [嘉信 Schwab 怎么开户？材料、税务表格与申请流程](../content/articles/broker/嘉信/jiaxin.md) | 嘉信 Schwab 开户 材料 地址证明 | [charles-schwab-account-opening](http://localhost:3002/articles/charles-schwab-account-opening) | `review-jiaxin` |
| [SpaceX 股票怎么买？SPCX 上市后大陆怎么参与](../content/articles/broker/spacex-how-to-buy/index.md) | SpaceX 股票怎么买 SPCX | [how-to-buy-spacex-stock](http://localhost:3002/articles/how-to-buy-spacex-stock) | `review-spacex-how-to-buy` |
| [腾达证券怎么开户入金？操作步骤与奖励条件](../content/articles/broker/腾达/腾达.md) | 腾达证券 GigaMoney 开户 入金 | [gigamoney-account-opening-and-funding](http://localhost:3002/articles/gigamoney-account-opening-and-funding) | `review-tengda-broker` |
| [大陆用户买美股还能开哪家？路径怎么选（基金／港美券商／数字证券）](../content/articles/broker/美股平台对比/us-stock-platform-comparison.md) | 大陆买美股 还能开户 哪个平台 | [us-stock-investing-platforms-for-chinese-investors](http://localhost:3002/articles/us-stock-investing-platforms-for-chinese-investors) | `review-us-stock-platform-comparison` |
| [盈立新加坡怎么用身份证开户？别下成香港 App](../content/articles/broker/usmart-sg/usmart-sg.md) | 盈立新加坡 身份证开户 uSMART SG | [usmart-singapore-account-opening](http://localhost:3002/articles/usmart-singapore-account-opening) | `review-usmart-sg` |
| [致富证券怎么开户？申请步骤与入金奖励怎么领](../content/articles/broker/致富/zhifu.md) | 致富证券 开户 免佣 入金奖励 | [chief-securities-account-opening](http://localhost:3002/articles/chief-securities-account-opening) | `review-zhifu` |
| [设计师用了 Firefly，Adobe 就能多收一份钱吗？](../content/articles/companies/adobe-business-earnings/index.md) | Adobe AI 怎么赚钱 ARR 怎么看 | [adobe-ai-revenue-and-arr](http://localhost:3002/articles/adobe-ai-revenue-and-arr) | `review-adobe-business-earnings` |
| [谷歌多赚的搜索广告费，能证明 AI 搜索赚钱吗？](../content/articles/companies/alphabet-business-earnings/index.md) | 谷歌 AI 搜索怎么赚钱 | [google-ai-search-advertising-revenue](http://localhost:3002/articles/google-ai-search-advertising-revenue) | `review-alphabet-business-earnings` |
| [AWS 贡献了亚马逊过半经营利润，自由现金流为什么还在降？](../content/articles/companies/amazon-business-earnings/index.md) | 亚马逊 AWS 利润增长现金流为什么下降 | [amazon-aws-profits-and-free-cash-flow](http://localhost:3002/articles/amazon-aws-profits-and-free-cash-flow) | `review-amazon-business-earnings` |
| [苹果每股多赚的 1.38 美元，有多少来自股数减少？](../content/articles/companies/apple-business-earnings/index.md) | 苹果回购对 EPS 有多大影响 | [apple-stock-buybacks-and-eps](http://localhost:3002/articles/apple-stock-buybacks-and-eps) | `review-apple-business-earnings` |
| [博通靠什么赚钱？定制芯片、网络与软件业务怎么拆开看](../content/articles/companies/broadcom-business-earnings/index.md) | 博通靠什么赚钱 | [broadcom-business-and-earnings](http://localhost:3002/articles/broadcom-business-and-earnings) | `broadcom` |
| [Costco 会员费涨了，顾客为什么还愿意回来？](../content/articles/companies/costco-business-earnings/index.md) | Costco 会员费与续费率怎么看 | [costco-membership-fees-and-renewal-rates](http://localhost:3002/articles/costco-membership-fees-and-renewal-rates) | `review-costco-business-earnings` |
| [Meta 的广告多卖了 22%，多赚的钱去了哪里？](../content/articles/companies/meta-business-earnings/index.md) | Meta 广告收入增长 AI 开支怎么看 | [meta-ad-revenue-and-ai-capex](http://localhost:3002/articles/meta-ad-revenue-and-ai-capex) | `review-meta-business-earnings` |
| [美光靠什么赚钱？从 DRAM、NAND 到 HBM，怎样读懂它的财报](../content/articles/companies/micron-business-earnings/index.md) | 美光靠什么赚钱 HBM 如何影响财报 | [micron-dram-nand-hbm-and-earnings](http://localhost:3002/articles/micron-dram-nand-hbm-and-earnings) | `review-micron-business-earnings` |
| [微软的 AI 投入怎样变成收入？Azure、软件订阅与资本开支怎么读](../content/articles/companies/microsoft-ai-earnings/index.md) | 微软 AI 资本开支 Azure 收入怎么分析 | [microsoft-ai-capex-and-azure-growth](http://localhost:3002/articles/microsoft-ai-capex-and-azure-growth) | `review-microsoft-ai-earnings` |
| [英伟达财报怎么看？从计算、网络到毛利率与现金回款](../content/articles/companies/nvidia-business-earnings/index.md) | 英伟达财报怎么看 | [nvidia-earnings-analysis](http://localhost:3002/articles/nvidia-earnings-analysis) | `nvidia` |
| [特斯拉少赚的汽车毛利，储能补上了多少？](../content/articles/companies/tesla-business-earnings/index.md) | 特斯拉储能能补上汽车利润下滑吗 | [tesla-automotive-and-energy-margins](http://localhost:3002/articles/tesla-automotive-and-energy-margins) | `review-tesla-business-earnings` |
| [Anthropic IPO 怎么看？估值判断与 Bitget 打新](../content/articles/crypto/anthropic-ipo/index.md) | Anthropic IPO 估值 Bitget rANT | [anthropic-ipo-valuation-analysis](http://localhost:3002/articles/anthropic-ipo-valuation-analysis) | `review-anthropic-ipo` |
| [A 股集合打新是什么？已有持仓如何参与，收益又怎么分？](../content/articles/domestic/collective-ipo/collective-ipo-guide.md) | A 股集合打新是什么 | [a-share-pooled-ipo-subscription](http://localhost:3002/articles/a-share-pooled-ipo-subscription) | `review-collective-ipo-guide` |
| [国内用户如何开始投资港美股：账户、资金与学习顺序](../content/articles/domestic/hk-us-guide/index.md) | 新手投资港美股需要准备什么 | [hong-kong-us-stock-investing-preparation](http://localhost:3002/articles/hong-kong-us-stock-investing-preparation) | `review-domestic-hk-us-guide` |
| [银河证券 ETF 免五指南：万 0.5、1 毛起，怎么申请、能省多少钱？](../content/articles/domestic/galaxy-etf/galaxy-etf-guide.md) | 银河证券 ETF 免五怎么申请 | [china-galaxy-etf-minimum-commission](http://localhost:3002/articles/china-galaxy-etf-minimum-commission) | `review-galaxy-etf-guide` |
| [如何投资美股：从银行卡、资金入账到传统券商、BIT 与交易所](../content/articles/domestic/meigu/index.md) | 如何投资美股 | [how-to-invest-in-us-stocks](http://localhost:3002/articles/how-to-invest-in-us-stocks) | `review-us-guide` |
| [账户里有钱，为什么还买不了美股？现金、购买力与保证金入门](../content/articles/domestic/us-stock-account-basics/index.md) | 美股账户有钱为什么购买力不足 | [brokerage-cash-buying-power-and-margin](http://localhost:3002/articles/brokerage-cash-buying-power-and-margin) | `review-us-stock-account-basics` |
| [第一次买美股：从看懂报价到确认订单成交](../content/articles/domestic/us-stock-first-order/index.md) | 美股第一次下单市价限价怎么选 | [how-to-place-your-first-us-stock-order](http://localhost:3002/articles/how-to-place-your-first-us-stock-order) | `review-us-stock-first-order` |
| [钱汇出了，为什么还不能交易或取走？美股资金状态入门](../content/articles/domestic/us-stock-money-status/index.md) | 美股卖出后为什么不能提现 | [brokerage-deposits-settlement-and-withdrawals](http://localhost:3002/articles/brokerage-deposits-settlement-and-withdrawals) | `review-us-stock-money-status` |
| [开始投资美股前：先把账户、资金和交易流程理清](../content/articles/domestic/us-stock-start/index.md) | 美股开户和入金先做什么 | [us-stock-investing-account-and-funding-basics](http://localhost:3002/articles/us-stock-investing-account-and-funding-basics) | `review-us-stock-start` |
| [财报“超预期”是什么意思？实际业绩、市场预期与公司指引怎么比较](../content/articles/earnings/earnings-expectations-guide/index.md) | 财报超预期是什么意思为什么股价还跌 | [earnings-beats-expectations-and-guidance](http://localhost:3002/articles/earnings-beats-expectations-and-guidance) | `review-earnings-expectations-guide` |
| [买的是纳指基金，为什么还要看英伟达、微软的财报？](../content/articles/earnings/nasdaq-fund-company-earnings/index.md) | 英伟达微软财报怎么影响纳指基金 | [company-earnings-and-nasdaq-funds](http://localhost:3002/articles/company-earnings-and-nasdaq-funds) | `review-nasdaq-fund-company-earnings` |
| [看完财报之后做什么？建立自己的季度跟踪清单](../content/articles/earnings/quarterly-company-checklist/index.md) | 投资研究 财报季度跟踪清单 指引复盘 | [quarterly-earnings-tracking-checklist](http://localhost:3002/articles/quarterly-earnings-tracking-checklist) | `review-quarterly-company-checklist` |
| [一份美股财报怎么读？从营收、利润到现金流与公司指引](../content/articles/earnings/us-earnings-reading/index.md) | 美股财报怎么看 | [how-to-read-earnings-reports](http://localhost:3002/articles/how-to-read-earnings-reports) | `earnings` |
| [纳指和标普历史回撤有多大？跌多少、多久才能回来](../content/articles/index/etf-learning/historical-drawdowns.md) | 纳指和标普历史最大回撤和恢复时间 | [nasdaq-sp500-historical-drawdowns](http://localhost:3002/articles/nasdaq-sp500-historical-drawdowns) | `review-etf-historical-drawdowns` |
| [ETF 如何运作？从基金份额到申购赎回机制](../content/articles/index/etf-learning/what-is-etf.md) | ETF 是什么怎么运作 | [how-etfs-work](http://localhost:3002/articles/how-etfs-work) | `review-etf-how-it-works` |
| [美股 ETF 怎么选？SPY、QQQ、VTI 等十只产品有什么区别](../content/articles/index/etf-learning/major-us-etfs.md) | 美股 ETF 怎么选 SPY VOO QQQ VTI | [spy-voo-qqq-vti-etf-comparison](http://localhost:3002/articles/spy-voo-qqq-vti-etf-comparison) | `review-etf-major-products` |
| [纳指和标普 500 有什么区别？重叠持仓后该怎么选](../content/articles/index/etf-learning/nasdaq-vs-sp500.md) | 纳指和标普 500 买哪个好 | [nasdaq-100-vs-sp500](http://localhost:3002/articles/nasdaq-100-vs-sp500) | `review-etf-nasdaq-vs-sp500` |
| [QDII 限购和 ETF 溢价怎么看？买得到不等于值得买](../content/articles/index/etf-learning/limits-premium-nav.md) | QDII 限购 ETF 溢价高能买吗 | [qdii-etf-premiums-and-net-asset-value](http://localhost:3002/articles/qdii-etf-premiums-and-net-asset-value) | `review-etf-premium-nav` |
| [为什么 ETF 收益和指数不一样？怎么核对账户回报](../content/articles/index/etf-learning/understand-returns.md) | ETF 收益为什么和指数不一样 | [etf-index-and-portfolio-returns](http://localhost:3002/articles/etf-index-and-portfolio-returns) | `review-etf-understand-returns` |
| [场内基金和场外基金有什么区别？怎么选](../content/articles/index/场内外基金区别/passive-millionaire.md) | 场内基金和场外基金哪个好 | [exchange-traded-vs-off-exchange-funds](http://localhost:3002/articles/exchange-traded-vs-off-exchange-funds) | `review-idifferentIndex` |
| [纳指与标普基金怎么选？三类购买渠道与产品筛选指南](../content/articles/index/纳指投资最详细教程/passive-millionaire.md) | 纳指基金怎么选 费率 跟踪误差 | [how-to-choose-nasdaq-sp500-funds](http://localhost:3002/articles/how-to-choose-nasdaq-sp500-funds) | `review-index-guide` |
| [支付宝怎么买纳指和标普基金？从搜到下单怎么走](../content/articles/index/纳指:标普购买实操/passive-millionaire.md) | 支付宝怎么买纳指和标普基金 | [how-to-buy-index-funds-on-alipay](http://localhost:3002/articles/how-to-buy-index-funds-on-alipay) | `review-index-practice` |
| [纳指与标普入门问答：定投、一次性买入与建仓时机](../content/articles/index/纳指:标普扫盲第一期/passive-millionaire.md) | 纳指定投还是一次性买入 | [nasdaq-sp500-dca-vs-lump-sum](http://localhost:3002/articles/nasdaq-sp500-dca-vs-lump-sum) | `review-index-qa-1` |
| [纳指与标普进阶问答：资金安排、回撤应对与持有检查](../content/articles/index/纳指:标普扫盲第二期/passive-millionaire.md) | 纳指基金下跌怎么办怎么安排资金 | [nasdaq-sp500-portfolio-management-questions](http://localhost:3002/articles/nasdaq-sp500-portfolio-management-questions) | `review-index-qa-2` |
| [股票、债券、基金和指数是什么？入门先分清这四个](../content/articles/index/基金美股教程/passive-millionaire.md) | 股票债券基金指数有什么区别 | [stocks-bonds-funds-and-indexes-explained](http://localhost:3002/articles/stocks-bonds-funds-and-indexes-explained) | `review-indexStock` |
| [纳斯达克怎么买？支付宝、券商与链上六类入口怎么选](../content/articles/index/投资纳斯达克方式/nasdaq-investment-guide.md) | 纳斯达克投资渠道怎么选 | [nasdaq-100-investment-options](http://localhost:3002/articles/nasdaq-100-investment-options) | `nasdaq` |
| [纳指/标普蓝皮书是什么？创作说明与全书导读](../content/articles/index/nasdaq-sp500-bluebook-guide/index.md) | Wise 纳指标普蓝皮书是什么 | [nasdaq-sp500-investing-bluebook](http://localhost:3002/articles/nasdaq-sp500-investing-bluebook) | `review-nasdaq-sp500-bluebook-guide` |
| [长期定投能积累多少财富？把本金、复利与时间算清楚](../content/articles/index/被动成为百万富翁/passive-millionaire.md) | 长期定投复利怎么算 | [dollar-cost-averaging-and-compound-growth](http://localhost:3002/articles/dollar-cost-averaging-and-compound-growth) | `review-passive-millionaire` |
| [纳斯达克从 0 到 1 购买教程：开户、入金、下单与费用图解](../content/articles/index/qqq-buying-walkthrough/index.md) | 纳斯达克基金怎么买详细步骤 | [how-to-buy-nasdaq-funds-step-by-step](http://localhost:3002/articles/how-to-buy-nasdaq-funds-step-by-step) | `review-qqq-buying-walkthrough` |
| [AI产业链怎么看？从一美元 CAPEX 看懂 GPU、HBM、光模块到电力](../content/articles/industry/ai-capex-chain-map/index.md) | AI 产业链有哪些环节和公司 | [ai-infrastructure-supply-chain](http://localhost:3002/articles/ai-infrastructure-supply-chain) | `review-ai-capex-chain-map` |
| [云厂商花 10 亿元建机房，芯片厂当季能记多少收入？](../content/articles/industry/cloud-capex-supplier-revenue/index.md) | 云厂商资本开支怎么变成芯片收入 | [cloud-capex-and-supplier-revenue-recognition](http://localhost:3002/articles/cloud-capex-and-supplier-revenue-recognition) | `review-cloud-capex-supplier-revenue` |
| [云厂商自研芯片，要跑多少请求才比买 GPU 划算？](../content/articles/industry/gpu-asic-industry/index.md) | GPU 和 ASIC 哪个更划算 | [gpu-vs-asic-cost-comparison](http://localhost:3002/articles/gpu-vs-asic-cost-comparison) | `review-gpu-asic-industry` |
| [多生产一份 HBM，会少多少普通 DRAM？](../content/articles/industry/memory-hbm-dram-nand/index.md) | HBM 为什么挤占 DRAM 产能 | [hbm-production-impact-on-dram-supply](http://localhost:3002/articles/hbm-production-impact-on-dram-supply) | `review-memory-hbm-dram-nand` |
| [SK海力士是怎么成为AI内存之王的？四十年简史](../content/articles/industry/sk-hynix-history/index.md) | SK 海力士为什么 HBM 领先 | [sk-hynix-history-and-hbm](http://localhost:3002/articles/sk-hynix-history-and-hbm) | `review-sk-hynix-history` |
| [2026 商业航天上市公司怎么看？从 SpaceX 到 Rocket Lab](../content/articles/industry/space-industry-top10-2026/index.md) | 美股 商业航天公司 SpaceX Rocket Lab ASTS | [space-industry-stocks-2026](http://localhost:3002/articles/space-industry-stocks-2026) | `review-space-industry-top10-2026` |
| [2026 年 12 月限时福利：致富、复星、腾达、BIT、BBAE 与海妖怎么领](../content/articles/offers/december-2026-account-rewards/december-2026-account-rewards.md) | 2026 年 12 月券商开户奖励 | [account-opening-rewards-december-2026](http://localhost:3002/articles/account-opening-rewards-december-2026) | `review-december-2026-account-rewards` |
| [StockCoin 使用指南：账户认证、港股打新与 IPO 收益产品](../content/articles/OnChain/StockCoin/stablestock.md) | StockCoin 港股打新教程 | [stockcoin-hong-kong-ipo-guide](http://localhost:3002/articles/stockcoin-hong-kong-ipo-guide) | `review-StockCoin` |
| [BiyaPay 怎么用？注册、虚拟卡、股票交易与资金转出](../content/articles/OnChain/Biyapay/stablestock.md) | BiyaPay 怎么买美股和汇款 | [biyapay-stock-trading-and-remittance](http://localhost:3002/articles/biyapay-stock-trading-and-remittance) | `review-biyapay` |
| [StableStock 怎么入金买港股？账户、稳定币与申购核对](../content/articles/OnChain/StableStock/stablestock.md) | StableStock 怎么入金买港股 | [stablestock-hong-kong-stock-investing](http://localhost:3002/articles/stablestock-hong-kong-stock-investing) | `review-stablestock` |
| [代币化美股是什么？和券商买到的真股票有何区别](../content/articles/OnChain/tokenized-us-stocks/tokenized-us-stocks.md) | 代币化美股和真实股票有什么区别 | [tokenized-stocks-vs-real-shares](http://localhost:3002/articles/tokenized-stocks-vs-real-shares) | `review-tokenized-us-stocks` |
| [Apple 账号注册与地区更改：美区、港区设置和注意事项](../content/articles/outside/AppleID/AppleID.md) | 美区 Apple ID 怎么注册港区怎么改 | [apple-account-registration-and-region-change](http://localhost:3002/articles/apple-account-registration-and-region-change) | `review-AppleID` |
| [Google 账号注册教程：验证、恢复与安全设置](../content/articles/outside/GooleID/google.md) | Google 账号怎么注册手机验证 | [google-account-registration-and-security](http://localhost:3002/articles/google-account-registration-and-security) | `review-google-id` |
| [出海准备从哪里开始：账号、应用下载与手机号](../content/articles/outside/overseas-start/overseas-start.md) | 使用海外 App 要准备什么 | [overseas-accounts-apps-and-phone-setup](http://localhost:3002/articles/overseas-accounts-apps-and-phone-setup) | `review-overseas-start` |
| [Predict 预测市场入门：注册充值、结算规则与图表学习](../content/articles/PREDICT/predict.md) | Predict 怎么注册充值 | [predict-fun-beginners-guide](http://localhost:3002/articles/predict-fun-beginners-guide) | `review-predict` |
| [BeeSIM 使用教程：注册优惠、工具卡与旅行 eSIM](../content/articles/simcard/Beesim/beesim.mdx) | BeeSIM 怎么用旅行 eSIM | [beesim-travel-esim-guide](http://localhost:3002/articles/beesim-travel-esim-guide) | `review-beesim-guide` |
| [giffgaff 英国手机卡教程：注册激活、漫游与保号](../content/articles/simcard/giffgaff/giffgaff-complete-guide.mdx) | giffgaff 怎么激活和保号 | [giffgaff-activation-roaming-and-number-retention](http://localhost:3002/articles/giffgaff-activation-roaming-and-number-retention) | `review-giffgaff-guide` |
| [境外手机号与 eSIM 怎么选：实体卡、工具卡与旅行流量](../content/articles/simcard/overseas-mobile-basics/overseas-mobile-basics.md) | 境外手机号和旅行 eSIM 怎么选 | [overseas-phone-numbers-and-esim](http://localhost:3002/articles/overseas-phone-numbers-and-esim) | `review-overseas-mobile-basics` |
| [XeSIM X2 Pro 使用教程：购买、绑定与 eSIM 下载](../content/articles/simcard/xesim/xesim.mdx) | XeSIM X2 Pro 怎么安装 eSIM | [xesim-x2-pro-setup](http://localhost:3002/articles/xesim-x2-pro-setup) | `review-xesim-guide` |
| [AI泡沫破了吗？45天蒸发6万亿美元的复盘与思考](../content/articles/strategy/ai-bubble-45-days/index.md) | 2026 年 11 月 AI 科技股大跌原因 | [ai-stock-selloff-november-2026](http://localhost:3002/articles/ai-stock-selloff-november-2026) | `review-ai-bubble-45-days` |
| [巴菲特1998佛罗里达演讲讲了什么？（汉化全文）](../content/articles/strategy/buffett-florida-1998-speech/index.md) | 巴菲特 1998 佛罗里达演讲中文全文 | [warren-buffett-florida-speech-1998-chinese](http://localhost:3002/articles/warren-buffett-florida-speech-1998-chinese) | `review-buffett-florida-1998-speech` |
| [纳瓦尔说的杠杆是什么？劳动力、产品与资本如何叠加](../content/articles/strategy/naval-leverage/index.md) | 纳瓦尔的杠杆是什么意思 | [naval-ravikant-types-of-leverage](http://localhost:3002/articles/naval-ravikant-types-of-leverage) | `review-naval-leverage` |
| [标普 500 中期选举策略：历史胜率、买入窗口与执行方法](../content/articles/strategy/sp500-midterm-strategy/index.md) | 标普 500 中期选举行情策略 | [sp500-midterm-election-strategy](http://localhost:3002/articles/sp500-midterm-election-strategy) | `review-sp500-midterm-strategy` |
| [SafePal 汇款回国内实操：USDC 充值、建行收款与结汇](../content/articles/transfers/SafePal/safepal-bank-remittance.md) | SafePal USDC 汇款回国内 建行 | [safepal-fiat24-remittance-to-china](http://localhost:3002/articles/safepal-fiat24-remittance-to-china) | `review-safepal-bank-remittance` |
| [SafePal 和众安如何入金盈透证券：欧元与美元转账实操](../content/articles/transfers/IBKR/safepal-za-ibkr-funding.md) | SafePal 众安 入金盈透 教程 | [fund-interactive-brokers-with-safepal-and-za-bank](http://localhost:3002/articles/fund-interactive-brokers-with-safepal-and-za-bank) | `review-safepal-za-ibkr-funding` |
| [BenPay Delta Card 怎么开？充值、开卡与订阅前要检查什么](../content/articles/vcard/BenPay/BenPay.md) | BenPay Delta Card 怎么开卡 | [benpay-delta-card-guide](http://localhost:3002/articles/benpay-delta-card-guide) | `review-Benpay-vcard` |
| [MPCard 怎么开？大陆用户绑定 Apple Pay、支付宝与微信](../content/articles/vcard/MP/MP.md) | MPCard 怎么开通绑定微信支付宝 | [mpcard-application-and-mobile-payments](http://localhost:3002/articles/mpcard-application-and-mobile-payments) | `review-MP-vcard` |
| [StarryBlu 怎么开户充值？转账、开卡与消费要注意什么](../content/articles/vcard/StarryBlu/StarryBlu.md) | StarryBlu 怎么开户充值转账 | [starryblu-account-and-card-guide](http://localhost:3002/articles/starryblu-account-and-card-guide) | `review-StarryBlu-vcard` |
| [UU Wallet 虚拟卡怎么开？申请、消费费用与返现怎么查](../content/articles/vcard/UUWallet/BenPay.md) | UU Wallet 虚拟卡怎么申请 | [uu-wallet-card-application](http://localhost:3002/articles/uu-wallet-card-application) | `review-UUWallet-vcard` |
| [Bitget Wallet Card 怎么申请？认证、地址证明与开卡检查](../content/articles/vcard/Bitget/bitget.md) | Bitget Wallet Card 大陆还能申请吗 | [bitget-wallet-card-eligibility-and-application](http://localhost:3002/articles/bitget-wallet-card-eligibility-and-application) | `review-bitget-vcard` |
| [Bybit Card 大陆还能开吗？资格、申请与返现怎么核对](../content/articles/vcard/Bybit/bybit.md) | Bybit Card 大陆还能开吗 | [bybit-card-eligibility-and-application](http://localhost:3002/articles/bybit-card-eligibility-and-application) | `review-bybit-vcard` |
| [SafePal Fiat24 开卡怎么走？认证、充值激活与冷钱包领取](../content/articles/vcard/SafePal/safepal.md) | SafePal Fiat24 怎么开卡 | [safepal-fiat24-card-guide](http://localhost:3002/articles/safepal-fiat24-card-guide) | `review-safepal-vcard` |
| [StarryBlu 算不算 U 卡？和 Gate、MPCard 有什么不同](../content/articles/vcard/starryblu-is-ucard/starryblu-is-ucard.md) | StarryBlu 是 U 卡还是银行 | [starryblu-vs-crypto-payment-cards](http://localhost:3002/articles/starryblu-vs-crypto-payment-cards) | `review-starryblu-is-ucard` |
| [StarryBlu 开卡需要护照吗？身份证能不能做 KYC](../content/articles/vcard/starryblu-passport-kyc/starryblu-passport-kyc.md) | StarryBlu 开户必须有护照吗 | [starryblu-passport-and-kyc-requirements](http://localhost:3002/articles/starryblu-passport-and-kyc-requirements) | `review-starryblu-passport-kyc` |
| [StarryBlu 和 Wise 怎么选？多币种账户与卡片用途对比](../content/articles/vcard/starryblu-vs-wise/starryblu-vs-wise.md) | StarryBlu 和 Wise 哪个适合 | [starryblu-vs-wise](http://localhost:3002/articles/starryblu-vs-wise) | `review-starryblu-vs-wise` |
| [虚拟 U 卡深度对比：Bitget、Bybit、Gate 等七款卡，开卡费、消费成本、返现与支付绑定](../content/articles/vcard/ucard-comparison/ucard-comparison.md) | U 卡哪张好手续费怎么比较 | [crypto-payment-card-comparison](http://localhost:3002/articles/crypto-payment-card-comparison) | `review-ucard-comparison` |
| [怎么用U卡订阅 ChatGPT？开卡、充值到绑卡一步走完](../content/articles/vcard/ucard-subscribe-chatgpt/ucard-subscribe-chatgpt.md) | U 卡怎么充值订阅 ChatGPT | [subscribe-to-chatgpt-with-a-crypto-card](http://localhost:3002/articles/subscribe-to-chatgpt-with-a-crypto-card) | `review-ucard-subscribe-chatgpt` |
| [Wise 网站使用地图：投资学习、ETF、机构持仓与账户工具](../content/articles/web/web.md) | WiseInvest 有哪些网站工具怎么用 | [wise-invest-websites-and-tools](http://localhost:3002/articles/wise-invest-websites-and-tools) | `review-web-guide` |
| [Wise Witness 见证开户：不赴境外，如何比较银行与办理方案](../content/articles/web/wise-witness/wise-witness-guide.md) | Wise Witness 见证开户怎么查询办理 | [wise-witness-bank-account-opening](http://localhost:3002/articles/wise-witness-bank-account-opening) | `review-wise-witness-guide` |
