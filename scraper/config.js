// Escolhe o nicho pela variável NICHE (padrão: terror). Ex.: NICHE=supernatural
const niche = process.env.NICHE || 'horror';
module.exports = require(`./config-${niche}`);
