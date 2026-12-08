# 产品平台目录与专题页

2026-12-08 本地实现。入口 `/platforms`；产品使用 `/platforms/<brand>`，例如 `/platforms/binance`、`/platforms/ibkr`。本次不改变文章 ID、slug、阅读权限或系列路径，不涉及发布和 Search Console 提交。

## 范围与页面职责

- 美资券商 3 个：IBKR、BBAE、嘉信。
- 港资券商 3 个：致富、复星、腾达。
- 加密交易所 5 个：Binance、OKX、Bitget、Kraken、Gate。
- 银行 10 个：汇丰香港、中银香港、众安、大象（原天星）、香港蚂蚁、澳门蚂蚁、汇立、平安数字银行、建行亚洲、SGB。
- 虚拟 U 卡 7 个：SafePal / Fiat24、Bitget Wallet Card、Gate Card、Bybit Card、MPCard、UU Wallet、BenPay。
- 中转卡 / 账户 3 个：Wise、iFAST、StarryBlu。这是使用场景分组，不是金融牌照分类，页面说明账户与卡片的差别。

产品页承接“品牌是什么、教程在哪里、从哪一步开始”的浏览需求；具体开户、入金、补绑等查询仍由原文章承接。专题只组织真实文章的元信息，不复制全文、不伪造尚未发表的教程。现有币安及 StarryBlu 系列保留独立学习进度与入口。

## 数据与后续维护

统一配置在 `lib/platforms.ts`：

1. 新增产品时填写稳定的小写英文 `slug`、明确的产品全名、中英文 `aliases`、所属类别和已有品牌图标。
2. `mainArticleId` 指向已经正式入库的主教程；`sections[].articleIds` 用原始文章 ID 关联，标题、摘要、封面、日期及 URL 由现有文章库实时读取。不要在这里抄一份文章正文或硬编码文章地址。
3. 同产品专题、操作实操及明确比较可归入产品阅读组；通用基础课或其他产品的配套教程标记 `shared: true`。通用文章不会因此出现几十个产品返回链接。
4. `related` 只填写已存在的产品 slug。确有对应产品系列时填写 `seriesId`；未发布的章节继续由原系列机制管理，不在专题页造可点击占位链接。
5. 不把同品牌交易所、Web3 钱包和支付卡合并。尤其是 Bitget 与 Bitget Wallet Card、Gate 与 Gate Card。保留历史文章 ID，例如 `futu-broker` 实际对应复星教程，不因 ID 文字误归为富途。
6. 本页不另存邀请码、福利金额或期限。产品渠道图标复用 `registration-channels.ts`，注册福利仍由现有正文共享卡片及福利中心承接。
7. 新增或实质改写文章继续执行 `docs/article-authoring.md`、`docs/article-seo.md`，正式入库后再补入对应专题的合适阅读组。

产品平台不作为顶部一级导航；入口保留在页脚、全站搜索及对应文章标签区。顶部导航相关文案统一为“路线中心、文章中心、福利中心”，桌面和手机菜单一致。搜索支持产品中英文名和类别，`?q=` 使用 GET 表单，刷新及返回保留查询；无结果时提供清除入口。

## SEO 与检索依据

页面由服务端输出真实标题、介绍及可抓取的文章链接；每个产品有独立 title、description、canonical、CollectionPage / ItemList 和 BreadcrumbList，31 个专题及总目录进入 sitemap。搜索结果页不索引，canonical 指回总目录。原文章与系列保持自身 canonical，不能为了集中权重把不同内容全部指向产品页。

产品归类和正文范围依据已发表教程及 `docs/article-search-intent.md` 的既有 Google 检索记录。本轮对标前实际查看的 Google 查询包括“币安 Binance”和“币安 新手 教程”：前者出现官方入口、App 与帮助类结果，后者集中在注册、入金和买币流程。因此产品页保留品牌总入口，按用户阶段导向原教程；未把品牌页改成重复的长篇注册文章。这里不声称新做了 31 个品牌的完整关键词调研，也不推断搜索量、排名或收录结果。

参考结构：<https://invest-nav.com/platforms/binance/>。只参考品牌专题与阅读路径，不复制其权益、文案或活动。
技术依据：<https://developers.google.com/search/docs/fundamentals/seo-starter-guide>。清楚的内容组织和内部链接有助发现与理解，不保证收录或排名。

## 视觉与验证

界面采用白底、深蓝文字和克制的金色操作链接。总目录桌面左侧使用随滚动保持可见的小型分类目录，右侧保留搜索、紧凑分类标题和产品行；专题使用品牌介绍、分步入口、浅金说明、共享 compact ArticleCard 与关联产品。沿用主站导航、原始品牌图标和文章封面；概念图中的占位图标与示例文案不作为事实来源。

桌面文章两列，手机单列；总目录在窄屏上将分类导航收为内容上方的紧凑目录。主题支持深色，锚点为固定导航留出间距。新产品的引用完整性通过 `node --test tests/platforms.test.mjs` 检查，包含真实文章、稳定 URL、品牌图标、产品区分、搜索和返回关联。

本次验证：TypeScript 检查通过；产品配置、文章卡片、学习目录及系列库共 42 项测试通过。对本机开发服务检查了 31 个专题的 HTTP 200、唯一 H1、结构化数据、文章卡片与 sitemap，未知产品返回 404，搜索结果页带 noindex。浏览器验证桌面、390px 专题、320px 目录、深色模式、搜索无结果、分步锚点、全站搜索，以及“专题 → 正文 → 专题”的实际导航。未执行线上发布或线上收录验证。
