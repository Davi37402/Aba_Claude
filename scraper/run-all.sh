#!/usr/bin/env bash
# Roda o finder idioma por idioma e gera o index.html no final.
cd "$(dirname "$0")/.." && mkdir -p logs  # NICHE=supernatural para o perfil Supernatural
for l in ${LANGS:-pt es fr de en}; do
  node scraper/finder.js --langs "$l" --tag "$l" 2>&1 | tee "logs/run-$l.log"
done
node scraper/build-html.js
