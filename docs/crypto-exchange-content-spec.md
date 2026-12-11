# 加密交易所内容规格（六家 × 五类页）

顶层模型见 `crypto-content-architecture.md`。本文件只管**交易所集群**，是「代码编写」对话的执行清单。

锁定六家：币安、OKX、Bitget、Bybit、Gate、Kraken。

---

## 一、每个平台五类页面

| # | 后缀 | 承接什么 | 不承接什么 |
| --- | --- | --- | --- |
| 1 | `{p}-review` | 这所是谁、受谁监管、服务哪些地区、大陆能不能用、和另外几家的差异 | 具体操作步骤 |
| 2 | `{p}-register` | **注册全流程**：下载、邀请码填在哪、实名认证、**首次入金**（C2C／链上／银行） | 手续费费率、邀请码政策细节 |
| 3 | `{p}-referral-code` | **邀请码本身**：这家长什么样、我这边的返佣档位、当期福利政策、怎么领 | 平台费率结构、忘填后怎么改 |
| 4 | `{p}-referral-code-changes` | **没填怎么补**：忘填、补绑、换绑的条件与窗口期 | 正常注册时怎么填 |
| 5 | `{p}-fee` | **费率结构**：挂单/吃单费率、VIP 等级怎么升、返佣按手续费怎么算 | 我这边的福利政策 |

合计 6 × 5 = **30 页**。现在有 8 页，缺 22 页。

### 三与五的边界（重要，避免互相抢词）

`-referral-code` 回答「我填这个码能得到什么」——对外，讲权益。
`-fee` 回答「这个平台怎么收费、返佣从哪来」——对内，讲机制。

两篇必须互相内链，但不能互相抄段落。`-fee` 里解释返佣公式时，权益数字一律指回 `-referral-code`，不重复列。

### 已并入、不再单列

`{p}-deposit` 并入 `-register`（注册文本来就带首笔入金）。`{p}-withdraw` 本期不做，内容留在 `-register` 里。

---

## 二、现状矩阵

口径：字数为正文汉字数，图为正文配图数。「可拆」= 主篇里已有独立小节且体量够。

### 币安 `binance-register`（6592 字 / 4 图）

| 目标页 | 状态 | 依据 |
| --- | --- | --- |
| `binance-review` | 无 | 可从「一、先认识币安」600 字扩写 |
| `binance-register` | **有** | 已含安全 604、入金 1311、现货 1006 字 |
| `binance-referral-code` | **无** | 全新 |
| `binance-referral-code-changes` | **有** | 已有独立篇 |
| `binance-fee` | 可拆 | 「六、币安手续费怎么算」1115 字 |

### OKX `okx-register`（3922 字 / 3 图）

| 目标页 | 状态 | 依据 |
| --- | --- | --- |
| `okx-review` | 无 | 可从「一、注册前确认服务地区」272 字扩写 |
| `okx-register` | **有** | 已含 C2C 入金 648 字 |
| `okx-referral-code` | **无** | 全新 |
| `okx-referral-code-changes` | **无** | 全新 |
| `okx-fee` | 素材不足 | 五里仅 324 字对账内容，不够 |

### Bitget `bitget-register`（5219 字 / 52 图）

| 目标页 | 状态 | 依据 |
| --- | --- | --- |
| `bitget-review` | 无 | 可从「一、先看本人能否使用」226 字扩写 |
| `bitget-register` | **有** | 已含入金 989 字 / 18 图 |
| `bitget-referral-code` | **无** | 全新 |
| `bitget-referral-code-changes` | **有** | 已有独立篇 |
| `bitget-fee` | 素材不足 | 主篇无独立费率小节 |

### Bybit `bybit-register`（3705 字 / 3 图）

| 目标页 | 状态 | 依据 |
| --- | --- | --- |
| `bybit-review` | 无 | 可从「一、先确认服务资格」294 字扩写 |
| `bybit-register` | **有** | 已含链上入金 423 字 |
| `bybit-referral-code` | **无** | 「六、邀请返佣与赚币」516 字可作素材，但写的是返佣任务不是邀请码介绍 |
| `bybit-referral-code-changes` | **无** | 全新 |
| `bybit-fee` | 素材不足 | 主篇无独立费率小节 |

