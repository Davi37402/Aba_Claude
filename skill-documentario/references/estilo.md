# Estilo de edição — regras extraídas do vídeo de referência

Vídeo analisado: documentário narrado de ~11 min (tema histórico/mistério), 30 fps.
Medições feitas quadro a quadro. Use estas regras como padrão; só mude se o usuário pedir.

## 1. Ritmo e troca de câmera
- **Quase nenhum corte seco.** Só 27 mudanças bruscas em 11 min. Todas as trocas de plano são **fusão (crossfade) de 0,3 s** (8–10 quadros).
- **Duração de cada plano: 3–9 s.** Média de ~5 s. Cartelas de título podem ficar 5–9 s, enquanto a narração continua por baixo.
- **A troca acontece no início da frase ou na palavra-chave**, nunca no meio de uma palavra. Corte ~0,1 s antes da palavra (`lead` = 0,12 s).
- **Mudança de "lado" da história** (ex.: "Agora imagine uma cena completamente diferente") usa **mergulho no preto** de 0,6–0,8 s (`"dip": 0.7`).
- Composição típica de 2 minutos: ~45% imagens/pinturas, ~35% cartelas de texto, ~20% animações (mapas, listas, gráficos).

## 2. Câmera nas imagens (Ken Burns)
- **Nada fica parado.** Toda foto/pintura tem zoom lento de 4–14% ou pan lateral durante o plano.
- Alterne a direção: zoom-in → pan → zoom-out → pan contrário. Nunca dois planos seguidos com o mesmo movimento.
- Zoom-out revela a cena (bom para "imagine…"); zoom-in dramatiza (bom para detalhes, perigo, revelação).
- Correção de cor: dessaturado (~78%), levemente sépia, contraste +6%, brilho −10%.
- **Vinheta escura forte** nas bordas de toda imagem + **grão de filme** sutil no vídeo inteiro.

## 3. Cartelas de título (a marca registrada do estilo)
- Fundo quase preto (#0e0a08) com **brasa vermelha** (#7c2613) subindo da base e **poeira flutuando**.
- Título: Inter Black (900), MAIÚSCULO, creme (#f4e7d2), 118–150 px em 1080p, 1–2 linhas.
- **Kicker** (linha pequena acima): laranja (#f2a127), 30 px, espaçamento largo, ex.: "SIGLO I", "2021", "LA DIETA CAMPESINA".
- **Subtítulo** (abaixo): cinza (#bcab97), 34 px, minúsculo, explica o título ("que isso aconteceu de verdade").
- Entrada: fade + leve escala 96,5%→100% em 0,5 s; depois cresce muito devagar.
- Texto curto e de impacto: **2–5 palavras**. Números grandes funcionam muito bem ("−165 m", "4.000 AÑOS", "417 °C").
- Perguntas e revelações vão **sobre a imagem escurecida** em vez do fundo de brasa (`"under": {...}, "dim": 0.7`).

## 4. Listas empilhadas
- 3–4 itens MAIÚSCULOS, centralizados, com kicker laranja em cima ("AS PROVAS DO ESTUDO").
- **Cada item aparece no momento em que é falado.**
- Variação: itens riscados com traço laranja ("o que NÃO existia").

## 5. Legendas (karaokê)
- Sempre visíveis, embaixo, centralizadas, Inter ExtraBold 48 px, MAIÚSCULAS, brancas com sombra.
- Blocos de **3–6 palavras** (quebra em ponto final, vírgula com ≥3 palavras, ou pausa > 0,5 s).
- **A palavra sendo falada fica laranja** — sincronizada pela transcrição palavra a palavra.

## 6. Etiquetas
- Caixinha escura no topo central dizendo **o que é a imagem**: "A MULHER DE LÓ", "GÊNESIS", "SALTERIO DE LUTTRELL · c. 1330", "TUNGUSKA, 1908".
- Use quando a imagem for uma fonte histórica, lugar ou pessoa específica. Não use em toda cena.

## 7. Mapas animados
- Mar quase preto azulado, terra marrom-escura, contorno fino.
- A câmera **aproxima** (zoom 1,5× → 9×) até o local; **pinos** com etiqueta surgem quando o lugar é citado; linha tracejada laranja liga lugares.
- Etiqueta do pino: caixa escura, nome em MAIÚSCULO + linha cinza menor.

## 8. Elementos de engajamento
- **Pop-up "inscreva-se"** pequeno no canto inferior esquerdo, ~5 s, perto dos 40–50 s: avatar, nome do canal, botão vermelho que vira cinza com um clique do cursor, sino.
- Final: cartela "COMENTE AQUI EMBAIXO" com a pergunta do vídeo + "ASSISTA TAMBÉM" + "INSCREVA-SE".

## 9. Estrutura do roteiro (padrão da referência)
1. **Gancho imersivo em 2ª pessoa** ("Imagine que você mora…") com detalhes sensoriais.
2. **Virada/choque** em cartela ("O CÉU ACENDE").
3. **Promessa** ("no final do vídeo eu vou te mostrar…") para segurar retenção.
4. Contexto → evidências (listas, números, mapas) → contraste → revelação.
5. Frases curtas. Uma ideia por frase. Pergunta retórica antes de cada bloco novo.
6. Fecha com pergunta para os comentários + próximo vídeo.

## 10. Imagens
- Prefira **fontes de época** (iluminuras, pinturas, gravuras) + **fotos reais de lugares**. Nada de imagem gerada com aparência falsa de documento histórico.
- Só licenças que permitem uso comercial (domínio público, CC0, CC BY, CC BY-SA). Os créditos ficam em `creditos.json` — cole na descrição do vídeo.
- Imagem retrato (vertical) funciona com zoom maior (escala ≥1,2) e pan vertical.
