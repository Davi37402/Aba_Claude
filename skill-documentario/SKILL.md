---
name: edicao-documentario
description: Edita vídeos de YouTube no estilo documentário sombrio e cinematográfico (cartelas com brasa vermelha, Ken Burns em pinturas e fotos, legendas karaokê com palavra laranja, mapas animados, listas e gráficos em código, pop-up de inscrição) a partir de um roteiro e de uma narração. Use quando o usuário pedir para editar, montar ou renderizar um vídeo de canal de história/curiosidades/mistério, fazer storyboard de um roteiro narrado, ou replicar esse estilo de edição.
---

# Edição estilo documentário

Transforma **roteiro + narração** num vídeo 1920×1080 pronto para o YouTube, replicando um estilo
de edição medido quadro a quadro num vídeo de referência. Leia `references/estilo.md` antes de planejar
qualquer cena: ali estão as regras de ritmo, câmera, tipografia e cores.

## O que o usuário entrega
- Roteiro (.txt) e narração (.wav/.mp3). Opcional: nome, @ e iniciais do canal (pop-up de inscrição).

## Fluxo (sempre nesta ordem)

### 1. Preparar o projeto
Crie uma pasta do projeto (ex.: `projetos/meu-video/`) com `img/` dentro, e copie a narração para ela.
Confira as dependências (`README.md`): Node 18+, ffmpeg, Python 3 com `faster-whisper`, Playwright com Chromium.

### 2. Transcrever com tempo por palavra
```bash
python3 scripts/transcribe.py projetos/meu-video/narracion.wav projetos/meu-video/palavras.json --lang es
```
As legendas karaokê e a sincronia das cenas vêm daqui. Confira se nomes próprios saíram certos e corrija no JSON se precisar.

### 3. Planejar as cenas → `cenas.json`
Escreva `projetos/meu-video/cenas.json` seguindo `references/cenas.md` (formato e exemplos) e `templates/cenas.exemplo.json` (2 min completos).
Para vídeos longos (10–20 min, 150+ cenas) gere o JSON com um script como `templates/gerar_cenas.exemplo.py` (vídeo de 19 min, 182 cenas): funções curtas `I()`, `T()`, `L()`, `MAP()`, `SPLIT()`, `FIRE()`, alternância automática de câmera, tilt para páginas verticais e troca automática por imagens substitutas quando um download falha. Depois do build, confira planos > 11 s ou < 1,8 s e divida/junte.
Regras de planejamento:
- Um plano novo a cada **3–9 s** (média ~5 s); troque no início de frase, usando **palavras-gatilho** em `start`.
- Misture: ~45% imagens com Ken Burns, ~35% cartelas/listas, ~20% animações (mapa, tela dividida, barras, fumaça).
- Cartela quando a frase for **virada, número, data, pergunta ou conclusão** — título de 2–5 palavras + kicker.
- Lista quando a narração **enumera** (cada item aparece na palavra falada).
- Mapa quando um **lugar ou distância** é citado. Tela dividida para **contraste** entre dois lados.
- `dip` (mergulho no preto) só na grande mudança de lado da história.
- Alterne os movimentos de câmera; nunca dois planos seguidos com o mesmo movimento.
- Pop-up de inscrição entre 40 s e 50 s, durante uma cartela ou lista (não sobre rosto ou texto importante). Em vídeos longos, repita no final ("acompáñanos…").
- Números e porcentagens citados viram cartela com contador (`count`); quedas/comparações com dado real viram barras com valor.
- Taglines no **mesmo idioma da narração**.

