# 主站文章 URL 第一期交接

2026-12-08 · 第 1 至 5 节保留规划依据，第 6 节记录最终决定和本地验收。

**148 篇正式文章全部入表。建议 109 篇保留现有英文末段，39 篇调整末段，其中银行、券商和多币种账户主教程 21 篇，虚拟卡主教程 7 篇。9 篇需与 SEO 确认正文范围，这个数字与保留、调整两组都有交集。** 全站新路径均增加主分类，因此保留末段的 109 篇也需要兼容旧地址。

[逐篇规划](./url-plan.json) 以 [同日基线](./baseline.json) 的 articleId 为关联键。每行含原路径、原末段、建议末段、理由、需保留的内容、待决标志、原存储键、历史地址和既有 Google 检索记录 ID。JSON 中的 proposedPath 是提案。实际发布路径由实施契约与冻结后的注册表决定。

## 1. 合并契约

| 对象 | 定稿规则 |
| --- | --- |
| 已发表文章 | 一篇一个 ID、一份正文、一个规范路径。规则为 `/articles/<main-category>/<slug>`。分类模块提供每篇的主领域 ID 及该领域的 routeSegment。本轮已按分类方案的 8 个一级领域给 148 行填入 mainCategoryId、routeSegment 和候选 proposedPath，均与 initialRouteCategory 对齐。最终冻结须经总控合并。 |
| 地址冻结 | 首次迁移把选定的 routeSegment、slug、storageKey 和已登记别名存入持久注册表。渲染时从文章 ID 查规范路径，目录展示从当前分类数据读。日后移动子类、调整分类名称、产品与系列关联，都不重新推导地址。若确实改变规范路径，显式登记旧完整地址、有效日期与理由，再跑全套冲突检查。 |
| 分类与面包屑 | 子类、三级标签及相关领域只用于发现和面包屑。分类目录采用 `/articles/categories/<领域>` 及其子目录；限时福利保留 `/articles/offers` 为规范目录，`/articles/categories/offers` 一跳 308 到该目录，福利正文则走 `/articles/offers/<slug>`。旧分类入口按分类表兼容。产品专题 `/platforms/<product>`、课程 `/articles/series/<seriesId>`、标签 `/articles/tags/<tagId>`、电子书 `/book/nasdaq` 各自有独立归宿。 |
| URL 唯一性 | 全部 148 个建议 slug 在本方案内互异。执行时还要对最终完整路径、跨年代别名、保留路径及短链 UID 建立反向索引。一条输入路径只能归一个 ID；同一 ID 的规范地址不能同时作为重定向源。即使旧地址不在 sitemap，也禁止分配给另一篇。 |
| To Do | 当前 JSON 只列已发表文章。新增、扩写与拆稿规划只引用 todoId 和来源 articleId；没有可访问的占位文章、临时 slug、UID、假发布日期或 canonical。独立正文完成、确定真实 articleId 后再进入注册表、目录文章计数和 SEO 输出。 |
| 合并与默认处理 | 总控用 ID 联结三份 JSON，校验主领域存在、articleId 一对一且数量与冻结基线一致。缺领域或存在正文待决时只记录，暂缓为对应行发放最终路径。需要单纯调整目录且原 slug 仍正确时，可在整合清单中显式选用原末段。源内容在合并期间变化时比对基线文件哈希，重新核对受影响行。 |

**已对照另外两份交接。** 分类与 SEO 均按同一基线覆盖 148 篇，URL 表完整列出候选地址。8 个一级路径段由分类方案原样提供。举例：iFAST → `/articles/banking/ifast-account`；盈透 → `/articles/brokers/ibkr-account`；币安候选 → `/articles/crypto/binance-getting-started`。SEO 方案明确币安综合教程继续承接首单全流程，专门讲注册认证的文章目前仍为拆稿 To Do。其余 8 篇 URL 待决项在下表标出。对 148 个完整目标与 505 个已知来源做了双向冲突检查；本次输入的两个 SHA-256 写入 JSON，便于后续方案更新时重算。[分类提案](./taxonomy-plan.json) · [SEO 提案](./seo-plan.json)

## 2. 产品、文章与搜索意图

