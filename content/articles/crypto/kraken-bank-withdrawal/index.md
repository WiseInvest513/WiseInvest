---
id: kraken-bank-withdrawal
slug: kraken-bank-withdrawal
seoTitle: 海妖出金到众安或 iFAST：美元电汇、欧元 SEPA 和到账费用
title: Kraken 怎么提现到银行卡？众安收美元、iFAST 收欧元逐步对账
categoryId: crypto
articleType: tutorial
authoringVersion: 1
summary: 从 Kraken 的可提现法币余额开始，分别核对众安美元收款资料与 iFAST 欧元 IBAN。用两组历史预览分开计算兑换费、提现费和银行净收，并按资金状态找到查账的一方。
date: 2026-12-10
updated: 2026-12-10
readTime: 9
guideAudience: Kraken 已经通过认证，手里有 USDT、USDC 或法币，想提现到本人众安或 iFAST 账户的人 | 从 Kraken 发出了付款请求，想查清费用差额或银行为何还没入账的人
guideOutcomes: 按本人可用的汇款服务和银行币种选择美元电汇或欧元 SEPA，核对账户与户名 | 分别找到现货成交单、提现详情和银行流水，把兑换、汇出及实际收到的金额对应起来
guidePrepare: 准备本人 Kraken 法币提现页面及收款银行 App；先确认真实居住地、结算方、收款币种与银行的来款政策。
guideStatus: 文中数额来自历史操作画面，展示预估与费用。银行净收须由同笔流水确认；是否可用要按本人账户与当期政策核实。
---

在 Kraken 卖完币，想把钱转进银行，先打开资产明细看币种。持有 USDT 或 USDC 时，先确认银行和平台都支持你的收款路线，再按需要兑换；已有可提现的 USD 或 EUR，就可以直接看银行提现。本篇跟两组旧操作走：**众安收美元，用美元跨境汇款资料；iFAST 收欧元，用欧元账户的 SEPA 收款资料。** 终点在自己的银行 App，查到那笔入账才能确定实收。

## 一、能提哪种币、银行能收哪种款，怎么确认？

![Kraken 提现的两种历史路线：众安美元 SWIFT，iFAST 欧元 SEPA；两端需核同名资料与来款来源，实收以银行流水为准。](/images/articles/crypto-reading-diagrams/kraken-bank-withdrawal.webp)

打开 Kraken Pro 的资产页面（Portfolio），选择提现（Withdraw），再选准备收取的**法币**。如果页面让你选区块链网络或填写钱包地址，就退回币种列表检查所选资产。若 Kraken 里显示总资产折合 100 USD，也要点进 USD 明细看可用余额；币还没卖出、挂单未成交或资金有提现等待期时，这两个数字可能相差很大。

**平台侧**查看本人 USD 或 EUR 提现页，确认资金服务商、地区、最低额、费用和预计时间。相应的美元电汇或欧元 SEPA 不显示，或者可提余额不足，就先查清原因。

**银行侧**核到账户是否启用、接收哪种币，以及能否接受这笔来自实际付款方的款项。

**双方资料**都要对本人核验：英文户名与 Kraken 已验证姓名相符，收款账户归自己所有。朋友账户、券商归集账户、第三方代收服务，都替代不了自己的银行资料。