### 4. Imagens
1. Monte `consultas.json` com `{"id_da_cena": "termo de busca em inglês"}`. Prefira fontes de época (iluminuras, pinturas, gravuras de museus) e fotos reais de lugares. Termos específicos funcionam melhor ("Luttrell Psalter", "Tacuinum sanitatis", nome do castelo).
2. `python3 scripts/fetch_images.py consultas.json projetos/meu-video/candidatas --n 3`
3. **Olhe as candidatas** (abra as imagens) e escolha a melhor de cada cena; copie para `img/` com o nome usado no cenas.json. Descarte imagens com texto moderno, marca d'água, baixa resolução ou anacronismo grosseiro.
4. O `creditos.json` traz autor e licença — inclua na descrição do vídeo.
- Se a API devolver erro 429 (limite de requisições), o script espera sozinho; se persistir, troque a fonte com `--fonte commons` ou rode de novo mais tarde (ele pula o que já baixou).
- **Fontes** (`--fonte`): `commons` (Wikimedia, maior acervo), `cleveland` (Cleveland Museum of Art, CC0) e `aic` (Art Institute of Chicago, domínio público) — museus não limitam pedidos e têm manuscritos, gravuras (Dürer, Bruegel) e pinturas. Combine as três para ter variedade: meta de **1 imagem diferente a cada ~25–30 s de vídeo**, cada imagem no máximo 3–4 vezes.
- Busca em museus traz obras de outras épocas: revise o contact sheet e descarte anacronismos fortes (ex.: pintura do séc. XIX num vídeo medieval).
- Vídeo longo: use poucas imagens fortes reaproveitadas com enquadramentos diferentes (a referência faz isso) e complete com cartelas, listas, mapas e animações de fogo/fumaça.

### 5. Mapas (se houver cena `map`)
```bash
node scripts/make_map.mjs projetos/meu-video/mapa_in.json projetos/meu-video/mapa.json
```
Use as coordenadas de pixel impressas para mirar a câmera (`cam.to`) nos pinos.

### 6. Montar o projeto
```bash
python3 scripts/build_project.py projetos/meu-video/cenas.json projetos/meu-video/palavras.json projetos/meu-video/project.js
```
Mostra o início de cada cena em segundos. Se uma palavra-gatilho não for achada, ajuste-a.

### 7. Storyboard para aprovação (obrigatório antes do render)
```bash
node scripts/storyboard.mjs projetos/meu-video/project.js projetos/meu-video/storyboard
```
Entregue `storyboard/storyboard.html` ao usuário: um quadro real de cada cena com tempo, fala, câmera e transição.
**Não renderize antes do usuário aprovar.**

### 8. Teste e render
```bash
# teste curto (ex.: 2 minutos)
node scripts/render.mjs projetos/meu-video/project.js projetos/meu-video/teste.mp4 --from 0 --to 120
# vídeo completo
node scripts/render.mjs projetos/meu-video/project.js projetos/meu-video/final.mp4
```
~14 quadros/s com 4 processos (≈ 4–5 min por minuto de vídeo). Prévia ao vivo com áudio: abra
`engine/player.html?project=/caminho/absoluto/project.js&preview=1` no Chrome e clique na tela.

### 9. Conferir antes de entregar
Extraia quadros do MP4 (`ffmpeg -ss T -i final.mp4 -frames:v 1 q.jpg`) nas trocas de cena e confira:
legenda legível e sincronizada, nenhum texto sobreposto, imagem sem bordas pretas no zoom, áudio do começo ao fim.
Em vídeos longos, extraia quadros **espalhados até o último minuto** (legendas e pop-up precisam aparecer também no fim).

## Estrutura
- `engine/` — motor (player.html, engine.js, style.css, fontes Inter e Lora com licença OFL)
- `scripts/` — transcribe.py, fetch_images.py, make_map.mjs, build_project.py, storyboard.mjs, render.mjs
- `references/estilo.md` — regras do estilo · `references/cenas.md` — formato das cenas
- `templates/cenas.exemplo.json` — exemplo completo de 2 min (aldeia × castelo, narração em espanhol)

## Personalizar
Cores e fontes: variáveis no topo de `engine/style.css`. Novos tipos de cena: adicione uma função em `TYPES`
no `engine/engine.js` que recebe `(el, spec)` e devolve `draw(tempoLocal, duracao, tempoAbsoluto)`. Ela
precisa ser **determinística**: o mesmo tempo sempre desenha o mesmo quadro.
