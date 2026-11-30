// Nicho: Terror
const KEYWORDS = [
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

module.exports = {
  id: 'terror',
  title: 'Terror',
  dataDir: '',           // data/ (raiz, compatível com a primeira versão)
  outFile: 'index.html',
  theme: { font: 'Creepster', accentLight: '#b3261e', accentSoftLight: '#fbe9e7', accentDark: '#ef5350', accentSoftDark: '#2a1514' },
  keywords: KEYWORDS,
  minTitleRatio: 0.5,
  languages: {
    pt: {
      label: 'Português', gl: 'BR',
      queries: ['histórias de terror', 'relatos de terror', 'creepypasta português', 'histórias reais de terror',
        'casos de terror', 'lendas urbanas', 'relatos sobrenaturais', 'histórias assustadoras',
        'terror narrado', 'contos de terror', 'histórias de terror para dormir', 'relatos paranormais reais']
    },
    es: {
      label: 'Español', gl: 'MX',
      queries: ['historias de terror reales', 'relatos de terror', 'creepypasta en español', 'leyendas de terror',
        'relatos paranormales', 'historias de miedo', 'casos paranormales', 'terror narrado',
        'historias de terror para dormir', 'historias de terror de rancho', 'experiencias paranormales']
    },
    fr: {
      label: 'Français', gl: 'FR',
      queries: ["histoire d'horreur", 'creepypasta français', 'histoires vraies effrayantes', 'récit paranormal',
        'histoire qui fait peur', 'légendes urbaines', 'histoire vraie horreur', 'histoires de fantômes',
        "histoires d'horreur pour dormir", 'témoignages paranormaux']
    },
    de: {
      label: 'Deutsch', gl: 'DE',
      queries: ['horrorgeschichten', 'creepypasta deutsch', 'gruselgeschichten', 'wahre horror geschichten',
        'paranormale erlebnisse', 'horror hörspiel', 'gruselgeschichten zum einschlafen', 'creepypasta hörbuch',
        'unheimliche geschichten', 'wahre gruselgeschichten']
    },
    en: {
      label: 'English', gl: 'US',
      queries: ['horror stories', 'scary stories', 'creepypasta', 'true scary stories', 'reddit horror stories',
        'nosleep stories', 'paranormal stories', 'analog horror', 'horror narration',
        'scary stories to fall asleep to', 'disturbing true stories', 'dark web horror stories',
        'skinwalker stories', 'deep woods horror stories']
    }
  }
};