### Gate `gate-register`（3276 字 / 3 图）

| 目标页 | 状态 | 依据 |
| --- | --- | --- |
| `gate-review` | 无 | 可从「一、先分清交易所钱包与卡片」251 字扩写 |
| `gate-register` | **有** | 已含入金 588 字 |
| `gate-referral-code` | **无** | 「六、邀请码返佣与老账户」360 字可作素材 |
| `gate-referral-code-changes` | **无** | 该节 FAQ 有「注册后忘填可以补吗」，可作起点 |
| `gate-fee` | 素材不足 | 无 |

### Kraken `kraken-register`（7615 字 / 28 图）

| 目标页 | 状态 | 依据 |
| --- | --- | --- |
| `kraken-review` | 无 | 可从「一、Kraken Pro 从哪里开始」313 字扩写 |
| `kraken-register` | **有** | 已含入金 1226 字 / 5 图、提现 1431 字 / 5 图 |
| `kraken-referral-code` | **无** | 文内 20%／40%／50% 返佣档位说明可直接用 |
| `kraken-referral-code-changes` | **无** | 全新 |
| `kraken-fee` | 可拆 | 挂单 0.02%／吃单 0.05%／返佣算式已有 |

### 汇总

| 类型 | 已有 | 缺 |
| --- | --- | --- |
| `-register` | 6 | 0 |
| `-referral-code-changes` | 2（币安、Bitget） | 4 |
| `-review` | 0 | 6 |
| `-referral-code` | 0 | 6 |
| `-fee` | 0（两家有素材可拆） | 6（其中 4 家素材不足） |

---

## 三、批次

### 第一批：`{p}-referral-code` 六篇

六家全空，不需要新截图，一次定型模板六次复用。每篇 1200–1800 字。

**防门页硬要求：每篇至少三处「只有该平台才有」的可核事实**，从下列四类取三样：

1. 返佣档位与比例（默认档、升级档各是多少）
2. 邀请码填写位置与时机（注册页第几步、能否跳过）
3. 补绑窗口期与条件（注册后多少天、是否要求未充值未交易）
4. 指向该平台帮助中心具体页面的官方链接

**凑不够三样的平台，先不做这一篇。** 六篇同质空壳比不做更伤站点。

### 第二批：`{p}-fee` 两篇（币安、Kraken）

这两家素材已在主篇内（币安 1115 字、Kraken 有完整费率与返佣算式）。其余四家等有真实费率截图再开。

拆出后主篇对应小节压成 3–5 句导流段 + 卡片，不重写其余部分。

### 第三批：`{p}-review` 六篇

每篇要回答：这所是谁、受谁监管、服务哪些地区、大陆能不能用、和另外五家的差异。合规口径照站内既有写法，不写绕过。

### 第四批：`{p}-referral-code-changes` 四篇

OKX、Bybit、Gate、Kraken。以各自的补绑窗口与条件为核心，四篇必须事实不同。

---

## 四、素材不足怎么处理

项目校验会拦截占位文案（`body.placeholder`：TODO／待补充／正文待补充），所以「先空着」在这个仓库里的正确做法是：

**不建文件。** 新建一个只有骨架的 `.md` 会让 `npm run article:validate` 和 `npm run build` 直接失败。素材不足的页先不落地，等事实到位再建。缺哪几篇见第二节矩阵的「素材不足」标记。

---

## 五、开工前必须满足

