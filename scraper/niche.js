// Verifica se o canal é realmente do nicho de terror (títulos originais + descrição)
const HORROR = [
  // pt
  'terror', 'assombr', 'sobrenatura', 'paranormal', 'macabr', 'medo', 'assustador', 'arrepi', 'fantasma', 'demôni', 'demoni',
  'espírito', 'maldi', 'pesadelo', 'sinistr', 'bizarr', 'lenda', 'creepy', 'mistério', 'misterio', 'bruxa', 'possess', 'exorc',
  'escuridão', 'sombra', 'cemitério', 'macumba', 'relato',
  // es
  'miedo', 'aterrador', 'espeluznante', 'leyenda', 'fantasma', 'espectr', 'brujer', 'bruja', 'maldit', 'oscur', 'diablo', 'demonio',
  'tenebros', 'escalofri', 'sobrenatural', 'nahual', 'duende', 'cementerio', 'horror', 'relatos', 'pesadilla', 'siniestr',
  // fr
  'horreur', 'effrayant', 'peur', 'hanté', 'hante', 'fantôme', 'démon', 'maudit', 'surnaturel', 'paranormal', 'frisson', 'cauchemar',
  'sinistre', 'terrifiant', 'angoiss', 'creepypasta', 'légende',
  // de
  'grusel', 'horror', 'unheimlich', 'spuk', 'geister', 'gespenst', 'dämon', 'verflucht', 'albtraum', 'alptraum', 'schauer',
  'mysteri', 'übernatürlich', 'paranormal', 'creepypasta',
  // en
  'horror', 'scary', 'creepy', 'haunt', 'ghost', 'demon', 'paranormal', 'terrifying', 'disturbing', 'nightmare', 'creepypasta',
  'cursed', 'skinwalker', 'wendigo', 'cryptid', 'eerie', 'sinister', 'nosleep', 'analog horror', 'dark web', 'possessed',
  'não abra', 'não olhe', 'não atenda', 'madrugada', 'meia-noite', 'no abras', 'no mires', 'medianoche', 'minuit', "n'ouvre", 'mitternacht', 'öffne nicht',
  'aterroriz', 'mortal', 'assassin', 'asesin', 'meurtre', 'mörder',
  'creep', 'crepy', 'creppy', 'legend', 'momia', 'llorona', 'chaneque', 'mummy', 'mumie', 'momie', 'cult', 'urban legend',
  'si ta ', 'si ton ', 'si tu ', 'si un ', 'si une ', 'se o seu', 'se a sua', 'se sua ', 'se alguém', 'se um ', 'si alguien', 'si tu ',
  'wenn du', 'wenn dein', 'wenn jemand', 'if your', 'if someone', 'if a ', 'never go', 'nunca ',
  'exorcis', 'witch', 'monster', 'murder', 'killer', 'missing', 'unsolved', 'rules', 'if you', 'night shift', '3am', '3 am'
];

function horrorScore(ch) {
  const titles = [...(ch.originalTitles || []), ...((ch.videos || []).map((v) => v.title))];
  const uniq = [...new Set(titles.filter(Boolean))];
  const hit = (t) => { t = (t || '').toLowerCase(); return HORROR.some((k) => t.includes(k)); };
  const titleRatio = uniq.length ? uniq.filter(hit).length / uniq.length : 0;
  const descHit = hit(ch.description) || hit(ch.name);
  return { titleRatio: +titleRatio.toFixed(2), descHit, isHorror: titleRatio >= 0.5 || (descHit && titleRatio >= 0.25) };
}
module.exports = { horrorScore };
