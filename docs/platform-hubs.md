# 产品平台目录与专题页

后续优化和线上验收沿用[产品 SEO 工作流程](seo-workflow.md)。

2026-12-08 本地实现。入口 `/platforms`；产品使用 `/platforms/<brand>`，例如 `/platforms/binance`、`/platforms/ibkr`。本次不改变文章 ID、slug、阅读权限或系列路径，不涉及发布和 Search Console 提交。

## 范围与页面职责

- 美资券商有 IBKR、BBAE、嘉信、第一证券。
- 港资券商 3 个：致富、复星、腾达。
- 新加坡券商收录盈立新加坡，境内券商收录银河证券。
- 链上投资收录 BIT 美股账户、BiyaPay 和 StockCoin。
- 加密交易所收录 Binance、OKX、Bitget、Bybit、Kraken、Gate。
- 银行 10 个：汇丰香港、中银香港、众安、大象（原天星）、香港蚂蚁、澳门蚂蚁、汇立、平安数字银行、建行亚洲、SGB。
- 虚拟 U 卡 7 个：SafePal / Fiat24、Bitget Wallet Card、Gate Card、Bybit Card、MPCard、UU Wallet、BenPay。
- 中转卡 / 账户 3 个：Wise、iFAST、StarryBlu。这是使用场景分组，不是金融牌照分类，页面说明账户与卡片的差别。

产品页承接“品牌是什么、教程在哪里、从哪一步开始”的浏览需求；具体开户、入金、补绑等查询仍由原文章承接。专题只组织真实文章的元信息，不复制全文、不伪造尚未发表的教程。现有币安及 StarryBlu 系列保留独立学习进度与入口。

## 路线中心的产品入口

2026-12-14 的资金环形总览有 41 个节点，其中 27 个有对应的正式开户、注册或开卡教程。图标通过 `getRoadmapPlatform` 进入产品专题，专题的主按钮再打开主教程。路线选择与左栏系列沿用原有学习链接。工具栏的「全部产品专题」也能找到没有放在环形图上的产品。

| 地图产品 | 专题地址 | 主教程 ID |
| --- | --- | --- |
| BIT 美股账户 | `/platforms/bit` | `bit-account-guide` |
| Bitget 交易所 | `/platforms/bitget` | `bitget-exchange` |
| Bybit 交易所 | `/platforms/bybit` | `bybit-guide` |
| Bitget Wallet | `/platforms/bitget-wallet-card` | `bitget-vcard` |

产品目录和全站搜索共用 `lib/platform-identities.ts`。英文产品名按完整单词识别，长名称优先。地图节点与专题同名时直接使用节点 ID。别名在 `lib/platforms.ts` 的 `mapAliases` 集中维护。盈立沿用原节点 ID，对应新加坡版图标与教程。大陆建行与建行亚洲、汇丰美国与汇丰香港要按开户地区分别判断。

支付、消费和流程图示保留原用途。只在别的教程中提到、没有对应开户教程的品牌继续保留图示，不能借用另一个品牌的教程建立专题。新增专题时需核对已发布主教程、独立链接、站内搜索、结构化数据与站点地图。

## 数据与后续维护

统一配置在 `lib/platforms.ts`：

1. 新增产品时填写稳定的小写英文 `slug`、明确的产品全名、中英文 `aliases`、所属类别和已有品牌图标。
2. `mainArticleId` 指向已经正式入库的主教程；`sections[].articleIds` 用原始文章 ID 关联，标题、摘要、封面、日期及 URL 由现有文章库实时读取。不要在这里抄一份文章正文或硬编码文章地址。
3. 同产品专题、操作实操及明确比较可归入产品阅读组；通用基础课或其他产品的配套教程标记 `shared: true`。通用文章不会因此出现几十个产品返回链接。
4. `related` 只填写已存在的产品 slug。确有对应产品系列时填写 `seriesId`；未发布的章节继续由原系列机制管理，不在专题页造可点击占位链接。
5. 不把同品牌交易所、Web3 钱包和支付卡合并。尤其是 Bitget 与 Bitget Wallet Card、Gate 与 Gate Card。保留历史文章 ID，例如 `futu-broker` 实际对应复星教程，不因 ID 文字误归为富途。
6. 产品页通过 `lib/platform-invitation.ts` 读取已核对的渠道。先校验 `registration-channels.ts` 的主教程。没有统一渠道的产品仅采用主教程中审核过的注册卡，按卡片标题和目标地址区分产品。纯邀请码不拼接申请链接，纯邀请链接不推断邀请码。StarryBlu 的 iOS 下载入口不会自动传递推荐码。
7. 新增或实质改写文章继续执行 `docs/article-authoring.md`、`docs/article-seo.md`，正式入库后再补入对应专题的合适阅读组。

