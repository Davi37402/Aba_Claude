#!/usr/bin/env bash
# Roda o finder do nicho Supernatural (3 grupos de idiomas em paralelo) e gera supernatural.html
cd "$(dirname "$0")/.." && mkdir -p logs data/supernatural
export NICHE=supernatural
run() { for l in $1; do node scraper/finder.js --langs "$l" --tag "$l" > "logs/spn-$l.log" 2>&1; done; }
run "${G1:-en}" & run "${G2:-pt es it}" & run "${G3:-fr pl de}" &
wait
node scraper/build-html.js
