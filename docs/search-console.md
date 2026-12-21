# Wise Invest 搜索表现与索引检查

每日检查和优化顺序见[产品 SEO 工作流程](seo-workflow.md)。单独排查连接或搜索数据时使用下列命令。

在项目根目录用 `npm run seo:gsc` 读取 Google Search Console。工具只访问域名资源 `sc-domain:wise-invest.org`，申请的 OAuth 范围为 `https://www.googleapis.com/auth/webmasters.readonly`。可查看权限、搜索表现和单页索引状态，不能修改站点设置、提交网址或触发收录。

## 常用命令

```sh
npm run seo:gsc -- --help
npm run seo:gsc -- status
npm run seo:gsc -- daily
npm run --silent seo:gsc -- weekly
npm run seo:gsc -- report --days 7 --page https://www.wise-invest.org/perk/broker --devices
npm run seo:gsc -- report
npm run seo:gsc -- report --days 7 --limit 10
npm run seo:gsc -- report --start 2026-11-01 --end 2026-11-30
npm run seo:gsc -- report --page 'https://www.wise-invest.org/platforms/starryblu'
npm run seo:gsc -- report --query 'StarryBlu 转账'
npm run seo:gsc -- inspect --page 'https://www.wise-invest.org/platforms/binance'
```

- `weekly` 从本机最新定稿快照生成 Markdown 周报，列出候选页面、旧址贡献与需核对的产品主教程，不联网、不导出原始搜索词。周报只保存在本机私有目录，勿提交仓库。`--help` 也可离线查看。其余命令需要本机凭证及网络连接。建议先运行 `status`，确认返回的资源名和权限级别。
- `report` 是默认命令。可同时给出 `--page` 和 `--query`，两个条件必须同时满足。按完整网址和完整搜索词匹配，区分大小写。命令中带空格或查询参数的值建议加引号。
- `inspect` 需要 `--page`，返回 Google 已存的索引检查结果。可看 `indexStatusResult` 下的抓取时间、索引状态及 Google 选择的规范网址。结果可能早于最近上线的修订。接口不测试当前页面，也不提交重新抓取。详见 [Google 网址检查接口](https://developers.google.com/webmaster-tools/v1/urlInspection.index/inspect)。
- 未筛选的汇总覆盖整个域名资源。手工传入的 `--page` 只接受 `wise-invest.org` 和 `www.wise-invest.org` 的完整 HTTP 或 HTTPS 网址，拒绝其他子域、非默认端口、账号密码和页内锚点。请勿输入携带私密查询参数的网址。
- 需要程序读取 JSON 时可用 `npm run --silent seo:gsc -- report`。查询结果可能含用户搜索词，仅保存在私有位置，不要提交到仓库或放在公开目录。

## 本机接入与每日检查

只使用 Chrome 的「Invest（出海账号）」进行 Google 操作。Wise Invest 的独立 OAuth 桌面客户端由本站所有者授权。Google 只读范围可查看本人有权限的 Search Console 资源，本工具的请求固定发到 wise-invest.org。官网登录、公开页面和部署环境无需配置这些密钥。

- 按权限 700 建立本机专用目录 `~/Library/Application Support/WiseInvest/search-console`，仅允许当前用户访问。使用 Google Cloud 官方下载的原始桌面应用配置 `desktop.json`，文件权限 600。不要发送或粘贴配置。
- 运行 `npm run seo:gsc -- connect`，在 Invest 中打开终端给出的本机链接，选择站点所有者。只同意查看 Search Console 数据。授权服务只监听本机回环地址，15 分钟超时，核验权限和站点后才在专用目录保存 `session.json`。此后每次请求自动换取短期访问令牌。Google [测试应用刷新授权](https://developers.google.com/identity/protocols/oauth2#expiration)通常约 7 天到期。失效后重新连接。不会自动变更应用的发布状态。
- `daily` 按最新定稿日期生成 `daily/YYYY-MM-DD.json`，目录权限 700，快照权限 600。同一天再次运行会识别同一份数据或 Google 的修订。结果包含最新日对比上周同日、近 7 天及近 28 天对比前期。优先复查有展示但点击率低、排名 4 至 15 或出现点击下滑的页面和词。候选规则只用于排查，不能作为更改内容的唯一依据。
- `主站复盘` 复用这些明细。文章按本地网址注册表归并正式地址和旧址，保留其中来自旧址的展示与点击。跨域、静态资源和网址参数不会另占候选位。7 天与 28 天各列最多五个高展示低点击页面、点击下降页面和仍有旧址展示的页面。日期不全、网页明细截断或某期没有该页记录时，点击变化留空。网页行之和无法替代域名汇总。
- `主推交易所` 按六个品牌及跨平台教程拆分。用 `daily` 检查主要搜索词实际到达的页面，查看最近 7 天新出现的词与页面组合、积分和活动查询。用 `weekly` 离线查看六家专题、注册、邀请码、评测与手续费页近 7 天的展示和点击，周报不列原始查询。站内复制与注册外跳见[注册意向核对说明](exchange-conversions.md)。
- 券商福利从 2026-12-19 核对线上版本后的首个完整太平洋日观察。时间标记用于区分新旧窗口，无法判定 Google 何时展示了某个标题。先看 7 天，再看 28 天。用 `report --page … --devices` 核对两期设备构成，必要时加 `--query` 固定同一搜索词。设备未返回时保留空缺。站内点击、申请成功和奖励领取另需证据。
- 读不到 API 时，仅在上述账号下打开 [网站搜索表现](https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Awise-invest.org)，记录真实覆盖时间。可使用中文单期 Excel 导出，通过 `npm run seo:export -- --performance 导出.xlsx --out 仓库外新文件.md` 做离线归一，依赖 Python 3 和 openpyxl。网页与查询需在控制台分别筛选交叉确认，切勿用历史导出代替当日查询。

## 看懂报告

报告使用 Google 网页搜索的已定稿数据。时间范围以美国太平洋时间为准，起止日都算在内。默认从全站最近 90 天里找最后一个有定稿数据的日期，向前取 28 天，并与此前连续 28 天比较。零星搜索词不会改变全站的截止日。

- 同时提供 `--start` 和 `--end` 时按这两个日期查询。只提供一个时，按 `--days` 从起始日向后或从结束日向前取数。日期使用 `YYYY-MM-DD`。显式日期不探测最近定稿日，接近今天的区间可能缺少数据。
- `latest` 表示探测到的全站最后数据日期。显式日期查询时该值为空。默认探测找不到数据时，两期也都为空，可改查明确的历史日期。
- `current.totals` 和 `previous.totals` 分别是两次独立查询的汇总。设置筛选后，两期都采用相同条件。点击量和展示量看 `clicks` 和 `impressions`，点击率 `ctr` 是比例，0.05 表示 5%，`position` 为平均排名。空值表示没有返回相应数据，数值 0 表示确实返回了零。
- `pages`、`queries` 和 `queryPages` 分别展示本期网页、搜索词、搜索词与网页的组合，按点击次数取前 `--limit` 项，默认 15，最多 25000。要看某个搜索词对应的页面，请直接查看 `queryPages`。不要用两个独立榜单推断对应关系。
- `dates` 保留本期实际有数据的日期，按时间升序排列，不补零。`truncated` 指示工具是否截短某组明细。即使为 false，Google 也可能只提供部分明细，按网页与按站点聚合的计算方式也有差异。请直接使用两期汇总，参见 [Google Search Analytics 查询说明](https://developers.google.com/webmaster-tools/v1/searchanalytics/query)。

## 本机授权与私钥管理

仅在没有桌面会话且已独立完成授权时，才使用专用服务账号 `wise-gsc-reader@wise-invest-506916.iam.gserviceaccount.com`，所属项目为 `wise-invest-506916`。项目需启用 Search Console API。站点所有者可在对应域名资源的「设置 → 用户和权限」里核对该账号。按任务所需授予最低权限。资源权限与工具请求的只读范围各自生效，`status` 成功不代表所有明细都可访问。参见 [Search Console 权限说明](https://support.google.com/webmasters/answer/7687615?hl=zh-Hans)。

服务账号模式读取 `~/Library/Application Support/WiseInvest/search-console/reader.json`。授权目录与 JSON 文件都须由当前用户拥有，使用真实目录和普通文件，不使用符号链接。将管理员安全提供的服务账号 JSON 保存到该位置，目录权限设为 `700`，文件权限设为 `600`。以下命令设置权限并验证站点访问，不会打印文件内容。

```sh
gsc_dir="$HOME/Library/Application Support/WiseInvest/search-console"
mkdir -p -m 700 "$gsc_dir"
chmod 700 "$gsc_dir"
# 将授权文件安全保存为该目录下的 reader.json 后执行
chmod 600 "$gsc_dir/reader.json"
npm run seo:gsc -- status
```

私钥只保存在本机受限目录。不要把文件、私钥片段或访问令牌写入聊天、源码、环境变量示例、CI 日志或网站部署包。怀疑泄漏时立即联系管理员停用泄漏的密钥，安全更换后再次核对授权。详见 [Google 服务账号密钥管理建议](https://cloud.google.com/iam/docs/best-practices-for-managing-service-account-keys)。

遇到 `invalid_grant` 时先核对本机时钟、服务账号与密钥状态。遇到 HTTP 403 时核对项目是否启用 API、资源权限及配额。排查只需提供错误码和命令名称，无需发送凭据或原始响应。
