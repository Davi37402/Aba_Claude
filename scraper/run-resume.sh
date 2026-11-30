#!/usr/bin/env bash
# Reprocessa canais que falharam (timeout/memória) e continua a análise sem refazer a busca.
cd "$(dirname "$0")/.." && D=$(NICHE=$NICHE node -e "console.log(require('./scraper/config').dataDir)")
for l in ${LANGS:-pt es fr de en}; do
  f="$D/checked-$l.json"; [ -f "$f" ] && node -e "
    const fs=require('fs');const o=JSON.parse(fs.readFileSync('$f'));let n=0;
    for(const k in o) if(o[k].status==='error'||/falha ao abrir/.test(o[k].reason||'')){delete o[k];n++}
    fs.writeFileSync('$f',JSON.stringify(o,null,2));console.log('$l: '+n+' canais para refazer')"
  node scraper/finder.js --langs "$l" --tag "$l" --skip-search >> "logs/${NICHE:-terror}/run-$l.log" 2>&1
done
