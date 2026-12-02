# Niche Finder · Terror

Encontra canais **novos** de terror no YouTube (primeiro vídeo há ≤ 21 dias) que já estão **performando bem**, em Português, Espanhol, Francês, Alemão e Inglês. Usa **somente o navegador (Playwright)**, sem a API do YouTube. Canais de Shorts ficam de fora.

Abra o `index.html` para ver os canais em cards, com filtro por idioma, ordenação e busca.

## Como rodar

Requisitos: Node 18+ e Playwright com o Chromium (`npm i playwright && npx playwright install chromium`).

```bash
./scraper/run-all.sh               # todos os idiomas → data/channels.json + index.html
LANGS="pt es" ./scraper/run-all.sh # só alguns idiomas
node scraper/build-html.js         # só regenera a página
```

A execução pode ser retomada: o progresso fica em `data/candidates-*.json` e `data/checked-*.json`. Para recomeçar do zero, apague esses arquivos.

## Nicho Supernatural (a série)

Mesma lógica, mas para canais que falam **especificamente da série Supernatural**, em Português, Espanhol, Francês, Polonês, Italiano, Alemão e Inglês. Resultado em `supernatural.html` (dados em `data/supernatural/`).

```bash
./scraper/run-supernatural.sh                          # busca + análise + página
NICHE=supernatural node scraper/build-html.js          # só regenera a página
```

- Configuração: `scraper/config-supernatural.js` (termos de busca por idioma; o nicho é escolhido pela variável `NICHE`).
- **Quase lá**: `NICHE=supernatural MAX_AGE=35 node scraper/finder.js --langs pt,es,fr,pl,it,de,en --tag near --skip-search` reanalisa canais da série com limite de 35 dias (precisa de `data/supernatural/candidates-near.json`). Eles aparecem numa seção separada da página, com o motivo.
- Filtro de nicho (`supernaturalScore` em `scraper/niche.js`): ≥ 60% dos títulos precisam citar a série (Supernatural, Winchester, Castiel, Sam/Dean, "Nie z tego świata"...). "Sobrenatural" sozinho não conta, porque também é palavra comum de terror.

## Como funciona

1. **Busca** (`finder.js`): pesquisa termos de terror de cada idioma com os filtros do YouTube "este mês + vídeo + longo (>20 min / 4–20 min), ordenado por views" e "esta semana". Só entram vídeos com ≥ 1.000 views publicados há ≤ 4 semanas.
2. **Pré-filtro RSS**: abre o feed do canal no navegador, que traz as datas exatas dos últimos 15 uploads (incluindo shorts). Se algum upload tem mais de 21 dias, o canal é descartado.
3. **Análise do canal**: lê as abas Vídeos (ordenada por "Mais antigos"), Shorts e Sobre. O canal é descartado se tiver mais Shorts que vídeos longos.
4. **Desempenho**: soma de views dos vídeos longos ≥ 10K, ou pelo menos 1 vídeo com ≥ 5K.
5. **Página** (`build-html.js`): aplica o filtro de nicho (palavras-chave de terror nos títulos **originais**, vindos do RSS) e a detecção de idioma. Também remove duplicados, canais em outros idiomas e uploads em massa.

Os critérios ficam em `scraper/config.js`.

## Limitações

- **Data aproximada (~)**: em canais com mais de 15 uploads, a data do 1º vídeo vem do texto do YouTube ("3 weeks ago" = 21 a 27 dias). A página do vídeo, que teria a data exata, foi bloqueada pelo anti-bot do YouTube no servidor onde a coleta rodou. Rodando no seu computador, a data exata tende a funcionar.
- Os números são de uma foto no momento da coleta (veja "gerado em" no topo da página).
