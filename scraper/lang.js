// Detector simples de idioma por palavras frequentes (pt, es, fr, de, en, pl, it)
const STOP = {
  pt: ['de', 'que', 'não', 'uma', 'um', 'com', 'para', 'meu', 'minha', 'você', 'história', 'histórias', 'relatos', 'casa', 'noite', 'eu', 'ele', 'ela', 'isso', 'muito', 'mãe', 'pai', 'são', 'estranho', 'assustador', 'terror', 'medo', 'aconteceu', 'nunca', 'pelo', 'na', 'no', 'do', 'da', 'dos', 'das', 'ao', 'em'],
  es: ['de', 'que', 'no', 'una', 'un', 'con', 'para', 'mi', 'el', 'la', 'los', 'las', 'historia', 'historias', 'relatos', 'casa', 'noche', 'yo', 'esto', 'muy', 'mamá', 'papá', 'son', 'extraño', 'miedo', 'terror', 'pasó', 'nunca', 'por', 'del', 'al', 'en', 'y', 'lo', 'rancho', 'aterradoras'],
  fr: ['de', 'que', 'ne', 'pas', 'une', 'un', 'avec', 'pour', 'mon', 'ma', 'le', 'la', 'les', 'des', 'histoire', 'histoires', 'maison', 'nuit', 'je', 'il', 'elle', 'est', 'très', 'peur', 'horreur', 'vraie', 'jamais', 'dans', 'du', 'et', 'qui', 'effrayante', 'au'],
  de: ['der', 'die', 'das', 'und', 'nicht', 'ein', 'eine', 'mit', 'für', 'mein', 'meine', 'ich', 'er', 'sie', 'ist', 'geschichte', 'geschichten', 'haus', 'nacht', 'sehr', 'angst', 'gruselig', 'wahre', 'nie', 'im', 'den', 'von', 'zu', 'horrorgeschichten', 'gruselgeschichten', 'zum'],
  pl: ['i', 'w', 'nie', 'na', 'się', 'z', 'to', 'jest', 'do', 'że', 'jak', 'co', 'po', 'od', 'za', 'tego', 'świata', 'sezon', 'odcinek', 'bracia', 'serial', 'polsku', 'lektor', 'czy', 'ale', 'już', 'tak', 'był', 'dlaczego', 'najlepsze', 'momenty', 'wszystkie'],
  it: ['il', 'di', 'che', 'non', 'una', 'un', 'con', 'per', 'mio', 'la', 'le', 'gli', 'lo', 'della', 'del', 'dei', 'delle', 'stagione', 'episodio', 'fratelli', 'serie', 'ita', 'italiano', 'perché', 'come', 'è', 'sono', 'tutti', 'tutte', 'migliori', 'momenti', 'nella', 'questo', 'anche'],
  en: ['the', 'and', 'of', 'to', 'a', 'my', 'i', 'in', 'is', 'was', 'that', 'it', 'with', 'for', 'story', 'stories', 'house', 'night', 'scary', 'horror', 'true', 'never', 'creepy', 'this', 'from', 'at', 'his', 'her', 'disturbing']
};
const SETS = Object.fromEntries(Object.entries(STOP).map(([k, v]) => [k, new Set(v)]));

function detectLang(text, hints = []) {
  const words = (text || '').toLowerCase().normalize('NFC').match(/[\p{L}']+/gu) || [];
  const score = { pt: 0, es: 0, fr: 0, de: 0, en: 0, pl: 0, it: 0 };
  for (const w of words) for (const k in SETS) if (SETS[k].has(w)) score[k]++;
  // pistas fortes de caracteres
  if (/[ãõç]|ção|ções/.test(text)) score.pt += 5;
  if (/[ñ¿¡]|ción/.test(text)) score.es += 5;
  if (/[äöüß]/.test(text)) score.de += 5;
  if (/[èêàùœ]|qu'|l'|d'/.test(text)) score.fr += 3;
  if (/[ąęłśźżń]/.test(text)) score.pl += 6;
  if (/\b(della|delle|degli|nella|stagione|perché)\b/i.test(text)) score.it += 4;
  for (const h of hints) if (score[h] !== undefined) score[h] += 1;
  // Fora dos 5 idiomas: escrita não latina ou tagalo
  const letters = (text || '').match(/\p{L}/gu) || [];
  const latin = (text || '').match(/\p{Script=Latin}/gu) || [];
  if (letters.length && latin.length / letters.length < 0.6) return 'other';
  // Hindi (devanágari ou romanizado/"Hinglish")
  if (((text || '').match(/[\u0900-\u097F]/g) || []).length >= 5) return 'other';
  const hi = words.filter((w) => ['kahani', 'kahaniya', 'chudail', 'bhoot', 'wali', 'wala', 'ki', 'ka', 'hai', 'aur', 'kya'].includes(w)).length;
  if (hi >= 4 && hi > Math.max(...Object.values(score)) * 0.6) return 'other';
  const tl = words.filter((w) => ['ng', 'mga', 'ang', 'sa', 'na', 'ko', 'ako', 'nang', 'kulam', 'aswang', 'nakakatakot'].includes(w)).length;
  if (tl >= 4 && tl > Math.max(...Object.values(score)) * 0.6) return 'other';
  return Object.entries(score).sort((a, b) => b[1] - a[1])[0][0];
}
module.exports = { detectLang };
