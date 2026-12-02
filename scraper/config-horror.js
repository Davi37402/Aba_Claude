// Configuração do Niche Finder de Terror
module.exports = {
  niche: 'horror',
  title: 'Niche Finder · Terror',
  outPage: 'index.html',
  // Idade máxima (em dias) do PRIMEIRO vídeo do canal
  maxFirstVideoAgeDays: 21,

  // Critérios de "performando bem" (somente vídeos longos contam)
  performance: {
    minTotalViews: 10000,   // soma de views dos vídeos longos
    minBestVideoViews: 5000 // ou: pelo menos 1 vídeo com essa quantidade
  },

  // Vídeo longo = duração mínima em segundos (exclui Shorts)
  minLongVideoSeconds: 4 * 60,
  // Canal é descartado se tiver mais Shorts que vídeos longos
  rejectIfShortsExceedLongs: true,

  // Filtro mínimo para um vídeo da busca virar "candidato"
  minSearchVideoViews: 1000,

  // Quantas vezes rolar a página de resultados de busca
  searchScrolls: 4,
  // Páginas do navegador em paralelo
  concurrency: 4,

  // Filtros da busca do YouTube (parâmetro "sp"):
  //  - este mês + vídeo + > 20 min, ordenado por visualizações
  //  - este mês + vídeo + 4-20 min, ordenado por visualizações
  //  - esta semana + vídeo + > 20 min (relevância)
  searchFilters: ['CAMSBggEEAEYAg%3D%3D', 'CAMSBggEEAEYAw%3D%3D', 'EgYIAxABGAI%3D'],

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