产品目录可从路线中心、页脚、全站搜索及对应文章标签区进入。搜索支持产品中英文名和类别，`?q=` 使用 GET 表单，刷新及返回保留查询；无结果时提供清除入口。

## 产品标签与品牌介绍

产品身份由 `lib/platform-tags.ts` 维护。蓝色为品牌，绿色为产品类型，黄色为领域，红色用来区分地区、市场或卡片类型。产品名可以有多种中文或英文写法，每个产品只选一个品牌标签。同品牌的交易所、支付卡和钱包分别指向真实产品页或福利中心内的具体条目。开户、手续费和身份验证只出现在教程导航或文章标签里。

`lib/platform-profiles.ts` 存放各品牌的简短介绍、适用人群和一个有明确答案的问题。介绍随服务端页面输出，也用于页面摘要。产品目录中的简短导读仍然说明可以学习哪些教程。新增品牌时同时更新这两处文案和标签。

## 类别对比与内部链接

`lib/platform-collections.ts` 收录七个可独立阅读的对比页。每页有独立说明、逐项比较、选用指南和真实教程。目录分组与对比页的产品范围可以不同。例如香港银行页只列香港账户，跨境支付页也可列入 BiyaPay。对比页和品牌页共用 `/platforms/[slug]`，短名必须唯一。

| 入口 | 页面 |
| --- | --- |
| 加密货币交易所 | `/platforms/crypto-exchanges` |
| 美资券商 | `/platforms/us-brokers` |
| 港资券商 | `/platforms/hk-brokers` |
| 香港银行 | `/platforms/hong-kong-banks` |
| 虚拟 U 卡 | `/platforms/crypto-cards` |
| 跨境支付 | `/platforms/cross-border-payments` |
| 链上投资 | `/platforms/onchain-investing` |

新教程正式发布后，将文章 ID 加入对应产品的阅读组。产品页和文章中的「相关产品专题」会共用这条关联，跨产品比较的文章可同时加入多个专题。通用内容保留 `shared: true`。新增对比页时在 `lib/platform-navigation.ts` 选择目录入口，并核对比较范围和上下级导航。未建立对比页的普通标签仅供筛选。

运行 `node --test tests/platforms.test.mjs tests/platform-invitation.test.mjs tests/site-search.test.mjs` 核对配置与路由。

## SEO 与检索依据

页面由服务端输出真实标题、介绍及可抓取的文章链接；每个产品有独立 title、description、canonical、CollectionPage / ItemList 和 BreadcrumbList，全部产品专题及总目录进入 sitemap。搜索结果页不索引，canonical 指回总目录。原文章与系列保持自身 canonical，不能为了集中权重把不同内容全部指向产品页。

产品归类和正文范围依据已发表教程及 `docs/article-search-intent.md` 的既有 Google 检索记录。本轮对标前实际查看的 Google 查询包括“币安 Binance”和“币安 新手 教程”：前者出现官方入口、App 与帮助类结果，后者集中在注册、入金和买币流程。因此产品页保留品牌总入口，按用户阶段导向原教程；未把品牌页改成重复的长篇注册文章。这里不声称新做了 31 个品牌的完整关键词调研，也不推断搜索量、排名或收录结果。

参考结构：<https://invest-nav.com/platforms/binance/>。只参考品牌专题与阅读路径，不复制其权益、文案或活动。
技术依据：<https://developers.google.com/search/docs/fundamentals/seo-starter-guide>。清楚的内容组织和内部链接有助发现与理解，不保证收录或排名。

## 视觉与验证

界面采用白底、深蓝文字和克制的金色操作链接。总目录桌面左侧使用随滚动保持可见的小型分类目录，右侧保留搜索、紧凑分类标题和产品行；专题使用品牌介绍、分步入口、浅金说明、共享 compact ArticleCard 与关联产品。沿用主站导航、原始品牌图标和文章封面；概念图中的占位图标与示例文案不作为事实来源。

桌面文章两列，手机单列；总目录在窄屏上将分类导航收为内容上方的紧凑目录。主题支持深色，锚点为固定导航留出间距。新产品的引用完整性通过 `node --test tests/platforms.test.mjs` 检查，包含真实文章、稳定 URL、品牌图标、产品区分、搜索和返回关联。

2026-12-08 首批验证记录。TypeScript 检查通过；产品配置、文章卡片、学习目录及系列库共 42 项测试通过。对本机开发服务检查了 31 个专题的 HTTP 200、唯一 H1、结构化数据、文章卡片与 sitemap，未知产品返回 404，搜索结果页带 noindex。浏览器验证桌面、390px 专题、320px 目录、深色模式、搜索无结果、分步锚点、全站搜索，以及“专题 → 正文 → 专题”的实际导航。未执行线上发布或线上收录验证。
