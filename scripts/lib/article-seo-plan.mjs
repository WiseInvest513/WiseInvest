// Structural evidence gate only. It cannot determine whether a search was actually
// performed, or whether the article meets the reader's intent; the author reviews both.
export function validateSeoPlan(seo) {
  const fail = message => { throw new Error(`SEO 计划：${message}`); };
  const line = (value, field) => {
    if (typeof value !== 'string' || value.trim().length < 2 || /[\r\n\0]/.test(value) || /\b(?:TODO|TBD)\b|待填写|待检索|占位/i.test(value)) fail(`${field} 需要实际填写的单行内容`);
  };
  const list = (value, field, allowEmpty = false) => {
    if (!Array.isArray(value) || (!allowEmpty && !value.length)) fail(`${field} 必须是${allowEmpty ? '' : '非空'}数组`);
    value.forEach(item => line(item, field));
  };
  if (!seo || typeof seo !== 'object' || Array.isArray(seo)) fail('先完整阅读材料、实际检索 Google，再填写 seo 对象；不能只翻译标题');
  for (const key of ['primaryQuery', 'intent', 'readerScenario', 'slugRationale']) line(seo[key], key);
  for (const key of ['coverage', 'notCovered']) list(seo[key], key);
  list(seo.relatedArticles, 'relatedArticles', true);
  if (!Array.isArray(seo.google) || !seo.google.length) fail('google 需要至少一条真实检索记录');
  for (const record of seo.google) {
    if (!record || typeof record !== 'object' || Array.isArray(record)) fail('google 记录格式无效');
    for (const key of ['query', 'checkedOn', 'locale', 'searchUrl', 'observation']) line(record[key], `google.${key}`);
    const date = new Date(record.checkedOn);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(record.checkedOn) || Number.isNaN(date.getTime()) || date.toISOString().slice(0,10) !== record.checkedOn) fail('google.checkedOn 需为有效 YYYY-MM-DD');
    let url;
    try { url = new URL(record.searchUrl); } catch { fail('google.searchUrl 不是有效网址'); }
    const normalize = text => text.trim().replace(/\s+/g, ' ');
    if (url.protocol !== 'https:' || !/^(?:www\.)?google\.(?:com|com\.hk|com\.tw|co\.uk|co\.jp)$/.test(url.hostname) || url.pathname !== '/search' || normalize(url.searchParams.get('q') || '') !== normalize(record.query)) fail('google.searchUrl 必须是与 query 对应的 Google 搜索网址');
    list(record.observedDomains, 'google.observedDomains');
    if (record.observedDomains.some(domain => !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/i.test(domain))) fail('google.observedDomains 只记录实际观察到的域名');
    list(record.resultTypes, 'google.resultTypes');
    if (record.observation.trim().length < 15) fail('google.observation 需写结果类型、混淆或内容取舍，不能只填已搜索');
  }
  if (!seo.google.some(record => record.query.trim() === seo.primaryQuery.trim())) fail('主查询 primaryQuery 尚无对应 Google 记录');
  return seo;
}
