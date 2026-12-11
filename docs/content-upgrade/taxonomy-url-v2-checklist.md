# 五主线与 URL-v2 迁移前联验清单

> **续改已完成：** 总控已批准 148 条 URL-v2 迁移及 ChatGPT 最终地址修订。分类迁移契约、4 条 reason、纳指显式辅助主题、整合脚本及分类范围旧 canonical 断言均已同步；113 项相关测试通过。详见 taxonomy-handoff.md 的「URL-v2 本轮完成状态」。下文保留迁移前只读检查与待执行清单的原始记录，不表示这些项目仍全部待处理；生产构建/HTTP/浏览器验收继续由总控完成。

2026-12-08；分类模块只读联验。此次仅新增本清单，没有修改分类 UI、运行数据、URL registry、文章正文、测试或生成的整合结果。检查基于下方文件哈希快照；后续其他 chat 的更改需要重验。

## 最新授权与阶段边界

总控转达：用户明确要求本轮统一分类、URL 与 SEO，授权以当前五主线迁移规范文章首段并逐篇精简冗长 slug；指定首单教程为 **/articles/us-stocks/first-order**。这是明确的第二次地址迁移，覆盖上一阶段「当前旧 routeCategory 不变」决定。未来普通分类编辑仍不能自动迁移文章地址。

本清单不是 URL-v2 迁移批准表。URL-v2-plan 审核完成后，再由分类模块更新自身契约/相应断言；实际 registry、slug 和跳转仍由 URL 模块修改。当前 taxonomy-handoff / taxonomy-plan / implementation-contract 的首次冻结说明是上一阶段记录，不能作为拒绝本轮已授权迁移的理由，也不能在尚未迁移时标成已完成。

## 一、SEO 任务与分类完整性

| 当前主线 | 正式文章 | 补旧文 expand | 补入口 link | 新文规划 new |
| --- | ---: | ---: | ---: | ---: |
| ETF 投资 | 19 | 2 | 0 | 1 |
| 美股投资 | 31 | 2 | 1 | 1 |
| 加密资产 | 38 | 8 | 1 | 3 |
| 跨境投资 | 49 | 9 | 1 | 3 |
| AI 工具与应用 | 6 | 3 | 0 | 1 |
| 合计（五主线） | 143 | 24 | 3 | 9 |

另有 5 篇辅助文章：限时福利 1、网站指南 2、延伸阅读 2，不为了分类数量新增选题。

- [x] 全部 36 个 SEO todoId 与 taxonomy-plan.todoAssignments 一一对应，无遗漏、重复或未知领域/主题。
- [x] 27 项旧文任务的 targetArticleId 均为正式文章；relatedArticleIds、productSlugs、系列/阶段均存在。
- [x] 运行端正好为原 SEO publicationEligible 的 9 个 new-article，无 expand/link 混入前台新稿卡。
- [x] 9 项运行规划的领域、主题与显式映射完全一致；没有新建 articleId、文章正文或空专题。
- [x] 39 个内部候选不进入前台；旧 11 规划的 1 新文 / 5 旧文维护 / 5 内部候选处理保持不变。
- [x] 产品、阶段和相关文章都引用身份，不依赖旧文章 slug；后续 URL 变更不应重建这些关联。

### 工作主题不等于整篇主分类的 4 项

| 任务 | 整篇主分类 | 本次工作主题 | 当前发现入口 |
| --- | --- | --- | --- |
| seo-binance-first-funding | 加密／交易所与账户 | 加密／买卖、入金与回款 | 已有辅助主题，相关列表可见 |
| seo-ibkr-funding-entry | 跨境／券商选择与开户 | 跨境／资金中转与汇款 | 已有辅助主题，相关列表可见 |
| seo-broker-transfer-pending | 美股／交易入门 | 跨境／资金中转与汇款 | 已有辅助主题，相关列表可见 |
| seo-nasdaq-index-identification | ETF／购买渠道与成本 | ETF／指数与产品选择 | 由历史分类成员关联保留，相关列表可见 |

