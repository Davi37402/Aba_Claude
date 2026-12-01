# Formato do `cenas.json`

O `cenas.json` descreve o vídeo inteiro. `scripts/build_project.py` transforma esse arquivo
(mais a transcrição) no `project.js` que o motor renderiza.

## Campos gerais
```json
{
  "fps": 30,
  "lang": "es",                 // es | pt | en — idioma do botão do pop-up de inscrição
  "audio": "narracion.wav",     // relativo à pasta do cenas.json; a duração do vídeo = duração do áudio
  "fade": 0.3,                  // fusão padrão entre cenas (s)
  "captionWords": 5,            // máx. de palavras por bloco de legenda
  "lead": 0.12,                 // a cena começa X s antes da palavra-gatilho
  "fadeIn": 0.6, "fadeOut": 1.2,
  "overlays": [ { "type": "subscribe", "start": "cereales", "dur": 5.4, "name": "Nome do canal", "logo": "img/logo.png", "handle": "@canal" } ],  // pode haver vários; start = segundos ou palavra-gatilho; logo redonda (sem logo usa "initials")
  "scenes": [ ... ]
}
```

## Tempos por palavra-gatilho
- `"start": "el frío"` → a cena começa quando essas palavras são faladas (busca a primeira ocorrência **depois da cena anterior**). Use 1–3 palavras únicas do início da frase.
- `"start": 0` (número) → segundos absolutos.
- Dentro da cena, `"at"`: palavra (ex.: `"nevera"`) ou número de segundos **desde o início da cena**.
- `"strike": "+0.7"` → 0,7 s depois do próprio item aparecer.
- Se a palavra não for encontrada, o script para e avisa. Confira a grafia na transcrição (`palavras.json`).

## Campos comuns a todas as cenas
| campo | o que faz |
|---|---|
| `start` | início (palavra-gatilho ou segundos). O fim é o início da próxima cena. |
| `type` | `image`, `title`, `list`, `map`, `split`, `bars`, `quote` |
| `tag` | etiqueta no topo central (opcional) |
| `fade` | fusão de entrada própria (s) |
| `dip` | entra por mergulho no preto com essa duração (s), ex. 0.7 |

## Tipos

### image — foto/pintura com Ken Burns
```json
{"start": "afuera", "type": "image", "src": "img/campos.jpg", "tag": "Salterio de Luttrell · c. 1330",
 "kb": {"from": [1.12, 3, 0], "to": [1.12, -3, 0]},
 "effect": "smoke", "smoke": {"x": 50, "y": 85}}
```
- `kb.from/to = [escala, deslocamento X %, deslocamento Y %]`. Zoom-in: `[1.0,0,0]→[1.1,0,0]`. Pan: mesma escala ≥1.1 e X de +3 a −3.
- X positivo move a imagem para a direita (mostra o lado esquerdo); **Y negativo sobe a imagem (mostra a parte de baixo)**, Y positivo mostra o topo.
- Deslocamento máximo sem borda preta: `(1 − 1/escala) / 2 × 100` (escala 1.2 → 8%; 1.5 → 16%; 1.6 → 18%).
- Imagem com texto/margem no topo (manuscritos): escala maior e Y negativo para esconder.
- **Imagem vertical** (páginas de manuscrito, retratos): o corte 16:9 mostra só a faixa do meio. Use `"pos": [70, 90]` dentro de `kb` para escolher a faixa vertical (0 = topo, 100 = base) e fazer um *tilt* lento de 70% até 90%. Ex.: camponeses na base de uma página de calendário.
- `effect: "smoke"` — fumaça animada em código saindo do ponto `x,y` (% da tela).
- `effect: "fire"`, `"fire": {"x": 50, "y": 92, "w": 520}` — fogo de lareira animado em código (chamas, brasas, luz tremulando e fumaça). Com `"pot": true` desenha um caldeirão borbulhando sobre o fogo. Sem `src`, o fundo é escuro com brasa; com `src` + `"dim": 0.7`, o fogo aparece sobre a foto escurecida.
- Use essas animações quando não houver boa imagem livre para a cena (interiores, objetos do dia a dia).

### title — cartela
```json
{"start": "alrededor", "type": "title", "kicker": "Inglaterra", "title": "Año 1300", "sub": "plena Edad Media"}
```
- Quebra de linha com `\n`. `size` opcional (px).
- Número contando (estilo "417 °C" da referência): `"count": {"from": 0, "to": 80, "suffix": "%", "at": "80", "dur": 1.4}` — o título vira o número animado; `prefix`, `decimals` opcionais.
- Sobre imagem escurecida: `"under": { cena image ou split }, "dim": 0.7`.

### list — lista empilhada
```json
{"start": "no tienes", "type": "list", "kicker": "Lo que no existía", "items": [
  {"text": "Nevera", "at": "nevera", "strike": "+0.7"},
  {"text": "Supermercado", "at": "supermercado"}]}
```

### map — mapa com zoom e pinos
1. Gere o mapa: `node scripts/make_map.mjs mapa_in.json mapa.json` com
   `{"bbox": [lonMin, latMin, lonMax, latMax], "detail": "10m", "pins": [{"id": "aldea", "lon": -2.63, "lat": 52.47}]}`.
   O script imprime as coordenadas em pixels de cada pino (tela 1920×1080 do enquadramento inteiro).
2. Na cena:
```json
{"start": "a pocos", "type": "map", "map": "mapa.json", "tag": "A pocos kilómetros",
 "cam": {"from": [1.6, 1000, 720], "to": [9, 1042, 777], "at": 0, "dur": 1.6},
 "labels": [{"text": "Inglaterra", "xy": [1080, 680], "until": 0.5}],
 "pins": [{"id": "aldea", "label": "Aldea", "at": 1.0}, {"id": "castillo", "label": "Castillo", "sub": "el señor", "at": "distancia", "side": "left"}],
 "route": {"from": "aldea", "to": "castillo", "at": 1.2, "dur": 0.6}}
```
- `cam = [zoom, centroX, centroY]` em pixels do mapa. Para mirar num pino, use as coordenadas impressas pelo make_map.
- `side: "left"` põe a etiqueta à esquerda do pino (evita sobreposição).

### split — tela dividida
```json
{"start": "ambas", "type": "split", "tag": "Año 1300",
 "left": {"src": "img/familia.jpg", "label": "Campesino"}, "right": {"src": "img/banquete.jpg", "label": "Señor"}}
```
`"static": true` desliga a animação de entrada (útil como `under` de uma cartela).

### bars — comparação animada
```json
{"start": "también estaba", "type": "bars", "legend": ["Campesino", "Señor"], "rows": [
  {"label": "Cantidad", "a": 32, "b": 92, "at": "cantidad"}]}
```
`a`/`b` = largura das barras em %. Se não houver dado real, deixe claro que é ilustrativo (sem números na tela).
- Barra única com valor (dado real): `{"label": "1316", "a": 47, "value": "−47%", "at": "47", "color": "#c8452f"}` — omita `b`. Use `"tag"` para o título do gráfico.

### quote — citação em serifa itálica
```json
{"start": "el señor hizo", "type": "quote", "text": "“O Senhor fez chover enxofre e fogo…”", "ref": "Génesis 19:24",
 "under": {"type": "image", "src": "img/textura.jpg"}}
```
