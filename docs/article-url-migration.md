# 文章英文网址迁移

## 五大主分类与文章短网址

148 篇已发表文章使用 `/articles/<冻结的主领域>/<英文短名>`。本轮将地址与 ETF、美股、加密、跨境投资、AI 五个主分类，以及限时福利、网站指南、延伸阅读三个辅助分类对齐。109 篇调整英文短名，39 篇沿用原名。计入主领域变化，139 个完整地址发生变化，9 个沿用。

| 文章 | 上一版地址 | 当前规范地址 |
| --- | --- | --- |
| 美股首笔订单 | `/articles/investing/how-to-place-your-first-us-stock-order` | `/articles/us-stocks/first-order` |
| iFAST 开户 | `/articles/banking/ifast-account` | `/articles/cross-border/ifast-account` |
| 纳指与标普比较 | `/articles/investing/nasdaq-100-vs-sp500` | `/articles/etf/nasdaq-100-vs-sp500` |
| ChatGPT Plus 与 Pro 订阅 | `/articles/tools/how-to-subscribe-to-chatgpt-plus`（中间地址 `/articles/ai/chatgpt-plus-subscription`） | `/articles/ai/chatgpt-subscription` |
| 币安注册与上手 | `/articles/crypto/how-to-buy-crypto-on-binance` | `/articles/crypto/binance-beginners-guide` |

[逐篇批准映射](content-upgrade/url-v2-plan.json) 记录每篇的范围、搜索意图、新旧完整地址与历史路径。注册表中的 `routeCategory`、`slug` 和 `storageKey` 分别控制正式地址与存储身份。发布后调整目录展示归属不会自动改网址。需要再次迁移时，明确登记旧完整路径，再核对所有来源与原文章 ID 的对应关系。

645 个已知历史入口包括原 505 个入口、本轮变更的 139 个旧规范地址，以及 ChatGPT 订阅教程曾使用的中间地址。注册表持久保存 497 个历史文章路径，另外 148 个固定短链由原 ID 生成。自定义短链另按存储目标解析。旧入口一次永久跳转到最终页面，保留查询参数，浏览器继承原章节片段。主站列表、正文引用、分享、二维码、搜索引擎元信息与 sitemap 应以同一 `getArticleRoute` 生成地址。

148 个终址与 645 个历史入口已在本地逐条核验。ChatGPT 中间地址一步返回 308 到最终地址；原文章 ID、固定短链、收藏与阅读记录键一致，sitemap 每个 ID 只列终址。路由与阅读预览的 32 项回归通过，另已通过文章网址、内容、列表元信息与分类检查。可运行 `npm run article:routes -- --check` 重验注册表。独立生产构建与实际 HTTP 验收由总控执行。

### 跨模块内链核对

正文编辑应从文章 ID 获取完整地址。正文编辑已修复三篇稿件中省略领域的七处引用。以下五个目标已复核，七处均使用完整的规范地址。

| 引用所在文章 | 正确的目标地址 |
| --- | --- |
| 境外银行开户准备 | `/articles/cross-border/hsbc-one-account`、`/articles/cross-border/bochk-account` |
| 盈透开户与入金 | `/articles/cross-border/ibkr-deposit-safepal-za`（正文表格两处）、`/articles/cross-border/broker-deposit-details`、`/articles/us-stocks/settlement-and-withdrawal` |
| 美股账户资金状态 | `/articles/cross-border/broker-deposit-details` |

币安和 Bitget 的定投实盘页、VIP 申请的海妖条件链接、U 卡问答仍有直接写入页面的已登记旧地址。它们能通过一次 308 打开文章；这些页面的维护者可以按文章 ID 输出最终地址，减少站内点击的中转。首页推荐（`lib/daily-recommendations.ts`）、起步指南（`lib/get-started.ts`）及 VIP 绑定备用教程（`lib/vip/binding-platforms.ts`）同样有该类旧链接。渠道政策脚注源头是 `lib/registration-benefits.ts` 的 12 月活动文章地址，集成模块调整它时需同步 `tests/article-registration.test.mjs` 中 BBAE 白名单的 `#h-19` 预期并保留原章节定位。

## 此前阶段的平铺迁移档案

148 篇文章的正式地址统一为 `/articles/<english-kebab-slug>`。文章 ID 与已有收藏、阅读进度的存储标识保持稳定；分类从公开文章地址中移除，分类页和系列页仍保留各自入口。**尚未提交、推送或部署。** 搜索意图复核进度另见 [逐篇 SEO 对照](article-search-intent.md)，本轮原有文章的主意图检索已完成；技术验收与逐篇搜索证据分别记录。

## 已实现

- frontmatter `slug` 是编辑入口，`lib/article-url-registry.json` 保存正式 slug、全部历史地址与原存储标识。共享 `getArticleRoute` 服务列表、搜索、系列、引用、分享、导出二维码、canonical、Open Graph、结构化数据和 sitemap。
- 历史分类/UID 地址、改分类前地址和本轮已改过的 slug 永久 308 到最终文章；`/s/<uid>` 同样跳至正式地址。保留重复 query 参数；浏览器锚点沿跳转保留。
- 新旧地址映射到相同收藏和阅读进度标识，不迁移或重写生产数据库。访客阅读计数、注册后返回及系列上下文保持现有规则。
- 可选 `seoTitle` 提供符合正文范围的搜索标题；页面 H1 继续使用作者的 `title`。摘要来自 `summary`，结构化数据描述可见文章，不凭空编造评价或搜索结果承诺。
- 新稿计划必填 slug；finalize 同步注册表；命名冲突、分类保留字和历史别名冲突会报错。运行 `npm run article:routes` 同步，`node scripts/sync-article-routes.mjs --check` 检查一致性。

## 验证与限制