Kraken 要求提现银行账户的户名与认证资料相符，并限制向第三方支付处理商等账户提款。银行自己支持 SWIFT 或 SEPA，只能说明它具备相应的收款功能。动用资金前，先按自己真实居住地和账户所属实体核对准入；涉及内地的读者也应查看所在地对虚拟货币服务的限制。本文这两条境外账户的示例，套不到内地银行卡上。[Kraken 银行提现步骤](https://support.kraken.com/articles/360048656092-how-to-withdraw-funds-from-your-kraken-account) · [Kraken 第三方账户政策](https://support.kraken.com/articles/360000382423-deposits-from-and-withdrawals-to-third-parties) · [境内虚拟货币相关业务通知](https://www.shanghai.gov.cn/rzfwgj/20260320/ca5d3b3b19504111a379d730560f4274.html)

## 二、众安收美元，从收款资料到 SWIFT 预览怎么填？

**先到众安找资料。** 在原操作画面里，进入众安 App 的「转入资产」，选择「跨境汇款」并查看美元汇入指引。让这页保持打开：后面会用到本人银行登记的英文姓名、账户号码、银行名称和 SWIFT/BIC。如果汇款指引另列代理行，分清它与收款银行各自对应的栏位。别抄别人的账户资料，也别把香港本地转账用的手机号当成电汇账号。[众安银行跨境汇入指引](https://bank.za.group/en/en/faqs/Individuals/Transfer/Cross_border_transfer_in/664f1ed7e0073d3caa3849b9)

**再到 Kraken 添加收款账户。** 选 USD，查看本人是否有可汇往香港的美元方式。如果只有美国本地付款选项，先查该方式的银行和地区要求。选定合适的汇款方式后输入众安的收款资料，复核户名、银行国家或地区、账号与 SWIFT。已经储存过收款人的，也要对着这次的众安页面重新核对。

**最后看金额是怎样扣的。** 旧操作记录中的美元通道报价为 **13 USD**。举例说，若提交页写「总扣款 100 USD，内含费用 13 USD」，预计汇出为 **87 USD**；若页面把费用列作另付，数字就不同。别只盯着页面正中那个大字的提现金额。截图里的报价回答不了今天要付多少，也证明不了众安已经净收 87 USD。[Kraken 提现方式、门槛和费用](https://support.kraken.com/articles/360000423043-cash-withdrawal-options-fees-minimums-and-processing-times-)

提交后保留 Kraken 的提现编号和状态。再到众安美元交易明细里按日期、币种、金额和汇款参考信息找那一笔。如果付款方显示的是资金服务商，把它和 Kraken 提供的付款参考一起核对。银行流水确认到账以后，才把实收美元记入账本。

![众安美元收款资料与 Kraken 字段对照示意：英文户名、本人账号、收款行与代理行分别核对。](/images/articles/crypto-reading-diagrams/kraken-bank-withdrawal-za-fields.webp)

一个容易抄错的地方是 SWIFT/BIC。众安的汇入指引里可以同时出现**收款银行**和**中间银行**。Kraken 字段写 Beneficiary Bank 时，填本人收款银行；如果另外要求 Intermediary Bank，再对照该币种的中间行资料。如果页面只有一个含义不清的银行字段，先向付款方核实，别凭号码长短猜。

## 三、iFAST 收欧元，SEPA 和 IBAN 怎么对齐？

**先问一件和币种无关的事：iFAST 能否接受这笔来款？** iFAST 的个人账户帮助说明，可以接收在英国 FCA 注册的平台或处于等效监管辖区的平台来款。iFAST 另有向加密平台付款的限制；「交易所汇入 iFAST」和「从 iFAST 汇给交易所」适用的规则不同。若不知道本人 Kraken 签约实体，或提交页列出的实际付款方是否符合要求，先通过银行官方客服核实，说明真实来源并保留回复。[iFAST 加密相关来款与汇出政策](https://www.ifastgb.com/en/home/help/faq/personal?categoryGroupId=199&categoryId=417&questionId=1662)

1. **取收款资料。** 打开 iFAST 的多币种账户，查看 EUR 的收款指引，确认页面给出的本人户名和欧元 IBAN。文章中用的是 SEPA 欧元；英镑本地转账账号和其他币种指引属于不同路线。[iFAST 欧元 SEPA 收款说明](https://www.ifastgb.com/en/personal-banking/article-details/375681/Receive-EUR-with-SEPA-Credit-Transfer-SCT-and-Multi-Currency-Flexibility-)
2. **需要时才换欧元。** 已有足额可提现 EUR，可直接往下走。手里是 USDC 时，旧例查看过两种报价：闪兑界面单列 **0.89 EUR** 费用；另一张现货预览显示卖出 **99.7 USDC** 预计可得 **90.79 EUR**。两张报价取自不同时间，也不是连续发生的两笔扣费。你自己比较时，在相近时刻输入相同数量，看最终可得 EUR；若挂了限价单，还要等成交，再回资产页查欧元可提余额。
3. **核对付款方式。** 回 Kraken 选择 EUR 和本人可用的 SEPA 方式，录入或核对刚从 iFAST 抄下的资料。Kraken 说明某些渠道在 IBAN 不能通过 SEPA 到达时会按 SWIFT 处理，可能另收费用。如果预览和预期不同，先退回查清。
4. **把汇出和到账分开记。** 历史提现预览显示金额 **90 EUR**、费用 **1 EUR**、预计收到 **89 EUR**。这三个数属于同一张提现预览。到了银行，另查一条 EUR 入账的日期、实收和参考信息。前面那张报价里的 0.89 EUR 别再从 89 EUR 里扣一遍；这里的 89 EUR 也代填不了银行对账单。

![历史 Kraken 欧元提现单的金额关系示意：总额 90 EUR，内扣 1 EUR，预计汇出 89 EUR；这三个数不证明银行已收到。](/images/articles/crypto-reading-diagrams/kraken-bank-withdrawal-eur-ledger.webp)

假如 iFAST 日后出现一笔 89 EUR，也先核日期、币种和付款参考；金额一样，证明不了这就是那笔 Kraken 提现。平台没有提供能和银行相互识别的参考时，保留提现编号，请双方在官方渠道协助匹配。

## 四、平台已发出、银行没到账，查哪份记录？

在 Kraken Pro 网页版打开 Portfolio，进入 Overview 下的 Funding Transactions，点开原提现。先记下币种、金额、状态、提现编号和时间，再查本人银行的同币种流水。别重新提交同额请求去测上一笔。

![Kraken 法币提现状态示意：Pending 和 On hold 在平台端查看，Success 已送交付款商，最终实收凭本人银行流水。](/images/articles/crypto-reading-diagrams/kraken-bank-withdrawal-payment-trace.webp)

| 你现在看到什么 | 能确认什么 | 接下来查哪里 |
| --- | --- | --- |
| 只有兑换预览或现货挂单 | 尚无提现记录，挂单也可能尚未成交 | 查成交数量、费用、法币可提现余额 |
| 提现显示 Pending 或 On hold | 平台仍在处理，或需要人工审核 | 查账户通知，On hold 通过 Kraken 官方支持核实原单 |
| 显示 Sending 或 Success，银行暂时没有记录 | Sending 说明 Kraken 系统已处理，Success 说明已送交资金服务商 | 查该通道预计时间。超时后向 Kraken 索取可提供的付款追踪参考，再请收款银行查这笔入款 |
| 银行出现入账，但比预计汇出额少 | 现在能确认实际到账及差额 | 先对齐币种和同笔参考，再看银行或中转费用说明，证据不足时保留差额待查 |

自己留档时把三笔数字并排放：**成交后净得的法币、Kraken 预计或确已汇出的法币、银行实际记账的法币**。有些费用已从报价或汇出额内扣，同一项只算一次。需要查账时向官方支持提供原单的必要信息；公开讨论可只保留币种、金额和状态，并遮住姓名、账号、IBAN、交易参考及二维码。[Kraken 法币存取款状态](https://support.kraken.com/articles/360000382543-what-does-the-status-of-my-deposit-or-withdrawal-mean-)

[Kraken Pro 注册、链上入金与现货使用](/articles/crypto/kraken-register){card}
[Kraken 12 月考试号抽奖与亚太交易赛](/articles/offers/kraken-december-2026){card}
[卖币以后钱怎么回到银行](/articles/crypto/sell-and-cash-out){card}
