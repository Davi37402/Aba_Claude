// Passada relaxada do perfil Supernatural: encontra canais "quase lá" (1º vídeo ≤ 6 meses, desempenho menor).
// Reaproveita os candidatos da busca do perfil estrito; só analisa canais com maioria de títulos sobre a série.
const base = require('./config-supernatural');
module.exports = {
  ...base,
  niche: 'supernatural-relaxed',
  dataSubdir: 'supernatural-relaxed',
  maxFirstVideoAgeDays: 180,
  approxMustBeBelowMax: true,
  performance: { minTotalViews: 3000, minBestVideoViews: 1500 },
  prefilterMinShare: 0.5
};
