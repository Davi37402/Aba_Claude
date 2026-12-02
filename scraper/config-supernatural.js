// Configuração do Niche Finder · Supernatural (a série)
// Uso: NICHE=supernatural node scraper/finder.js
const base = require('./config-horror');

module.exports = {
  ...base,
  niche: 'supernatural',
  title: 'Niche Finder · Supernatural',
  outPage: 'supernatural.html',
  // Nicho pequeno: busca mais fundo em cada consulta
  searchScrolls: 6,
  concurrency: 3,
  // MAX_AGE=35 permite a análise "quase lá" (canais um pouco mais velhos que 3 semanas)
  maxFirstVideoAgeDays: +process.env.MAX_AGE || 21,
  // Mesmos critérios de desempenho e de vídeo longo do finder de terror
  searchFilters: [
    'CAMSBggEEAEYAg%3D%3D', // este mês + vídeo + > 20 min, por views
    'CAMSBggEEAEYAw%3D%3D', // este mês + vídeo + 4-20 min, por views
    'CAMSAggE',             // este mês + por views (qualquer duração; shorts filtrados depois)
    'EgYIAxABGAI%3D'        // esta semana + vídeo + > 20 min
  ],
  minSearchVideoViews: 500,
  // Só analisa canais cujo vídeo achado na busca cita a série
  seenTitleFilter: /supernatural|sobrenatural|winchester|castiel|nie z tego [śs]wiata|\bspn\b|destiel|crowley|jensen ackles|padalecki|\b(sam|dean)\b/i,

  languages: {
    pt: {
      label: 'Português', gl: 'BR',
      queries: ['sobrenatural série', 'supernatural série', 'sobrenatural dean winchester', 'supernatural dublado',
        'sam e dean winchester', 'supernatural temporada', 'sobrenatural castiel', 'supernatural react', 'supernatural resumo',
        'irmãos winchester', 'supernatural episódio']
    },
    es: {
      label: 'Español', gl: 'MX',
      queries: ['sobrenatural serie', 'supernatural serie', 'sobrenatural dean winchester', 'supernatural latino',
        'sam y dean winchester', 'sobrenatural temporada', 'sobrenatural castiel', 'supernatural resumen',
        'hermanos winchester', 'supernatural español', 'sobrenatural capitulo']
    },
    fr: {
      label: 'Français', gl: 'FR',
      queries: ['supernatural série', 'supernatural vf', 'supernatural saison', 'frères winchester',
        'supernatural dean sam', 'supernatural castiel français', 'supernatural résumé', 'supernatural épisode']
    },
    pl: {
      label: 'Polski', gl: 'PL',
      queries: ['nie z tego świata serial', 'supernatural po polsku', 'nie z tego świata sezon', 'supernatural lektor',
        'bracia winchester', 'nie z tego świata dean', 'supernatural pl', 'nie z tego świata odcinek']
    },
    it: {
      label: 'Italiano', gl: 'IT',
      queries: ['supernatural serie tv', 'supernatural ita', 'supernatural stagione', 'fratelli winchester',
        'supernatural dean sam italiano', 'supernatural castiel ita', 'supernatural riassunto', 'supernatural episodio']
    },
    de: {
      label: 'Deutsch', gl: 'DE',
      queries: ['supernatural serie', 'supernatural deutsch', 'supernatural staffel', 'winchester brüder',
        'supernatural dean sam deutsch', 'supernatural castiel deutsch', 'supernatural folge', 'supernatural zusammenfassung']
    },
    en: {
      label: 'English', gl: 'US',
      queries: ['supernatural', 'supernatural tv series', 'sam and dean winchester', 'dean winchester', 'castiel supernatural',
        'supernatural reaction', 'supernatural first time watching', 'supernatural season', 'supernatural scenes',
        'supernatural compilation', 'supernatural recap', 'winchester brothers', 'crowley supernatural',
        'supernatural bobby singer', 'supernatural explained', 'the winchesters']
    }
  }
};