这 4 项不构成正式文章重复归类，也没有丢失阅读入口。前 3 项依赖明确 secondaryTopicIds；第 4 项目前通过 historicalCategoryMemberships 进入相关列表。维护时不要删除历史关联后误以为辅助主题已覆盖。

**文档待修项：** 四条 todoAssignments.reason 目前共用「保留当前文章主归属」，与任务的工作主题不同，应在契约续改时明确解释「工作主题」和「文章主归属」的区别。此处只记录，不为了让两者相等而移动文章或新增主题。第 4 项可在后续分类维护时显式补辅助主题，但不属于本轮只读实施。

## 二、历史筛选、产品和系列

- [x] 当前 148 个 articleId 与基线一致；逐篇产品直接关联、含 shared 前置课的产品专题收录，以及系列角色/阶段关联均与基线一致。
- [x] 31 个产品专题的引用均为已发表文章；13 个系列的正式章节顺序和综合教程身份保持一致。
- [x] 19 个旧分类入口的原文章均可从其规范分类主列表、相关列表或 VIP 桥接页继续发现。
- [x] 24 个上一阶段目录别名的历史成员均可从目标主/相关列表继续发现，没有被改归属后丢弃。
- [x] /articles/VIP 是明确的 200/noindex 桥接页，不是单领域跳转；保留 VIP、VIP001、VIP002 三文以及网站指南/市场手记两类入口。不能用通用 destinationNodeId 规则检查或改写它。
- [x] 显式 categoryId 仍按旧 metadata 筛选，taxonomyId 按当前主归属，搜索 topic 支持当前节点和旧别名。crypto/offers 同名不混淆旧调用含义。
- [x] legacySubcategory 必须在当前分类实际主归属文章内匹配：跨境银行 digital-bank 有效，crypto 下应忽略；旧 q/topic/sort 保留。
- [x] 系列资源仍按 getArticleIdByPath 精确识别文章；所有基线资源中的文章 ID 均可解析，分类目录不会被按八位末段误识别为文章。
- [x] 收藏仍按稳定 storageKey 查询，文章 canonical Set 与系列收藏身份分开；当前/下一篇的单项状态查询不会受最近 8 条预览限制影响。

## 三、URL-v2 审核后需要同步的分类范围

以下为待执行清单，未提前修改：