- 本地 HTTP 全量：148 个正式地址 200、canonical 与 Article JSON-LD 一致、209 个历史地址 308 直接跳到最终页；正文导航未发现已登记旧址，sitemap 包含全部正式地址且无旧文章地址。不存在的文章地址返回真实 404。详见 [验收记录](reviews/article-url-http-audit.json)。
- 本轮路由、新稿流程、导读、邀请卡和站内引用的 102 项回归通过，正文 FAQ 的 4 项及学习目录/相关阅读的 9 项检查通过；TypeScript 检查通过。早期迁移的测试记录保留，本轮未宣称执行完整站点测试。
- 最后修改搜索标题与摘要后，再次检查 12 个加密重点页面：HTTP 200、搜索标题、description、canonical、Article 原标题均匹配；币安的老账户补绑入口与 sponsored 邀请链接保留。详见 [加密页面验收](reviews/crypto-seo-http-audit.json)。
- 浏览器已检查旧币安地址带系列与锚点跳转、分享复制、系列继续阅读、桌面英伟达页与 390px 手机比特币页；无页面异常，手机无横向溢出。这不是线上验收。
- 全库文章门禁已通过：148 篇、0 个错误、0 个提示，列表审计 0 篇待检查。已修正章节编号与导读，补齐缺失的独立封面；未运行生产构建。
- 累计保留 150 条 Google 实际检索记录，包含本轮 128 篇及 2 篇主查询补查；当前 148 篇均有关联记录。没有 Search Console 搜索量/点击数据或生产索引迁移结果，不宣称排名提升。

## 上线操作

1. 本地关键词审核与文章门禁已完成；用户后续启动发布时，再在隔离环境完成生产构建和相同的 HTTP/阅读回归。
2. 将文章、网址注册表、跳转配置及所有消费者在同一部署发布，避免只改链接而未提供路由。开发中新增别名也由 middleware 在渲染前返回 308；Next 配置和注册表仍需在发布时同步，不能只验证浏览器内跳转。
3. 发布后抽查新旧地址、分享二维码、系列登录返回、canonical/sitemap；不要让 robots 禁止 Google 抓取旧址跳转。
4. 在 Search Console 提交新 sitemap 并检查新旧地址的 Google 选择 canonical、覆盖与 404；本次未进入 Search Console 或提交任何生产请求。
5. 历史映射至少保留一年，本站默认长期保留。回滚需成套恢复路由与消费者，并兼容已流出的新链接，不能只删 slug。