产品名承接“这个产品有哪些内容”，开户短名承接“我怎么开这个账户”。`ifast-account` 应覆盖资料、身份与地址核验、账户启用和首笔汇款资料；`ibkr-account` 应区分证券账户获批、交易权限、通知券商入金和银行实际汇出。两条入金路线仍然单列。这一命名家族也适用于 HSBC One、BOCHK、复星、致富等主教程。蚂蚁香港及澳门分别使用 `ant-bank-hk-account`、`ant-bank-macao-account`；uSMART 新加坡保留地区，大象银行采用当前品牌 EleBank。内部 ID `futu-broker` 对应复星证券，不能译作富途。

虚拟 U 卡可直接用读者识别的卡名，如 `gate-card`、`uuwallet-card`、`bitget-wallet-card`。卡片文章的标题和内容讲资格、开卡、充值与使用，专题则提供阅读顺序。Bitget 官方曾说明新开卡申请转到钱包，Wallet 是区分产品的关键词。StarryBlu 综合教程同时讲账户和消费卡，保留 `starryblu-account-and-card-guide`。[Bitget 官方说明](https://www.bitget.com/support/articles/12560603889935)

**与 SEO、分类合并时需要决定的 9 篇**

| 文章 ID | 规划时的默认选择 | 放行前对齐 |
| --- | --- | --- |
| `biance-guide` | `binance-getting-started` | 保留注册、实名与安全、两种入金、首次现货和费率。搜索标题可主推注册。目前系列还依赖综合教程。任何未来的注册专文均需确定新旧页面查询归属与内容去向；现阶段不采用 `binance-signup`。 |
| `bitget-exchange` | 保留 `bitget-registration-and-funding` | 整套截图覆盖注册、两种 USDT 转入路径及首单。与漏填/换绑邀请码、Bitget Wallet Card 分工。 |
| `gate-exchange-guide` | `gate-exchange-guide` | 明确是交易所综合使用与账户资格、入金、成交。与 Gate Card 产品专题、开卡教程分开。 |
| `kraken-guide` | `kraken-pro-guide` | 保留 Kraken Pro 操作图、加密或银行入金，以及 iFAST 欧元与众安美元提现。单项路线以后有足够材料再独立发表。 |
| `AppleID` | 保留 `apple-account-registration-and-region-change` | 已有账号换区与新账号注册都要继续可读。换区篇完整发表后再决定拆分。 |
| `domestic-hk-us-guide` | 保留 `hong-kong-us-stock-investing-preparation` | 该篇承接从内地开始投资港、美股的准备顺序；与下行的美股渠道决策分别安排入口。 |
| `us-stock-platform-comparison` | `us-stock-access-from-mainland-china` | 按大陆用户的身份、居住地及资金条件比较基金、券商和数字证券路径，不把资格泛化到全球华人。 |
| `qqq-buying-walkthrough` | 候选 `buy-nasdaq-100-funds` | 由 SEO 确认主线为实际买基金，并说明链上价格敞口。若不同资产仍平行讲解，应选较宽的购买实操名称。六条渠道选择、支付宝操作、投资课程和电子书各有现成入口。 |
| `stablestock` | 暂时保留原 slug | 香港证监会的警示记录列出正文使用的平台域名；先复核文章的香港服务范围及持有权利，再确定意图。此项属于内容核对。[香港证监会](https://www.sfc.hk/TC/alert-list/3460) |

其余重点页已经能承接当前问题。OKX 现稿侧重跟着真实订单购买，保留 `how-to-buy-crypto-on-okx`。通用 BTC 购买用 `how-to-buy-bitcoin`，P2P 买 USDT 用 `how-to-buy-usdt-with-p2p`，认识三种资产用 `bitcoin-ethereum-and-usdt-explained`。Bybit 注册教程保留资格限定。公司财报、研究及许多比较页的现址已经指出独有议题，本轮保留。

### 命名参考和证据

- 投资导航把币安产品目录、注册和跨品牌买 BTC 分开。同站 iFAST 主教程用 `ifast-bank`，Gate 卡用 `gate-virtual-card`。可借鉴每页负责一个问题；本站的产品、系列、分类层级按自身模型实现。[币安专题](https://invest-nav.com/platforms/binance/) · [注册教程](https://invest-nav.com/tutorials/exchanges/text/binance-register-guide/) · [购买 BTC](https://invest-nav.com/tutorials/exchanges/text/how-to-buy-bitcoin/) · [iFAST](https://invest-nav.com/tutorials/hk-banks/text/ifast-bank/) · [Gate 卡](https://invest-nav.com/tutorials/crypto-cards/text/gate-virtual-card/)
- 中文独立站 Mr.Market 分别使用盈透开户和在盈透买美股两篇文章；Banker on Wheels 把券商评价与固定／阶梯费率选择分别命名。不同任务值得独立承接，正文仅多提一个步骤不足以拆篇。[Mr.Market 开户](https://rich01.com/ib-interactivebrokers-open/) · [Mr.Market 买美股](https://rich01.com/use-interactive-broker-buy-us-stock/) · [Banker on Wheels 评价](https://www.bankeronwheels.com/interactive-brokers-review/) · [费用比较](https://www.bankeronwheels.com/ibkr-fixed-vs-tiered/)
- justETF 将指数基金比较和新手学习分别组织。Wise 在中文开户教程采用 `open-ifast-account`，iFAST 官网使用 account opening。本站采用产品在前的 `ifast-account` 是本项目约定。[justETF 纳指 100](https://www.justetf.com/en/how-to/nasdaq-100-etfs.html) · [ETF 入门](https://www.justetf.com/en/academy/etf-for-beginners.html) · [Wise 开户教程](https://wise.com/zh-hk/blog/open-ifast-account) · [iFAST 官方](https://www.ifastgb.com/en/account-opening-home)
- 逐篇记录复用 12 月 7 日实际 Google 查询，以 JSON 的 googleEvidenceIds 回溯。12 月 8 日另查了 iFAST、币安、Gate Card、Bitget Wallet Card、UU Wallet 和 Nasdaq-100 等入口，并复核近期修改的文章。以上证据说明公开页面的用途与叫法，未测量这些 slug 对排名、点击或转化的效果。[逐篇搜索记录](../reviews/seo-google-search-intent-2026-12-07.json) · [加密页面搜索分工](../reviews/crypto-keyword-paths-2026-12-08.md) · [加密搜索结果复核](../reviews/crypto-serp-competition-2026-12-08.md) · [Google URL 结构说明](https://developers.google.com/search/docs/crawling-indexing/url-structure)

## 3. 路由与兼容实现契约

**每次请求先识别页面类型，再决定渲染、跳转或 404。**

| 输入 | 目标行为 |
| --- | --- |
| 已登记的新主分类/slug，带或不带阅读参数 | 当前规范路径渲染正文，返回 200；canonical 使用固定主域名、无 query 和 hash。 |
| 原平铺正式地址、已登记旧 slug、任意历史分类/UID、过去的规范路径 | 用完整 pathname 反查原 ID，一次 308 到此 ID 的最终规范路径。大小写敏感的旧 UID 原样保存。 |
| 确定性 `/s/<uid>`，以及已有的自定义文章短链 | 确定性短链按 genUid(articleId) 一跳 308 到最终页。Redis 自定义短链先读已有目标；只有能确认属于本站已发表文章时才归一到最终页，保留合法的原目标参数/锚点及来访阅读上下文。同名参数须有确定优先序并测试；其他短链保留现有业务行为。 |
| 分类、产品、系列和标签 | 优先分发到各自命名空间，独立生成目录元信息；已达到阅读门槛也可浏览。目录不累计阅读。旧分类入口按分类模块映射到有效目录，含筛选参数的旧链接仍可返回同一筛选。 |
| 未登记路径、正确 slug 配错主分类、未知短 UID、To Do | 未登记的文章组合返回真正 HTTP 404。禁止按 slug 猜文章或按 UID 正则猜页面类型；通用 Redis 短链服务异常沿用原错误处理。 |

**已知来源为 505 个不同路径**，包括 148 个当前平铺地址、42 个旧平铺 slug、167 个分类/UID 历史路径和 148 个确定性短链。每条已写入对应文章的 historicalPaths。storageKey 是存储身份，不要从 UID、当前地址或列表第一项反推。例如 `gate-exchange-guide` 的真实 storageKey 是旧平铺地址，大部分旧文则是分类/UID。数据库中另建的自定义短链数量不在静态 505 个内。

**查询与片段。** 重定向保留 query 的重复键和原值，客户端按已有配置校验 `series`、`fromSeries`、`fromStage`、`stage`、`fromRoute` 等阅读上下文；受控站内返回地址才可用作登录回跳。浏览器不会把 `#h-N` 发给服务器，常规 308 Location 不另加片段，让浏览器继承。客户端改写 href 时保留 hash；登录回跳额外从客户端保存原片段，不能指望服务端补回。正文拆分或 H2/H3 调整需核对原片段是否仍指同一操作；若编号变化，在原位置提供兼容锚点或客户端明确映射，避免字符串相同而读者落错章节。

## 4. 实施涉及的文件

| 文件或入口 | 直接工作 |
| --- | --- |
| `lib/article-routes.ts`、`lib/article-url-registry.json`、`lib/articles.ts`、`lib/article-uid.ts` | 注册表增加冻结路径字段；共用按 ID 取规范地址、按完整路径识别类型/原 ID 的方法。移除发布路径中的模糊查找，所有合法旧路径均有登记。genUid 算法及原 storageKey 保留。 |
| `scripts/sync-article-routes.mjs`、`scripts/article-draft.mjs`、`scripts/lib/article-validation.mjs`、创作规则 | 当前同步器重拼平铺地址；第一次新形态同步先导入本基线已知别名，以后把上一次完整 canonical 加入历史。检查完整路径、保留命名空间、跨文章别名和全局短 UID 冲突。同步不得从展示分类自动迁移冻结地址。分类数据未来带 import 时同步脚本的加载方式也需兼容。开发服务的 predev 会自动写注册表，调整同步器后再启动。 |
| `next.config.ts`、`middleware.ts`、`app/articles/[categoryId]/page.tsx`、`app/articles/[categoryId]/[uid]/page.tsx` | next.config 的旧别名现在硬拼平铺目标，需一次直达。单层页面识别旧文章和原分类；双层页面区分新正文与真正旧址，目前无条件 permanentRedirect 会导致自跳。两者 dynamicParams=false，构建参数须覆盖所需入口；采用预先重定向的别名也要实测可达。middleware 按分类契约保留 `categories/series/tags/api/feed/search/all`，分别识别实际存在的目录与有效分类，确保 `/articles/categories/<id>` 不被当未知文章。核对 apex、www 与末尾斜线规范化行为。 |
| `app/s/[id]/route.ts`、`lib/short-url.ts`、`lib/content-access.ts`、`app/api/content-access/check/route.ts` | 短链直接解析最终目标；访问查询用已发表文章 ID 判型。清理任意 `/articles/x/y` 算 ARTICLE 和兜底 ARTICLE 的用法，避免分类、标签、系列、外部链接或未知地址被误计阅读。 |
| `app/articles/article-page.tsx`、`app/sitemap.ts`、`app/platforms/[slug]/page.tsx`、分类、标签与系列详情入口 | canonical、og:url、Article.mainEntityOfPage、FAQ/Article 的相关地址、BreadcrumbList 与各 CollectionPage/ItemList 的文章项使用同一规范地址。面包屑采用真实展示层级，末项采用冻结正文地址。文章 sitemap 每 ID 一条，分类、产品与系列保留各自规范页。现有 `app/feed.xml/route.ts` 输出推文精选；其职责保留，任何真正的文章订阅输出复用路由生成器。 |
| `components/article-card.tsx`、`components/search-command.tsx`、`app/api/articles-fs/route.ts`、`app/articles/article-library.tsx`、`app/articles/articles-content.tsx`、`lib/article-series.ts` | 列表、全站搜索、系列翻页、产品返回、下一篇等直接给最终 href。保留只含元数据的接口与原系列/阶段上下文；清理用 8 位末段猜文章的逻辑。目录筛选 q/topic/sort 和返回位置交由分类模块联测。 |
| `lib/article-renderer.tsx`、`components/article-link-card.tsx`、`lib/article-library.ts`、`components/CapitalFlowMap.tsx`、`lib/registration-channels.ts`、`lib/article-vip-invitation.ts`、福利/卡片数据 | 正文普通链接、表内链接、引用卡、系列资源、路线图与注册卡的内部文章地址均在输出时归一，保留当前篇章节、合法 query、旧锚点和外站地址。扫描写死历史地址的入口；改 URL 无需批量改写文章叙述或操作截图。 |
| `components/article-share-button.tsx`、`components/article-export-button.tsx`、`lib/article-export/render.ts` | 新分享和导出图片二维码均编码最终公开地址。旧分享与旧图片二维码由兼容入口接住。 |
| `lib/account-reading-server.ts`、`app/api/account/reading-progress/route.ts`、`lib/article-reading-meter.ts`、`lib/article-series-progress.ts`、`lib/content-catalog.ts` | 阅读记录、收藏、系列进度沿用原稳定身份。数据库里保存的旧 href 展示前归一到新地址，访客最近 30 天同篇计数仍可识别。 |

文件所有权和共享组件写入顺序依 [总控联合实施预审](./integration-review.md)。实施按后续确认的 [本地实施契约](./implementation-contract.md) 进行。

## 5. 合并后验收

1. **静态一致性。** 148 个基线 ID 逐一对应一个主分类及最终路径；原 storageKey 相同；主路径不与保留命名空间/其他 ID 历史路径冲突；不产生孤立短链。两次同步结果相同。把文章换个子类或放入新系列，地址与历史记录应零变化。
2. **实际 HTTP。** 在本地生产构建请求每个最终页面（200），逐一请求 505 个来源，在同一规范域名上均一次 308 跳到预期页面（200），检查 Location、跳数与内容身份。覆盖错误分类配对、未知 slug、未知 UID、末尾斜线和旧分类大小写；抽查旧主域名与 CDN 的真实部署行为。自定义短链另按实际数据抽验。
3. **访问与状态。** 跨过第 5/15 篇边界的未登录浏览器分别打开文章、分类、标签、产品和系列；同篇的旧址、新址、短链不重复计数。已登录账户点旧收藏能恢复进度。父系列→子系列→文章→登录并返回→原阶段全程保留参数及定位。
4. **对照真实章节与公开出口。** 用浏览器打开币安旧址的 `#h-1` 注册、`#h-3` 入金、`#h-7` 首笔现货，以及 BTC 总教程的 `#h-10` 成本比较、`#h-11` 保管。再抽一篇同时带多值 query 和片段的旧链接。检查页面响应中的 canonical、OG、JSON-LD、列表、产品/系列、搜索、标签、正文卡片与表内链接都直接到终址；扫码核对一张新导出和一张历史导出。
5. **编辑与 To Do。** 验证已发表总数、封面/图片路径、导读和邀请卡不受路径变化影响。规划项无正文或规范地址、不进公开文章搜索、sitemap、Article JSON-LD、订阅、可读进度。运行 `npm run article:routes -- --check`、`npm run article:validate`、`npm run article:audit`、类型检查及路由/短链/访问/导出/系列/产品测试；全站构建由总控串行执行。
6. **线上观察。** 上线前导出旧页 90 天查询/点击/展示与外部链接，按 articleId 合并迁移前后的地址记录。部署后观察索引、Google 选定 canonical、404、旧地址抓取和重点查询，长期保留别名；异常时按 ID 定位单个映射或回滚同一发布版本，避免来回跳转。[Google 网站迁移说明](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)

下节记录已完成的本地检查，生产端口和线上验收单独执行。

## 6. 本地实施及跨模块交接（12 月 8 日）

总控已确定本轮使用 148 个主领域地址，34 篇改末段，114 篇保留末段，其中含 9 篇正文范围待决稿。注册表以原 storageKey 识别收藏与阅读进度。

### 已完成的 URL 验收

- 对照 baseline 与逐篇提案检查了全部 148 个 ID、冻结主领域、末段及 storageKey。按 ID 恢复本轮更换的 34 个 slug 后，当时 148 份 Markdown 与迁移前哈希全部一致。总控随后另行授权 SEO 在 4 篇正文补上下文卡片，属于独立改动。
- 验证了 148 个最终地址，以及 505 个不同旧入口。每个旧入口在 Next.js 中间件测试中均一次返回 308，Location 指向同篇最终地址，含多值 query。带旧主域名和末尾斜线的文章入口也直接到终址。浏览器继承未写入 Location 的片段，正文渲染核对了币安的注册、入金和首笔现货章节，以及 BTC 教程的成本与保管章节。
- Next.js 双层页面实际分发函数逐篇受测；正常入口及访客预览都使用原文章身份。分类、系列、标签、产品与未知地址不会计入访客阅读次数。自定义短链用受控的 Redis 替身验证已保存目标、传入参数及片段。
- sitemap、canonical、OG、结构化数据均按 articleId 取同一最终地址。分享和导出二维码的生成入口使用同一地址生成器。规划项没有注册表条目；同步脚本重复运行不产生额外变更。
- 路由、兼容、访客权限、发布校验、导出及引用卡等 13 个测试文件共 128 项通过。另已通过 `npm run article:routes -- --check`、`npm run article:validate`、`npm run article:audit`、`tsc --noEmit --incremental false` 及 `git diff --check`。现有开发服务继续使用默认构建目录；总控可通过 `NEXT_BUILD_DIR` 指定独立生产验收目录。

### 联合验收与交接

总控已完成 `lib/article-vip-invitation.ts`、`lib/registration-channels.ts`、`lib/perks-data.ts`、`app/perk/data.ts` 的四处集成。分类模块负责系列资源识别、阅读页回跳的多值参数与客户端片段。首轮跨模块检查的 5 项失败分布在以下 4 处，表中记录当时的现象。最终复验结果见表后。

| 位置 | 观察结果及验收条件 |
| --- | --- |
| `app/articles/categories/[...segments]/page.tsx` | `/articles/categories/banking?legacySubcategory=digital-bank` 应还原银行筛选，同一筛选放在 crypto 目录应忽略。目前跨域仍接受。对应 article-gallery 的 1 项。 |
| `app/vip/landing-content.ts` | 四个券商教程配置仍输出旧平铺路径。brokerageChannels 应按稳定 articleId 输出最终地址，保留次序和操作文案。对应 bbae-article 的 1 项。 |
| `app/card/data.ts` | 福利总览的 Gate Card 仍链接到旧的 gate-card-application-and-payments，期望 `/articles/crypto/gate-card`。对应 perk-overview 的 2 项。 |
| `tests/platforms.test.mjs` | 该模块自带的 TypeScript 加载器把 JSON 依赖拼成 article-url-registry.json.ts，导致测试初始化失败。建议复用已支持 JSON 的 tests/helpers/load-ts-module.mjs 后重跑。 |

**URL 模块冻结。** 总控已修复 VIP 券商与 Gate Card 教程入口，并切换产品测试的 JSON 加载器。重跑上述四个测试文件，共 44 项，43 项通过。唯一仍失败的用例是分类页对跨领域 legacySubcategory 的校验，已交分类模块。148 条规范地址与 505 个历史入口的映射均已冻结。

全站构建、独立生产端口上的实际 HTTP 抽验、真实扫码与部署后的索引观察由总控按第 5 节继续。本模块没有重启 3002 服务、提交或部署。

### 生产验收后的主机名修复

首次隔离生产验收中，148 个正式页与 41 个目录返回 200；505 个旧入口的本机主机名被 Next.js 改成了 localhost。已统一修复文章跳转、文章短链及登录回跳的来源地址，并关闭会二次改写 Location 的中间件 URL 规范化。实际 Next.js 中间件适配器在内部 URL 为 localhost、请求 Host 为 127.0.0.1:3102 时逐条验证了 505 个来源，均保留原主机和端口。生产入口固定使用 HTTPS www。两处旧请求夹具已补真实 Headers。涉及 6 个测试文件的 43 项检查与类型检查全部通过，代码再次冻结，等待总控用新产物复验 HTTP。
