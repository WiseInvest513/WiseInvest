import test from "node:test"
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { createTsLoader } from "./helpers/load-ts-module.mjs"

const series = JSON.parse(readFileSync(new URL("../lib/article-drawdown-history.json", import.meta.url)))
const episodes = {
  XNDX: [
    ["2000-03-27", "2002-10-07", "2014-11-26", "-82.87", 3692],
    ["2007-10-31", "2008-11-20", "2010-12-08", "-53.42", 783],
    ["2020-02-19", "2020-03-20", "2020-06-03", "-27.97", 74],
    ["2021-12-27", "2022-10-14", "2023-12-12", "-35.04", 494],
  ],
  SP500TR: [
    ["2000-09-01", "2002-10-09", "2006-10-23", "-47.41", 1543],
    ["2007-10-09", "2009-03-09", "2012-04-02", "-55.25", 1130],
    ["2020-02-19", "2020-03-23", "2020-08-10", "-33.79", 121],
    ["2022-01-03", "2022-10-12", "2023-12-13", "-24.49", 490],
  ],
}

for (const [index, cases] of Object.entries(episodes)) {
  cases.forEach(([first, trough, recovered, loss, count], cycle) => {
    test(index + " " + first + " uses the original peak and stops at the first recovered close", () => {
      const data = series[index][cycle]
      assert.equal(data.length, count)
      const [start, peak] = data[0]
      assert.equal(start, first)
      let low = data[0]
      for (const [i, row] of data.entries()) {
        const [date, close] = row
        assert.ok(Number.isFinite(close) && close > 0)
        assert.equal(new Date(date).toISOString().slice(0, 10), date)
        assert.ok(![0, 6].includes(new Date(date).getUTCDay()))
        if (i) assert.ok(date > data[i - 1][0])
        if (i && i < data.length - 1) assert.ok(close < peak)
        if (close < low[1]) low = row
      }
      assert.equal(low[0], trough)
      assert.equal(((low[1] / peak - 1) * 100).toFixed(2), loss)
      assert.equal(data.at(-1)[0], recovered)
      assert.ok(data.at(-1)[1] >= peak)
    })
  })
}

test("S&P 500 chart discloses its US close date alongside the Blue Book date without changing the table", () => {
  const source = readFileSync(new URL("../components/article-drawdown-history.tsx", import.meta.url), "utf8")
  assert.match(source, /2023-12-13.*蓝皮书原表.*2023-12-14/)
  const article = readFileSync(new URL("../content/articles/index/etf-learning/historical-drawdowns.md", import.meta.url), "utf8")
  assert.match(article, /2022-10-12.*24\.49%.*2023-12-14/)
})

test("amount example starts closed and uses the original close ratio, independent of the rounded percentage", () => {
  const load = createTsLoader({ "./article-drawdown-history.module.css": {} })
  const { ArticleDrawdownHistory } = load("components/article-drawdown-history.tsx")
  const html = renderToStaticMarkup(createElement(ArticleDrawdownHistory))
  const example = html.match(/<details\b[^>]*>[\s\S]+?<\/details>/)?.[0]
  assert.ok(example)
  assert.doesNotMatch(example, /<details[^>]*\bopen\b|aria-pressed|data-a7s-|data-track-/)
  assert.equal(example.match(/type="radio"/g)?.length, 2)
  assert.match(example, /1 万美元.*10 万美元.*2002-10-07.*1,712\.72.*−8,287\.28/)
})
