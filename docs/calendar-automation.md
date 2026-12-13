# Wise 投资日历自动更新

网站日历的唯一运行时数据源是 `lib/calendar-events.json`。每周自动化不直接手改该文件，而是先生成一个严格的“周数据包”，再通过导入器完整替换目标周，避免重复、残留旧事件或写入不合法数据。

## 周数据包格式

```json
{
  "schemaVersion": 1,
  "timezone": "Asia/Shanghai",
  "generatedAt": "2026-08-22T18:20:00+08:00",
  "range": {
    "start": "2026-08-24",
    "end": "2026-08-30"
  },
  "events": [
    {
      "date": "2026-08-25",
      "time": "22:00",
      "title": "美国8月消费者信心指数",
      "category": "经济数据",
      "impact": "medium",
      "description": "关注预期分项、就业感受与通胀预期相对市场预期的变化"
    },
    {
      "date": "2026-08-26",
      "time": "盘后",
      "title": "英伟达（NVDA）财报",
      "category": "美股财报",
      "impact": "high",
      "description": "关注数据中心收入、毛利率、下一季度指引与供应约束"
    }
  ]
}
```

约束：

- `range.start` 必须是周一，`range.end` 必须是紧随其后的周日。
- `date` 以网站展示的北京时间日期为准；美股财报可用 `盘前` 或 `盘后`，其他事件使用北京时间 `HH:mm` 或 `全天`。
- `category` 只能是 `宏观`、`经济数据`、`美股财报`。
- `impact` 只能是 `high`、`medium`、`low`。
- `description` 只写投资者应该关注的变量，不写确定性的涨跌结论。
- 新日期可在当天任意一条事件上给出 `dailyTopic`，例如 `us-ppi-oracle-earnings`。选一至两个能代表日报的主题，不写日期、具体公布值或未确认的市场方向。仅使用小写英文、数字和连字符，最长 60 个字符。同日最多填一次。
- 生成阶段可以保留研究来源与长文，但交给导入器的 JSON 只能包含上述字段，图片和制图说明一律删除。

## 本地命令

```bash
npm run calendar:validate
npm run calendar:import -- /tmp/wise-calendar-next-week.json
npm run calendar:import -- /tmp/wise-calendar-next-week.json --write
```

第一次导入不带 `--write`，只做预演。确认摘要中的区间、写入数和替换数合理后，再执行写入。检查 `removedDates` 是否有漏报的日期，整日撤销会同时移除当天日报和旧链接。导入器会：

1. 严格校验周数据包和现有数据。
2. 保留目标周以外的历史与未来事件。
3. 删除目标周旧数据，并用新数据完整替换。
4. 去重并按日期、时间和标题排序。已有日期保留原来的网址主题。新日期未填写主题时，导入器根据事件拟定英文短名，预演时检查 `dailyTopics`。正式写入时，每天只在排序后的第一条事件中保存短名。
5. 以临时文件加重命名的方式原子写入。

## 公开周历、日报与索引

- 首页「市场关注日历」和 `/market-calendar` 从同一份数据读取本周安排。周末已有下周数据时，优先展示下周。每个实际收录的周一日期对应 `/market-calendar/YYYY-MM-DD`，未收录的周不创建页面。
- 周页在服务端提供事件时间、类别和关注点，通过首页、日历归档和 sitemap 发现。日历显示覆盖范围和实际收录数量。事件日期用于说明日程，不能当作页面发布日期或 sitemap 的 `lastmod`。
- 每个有日程的北京时间日期只生成一份日报，例如 `/daily/us-ppi-oracle-earnings-2026-12-15`。月历、首页、历史专题、规范网址和 sitemap 均使用 `getMarketDayPath`。原 `/market-calendar/daily/YYYY-MM-DD` 直接 308 跳转并保留查询参数。今天没有收录时，首屏预告下一项重点，历史环图只统计今天之前的日程。
- 日报自动汇总当日关注点。实际公布值单独核实后写入 `lib/market-releases.ts`，按日期从新到旧排列，标明对应日历日期、主题、原始来源及网址。周数据导入不会自动填充公布值。
- 每次周数据随正式构建发布后，sitemap 会包含新的周页与日报。Search Console 可用来检查 sitemap、索引状态和实际查询，收录与流量由搜索引擎决定。[Google sitemap 指南](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- 周历 PNG 每天优先展示重点，通常最多六项，当天超过六项重点则全部保留。图例按入图事件计数，浅红、浅黄、浅绿分别标注重要、中等和低影响。日期栏下方绘制浅色 WiseInvest 水印，右上角使用原始签名。
- 点击「导出预览图」后，选择「复制图片」可直接粘贴整张 PNG，也可以单独下载。缩放预览不影响原图分辨率。浏览器不支持或未授权剪贴板写入时，可尝试右键或长按预览图复制。
- 提醒日历只导出有明确时间且尚未公布的重点事件。没有标记重点的一周使用该周已收录的事件。用户把 ICS 导入个人日历后，由其日历按提醒设置通知。VIP 观点从周页进入 [Wise VIP 市场观察](https://vip.wise-invest.org/daily)。

## 自动化提交保护

周六自动化只有在以下条件全部满足时才允许推送：

1. 研究来源足以核验事件日期、时间和标题。
2. `calendar:import` 预演与正式写入均成功。
3. `calendar:validate`、`npx tsc --noEmit` 和 `npm run build` 全部通过。
4. Git 暂存区只包含 `lib/calendar-events.json`；若没有数据变化则不提交。
5. 推送前确认远端 `main` 没有领先本地；发生冲突或工作区存在其他未提交修改时停止，不自动覆盖。

失败时保留报告，不提交半成品，也不使用强制推送。
