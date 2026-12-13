# 财富中心的内容怎么加

导航默认进入 [财富方式](/wealth)，[财富思维](/wealth/mindset) 收录长期文章和作者随笔。两个栏目和每个活动或项目的独立详情页都提供标题、摘要、规范网址和站点地图条目。带 `q`、`sort`、`topic` 或 `term` 的筛选页可以分享，标记为不索引。

## 产品卡片

- 财富方式每期一张卡，整张卡进入该期详情。优先提供专属产品主图 `artwork`，建议横向 2:1，避开左上角分类标签。没有专属图时用产品的 `image` 品牌图标，配网站已有的玻璃场景。渠道活动的图标来自渠道配置，专属主图可在该期 `wealth.artwork` 中指定。项目图标取自 [Superteam Earn](https://superteam.fun/earn/) 和 [以太坊品牌素材](https://ethereum.org/assets/)，存于 `public/images/wealth/`。
- `topic` 对应分类，`term` 选择短线（`short`）、长线（`long`）或项目制（`project`）。`mode` 写实际参与方式，如入金留存、累计交易、提交作品。手机可用 `cardTitle` 简写活动名，详情仍展示全名。
- `condition` 写一句关键条件。`reward` 和 `rewardNote` 合起来说明个人可获得的金额、单位和奖励形式。券面值、抽奖金额及排名上限不能当作净利润。后续加入空投、积分或 AI 项目时，先核验参与规则和奖励依据，未公布兑换比例的积分不折算成现金。

## 增加内容

- **交易所和券商的限时渠道活动**沿用 `lib/registration-channels.ts` 与 `lib/registration-benefits.ts`。在对应平台维护已核实的 `startsOn`、`endsOn`、`benefits.summaryText` 和 `benefits.detailsHref`，卡片自动读取。`wealth` 中维护参与类型、方式、门槛、个人奖励、档位及计算说明。没有明确截止日的常规返佣继续放在福利中心。
- **独立交易赛、抽奖**写入 `lib/wealth-methods.ts` 的 `wealthMethods`。同一篇文章中的两个活动分别录入，使用 `getArticleRoute({ id })` 加对应的章节锚点，保留官方条款来源。填写北京时间，精确到秒的活动用 `YYYY-MM-DDTHH:mm:ss`。只有日期时包含截止日全天。已结束的条目归档后仍可搜索。
- **Web3 项目**按读者要做的事选择 `participate` 或 `build`。悬赏、翻译、贡献任务放在前者，建设自己的项目、申请资助放在后者。链接到已有教程，或在 `source` 标注外部主办方并给出官方网址。写清谁能参加、需要交付什么、怎样确认奖励。`publishedOn` 填本站指南首次发布日期，不代替项目截止时间。
- **财富思维**在 `lib/wealth-catalog.ts` 的 `mindsetIds` 增加已发布文章 ID，标题、导读摘要、封面和网址会跟随原文章。作者随笔用 `lib/data.ts` 已有的推文 ID 和一句导读。底部的相关阅读由 `guideIds` 分主题维护。

## 详情与提醒

- 同一平台每期使用独立且稳定的 `id`，公开链接为 `/wealth/<id>`。在 `lib/wealth-details.ts` 按 ID 补齐步骤、费用和规则入口。活动结束后保留原页面、规则与教程，停止展示报名链接。
- 头像下拉入口与个人首页共用 [站内信](/account?panel=inbox) 和 [关注管理](/account?panel=following)。提醒由账户关注和真实收藏计算。文章与项目指南显示最近 30 天更新，限时活动仅显示进行中的项目。读过的消息按账号和版本记录。关闭提醒会隐藏未读徽标，仍可查看消息。
- 启用前应用 Prisma 迁移 `20261213235500_account_inbox`。读回执和提醒偏好按登录用户保存。公开页面与站点地图不得包含个人消息。

## 检索与验收

两页的标题、摘要、主题词和站点地图配置集中在 `lib/wealth-seo.ts`。构建前的 `npm run article:discovery-check` 会核对两页的规范网址、抓取规则、结构化数据和筛选页索引设置。活动过期后仍能在页面回查，当前列表的结构化数据会排除已结束的条目。

`lib/wealth.ts` 维护主题与同义词，单项的 `keywords` 放简称、任务名等实际检索词。站内搜索和财富中心复用相同的活动数据。搜品牌时保留产品专题优先，搜「复星返现」等具体任务可直接进入已筛选的列表。

更新后运行 `node --test tests/wealth-center.test.mjs tests/wealth-seo.test.mjs tests/site-search.test.mjs tests/account-inbox.test.mjs`。用手机和桌面检查活动详情是否跳到正确小节，筛选页刷新后是否保留选项，截止后是否归入历史。新增文章本身沿用站点的文章审阅与发布流程。
