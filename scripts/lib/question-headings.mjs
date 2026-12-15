// Structural evidence only. Editors still check that the prose actually answers the question.
export function isQuestion(value) {
  if (typeof value !== 'string' || /[\r\n]/.test(value) || !value.trimEnd().endsWith('？')) return false;
  const text = value.trim().slice(0, -1).replace(/^[一二三四五六七八九十百零]+、/, '').trim();
  return text.length >= 2 && /什么|为何|为啥|为什么|怎样|怎么|如何|哪|多少|几[个种次年月天时分秒笔成倍点家项步张股类档元]|何时|何处|能否|是否|可否|该不该|值不值|划不划算|有没|还是|谁|何必|何以|难道|凭何|凭什么|何种|多[久长大高远低快贵少]|[吗呢么]$|([\u4e00-\u9fff])不\1/.test(text);
}

export function chapterNumber(n) {
  const digits = '零一二三四五六七八九';
  if (n < 10) return digits[n];
  if (n >= 100) throw new Error('单篇文章不支持超过 99 个大章节，请拆分内容');
  return (n < 20 ? '' : digits[Math.floor(n / 10)]) + '十' + (n % 10 ? digits[n % 10] : '');
}

export function withoutFences(body) {
  let fence;
  return body.replace(/\r\n?/g, '\n').split('\n').map(line => {
    const token = line.match(/^ {0,3}(\x60{3,}|~{3,})(.*)$/);
    if (fence) {
      if (token && token[1][0] === fence[0] && token[1].length >= fence.length && !token[2].trim()) fence = undefined;
      return '';
    }
    if (token) { fence = token[1]; return ''; }
    return line;
  }).join('\n').replace(/<!--[\s\S]*?(?:-->|$)/g, '');
}

// Only the existing company research format qualifies, never an arbitrary VIP article.
export function companyFormat(target, category, type) {
  return (target.startsWith('companies/') && category === 'companies'
    && (type === 'research' || /^companies\/[^/]+-business-earnings\//.test(target)))
    || (target.startsWith('VIP/') && category === 'VIP' && type === 'research');
}

export function inspectChapters(body, { company = false, outline } = {}) {
  const prose = withoutFences(body);
  const errors = [];
  const report = (code, message) => errors.push({ code: 'body.' + code, message, severity: 'error' });
  const headings = [...prose.matchAll(/^ {0,3}##[ \t]+(\S.*)$/gm)];
  const research = company && headings.length === 0;
  if (research) headings.push(...prose.matchAll(/^(?:# +)?(第[零一二三四五六七八九十百]+、.+)$/gm));
  if (!headings.length) report('sections', research ? '企业研究需有「第一、…」连续章节。' : '正文至少需要一个「## 一、读者要解决什么问题？」二级标题。');
  for (const [i, h] of headings.entries()) {
    const heading = h[1].trimEnd();
    const prefix = (research ? '第' : '') + chapterNumber(i + 1) + '、';
    if (!heading.startsWith(prefix)) report('headingSequence', '第 ' + (i + 1) + ' 节应以「' + (research ? '' : '## ') + prefix + '」开头。');
    const title = heading.replace(/^第?[零一二三四五六七八九十百]+、/, '').trim();
    if (!research && !isQuestion(title)) report('headingQuestion', '「' + heading + '」应写成读者会问的完整问题，以全角问号「？」结尾。');
    if (outline && title !== outline[i]) report('outline', '第 ' + (i + 1) + ' 节与准备好的提纲不一致，提纲调整后请重新 prepare。');
    const section = prose.slice(h.index + h[0].length, headings[i + 1]?.index)
      .replace(/^ *#{1,6}[ \t]+.*$/gm, '').replace(/!\[[^\]]*\]\([^)]*\)|^\s*\[.*\]\(.*\)\{card\}\s*$/gm, '').trim();
    if (!/[\p{L}\p{N}]/u.test(section) || /^(?:TODO|TBD|待补充|待填写|占位|正文待补充)[。！\s]*$/i.test(section))
      report('emptySection', '章节「' + heading + '」缺少回答。');
  }
  if (outline && headings.length !== outline.length) report('outline', '正文与计划章节数不一致，请核对提纲。');
  return errors;
}
