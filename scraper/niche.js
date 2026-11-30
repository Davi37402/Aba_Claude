// Verifica se o canal é realmente do nicho ativo (títulos originais + descrição)
//  - keywords: termos fortes do nicho
//  - weakKeywords (opcional): termos genéricos; só ajudam se o canal já tem termos fortes
//  - excludeKeywords (opcional): ficção/outros nichos; derrubam o canal se dominarem os títulos
const { niche } = require('./config');

const norm = (t) => ' ' + (t || '').toLowerCase().replace(/#shorts?/g, '') + ' ';
const has = (list, t) => (list || []).some((k) => t.includes(k));

function nicheScore(ch) {
  const titles = [...(ch.originalTitles || []), ...((ch.videos || []).map((v) => v.title))]
    .filter((t) => t && !/#shorts?\b/i.test(t));
  const uniq = [...new Set(titles)].map(norm);
  const n = uniq.length || 1;
  const strong = uniq.filter((t) => has(niche.keywords, t)).length / n;
  const any = uniq.filter((t) => has(niche.keywords, t) || has(niche.weakKeywords, t)).length / n;
  const excl = uniq.filter((t) => has(niche.excludeKeywords, t)).length / n;
  const desc = norm((ch.description || '') + ' ' + (ch.name || ''));
  const descHit = has(niche.keywords, desc);
  const min = niche.minTitleRatio || 0.5;
  let inNiche;
  if (niche.weakKeywords) {
    inNiche = (strong >= min / 2 && any >= min) || (descHit && strong >= min / 4 && any >= min / 2);
  } else {
    inNiche = strong >= min || (descHit && strong >= min / 2);
  }
  if (excl >= 0.3) inNiche = false;
  return { titleRatio: +strong.toFixed(2), anyRatio: +any.toFixed(2), exclRatio: +excl.toFixed(2), descHit, inNiche };
}
module.exports = { nicheScore };