- [ ] 明确迁移映射中的 articleId、oldPath/newPath、旧/新 routeCategory、slug、批准状态。正式首段与五主线一致；offers/site-guides/extended-reading 五篇辅助内容需在 URL 方案逐篇明确保留或迁移，不能塞入不相关主线。
- [ ] 更新 taxonomy-plan.routeContract、userDirection.urlPolicy、validation 的阶段描述，以及 taxonomy-handoff；README/implementation-contract 由总控合并，保留上阶段历史记录并声明新批准结果。
- [ ] 对 initialRouteCategory 的含义先达成一致：保留首次值作历史，另用批准迁移记录解释当前 canonical，或带完整历史审计后冻结新值。不要无记录地覆盖字段并冒充首次发布值。
- [ ] tests/article-taxonomy.test.mjs 的「registry.routeCategory === initialRouteCategory」断言改为核对已审核迁移表；仍检查文章唯一主归属与当前 UI 顺序。不能简单删除全部路径一致性检查。
- [ ] scripts/integrate-content-upgrade.mjs 当前优先 initialRouteCategory 推导 effectivePath，需要明确读取本次已批准迁移，再生成 content-plan/integration-check；不能直接从可编辑 domainId 自动迁移。
- [ ] gallery/favorite-status 等分类范围测试中固定旧 canonical 的预期需同步；旧路径继续作为历史输入测试，返回应为新 canonical，旧 storageKey 不变。待 URL 修改落盘后再改，避免与 URL chat 并发。
- [ ] 新首单示例：旧 /articles/investing/how-to-place-your-first-us-stock-order 一跳 308 到 /articles/us-stocks/first-order；列表、正文卡片、系列下一篇、分享/导出和搜索均由统一 helper 输出新地址。
- [ ] 所有历史地址（UID、平铺 slug、第一期规范地址、短链）直接到新终址，不经过上一代规范页形成跳转链；保留多值 query、series/stage/fromSeries/fromStage/fromRoute 与章节 hash。
- [ ] 目录 /articles/categories/*、标签 /articles/tags/*、系列 /articles/series/*、产品 /platforms/* 独立，不随文章前缀改写，不消耗访客文章阅读额度；旧目录别名和 VIP 桥接行为保留。
- [ ] 待 URL-v2 完成后重跑本轮分类/筛选/产品/系列/收藏测试与文章门禁；总控串行生产构建并做 148 正式页、全部历史路径、canonical/OG/schema/sitemap、登录返回与真实浏览器联验。

## 四、本次只读验证结果

1. 针对性测试 **51/51 通过**：article-taxonomy、article-library-filters、article-gallery、series-return、series-navigation、platforms、article-favorite-status。
2. 临时只读关联检查最终 0 失败：36 任务、9 公共规划、31 产品、13 系列、19 旧目录、24 目录别名全部核对。首次通用检查将 VIP 桥接误当单领域跳转，读取真实桥接配置及页面后改为按 articleIds 检查，3 篇均保留；没有修改业务代码迎合测试。
3. 本次未运行路由同步、文章写作、生产构建或 HTTP/浏览器验收。51 项通过仅说明当前迁移前快照，不证明尚未实施的 URL-v2 正确。
4. 只新增本文档；没有向其他 chat 发消息，没有提交/推送/部署或启停服务器。

### 36 项任务显式对应表

| todoId | 工作类型 | 分类位置 | 待改文章 |
| --- | --- | --- | --- |
| `seo-binance-registration-kyc` | 补旧文 | 加密资产／交易所与账户 | `biance-guide` |
| `seo-binance-first-funding` | 补入口 | 加密资产／买卖、入金与回款 | `biance-guide` |
| `seo-binance-fee-record` | 补旧文 | 加密资产／交易所与账户 | `biance-guide` |
| `seo-exchange-yield-mechanics` | 新文规划 | 加密资产／买卖、入金与回款 | 未发表，无 articleId |
| `seo-okx-referral-eligibility` | 补旧文 | 加密资产／交易所与账户 | `okx-guide` |
| `seo-bybit-referral-eligibility` | 补旧文 | 加密资产／交易所与账户 | `bybit-guide` |
| `seo-ibkr-funding-entry` | 补入口 | 跨境投资／资金中转与汇款 | `IBKR` |
| `seo-ibkr-eligibility` | 补旧文 | 跨境投资／券商选择与开户 | `IBKR` |
| `seo-broker-transfer-pending` | 补旧文 | 跨境投资／资金中转与汇款 | `us-stock-money-status` |
| `seo-hk-bank-document-checklist` | 补旧文 | 跨境投资／境外银行开户 | `bank-account-preparation` |
| `seo-qdii-premium-data` | 补旧文 | ETF 投资／指数与产品选择 | `etf-premium-nav` |
| `seo-alphabet-share-classes` | 新文规划 | 美股投资／交易入门 | 未发表，无 articleId |
| `seo-earnings-research-entry` | 补入口 | 美股投资／财报与投资方法 | `us-earnings-reading` |
| `seo-chatgpt-payment-declined` | 补旧文 | AI 工具与应用／账号订阅与付款 | `chatgpt-how-to-subscribe` |
| `seo-ucard-fee-receipt` | 补旧文 | 加密资产／U 卡与支付 | `Gate-vcard` |
| `seo-authenticator-migration` | 补旧文 | 加密资产／安全与异常处理 | `crypto-account-security` |
| `seo-eth-purchase` | 新文规划 | 加密资产／买卖、入金与回款 | 未发表，无 articleId |
| `seo-btc-hardware-wallet` | 新文规划 | 加密资产／钱包与链上转账 | 未发表，无 articleId |
| `seo-transfer-wrong-network` | 补旧文 | 加密资产／钱包与链上转账 | `crypto-explorer-reading` |
| `seo-hk-phone-number` | 新文规划 | 跨境投资／出海准备与通信 | 未发表，无 articleId |
| `seo-magnificent-seven-holdings` | 新文规划 | ETF 投资／指数与产品选择 | 未发表，无 articleId |
| `seo-broker-eligibility-comparison` | 补旧文 | 跨境投资／券商选择与开户 | `us-stock-platform-comparison` |
| `seo-nasdaq-index-identification` | 补旧文 | ETF 投资／指数与产品选择 | `nasdaq-investment-guide` |
| `seo-first-stock-order-examples` | 补旧文 | 美股投资／交易入门 | `us-stock-first-order` |
| `seo-gemini-membership` | 新文规划 | AI 工具与应用／账号订阅与付款 | 未发表，无 articleId |
| `seo-ucard-subscription-outcomes` | 补旧文 | AI 工具与应用／账号订阅与付款 | `ucard-subscribe-chatgpt` |
| `seo-w8ben-investor` | 新文规划 | 跨境投资／券商选择与开户 | 未发表，无 articleId |
| `seo-bank-broker-route-support` | 补旧文 | 跨境投资／资金中转与汇款 | `bank-broker-funding-details` |
| `seo-bochk-witness-eligibility` | 补旧文 | 跨境投资／境外银行开户 | `wise-witness-guide` |
| `seo-hk-bank-home-remittance` | 新文规划 | 跨境投资／资金中转与汇款 | 未发表，无 articleId |
| `seo-account-sms-recovery` | 补旧文 | 跨境投资／出海准备与通信 | `google-id` |
| `seo-apple-hk-account` | 补旧文 | 跨境投资／出海准备与通信 | `AppleID` |
| `seo-spacex-private-vs-listed` | 补旧文 | 美股投资／交易入门 | `spacex-how-to-buy` |
| `seo-chatgpt-plus-pro` | 补旧文 | AI 工具与应用／账号订阅与付款 | `chatgpt-how-to-subscribe` |
| `seo-chief-transaction-cost` | 补旧文 | 跨境投资／券商选择与开户 | `zhifu` |
| `seo-monthly-registration-offers` | 补旧文 | 加密资产／交易所与账户 | `bitget-exchange` |

### 只读快照 SHA-256

| 文件 | SHA-256 |
| --- | --- |
| docs/content-upgrade/seo-plan.json | `fe3fc5a1f831fc6d98d9af329f7d968f9da0ec09730855178ee62dcf6648e56f` |
| docs/content-upgrade/taxonomy-plan.json | `154e395bd7ed13f5ebd3e995a0a57a97a822cdb74637a56f84988721fa220c99` |
| lib/article-taxonomy-data.json | `6585906f4aafa6d3fc20d978fc844c544f5c93389560b4b1884f012ab01a3ae3` |
| lib/content-plans.json | `e885cfa69caa6d24abebb2100511598225297d61e29da895ed81638b7640fe58` |
| lib/article-library.ts | `52e4f22f2023ea5b56055da8b252e2c245a0044db0cdbbb439ea7a22a7cac968` |
| lib/platforms.ts | `633bf4f16298b241196d3dbd46a6b35ece0052c4a8f8406ecb5ff719589faa12` |
| lib/article-url-registry.json | `2a115639c3bbf84ee8fd180208ab61824638dc32f21847774d3b52b0fecf58cd` |
