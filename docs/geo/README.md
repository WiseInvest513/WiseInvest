# Wise Invest 和 WiseTicks 如何复测 AI 引用

先看读者问题在回答里有没有被讲对，再追溯到能证明它的网页。主站负责解释方法、可复算的例子与适用范围。WiseTicks 负责产品数据、时间口径、披露原件与查询入口。两站各自保留规范地址。

依据[哥飞大会复盘](https://siuserxiaowei.github.io/gefei-2026-winter/?v=26ac2f7)第 05、01、14 篇，分别检查论点的证据、初始页面可读性和各类页面的有效结果。大会案例仅作选题启发。Google 对 AI 搜索同样强调可发现、可索引、有独到价值的内容，见[官方说明](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)。

## 一、每次上线前后先查页面

在 MyBlog 根目录运行。沿用现有项目的 `geo:check`、`geo-review.mjs`、访问规则解析、站点地图白名单和无脚本浏览器。新增的抽查独立执行，不影响构建、生产配置或定时任务。

```sh
npm run --silent geo:check
node --test tests/geo-evidence.test.mjs tests/geo-market-coverage.test.mjs tests/mcp-funds.test.mjs
node scripts/geo-market-coverage.mjs
node scripts/geo-evidence.mjs --port 3134 --ticks-port 5555 --browser
node scripts/geo-evidence.mjs --live --browser
```

- 端口举例，替换为两站正在验收的本地端口。脚本不启动服务。未加 `--browser` 时只核对 HTML。加上后用全新匿名 Chrome 关闭 JavaScript，在 1440 和 390 像素各核对一次标题与正文。主站另加券商福利、PPI 手记两页供回归。
- [10 个固定问题](./questions.json)记录了原始问法或改写依据、首选页、关键字、原始来源、判分和适用边界。它们只用于复测，无法估算搜索量。每次记录版本，改动问题要另起一组。教程看同一节能否复算，问答看限定条件，行情看各字段日期，持仓看机构和报告期，额度看渠道与状态。
- 先检查两站 robots 和地图，再仅访问题库允许的公开路径。禁用登录态，不跟随跳转、站点地图或正文中的新链接。既有账户、会员、访客阅读计数和原件权限保持原样。受限资料只验公开摘要与合法入口。
- 搜索、训练、用户指令访问分别记在 `policy.search / training / requested`。比如 OAI-SearchBot、GPTBot、ChatGPT-User 的用途各异。此处只比对 robots 规则。用户主动请求的处理方式各平台有别。不能由允许访问推出实际抓取，也不用放宽训练权限来争取搜索引用。见 [OpenAI](https://developers.openai.com/api/docs/bots)、[Anthropic](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler) 和 [Perplexity](https://docs.perplexity.ai/docs/resources/perplexity-crawlers)。
- 退出码 1 提示需要复核。先看 HTTP、`issue` 和浏览器，再看 `listed`、`canonical`、`restricted`、搜索规则及 `anchor`。主体被隐藏时，先处理可读性，后面的字段缺失不能直接归为文稿缺漏。站点地图条数与公开检查页数口径不同，后者还包括地图外页面。
- `missing` 和 `missingSources` 检查可见正文是否出现指定内容和原始网址。脚本不访问外部原件，也无法确认一句话有无被断章取义。比如 PPI 问答讲初值，修订问题也可能由当月手记回答。判断时对照实际引用页与两期原件。产品页的 `dates` 给出两个日期，日期不同就标明跨日。换季或更换权威来源时先人工复核再更新题库。
- 全站回归沿用[现有 SEO 流程](../seo-workflow.md)。搜索收录另查网址检查和指定规范页。检索基线按原句逐条查公开网页，不加站名、网址或站点过滤，记下返回的两站地址，区分首选页、其他相关页及未见结果。搜索结果和模型回答分开记。

### 怎样检查两个版本和两站之间的证据

- 手记检查只读工作区及本机已有的 `refs/remotes/origin/main`，记录参考提交，按同一日期、事件和阶段比对。遇到 `review` 先查只在旧版本出现的页面、阶段与较早的更新时间，尤其是公布和修订记录。缺少参考或数据无效会标为 `unavailable`。这项检查不联网、不合并，也不能推断生产环境是否缺稿。
- 对照 [PPI 问答](https://www.wise-invest.org/questions/ppi#sources) 的 BLS 存档时，先固定 2026 年 10 月季调环比，再按 49104、49116 的顺序读 11 月和 12 月两次公报。滚动表后续会再修订。比较历史回答要保留当时的版本。
- 主站 `get_etf_data` 单只匹配时优先给出相同代码的详情链接，多只仍以比较为先。用每一行的 `sourceUrl` 回查站内同一份额。场内分别核对 `quoteAsOf` 和 `navAsOf`。仅当看板快照有效、日期符合看板预期并明确标为 `expected_lag` 时，才说明净值较早符合预期。跨周末不按自然日差机械判错，不能把历史同日溢价当作实时买卖价格。
- 159941 和 513100 两个抽样页的 `productSource` 指定当前基金的披露来源。`sources` 可以同时列出对照产品。复测分别验证正文可见链接、JSON-LD 的产品代码及专属资料、看板来源。断源时应保留静态产品资料，报告动态字段缺失，撤下动态数据来源。文档地址匹配仍需人工核读原件。

## 二、记录真实 AI 回答

每个平台、模型、模式、时间窗口各用一份本地文件。建议首次测量、上线后第 7 和第 28 天在相同语言与地区复测，后续按月看趋势。小样本列出原题和次数，保留失败和未测记录。首次只复制 `prompt` 到全新对话，开启联网，禁用记忆和自有连接器，不提示来源。第二次可指定页面检查理解力，单独标为 `assisted`。真实叙述有变动时，先核对同期原件。

```sh
umask 077
run_dir=$(mktemp -d)
node scripts/geo-citations.mjs --template > "$run_dir/answers.json"
# 填写已测记录后运行，纯本地汇总
node scripts/geo-citations.mjs --score "$run_dir/answers.json"
# 等第二轮实测结束，比较同一平台同一组问题
node scripts/geo-citations.mjs --compare "$run_dir/answers.json" "$run_dir/followup.json"
```

- 填写 `provider`、`model`、含时区的 `runAt`、`locale` 和 `mode`（`web` 或 `assisted`）。平台不展示模型版本时记「平台未披露」。正常回答标 `answered`，平台失败用 `failed`，未测保持 `untested`。平台返回了回答但没有任一站点时保留空数组。
- `mentions` 只填正文点名的 `invest`、`ticks`。每个来源链接在 `links` 记录一项，复制最终公开网址，去掉追踪参数、身份信息。只在来源清单出现、没有对应论点时标 `cited: false`。
- 引用条目按下方格式填写。每项人工核实后填 true 或 false，缺证据留 null。核对事实和单位、日期和版本、原始来源能否支持该论点、地区或产品等适用条件。固定定义的日期项按是否准确区分定义有效期和当期数据判断。note 只记简短脱敏论点、比对依据和差异。下方为填写示意，未计入任何实测。

```json
{
  "url": "https://www.wise-etf.com/etf/159941",
  "cited": true,
  "fact": null,
  "date": null,
  "source": null,
  "scope": null,
  "note": "待复核此回答引用的价格日、净值日以及是否当成实时行情"
}
```

每题每站去重。汇总 `either` 也按题去重。分别报告提及、链接、首选页命中、实质引用。首选页按域名和路径匹配，忽略锚点、跟踪参数与尾斜线。同题全部引用通过才计正确，任一错误优先，其余待核。各项覆盖率以已回答题数为分母。引用正确率使用正确题数除以正确与错误题数之和，另报待核。分母为空时不出比例。模型主动选取更合适的来源可判正确，即使没有命中预设页。

两轮按题目 ID 配对，只比较平台、模型、语言、模式一致且两次都成功回答的题。日期需由早到晚。输出 `paired` 和 `excluded`，各指标给出前后题数与新增、消失的题目 ID。没有共同样本时 `changes` 为 null。比如 `incorrect.gained` 是新增错误，需要回到两次回答与同期来源排查。没有同批答案时不算涨跌。访问量单独核对。

## 三、真实回流单算

`visits` 默认 null。仅有已核验的同一 AI 平台来源会话报表时，填 `from`、`to`（含时区、左闭右开）、`source`（报表名与平台）、`excludedBotsAndTests: true` 和两站会话数 `invest`、`ticks`。未接入的站填 null，已测无访问填 0。同一时段复测多模型时，报表只归档一次。只留汇总，原始记录和报表留在本机私有目录，不入仓库。

1. 机器人请求另查 CDN 或服务端经身份校验的请求。排除巡检、内部测试、预取和机器人后，用 A7s 真人来源会话观察读者是否进入对应页。无法辨别的来源保留未知，流量不能按一道题强行分配。
2. [Bing AI Performance](https://blogs.bing.com/webmaster/2026/2/Introducing-AI-Performance-in-Bing-Webmaster-Tools-Public-Preview/) 可辅助观察其覆盖产品中的引用。平台引用次数、问答样本及真人会话分别记录，不相加。
3. 主站观察教程举例到达、打开原始依据、进入同一产品详情的行为。WiseTicks 观察读者查阅披露、核对日期、使用比较工具的行为。没有对应事件时留空。优先跟进有错误引用的页面，再看链接偏题，最后评估补充新内容。
