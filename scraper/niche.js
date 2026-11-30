// Verifica se o canal é realmente do nicho ativo (títulos originais + descrição)
const { niche } = require('./config');

function nicheScore(ch) {
  const titles = [...(ch.originalTitles || []), ...((ch.videos || []).map((v) => v.title))];
  const uniq = [...new Set(titles.filter(Boolean))];
  const hit = (t) => { t = ' ' + (t || '').toLowerCase() + ' '; return niche.keywords.some((k) => t.includes(k)); };
  const titleRatio = uniq.length ? uniq.filter(hit).length / uniq.length : 0;
  const descHit = hit(ch.description) || hit(ch.name);
  const min = niche.minTitleRatio || 0.5;
  return { titleRatio: +titleRatio.toFixed(2), descHit, inNiche: titleRatio >= min || (descHit && titleRatio >= min / 2) };
}
module.exports = { nicheScore };
