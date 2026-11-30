// Configuração do Niche Finder
const path = require('path');
const niche = require(`./niches/${process.env.NICHE || 'terror'}`);
module.exports = {
  languages: niche.languages,
  dataDir: path.join(__dirname, '..', 'data', niche.dataDir || ''),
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
  concurrency: +(process.env.CONCURRENCY || 4),

  // Filtros da busca do YouTube (parâmetro "sp"):
  //  - este mês + vídeo + > 20 min, ordenado por visualizações
  //  - este mês + vídeo + 4-20 min, ordenado por visualizações
  //  - esta semana + vídeo + > 20 min (relevância)
  searchFilters: ['CAMSBggEEAEYAg%3D%3D', 'CAMSBggEEAEYAw%3D%3D', 'EgYIAxABGAI%3D'],

  // Nicho ativo: NICHE=idade-media | terror (padrão: terror). Arquivos em scraper/niches/
  niche
};
