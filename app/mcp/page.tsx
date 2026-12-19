import type { Metadata } from "next";
import { CircleHelp, ArrowUpRight } from "lucide-react";
import { siteConfig } from "@/lib/config";
import { getArticleRoute } from "@/lib/article-routes";
import { WISE, TICKS } from "@/lib/mcp/core";
import { tools } from "@/lib/mcp/registry";
import { Workbench } from "./workbench";
import styles from "./mcp.module.css";

const title = "Wise Invest MCP 怎么用？联查 Wise Invest 教程与 WiseTicks 数据";
const description = "用自己的 AI 提问，检索 Wise Invest 文章全文、开户注册教程、出入金资料与 C2C 风险问答，也能查询 WiseTicks 的 ETF、持仓、IPO 和美股数据。可直接试问，免费、免登录、只读。";
const canonical = siteConfig.url("/mcp");
export const metadata: Metadata = {
  title, description, alternates: { canonical },
  openGraph: { type: "website", title, description, url: canonical },
};

const faq = [
  ["MCP 是什么？接入后能查什么？", "MCP 是一种让 AI 使用外部工具的协议。通过 Wise Invest MCP，你的 AI 可以查 Wise Invest 的教程和资金地图，也能从 WiseTicks 获取财报、快讯、基金和机构持仓数据。回答由你使用的 AI 整理。"],
  ["服务地址要填在哪里？", "把本页的接入指令发给 Codex，或在客户端新增远程 MCP 服务，把完整地址填进 URL 一栏，连接方式选 Streamable HTTP。直接在浏览器打开服务地址可能会看到 405，这是因为浏览器发起的是网页请求。"],
  ["怎么确认我的 AI 真用到了 Wise Invest？", "在新对话里发一条示例问题，展开工具调用记录，确认 wise-invest 下的 search_wise 返回了资料，再打开回答中的原文核对。网页能查到资料，只能说明网页端服务可用。"],
  ["提问前要先选工具吗？", "连接一次 Wise Invest MCP，直接描述想解决的问题。支持自动调用的 AI 可以检索主站已发表文章的全文，按问题阅读相关章节、查资金地图或调用 WiseTicks 数据。部分客户端会在调用前请你确认权限。"],
  ["这里查到的资料，和在 AI 里提问有什么区别？", "本页直接展示检索到的资料、示例数据和出处。连到自己的 AI 后，可以让它对比几份教程，按你的情况追问缺少的条件，再整理出核对清单。"],
  ["两个网站要分别接入吗？", "只需添加接入教程里的服务地址。比如问“513100 的折溢价是多少，为什么会有溢价？”，就可以同时查 WiseTicks 收盘价、净值日期和 Wise Invest 的溢价教程。查快讯时，记得区分原始发布时间与数据更新时间。"],
  ["AI 能读到文章后半部分吗？", "可以。搜索结果先列出相关段落，AI 可继续读完整篇文章、核对表格和例子，再顺着文内引用找其他教程。长文分多次读取。想核对某个结论，可以追问“这出自哪一节？请附上原文链接”。"],
  ["要付费、登录或提供账户吗？", "Wise Invest MCP 免费、免登录，无需 API Key。它只读公开资料或按给定数字计算，不读取个人账户、代办开户或转账。提问时请省略账号、证件号和验证码。AI 客户端可能有自己的费用。"],
  ["为什么数据和刚看到的行情不同？", "先看回答里的日期和口径。ETF 收盘价和净值可能来自不同交易日，机构持仓来自已披露的报告期，IPO 预计日期可能调整。若源站缺数或快照过期，结果会附上提示。"],
  ["配置后没有看到工具，怎么排查？", "核对服务是否启用，地址是否以 /api/mcp 结尾。使用 Codex 时，在终端运行 codex mcp get wise-invest 查看地址和启用状态。如果工具还没出现，重新打开客户端并新建对话，再检查客户端权限或组织限制。"],
] as const;

export default function MCPPage() {
  const catalog = tools.map(({ name, title, example }) => ({ name, title, example }));
  const schema = {
    "@context": "https://schema.org", "@type": "WebPage", name: title, url: canonical, description,
    mainEntity: { "@type": "SoftwareApplication", name: "Wise Invest MCP", applicationCategory: "FinanceApplication",
      operatingSystem: "支持 Streamable HTTP 的 MCP 客户端", offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: catalog.map(t => t.title) },
  };
  return (
    <div className={styles.page}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <Workbench catalog={catalog} endpoint={WISE + "/api/mcp"} sources={{
        nvidia: [
          { title: "英伟达财报原文", url: "https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-second-quarter-fiscal-2025/" },
          { title: "最新财报记录", url: TICKS + "/stocks?view=companies&symbol=NVDA&tab=earnings" },
          { title: "财报解读", url: WISE + getArticleRoute({ id: "nvidia-business-earnings" }) },
        ],
        nasdaq: [
          { title: "513100 折溢价", url: TICKS + "/etf/513100" },
          { title: "限购与溢价教程", url: WISE + getArticleRoute({ id: "etf-premium-nav" }) },
        ],
        safety: [
          { title: "C2C 资金安全", url: WISE + "/questions/c2c" },
          { title: "OKX 官方收款说明", url: "https://www.okx.com/help/p2p-sell-crypto-faq" },
        ],
      }} />
      <section id="faq" className={styles.faq}>
        <div className={styles.heading}>
          <h2><CircleHelp size={20} aria-hidden />MCP 常见问题</h2>
          <a href="https://modelcontextprotocol.io/introduction" target="_blank" rel="noopener noreferrer">MCP 官方说明 <ArrowUpRight size={14} aria-hidden /></a>
        </div>
        {faq.map(([q,a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
      </section>
    </div>
  );
}