设计依据：[Google URL 结构](https://developers.google.com/search/docs/crawling-indexing/url-structure)、[更改网址的迁移](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)、[canonical 合并](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)。URL 使用可读单词和连字符；中文检索竞争仍需靠准确标题与实际内容。

## 全部映射

表内旧地址取已有持久存储标识；所有额外历史别名见 `lib/article-url-registry.json`。本地预览为当前运行的 3002 端口。

| 文章 ID | 原地址 / 持久标识 | 最终地址与预览 | 源稿 |
| --- | --- | --- | --- |
| `biyapay` | `/articles/onchain/KewUM4Og` | [biyapay-stock-trading-and-remittance](http://localhost:3002/articles/biyapay-stock-trading-and-remittance) | [Markdown](../content/articles/OnChain/Biyapay/stablestock.md) |
| `stablestock` | `/articles/onchain/4OUbYina` | [stablestock-hong-kong-stock-investing](http://localhost:3002/articles/stablestock-hong-kong-stock-investing) | [Markdown](../content/articles/OnChain/StableStock/stablestock.md) |
| `StockCoin` | `/articles/onchain/YGkvEHeX` | [stockcoin-hong-kong-ipo-guide](http://localhost:3002/articles/stockcoin-hong-kong-ipo-guide) | [Markdown](../content/articles/OnChain/StockCoin/stablestock.md) |
| `tokenized-us-stocks` | `/articles/onchain/sWgrEF8f` | [tokenized-stocks-vs-real-shares](http://localhost:3002/articles/tokenized-stocks-vs-real-shares) | [Markdown](../content/articles/OnChain/tokenized-us-stocks/tokenized-us-stocks.md) |
| `predict` | `/articles/predict/4mu5Ts1h` | [predict-fun-beginners-guide](http://localhost:3002/articles/predict-fun-beginners-guide) | [Markdown](../content/articles/PREDICT/predict.md) |
| `VIP001` | `/articles/VIP/WGa8Mm2t` | [market-outlook-2026-second-half](http://localhost:3002/articles/market-outlook-2026-second-half) | [Markdown](../content/articles/VIP/001.md) |
| `VIP002` | `/articles/VIP/Kcr8I81t` | [fed-interest-rates-stocks-bitcoin-gold](http://localhost:3002/articles/fed-interest-rates-stocks-bitcoin-gold) | [Markdown](../content/articles/VIP/002.md) |
| `VIP` | `/articles/VIP/mMMvDYhI` | [wise-vip-membership-guide](http://localhost:3002/articles/wise-vip-membership-guide) | [Markdown](../content/articles/VIP/web.md) |
| `chatgpt-how-to-subscribe` | `/articles/ai/AvKolCFm` | [how-to-subscribe-to-chatgpt-plus](http://localhost:3002/articles/how-to-subscribe-to-chatgpt-plus) | [Markdown](../content/articles/ai/chatgpt-how-to-subscribe/chatgpt-how-to-subscribe.md) |
| `chatgpt-which-card` | `/articles/ai/4yMMHKEa` | [cards-for-chatgpt-subscription](http://localhost:3002/articles/cards-for-chatgpt-subscription) | [Markdown](../content/articles/ai/chatgpt-which-card/chatgpt-which-card.md) |
| `claude-how-to-subscribe` | `/articles/ai/YsTIeg2d` | [how-to-subscribe-to-claude](http://localhost:3002/articles/how-to-subscribe-to-claude) | [Markdown](../content/articles/ai/claude-how-to-subscribe/claude-how-to-subscribe.md) |
| `easyclaw-ai-research-system` | `/articles/ai/mGErJPTb` | [easyclaw-ai-investment-research](http://localhost:3002/articles/easyclaw-ai-investment-research) | [Markdown](../content/articles/ai/easyclaw-ai-research-system/index.md) |
| `gamsgo-guide` | `/articles/ai/AYoe5wH7` | [gamsgo-subscription-guide](http://localhost:3002/articles/gamsgo-subscription-guide) | [Markdown](../content/articles/ai/gamsgo/gamsgo.md) |
| `immersive-translate-guide` | `/articles/ai/cAXKfeOo` | [immersive-translate-guide](http://localhost:3002/articles/immersive-translate-guide) | [Markdown](../content/articles/ai/translation/trans.md) |
| `SGB-register` | `/articles/bank/cu2u5jRN` | [singapore-gulf-bank-account-opening](http://localhost:3002/articles/singapore-gulf-bank-account-opening) | [Markdown](../content/articles/bank/SGB/SGB.md) |
| `wise-register` | `/articles/bank/Ysn8tPfj` | [wise-account-opening-guide](http://localhost:3002/articles/wise-account-opening-guide) | [Markdown](../content/articles/bank/Wise/wise.md) |
| `bank-account-preparation` | `/articles/bank/Gg32UQeX` | [overseas-bank-account-opening-checklist](http://localhost:3002/articles/overseas-bank-account-opening-checklist) | [Markdown](../content/articles/bank/bank-account-preparation/index.md) |
| `bank-broker-funding-details` | `/articles/bank/UGqsjayG` | [brokerage-deposit-bank-details](http://localhost:3002/articles/brokerage-deposit-bank-details) | [Markdown](../content/articles/bank/bank-broker-funding-details/index.md) |
| `bank-fx-transfer-cost` | `/articles/bank/8492b3t5` | [currency-exchange-and-transfer-costs](http://localhost:3002/articles/currency-exchange-and-transfer-costs) | [Markdown](../content/articles/bank/bank-fx-transfer-cost/index.md) |
| `hk-bank-comparison` | `/articles/bank/OmOzlPII` | [hong-kong-bank-account-comparison](http://localhost:3002/articles/hong-kong-bank-account-comparison) | [Markdown](../content/articles/bank/hk-bank-comparison/hk-bank-comparison.md) |
| `ifast-guide` | `/articles/bank/AARzryKJ` | [ifast-global-bank-account-opening](http://localhost:3002/articles/ifast-global-bank-account-opening) | [Markdown](../content/articles/bank/ifast/Ifast.md) |
| `zhongying-register` | `/articles/bank/AO9Yfph5` | [bank-of-china-hong-kong-account-opening](http://localhost:3002/articles/bank-of-china-hong-kong-account-opening) | [Markdown](../content/articles/bank/中银香港/zhongying.md) |
| `zhongan-register` | `/articles/bank/2aiiqnjt` | [za-bank-account-opening](http://localhost:3002/articles/za-bank-account-opening) | [Markdown](../content/articles/bank/众安/zhongan.md) |
| `zhongan-intro` | `/articles/bank/4EB0zNOS` | [za-bank-transfers-cards-and-investing](http://localhost:3002/articles/za-bank-transfers-cards-and-investing) | [Markdown](../content/articles/bank/众安介绍/zhongan.md) |
| `tianxing-register` | `/articles/bank/ucHyMf8P` | [elebank-account-opening](http://localhost:3002/articles/elebank-account-opening) | [Markdown](../content/articles/bank/天星/tianxing.md) |
| `pingan` | `/articles/bank/wgBs7jp3` | [ping-an-digital-bank-account-opening](http://localhost:3002/articles/ping-an-digital-bank-account-opening) | [Markdown](../content/articles/bank/平安数字银行/pingan.md) |
| `jianhang` | `/articles/bank/0uzSFs7d` | [ccb-asia-account-opening](http://localhost:3002/articles/ccb-asia-account-opening) | [Markdown](../content/articles/bank/建行亚洲/jianhang.md) |
| `huifeng-register` | `/articles/bank/WoxUXncV` | [hsbc-one-account-opening-and-fees](http://localhost:3002/articles/hsbc-one-account-opening-and-fees) | [Markdown](../content/articles/bank/汇丰银行/huifeng.md) |
| `huili` | `/articles/bank/wMpXaoI5` | [welab-bank-account-opening](http://localhost:3002/articles/welab-bank-account-opening) | [Markdown](../content/articles/bank/汇立银行/huili.md) |
| `aomenmayi-register` | `/articles/bank/oYC1uLNW` | [ant-bank-macao-account-opening](http://localhost:3002/articles/ant-bank-macao-account-opening) | [Markdown](../content/articles/bank/澳门蚂蚁/aomenmayi.md) |
| `jianzheng` | `/articles/bank/QonLSJp0` | [overseas-bank-account-opening-without-travel](http://localhost:3002/articles/overseas-bank-account-opening-without-travel) | [Markdown](../content/articles/bank/见证开户/jianzheng.md) |
| `xianggangmayi-register` | `/articles/bank/OwFAe2JD` | [ant-bank-hong-kong-account-opening](http://localhost:3002/articles/ant-bank-hong-kong-account-opening) | [Markdown](../content/articles/bank/香港蚂蚁/xianggangmayi.md) |
| `BBAE` | `/articles/broker/I0AIBXus` | [bbae-account-opening-and-funding](http://localhost:3002/articles/bbae-account-opening-and-funding) | [Markdown](../content/articles/broker/BBAE/IBKR.md) |
| `bit-account-guide` | `/articles/broker/YgNQGO57` | [bit-stock-account-opening-and-funding](http://localhost:3002/articles/bit-stock-account-opening-and-funding) | [Markdown](../content/articles/broker/BIT/bit-account-guide.md) |
| `bit-comparison` | `/articles/broker/AEXjQDo5` | [bit-stock-trading-review-and-comparison](http://localhost:3002/articles/bit-stock-trading-review-and-comparison) | [Markdown](../content/articles/broker/BIT/bit-comparison.md) |
| `IBKR` | `/articles/broker/2Uh6hvvZ` | [interactive-brokers-account-opening](http://localhost:3002/articles/interactive-brokers-account-opening) | [Markdown](../content/articles/broker/IBKR/IBKR.md) |
| `anthropic-how-to-buy` | `/articles/broker/gmoScHqH` | [how-to-buy-anthropic-stock](http://localhost:3002/articles/how-to-buy-anthropic-stock) | [Markdown](../content/articles/broker/anthropic-how-to-buy/index.md) |
| `bbae-schwab-ibkr-comparison` | `/articles/broker/MSUuI0Ln` | [bbae-schwab-interactive-brokers-comparison](http://localhost:3002/articles/bbae-schwab-interactive-brokers-comparison) | [Markdown](../content/articles/broker/bbae-schwab-ibkr-comparison/bbae-schwab-ibkr-comparison.md) |
| `futu-broker` | `/articles/broker/sQSbLRe8` | [fosun-securities-account-opening](http://localhost:3002/articles/fosun-securities-account-opening) | [Markdown](../content/articles/broker/fuxing/fuxing.md) |
| `hk-sg-broker-comparison` | `/articles/broker/sc92EhAt` | [hong-kong-singapore-broker-fees-comparison](http://localhost:3002/articles/hong-kong-singapore-broker-fees-comparison) | [Markdown](../content/articles/broker/hk-sg-broker-comparison/hk-sg-broker-comparison.md) |
| `spacex-how-to-buy` | `/articles/broker/Ya0o4rnr` | [how-to-buy-spacex-stock](http://localhost:3002/articles/how-to-buy-spacex-stock) | [Markdown](../content/articles/broker/spacex-how-to-buy/index.md) |
| `usmart-sg` | `/articles/broker/oWZtTL7V` | [usmart-singapore-account-opening](http://localhost:3002/articles/usmart-singapore-account-opening) | [Markdown](../content/articles/broker/usmart-sg/usmart-sg.md) |
| `jiaxin` | `/articles/broker/MWyWMwwN` | [charles-schwab-account-opening](http://localhost:3002/articles/charles-schwab-account-opening) | [Markdown](../content/articles/broker/嘉信/jiaxin.md) |
| `ifas-fuxing` | `/articles/broker/myu8sVmc` | [fund-fosun-securities-with-za-bank-and-ifast](http://localhost:3002/articles/fund-fosun-securities-with-za-bank-and-ifast) | [Markdown](../content/articles/broker/复星入金/fuxing-deposit.md) |
| `diyi` | `/articles/broker/eKIyMXl8` | [firstrade-account-opening](http://localhost:3002/articles/firstrade-account-opening) | [Markdown](../content/articles/broker/第一证券/diyi.md) |
| `us-stock-platform-comparison` | `/articles/broker/iy2fdMsF` | [us-stock-investing-platforms-for-chinese-investors](http://localhost:3002/articles/us-stock-investing-platforms-for-chinese-investors) | [Markdown](../content/articles/broker/美股平台对比/us-stock-platform-comparison.md) |
| `tengda-broker` | `/articles/broker/4k1kTctf` | [gigamoney-account-opening-and-funding](http://localhost:3002/articles/gigamoney-account-opening-and-funding) | [Markdown](../content/articles/broker/腾达/腾达.md) |
| `zhifu` | `/articles/broker/GaobLP0X` | [chief-securities-account-opening](http://localhost:3002/articles/chief-securities-account-opening) | [Markdown](../content/articles/broker/致富/zhifu.md) |
| `adobe-business-earnings` | `/articles/companies/AGmY8oVD` | [adobe-ai-revenue-and-arr](http://localhost:3002/articles/adobe-ai-revenue-and-arr) | [Markdown](../content/articles/companies/adobe-business-earnings/index.md) |
| `alphabet-business-earnings` | `/articles/companies/oSGTX98g` | [google-ai-search-advertising-revenue](http://localhost:3002/articles/google-ai-search-advertising-revenue) | [Markdown](../content/articles/companies/alphabet-business-earnings/index.md) |
| `amazon-business-earnings` | `/articles/companies/AcFf90Ak` | [amazon-aws-profits-and-free-cash-flow](http://localhost:3002/articles/amazon-aws-profits-and-free-cash-flow) | [Markdown](../content/articles/companies/amazon-business-earnings/index.md) |
| `apple-business-earnings` | `/articles/companies/S4nEpqMo` | [apple-stock-buybacks-and-eps](http://localhost:3002/articles/apple-stock-buybacks-and-eps) | [Markdown](../content/articles/companies/apple-business-earnings/index.md) |
| `broadcom-business-earnings` | `/articles/strategy/wKrDdemb` | [broadcom-business-and-earnings](http://localhost:3002/articles/broadcom-business-and-earnings) | [Markdown](../content/articles/companies/broadcom-business-earnings/index.md) |
| `costco-business-earnings` | `/articles/companies/KSzSLbOd` | [costco-membership-fees-and-renewal-rates](http://localhost:3002/articles/costco-membership-fees-and-renewal-rates) | [Markdown](../content/articles/companies/costco-business-earnings/index.md) |
| `meta-business-earnings` | `/articles/companies/QesOoRI5` | [meta-ad-revenue-and-ai-capex](http://localhost:3002/articles/meta-ad-revenue-and-ai-capex) | [Markdown](../content/articles/companies/meta-business-earnings/index.md) |
| `micron-business-earnings` | `/articles/strategy/KcMPRAT8` | [micron-dram-nand-hbm-and-earnings](http://localhost:3002/articles/micron-dram-nand-hbm-and-earnings) | [Markdown](../content/articles/companies/micron-business-earnings/index.md) |
| `microsoft-ai-earnings` | `/articles/strategy/6opDPqlZ` | [microsoft-ai-capex-and-azure-growth](http://localhost:3002/articles/microsoft-ai-capex-and-azure-growth) | [Markdown](../content/articles/companies/microsoft-ai-earnings/index.md) |
| `nvidia-business-earnings` | `/articles/strategy/A8DSBTUH` | [nvidia-earnings-analysis](http://localhost:3002/articles/nvidia-earnings-analysis) | [Markdown](../content/articles/companies/nvidia-business-earnings/index.md) |
| `tesla-business-earnings` | `/articles/companies/w2KkRQU6` | [tesla-automotive-and-energy-margins](http://localhost:3002/articles/tesla-automotive-and-energy-margins) | [Markdown](../content/articles/companies/tesla-business-earnings/index.md) |
| `bitget-exchange` | `/articles/crypto/k3RVVcw4` | [bitget-registration-and-funding](http://localhost:3002/articles/bitget-registration-and-funding) | [Markdown](../content/articles/crypto/Bitget/bitget.md) |
| `kraken-guide` | `/articles/crypto/QWWO6E4L` | [kraken-registration-deposit-withdrawal-guide](http://localhost:3002/articles/kraken-registration-deposit-withdrawal-guide) | [Markdown](../content/articles/crypto/Kraken/kraken.md) |
| `anthropic-ipo` | `/articles/crypto/u8bcPdDs` | [anthropic-ipo-valuation-analysis](http://localhost:3002/articles/anthropic-ipo-valuation-analysis) | [Markdown](../content/articles/crypto/anthropic-ipo/index.md) |
| `biance-guide` | `/articles/crypto/GaM38JYk` | [how-to-buy-crypto-on-binance](http://localhost:3002/articles/how-to-buy-crypto-on-binance) | [Markdown](../content/articles/crypto/biance/biance.md) |
| `binance-referral` | `/articles/crypto/2WaKMVIz` | [add-binance-referral-code-after-registration](http://localhost:3002/articles/add-binance-referral-code-after-registration) | [Markdown](../content/articles/crypto/binance-referral/binance-referral.md) |
| `bitget-referral` | `/articles/crypto/o85j85GH` | [bitget-referral-code-change-and-binding](http://localhost:3002/articles/bitget-referral-code-change-and-binding) | [Markdown](../content/articles/crypto/bitget-referral/bitget-referral.md) |
| `bybit-guide` | `/articles/crypto/e6utod7B` | [bybit-registration-and-eligibility](http://localhost:3002/articles/bybit-registration-and-eligibility) | [Markdown](../content/articles/crypto/bybit/bybit.md) |
| `crypto-account-security` | `/articles/crypto/kYI0KszR` | [crypto-account-security-and-recovery](http://localhost:3002/articles/crypto-account-security-and-recovery) | [Markdown](../content/articles/crypto/crypto-account-security/index.md) |
| `crypto-buying-platforms` | `/articles/crypto/gHntO7zV` | [how-to-choose-a-crypto-exchange](http://localhost:3002/articles/how-to-choose-a-crypto-exchange) | [Markdown](../content/articles/crypto/crypto-buying-platforms/index.md) |
| `crypto-c2c-freeze` | `/articles/crypto/eGSleJwI` | [p2p-crypto-bank-account-freeze](http://localhost:3002/articles/p2p-crypto-bank-account-freeze) | [Markdown](../content/articles/crypto/crypto-c2c-freeze/index.md) |
| `crypto-c2c-funding` | `/articles/crypto/mk7xplfU` | [how-to-buy-usdt-with-p2p](http://localhost:3002/articles/how-to-buy-usdt-with-p2p) | [Markdown](../content/articles/crypto/crypto-c2c-funding/index.md) |
| `crypto-cost-and-profit` | `/articles/crypto/IGa4mDO7` | [crypto-trading-costs-and-profit-calculation](http://localhost:3002/articles/crypto-trading-costs-and-profit-calculation) | [Markdown](../content/articles/crypto/crypto-cost-and-profit/index.md) |
| `crypto-explorer-reading` | `/articles/crypto/mEdwAAcA` | [crypto-transaction-confirmed-but-not-received](http://localhost:3002/articles/crypto-transaction-confirmed-but-not-received) | [Markdown](../content/articles/crypto/crypto-explorer-reading/index.md) |
| `crypto-first-spot-trade` | `/articles/crypto/ma48m64c` | [bitcoin-spot-limit-and-market-orders](http://localhost:3002/articles/bitcoin-spot-limit-and-market-orders) | [Markdown](../content/articles/crypto/crypto-first-spot-trade/index.md) |
| `crypto-first-steps` | `/articles/crypto/UOMdQwU3` | [bitcoin-ethereum-and-usdt-explained](http://localhost:3002/articles/bitcoin-ethereum-and-usdt-explained) | [Markdown](../content/articles/crypto/crypto-first-steps/index.md) |
| `crypto-market-basics` | `/articles/crypto/IKsi0yub` | [crypto-market-cap-and-liquidity](http://localhost:3002/articles/crypto-market-cap-and-liquidity) | [Markdown](../content/articles/crypto/crypto-market-basics/index.md) |
| `crypto-practice-check` | `/articles/crypto/iIVX1Cpu` | [crypto-trading-practice-exercises](http://localhost:3002/articles/crypto-trading-practice-exercises) | [Markdown](../content/articles/crypto/crypto-practice-check/index.md) |
| `crypto-selling-and-cashout` | `/articles/crypto/S0Ao7yaY` | [how-to-sell-crypto-and-cash-out](http://localhost:3002/articles/how-to-sell-crypto-and-cash-out) | [Markdown](../content/articles/crypto/crypto-selling-and-cashout/index.md) |
| `crypto-spot-futures` | `/articles/crypto/gQbW1WDG` | [crypto-spot-vs-futures-trading](http://localhost:3002/articles/crypto-spot-vs-futures-trading) | [Markdown](../content/articles/crypto/crypto-spot-futures/index.md) |
| `crypto-stablecoin-basics` | `/articles/crypto/Iak9WJzd` | [usdt-usdc-and-stablecoins-explained](http://localhost:3002/articles/usdt-usdc-and-stablecoins-explained) | [Markdown](../content/articles/crypto/crypto-stablecoin-basics/index.md) |
| `crypto-transfer-basics` | `/articles/crypto/oWHIVCLt` | [how-to-transfer-crypto](http://localhost:3002/articles/how-to-transfer-crypto) | [Markdown](../content/articles/crypto/crypto-transfer-basics/index.md) |
| `crypto-wallet-first-use` | `/articles/crypto/EglOot9G` | [metamask-wallet-setup-and-recovery](http://localhost:3002/articles/metamask-wallet-setup-and-recovery) | [Markdown](../content/articles/crypto/crypto-wallet-first-use/index.md) |
| `crypto-wallet-permissions` | `/articles/crypto/gayJJIqO` | [crypto-wallet-approvals-and-signatures](http://localhost:3002/articles/crypto-wallet-approvals-and-signatures) | [Markdown](../content/articles/crypto/crypto-wallet-permissions/index.md) |
| `how-to-buy-bitcoin` | `/articles/crypto/6Wi6bgLU` | [how-to-buy-bitcoin](http://localhost:3002/articles/how-to-buy-bitcoin) | [Markdown](../content/articles/crypto/how-to-buy-bitcoin/index.md) |
| `okx-guide` | `/articles/crypto/mAPQm7WZ` | [how-to-buy-crypto-on-okx](http://localhost:3002/articles/how-to-buy-crypto-on-okx) | [Markdown](../content/articles/crypto/okx/okx.md) |
| `collective-ipo-guide` | `/articles/domestic/mcfytGaB` | [a-share-pooled-ipo-subscription](http://localhost:3002/articles/a-share-pooled-ipo-subscription) | [Markdown](../content/articles/domestic/collective-ipo/collective-ipo-guide.md) |
| `galaxy-etf-guide` | `/articles/domestic/o0RA5e1p` | [china-galaxy-etf-minimum-commission](http://localhost:3002/articles/china-galaxy-etf-minimum-commission) | [Markdown](../content/articles/domestic/galaxy-etf/galaxy-etf-guide.md) |
| `domestic-hk-us-guide` | `/articles/domestic/8y8UjTwP` | [hong-kong-us-stock-investing-preparation](http://localhost:3002/articles/hong-kong-us-stock-investing-preparation) | [Markdown](../content/articles/domestic/hk-us-guide/index.md) |
| `us-guide` | `/articles/domestic/carWp7d7` | [how-to-invest-in-us-stocks](http://localhost:3002/articles/how-to-invest-in-us-stocks) | [Markdown](../content/articles/domestic/meigu/index.md) |
| `us-stock-account-basics` | `/articles/domestic/oe62xl0g` | [brokerage-cash-buying-power-and-margin](http://localhost:3002/articles/brokerage-cash-buying-power-and-margin) | [Markdown](../content/articles/domestic/us-stock-account-basics/index.md) |
| `us-stock-first-order` | `/articles/domestic/8iSauzix` | [how-to-place-your-first-us-stock-order](http://localhost:3002/articles/how-to-place-your-first-us-stock-order) | [Markdown](../content/articles/domestic/us-stock-first-order/index.md) |
| `us-stock-money-status` | `/articles/domestic/QKEIghQr` | [brokerage-deposits-settlement-and-withdrawals](http://localhost:3002/articles/brokerage-deposits-settlement-and-withdrawals) | [Markdown](../content/articles/domestic/us-stock-money-status/index.md) |
| `us-stock-start` | `/articles/domestic/mIBTWi7b` | [us-stock-investing-account-and-funding-basics](http://localhost:3002/articles/us-stock-investing-account-and-funding-basics) | [Markdown](../content/articles/domestic/us-stock-start/index.md) |
| `earnings-expectations-guide` | `/articles/strategy/egpEsZ4s` | [earnings-beats-expectations-and-guidance](http://localhost:3002/articles/earnings-beats-expectations-and-guidance) | [Markdown](../content/articles/earnings/earnings-expectations-guide/index.md) |
| `nasdaq-fund-company-earnings` | `/articles/index/4QEsNWtz` | [company-earnings-and-nasdaq-funds](http://localhost:3002/articles/company-earnings-and-nasdaq-funds) | [Markdown](../content/articles/earnings/nasdaq-fund-company-earnings/index.md) |
| `quarterly-company-checklist` | `/articles/strategy/y6avwMe0` | [quarterly-earnings-tracking-checklist](http://localhost:3002/articles/quarterly-earnings-tracking-checklist) | [Markdown](../content/articles/earnings/quarterly-company-checklist/index.md) |
| `us-earnings-reading` | `/articles/strategy/S4RNiT8v` | [how-to-read-earnings-reports](http://localhost:3002/articles/how-to-read-earnings-reports) | [Markdown](../content/articles/earnings/us-earnings-reading/index.md) |
| `etf-historical-drawdowns` | `/articles/index/Cor9u5oW` | [nasdaq-sp500-historical-drawdowns](http://localhost:3002/articles/nasdaq-sp500-historical-drawdowns) | [Markdown](../content/articles/index/etf-learning/historical-drawdowns.md) |
| `etf-premium-nav` | `/articles/index/ammF22zK` | [qdii-etf-premiums-and-net-asset-value](http://localhost:3002/articles/qdii-etf-premiums-and-net-asset-value) | [Markdown](../content/articles/index/etf-learning/limits-premium-nav.md) |
| `etf-major-products` | `/articles/index/ekPFyBVH` | [spy-voo-qqq-vti-etf-comparison](http://localhost:3002/articles/spy-voo-qqq-vti-etf-comparison) | [Markdown](../content/articles/index/etf-learning/major-us-etfs.md) |
| `etf-nasdaq-vs-sp500` | `/articles/index/OYI4svII` | [nasdaq-100-vs-sp500](http://localhost:3002/articles/nasdaq-100-vs-sp500) | [Markdown](../content/articles/index/etf-learning/nasdaq-vs-sp500.md) |
| `etf-understand-returns` | `/articles/index/E4W4l3nh` | [etf-index-and-portfolio-returns](http://localhost:3002/articles/etf-index-and-portfolio-returns) | [Markdown](../content/articles/index/etf-learning/understand-returns.md) |
| `etf-how-it-works` | `/articles/index/OOy6MP9A` | [how-etfs-work](http://localhost:3002/articles/how-etfs-work) | [Markdown](../content/articles/index/etf-learning/what-is-etf.md) |
| `nasdaq-sp500-bluebook-guide` | `/articles/index/WsDgdUNc` | [nasdaq-sp500-investing-bluebook](http://localhost:3002/articles/nasdaq-sp500-investing-bluebook) | [Markdown](../content/articles/index/nasdaq-sp500-bluebook-guide/index.md) |
| `qqq-buying-walkthrough` | `/articles/index/sobbWYSr` | [how-to-buy-nasdaq-funds-step-by-step](http://localhost:3002/articles/how-to-buy-nasdaq-funds-step-by-step) | [Markdown](../content/articles/index/qqq-buying-walkthrough/index.md) |
| `idifferentIndex` | `/articles/index/26IkwBvR` | [exchange-traded-vs-off-exchange-funds](http://localhost:3002/articles/exchange-traded-vs-off-exchange-funds) | [Markdown](../content/articles/index/场内外基金区别/passive-millionaire.md) |
| `indexStock` | `/articles/index/UO8oZS5M` | [stocks-bonds-funds-and-indexes-explained](http://localhost:3002/articles/stocks-bonds-funds-and-indexes-explained) | [Markdown](../content/articles/index/基金美股教程/passive-millionaire.md) |
| `nasdaq-investment-guide` | `/articles/index/gCSTzdEB` | [nasdaq-100-investment-options](http://localhost:3002/articles/nasdaq-100-investment-options) | [Markdown](../content/articles/index/投资纳斯达克方式/nasdaq-investment-guide.md) |
| `index-qa-1` | `/articles/index/iAj0LfIU` | [nasdaq-sp500-dca-vs-lump-sum](http://localhost:3002/articles/nasdaq-sp500-dca-vs-lump-sum) | [Markdown](../content/articles/index/纳指:标普扫盲第一期/passive-millionaire.md) |
| `index-qa-2` | `/articles/index/eq4k5aIU` | [nasdaq-sp500-portfolio-management-questions](http://localhost:3002/articles/nasdaq-sp500-portfolio-management-questions) | [Markdown](../content/articles/index/纳指:标普扫盲第二期/passive-millionaire.md) |
| `index-practice` | `/articles/index/mSIqvwVp` | [how-to-buy-index-funds-on-alipay](http://localhost:3002/articles/how-to-buy-index-funds-on-alipay) | [Markdown](../content/articles/index/纳指:标普购买实操/passive-millionaire.md) |
| `index-guide` | `/articles/index/KGs3Ns3k` | [how-to-choose-nasdaq-sp500-funds](http://localhost:3002/articles/how-to-choose-nasdaq-sp500-funds) | [Markdown](../content/articles/index/纳指投资最详细教程/passive-millionaire.md) |
| `passive-millionaire` | `/articles/index/uikdmSlX` | [dollar-cost-averaging-and-compound-growth](http://localhost:3002/articles/dollar-cost-averaging-and-compound-growth) | [Markdown](../content/articles/index/被动成为百万富翁/passive-millionaire.md) |
| `ai-capex-chain-map` | `/articles/industry/k6MsLLgB` | [ai-infrastructure-supply-chain](http://localhost:3002/articles/ai-infrastructure-supply-chain) | [Markdown](../content/articles/industry/ai-capex-chain-map/index.md) |
| `cloud-capex-supplier-revenue` | `/articles/industry/Ggzte24M` | [cloud-capex-and-supplier-revenue-recognition](http://localhost:3002/articles/cloud-capex-and-supplier-revenue-recognition) | [Markdown](../content/articles/industry/cloud-capex-supplier-revenue/index.md) |
| `gpu-asic-industry` | `/articles/industry/SKoSZq0x` | [gpu-vs-asic-cost-comparison](http://localhost:3002/articles/gpu-vs-asic-cost-comparison) | [Markdown](../content/articles/industry/gpu-asic-industry/index.md) |
| `memory-hbm-dram-nand` | `/articles/industry/yS2J8QsH` | [hbm-production-impact-on-dram-supply](http://localhost:3002/articles/hbm-production-impact-on-dram-supply) | [Markdown](../content/articles/industry/memory-hbm-dram-nand/index.md) |
| `sk-hynix-history` | `/articles/industry/Ug30DMX8` | [sk-hynix-history-and-hbm](http://localhost:3002/articles/sk-hynix-history-and-hbm) | [Markdown](../content/articles/industry/sk-hynix-history/index.md) |
| `space-industry-top10-2026` | `/articles/industry/28IHgPle` | [space-industry-stocks-2026](http://localhost:3002/articles/space-industry-stocks-2026) | [Markdown](../content/articles/industry/space-industry-top10-2026/index.md) |
| `december-2026-account-rewards` | `/articles/offers/Y6pzcpBm` | [account-opening-rewards-december-2026](http://localhost:3002/articles/account-opening-rewards-december-2026) | [Markdown](../content/articles/offers/december-2026-account-rewards/december-2026-account-rewards.md) |
| `AppleID` | `/articles/outside/W42fm0P2` | [apple-account-registration-and-region-change](http://localhost:3002/articles/apple-account-registration-and-region-change) | [Markdown](../content/articles/outside/AppleID/AppleID.md) |
| `google-id` | `/articles/outside/qGuejeoD` | [google-account-registration-and-security](http://localhost:3002/articles/google-account-registration-and-security) | [Markdown](../content/articles/outside/GooleID/google.md) |
| `overseas-start` | `/articles/outside/ysRBlPBJ` | [overseas-accounts-apps-and-phone-setup](http://localhost:3002/articles/overseas-accounts-apps-and-phone-setup) | [Markdown](../content/articles/outside/overseas-start/overseas-start.md) |
| `beesim-guide` | `/articles/simcard/OgtIzhMm` | [beesim-travel-esim-guide](http://localhost:3002/articles/beesim-travel-esim-guide) | [Markdown](../content/articles/simcard/Beesim/beesim.mdx) |
| `giffgaff-guide` | `/articles/simcard/isBZdnTm` | [giffgaff-activation-roaming-and-number-retention](http://localhost:3002/articles/giffgaff-activation-roaming-and-number-retention) | [Markdown](../content/articles/simcard/giffgaff/giffgaff-complete-guide.mdx) |
| `overseas-mobile-basics` | `/articles/simcard/CodivdRd` | [overseas-phone-numbers-and-esim](http://localhost:3002/articles/overseas-phone-numbers-and-esim) | [Markdown](../content/articles/simcard/overseas-mobile-basics/overseas-mobile-basics.md) |
| `xesim-guide` | `/articles/simcard/EAN52fdr` | [xesim-x2-pro-setup](http://localhost:3002/articles/xesim-x2-pro-setup) | [Markdown](../content/articles/simcard/xesim/xesim.mdx) |
| `ai-bubble-45-days` | `/articles/strategy/ciGoAHZf` | [ai-stock-selloff-november-2026](http://localhost:3002/articles/ai-stock-selloff-november-2026) | [Markdown](../content/articles/strategy/ai-bubble-45-days/index.md) |
| `buffett-florida-1998-speech` | `/articles/strategy/Wy48PP4d` | [warren-buffett-florida-speech-1998-chinese](http://localhost:3002/articles/warren-buffett-florida-speech-1998-chinese) | [Markdown](../content/articles/strategy/buffett-florida-1998-speech/index.md) |
| `naval-leverage` | `/articles/strategy/a6yXomPT` | [naval-ravikant-types-of-leverage](http://localhost:3002/articles/naval-ravikant-types-of-leverage) | [Markdown](../content/articles/strategy/naval-leverage/index.md) |
| `sp500-midterm-strategy` | `/articles/strategy/0MvN7QOf` | [sp500-midterm-election-strategy](http://localhost:3002/articles/sp500-midterm-election-strategy) | [Markdown](../content/articles/strategy/sp500-midterm-strategy/index.md) |
| `safepal-za-ibkr-funding` | `/articles/transfers/oO9I9Hu6` | [fund-interactive-brokers-with-safepal-and-za-bank](http://localhost:3002/articles/fund-interactive-brokers-with-safepal-and-za-bank) | [Markdown](../content/articles/transfers/IBKR/safepal-za-ibkr-funding.md) |
| `safepal-bank-remittance` | `/articles/transfers/64Tu8Za3` | [safepal-fiat24-remittance-to-china](http://localhost:3002/articles/safepal-fiat24-remittance-to-china) | [Markdown](../content/articles/transfers/SafePal/safepal-bank-remittance.md) |
| `Benpay-vcard` | `/articles/vcard/oCyhotvX` | [benpay-delta-card-guide](http://localhost:3002/articles/benpay-delta-card-guide) | [Markdown](../content/articles/vcard/BenPay/BenPay.md) |
| `bitget-vcard` | `/articles/vcard/WK8p1cCV` | [bitget-wallet-card-eligibility-and-application](http://localhost:3002/articles/bitget-wallet-card-eligibility-and-application) | [Markdown](../content/articles/vcard/Bitget/bitget.md) |
| `bybit-vcard` | `/articles/vcard/wYKRLDvK` | [bybit-card-eligibility-and-application](http://localhost:3002/articles/bybit-card-eligibility-and-application) | [Markdown](../content/articles/vcard/Bybit/bybit.md) |
| `Gate-vcard` | `/articles/vcard/GUhygjYV` | [gate-card-application-and-payments](http://localhost:3002/articles/gate-card-application-and-payments) | [Markdown](../content/articles/vcard/Gate/Gate.md) |
| `MP-vcard` | `/articles/vcard/ou6gFWrn` | [mpcard-application-and-mobile-payments](http://localhost:3002/articles/mpcard-application-and-mobile-payments) | [Markdown](../content/articles/vcard/MP/MP.md) |
| `safepal-vcard` | `/articles/vcard/E4lD5AIn` | [safepal-fiat24-card-guide](http://localhost:3002/articles/safepal-fiat24-card-guide) | [Markdown](../content/articles/vcard/SafePal/safepal.md) |
| `StarryBlu-vcard` | `/articles/vcard/uQfN0J0j` | [starryblu-account-and-card-guide](http://localhost:3002/articles/starryblu-account-and-card-guide) | [Markdown](../content/articles/vcard/StarryBlu/StarryBlu.md) |
| `UUWallet-vcard` | `/articles/vcard/aQ7pEkbH` | [uu-wallet-card-application](http://localhost:3002/articles/uu-wallet-card-application) | [Markdown](../content/articles/vcard/UUWallet/BenPay.md) |
| `starryblu-is-ucard` | `/articles/vcard/G2qMg3lr` | [starryblu-vs-crypto-payment-cards](http://localhost:3002/articles/starryblu-vs-crypto-payment-cards) | [Markdown](../content/articles/vcard/starryblu-is-ucard/starryblu-is-ucard.md) |
| `starryblu-passport-kyc` | `/articles/vcard/KMFe76bc` | [starryblu-passport-and-kyc-requirements](http://localhost:3002/articles/starryblu-passport-and-kyc-requirements) | [Markdown](../content/articles/vcard/starryblu-passport-kyc/starryblu-passport-kyc.md) |
| `starryblu-vs-wise` | `/articles/vcard/qQ8fTcmD` | [starryblu-vs-wise](http://localhost:3002/articles/starryblu-vs-wise) | [Markdown](../content/articles/vcard/starryblu-vs-wise/starryblu-vs-wise.md) |
| `ucard-comparison` | `/articles/vcard/ACGrkqnQ` | [crypto-payment-card-comparison](http://localhost:3002/articles/crypto-payment-card-comparison) | [Markdown](../content/articles/vcard/ucard-comparison/ucard-comparison.md) |
| `ucard-subscribe-chatgpt` | `/articles/vcard/sWUbzCno` | [subscribe-to-chatgpt-with-a-crypto-card](http://localhost:3002/articles/subscribe-to-chatgpt-with-a-crypto-card) | [Markdown](../content/articles/vcard/ucard-subscribe-chatgpt/ucard-subscribe-chatgpt.md) |
| `web-guide` | `/articles/web/EYO11DG3` | [wise-invest-websites-and-tools](http://localhost:3002/articles/wise-invest-websites-and-tools) | [Markdown](../content/articles/web/web.md) |
| `wise-witness-guide` | `/articles/web/eY9HPVD5` | [wise-witness-bank-account-opening](http://localhost:3002/articles/wise-witness-bank-account-opening) | [Markdown](../content/articles/web/wise-witness/wise-witness-guide.md) |
| `gate-exchange-guide` | `/articles/crypto/2uaTHW0z` | [gate-registration-deposit-and-spot-trading](http://localhost:3002/articles/gate-registration-deposit-and-spot-trading) | [Markdown](../content/articles/crypto/gate-exchange-guide/index.md) |
