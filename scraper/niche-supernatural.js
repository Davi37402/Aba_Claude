// Verifica se o canal fala especificamente da série Supernatural (títulos originais + nome/descrição).
// "supernatural" sozinho é ambíguo em inglês (paranormal), então exige termos da série.
const STRONG = [
  'winchester', 'castiel', 'crowley', 'padalecki', 'ackles', 'misha collins', 'bobby singer', 'impala',
  'spn', 'destiel', 'sabriel', 'jack kline', 'rowena', 'kevin tran', 'charlie bradbury', 'meg masters',
  'the winchesters', 'carry on wayward', 'mark sheppard', 'jim beaver', 'eric kripke', 'samandriel',
  'dean & sam', 'sam & dean', 'sam and dean', 'dean and sam', 'sam e dean', 'dean e sam', 'sam y dean',
  'dean y sam', 'sam et dean', 'dean et sam', 'sam und dean', 'dean und sam', 'dean winchester', 'sam winchester'
];
// "supernatural/sobrenatural" + contexto de série (temporada, episódio, 1x01, etc.)
const SERIES_CTX = /(season|temporada|saison|staffel|episod|épisode|folge|capítulo|capitulo|\b\d{1,2}x\d{1,2}\b|\bs\d{1,2}\s?e\d{1,2}\b|series|série|serie|recap|resumo|resumen|résumé|reaction|react|reacción|réaction|reaktion|rewatch|dublado|latino|\bvf\b|deutsch|dean|sam\b|lucifer|chuck|azazel|leviathan|angels?\b|anjo|ángel|ange)/i;

// Falsos positivos comuns: novelas indianas "Supernatural Drama", Winchester Mystery House, rifles Winchester etc.
const EXCLUDE = /(hindi|bangla|bengali|urdu|tamil|telugu|malayalam|kannada|marathi|punjabi|explanation in|naagin|serial|drama\b|mystery house|winchester house|sarah winchester|rifle|lever action|\b18[67]\d\b|model \d{2}|ammo|shotgun|kdrama|manhwa|anime)/i;

function isSpnTitle(t) {
  t = (t || '').toLowerCase();
  if (EXCLUDE.test(t)) return false;
  if (STRONG.some((k) => t.includes(k))) return true;
  if (/\b(supernatural|sobrenatural|surnaturel)\b/.test(t) && SERIES_CTX.test(t)) return true;
  // fora do inglês, "Supernatural" (nome original da série) quase sempre é a série
  if (/\bsupernatural\b/.test(t) && !/\b(the|a|an|of|my|is|was|true|real|story|stories|power|powers|horror|scary|creepy|movie)\b/.test(t)) return true;
  return false;
}

function nicheScore(ch) {
  const titles = [...(ch.originalTitles || []), ...((ch.videos || []).map((v) => v.title))];
  const uniq = [...new Set(titles.filter(Boolean))];
  const titleRatio = uniq.length ? uniq.filter(isSpnTitle).length / uniq.length : 0;
  const nameDesc = `${ch.name || ''} ${ch.handle || ''} ${ch.description || ''}`;
  const descHit = isSpnTitle(nameDesc) || /supernatural|spn/i.test(`${ch.name || ''} ${ch.handle || ''}`);
  const ok = titleRatio >= 0.5 || (descHit && titleRatio >= 0.3);
  // "misto": parte relevante do canal é sobre a série, mas não a maioria
  return { titleRatio: +titleRatio.toFixed(2), descHit, ok, mixed: !ok && titleRatio >= 0.25 };
}
module.exports = { nicheScore, isSpnTitle };
