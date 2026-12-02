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

## Perfil Supernatural (série de TV)

O mesmo scraper tem um perfil para canais **sobre a série Supernatural** (Sam & Dean Winchester) com o **1º vídeo há ≤ 90 dias**. O resultado fica em **`supernatural.html`**.

```bash
NICHE=supernatural LANGS="pt es fr de en" ./scraper/run-all.sh   # ou:
NICHE=supernatural node scraper/finder.js --langs pt --tag pt
NICHE=supernatural node scraper/build-html.js                   # só regenera supernatural.html
```

- Critérios em `scraper/config-supernatural.js`: ≥ 20K views em vídeos longos ou 1 vídeo ≥ 10K, sem canais de Shorts.
- Nicho (`scraper/niche-supernatural.js`): ≥ 50% dos títulos sobre a série (Winchester, Castiel, "Supernatural 2x05" etc.). Novelas indianas "Supernatural Drama" e Winchester Mystery House ficam de fora. Canais com 25–49% aparecem como **mistos**, ocultos por padrão.
- Data do 1º vídeo: vem do RSS (exata) quando o canal tem < 15 uploads. Se não, usa a data de criação do canal quando ela é ≤ 90 dias (o 1º vídeo não pode ser anterior). Fora isso, usa o texto relativo do YouTube, e "3 months ago" é recusado por não dar para garantir os 90 dias.
- Dados em `data/supernatural/`.
