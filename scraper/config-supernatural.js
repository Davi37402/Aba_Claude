// Configuração do Niche Finder · Supernatural (a série de TV, Sam & Dean Winchester)
// Uso: NICHE=supernatural node scraper/finder.js --langs pt --tag pt
module.exports = {
  niche: 'supernatural',
  dataSubdir: 'supernatural',          // data/supernatural/*.json
  outHtml: 'supernatural.html',
  nearMissSubdir: 'supernatural-relaxed', // seção "Quase lá" (ver config-supernatural-relaxed.js)
  nicheModule: './niche-supernatural',
  page: {
    title: 'Niche Finder · Supernatural',
    nicheLabel: 'Somente canais sobre a série Supernatural',
    nicheStat: 'títulos sobre SPN'
  },

  // Idade máxima (em dias) do PRIMEIRO vídeo do canal (3 meses)
  maxFirstVideoAgeDays: 90,
  // Datas relativas do YouTube ("2 months ago") são o limite inferior da idade.
  // Folga = 0: "3 months ago" só passa se houver data exata (RSS) ou data de criação do canal ≤ 90 dias.
  relativeSlackDays: 0,
  approxMustBeBelowMax: true,
  // A página do vídeo (data exata) é bloqueada pelo anti-bot no servidor; usar RSS + data de criação do canal
  tryWatchPage: false,

  // "Performando bem" (somente vídeos longos contam)
  performance: {
    minTotalViews: 20000,    // soma de views dos vídeos longos
    minBestVideoViews: 10000 // ou: pelo menos 1 vídeo com essa quantidade
  },

  minLongVideoSeconds: 4 * 60,
  rejectIfShortsExceedLongs: true,
  minSearchVideoViews: 500,
  searchScrolls: 4,
  concurrency: 3,

  // Filtros da busca (parâmetro "sp"):
  //  - este ano + vídeo + > 20 min, por visualizações
  //  - este ano + vídeo + 4-20 min, por visualizações
  //  - este mês + vídeo + > 20 min, por visualizações
  //  - este mês + vídeo + 4-20 min, por visualizações
  searchFilters: ['CAMSBggFEAEYAg%3D%3D', 'CAMSBggFEAEYAw%3D%3D', 'CAMSBggEEAEYAg%3D%3D', 'CAMSBggEEAEYAw%3D%3D'],

  languages: {
    pt: {
      label: 'Português', gl: 'BR',
      queries: ['supernatural série', 'supernatural dublado', 'sobrenatural série winchester', 'supernatural resumo',
        'supernatural temporada', 'irmãos winchester', 'dean winchester', 'castiel supernatural',
        'supernatural explicado', 'supernatural react', 'supernatural episódio']
    },
    es: {
      label: 'Español', gl: 'MX',
      queries: ['supernatural serie', 'sobrenatural serie winchester', 'supernatural resumen', 'supernatural temporada',
        'supernatural español latino', 'hermanos winchester', 'dean winchester', 'castiel supernatural',
        'supernatural explicado', 'supernatural reacción', 'sobrenatural capitulo']
    },
    fr: {
      label: 'Français', gl: 'FR',
      queries: ['supernatural série', 'supernatural résumé', 'supernatural saison', 'supernatural vf',
        'frères winchester', 'dean winchester', 'castiel supernatural', 'supernatural analyse', 'supernatural réaction',
        'supernatural épisode']
    },
    de: {
      label: 'Deutsch', gl: 'DE',
      queries: ['supernatural serie', 'supernatural deutsch', 'supernatural staffel', 'supernatural zusammenfassung',
        'winchester brüder', 'dean winchester', 'castiel supernatural', 'supernatural reaktion', 'supernatural folge']
    },
    en: {
      label: 'English', gl: 'US',
      queries: ['supernatural recap', 'supernatural tv show', 'supernatural winchester', 'winchester brothers',
        'dean winchester', 'sam winchester', 'castiel supernatural', 'supernatural season', 'supernatural explained',
        'supernatural reaction', 'supernatural lore', 'supernatural rewatch', 'supernatural podcast',
        'supernatural episode', 'supernatural cw series']
    }
  }
};