1. **封面：已就绪（占位版）。** 18 张 640×360 WebP 已生成并登记在 `lib/article-covers.ts`，每张 6–8 KB。版式：深蓝渐变 + 金色标题 + 右下角「教程 · 占位封面」。后续替换为正式图时，**只换同名文件即可，不用改代码**。

   新建文章时 `id` 必须用下表的值，否则取不到封面、`npm run build` 会因 `cover.required` 失败。

   | # | id / slug | 类型 | 封面 |
   | --- | --- | --- | --- |
   | 1 | `binance-referral-code` | referral-code | 已就绪 |
   | 2 | `okx-referral-code` | referral-code | 已就绪 |
   | 3 | `bitget-referral-code` | referral-code | 已就绪 |
   | 4 | `bybit-referral-code` | referral-code | 已就绪 |
   | 5 | `gate-referral-code` | referral-code | 已就绪 |
   | 6 | `kraken-referral-code` | referral-code | 已就绪 |
   | 7 | `binance-fee` | fee | 已就绪 |
   | 8 | `kraken-fee` | fee | 已就绪 |
   | 9 | `binance-review` | review | 已就绪 |
   | 10 | `okx-review` | review | 已就绪 |
   | 11 | `bitget-review` | review | 已就绪 |
   | 12 | `bybit-review` | review | 已就绪 |
   | 13 | `gate-review` | review | 已就绪 |
   | 14 | `kraken-review` | review | 已就绪 |
   | 15 | `okx-referral-code-changes` | referral-code-changes | 已就绪 |
   | 16 | `bybit-referral-code-changes` | referral-code-changes | 已就绪 |
   | 17 | `gate-referral-code-changes` | referral-code-changes | 已就绪 |
   | 18 | `kraken-referral-code-changes` | referral-code-changes | 已就绪 |

   未列入的（`bitget-fee`、`bybit-fee`、`gate-fee`、`okx-fee`）素材不足，本期不建，也没有封面。等有真实费率截图再一起补 id、封面与正文。
2. **监管引文：已定 —— 不单独核。** `银发〔2026〕42 号` 现出现在 5 篇里，作为全站合规口径沿用。新页处理规则：**直接用站内已有的那句表述和同一个链接，不自己另编文件号或日期**。若后续需要改口径，是 5 篇一起改，不是逐篇改。
3. **作者署名：已定 —— `WiseInvest`。** 以组织署名（Organization），不做个人作者页。文章 JSON-LD 的 `author.name` 写死为 `WiseInvest`，不再依赖 `siteConfig.name`。

   ⚠️ 品牌写法在站内目前不统一：`WiseInvest`（无空格）出现在 50 个文件，`Wise Invest`（有空格）出现在 79 个文件，`lib/config.ts` 的 `siteConfig.name` 用的是带空格版。**署名统一用 `WiseInvest`；但 `siteConfig.name` 要不要一起改，是另一个决定**——它会改到全站 `<title>` 的后缀，需单独确认后再动。

---

## 六、新建一篇文章的完整步骤（缺一步 build 就过不去）

1. 建 `content/articles/crypto/<目录>/index.md`，frontmatter 的 `id` 与 `slug` 都用第五节的表值。
2. **在 `lib/article-taxonomy-data.json` 的 `articleAssignments` 里加一条**，否则 `npm run article:routes` 会报
   `请在文章分类表为 <id> 配置有效的首发主领域 routeCategory`。照现有加密交易所页的写法：

   ```json
   {
     "articleId": "<id>",
     "domainId": "crypto",
     "topicId": "crypto-exchanges",
     "secondaryTopicIds": [],
     "initialRouteCategory": "crypto",
     "routeCategory": "crypto",
     "routeMigrationId": "five-pillar-url-v2-2026-12-08"
   }
   ```

3. 跑下面两条，都必须 0 错误。

```bash
npm run article:routes     # 生成 canonical 路由与历史跳转
npm run article:validate   # 命名、引导字段、图片、邀请卡、章节编号、封面
```

slug 上线即冻结。新页一律 `{平台}-{功能}`，功能词只能用第一节那五个后缀。

---

## 七、第一篇已完成，作为模板

`/articles/crypto/binance-referral-code` —— 1495 字，6 个 H2、8 个 H3（含 5 条 FAQ），0 校验错误。

写法可复用的三点：

1. **不写死返佣百分比。** 站内 `lib/registration-benefits.ts` 只核实了 Kraken 的 20%／40%／50%；币安那一栏是空的，所以本篇只写「返佣按手续费算，比例以邀请卡当期显示为准」。其余五家照此办理——没核实到的数字一律不写。
2. **三种补绑情况只交代适用范围，细节指向 `-referral-code-changes`**，避免两篇重复。
3. **返佣基数用具体算例破除误解**：1 USDT 手续费按比例算，不是 1,000 USDT 入金按比例算。

其余五篇 `{p}-referral-code` 照这个骨架写，但每篇的三处平台独有事实必须各不相同。
