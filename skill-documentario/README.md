# Skill: Edição estilo documentário

Edita vídeos para YouTube no estilo documentário sombrio e cinematográfico, a partir de **roteiro + narração**:
cartelas com brasa vermelha, Ken Burns em pinturas e fotos, legendas karaokê (palavra falada em laranja),
mapas animados, listas, tela dividida, gráficos e pop-up de inscrição.

## Instalação (uma vez)

1. **Node.js 18+** — https://nodejs.org
2. **ffmpeg** — Windows: `winget install ffmpeg` · macOS: `brew install ffmpeg` · Linux: `sudo apt install ffmpeg`
3. **Python 3.9+** e o transcritor:
   ```bash
   pip install faster-whisper
   ```
4. Dentro desta pasta:
   ```bash
   npm install
   npx playwright install chromium
   ```

### Instalar como skill do Claude Code
Copie esta pasta para `~/.claude/skills/edicao-documentario/` (todos os projetos) ou para
`.claude/skills/edicao-documentario/` dentro do seu projeto. Depois peça ao Claude, por exemplo:

> Edite este vídeo no estilo documentário: roteiro em `roteiro.txt`, narração em `narracao.wav`. Me mostre o storyboard antes de renderizar.

O Claude segue o fluxo do `SKILL.md`: transcreve → planeja as cenas → busca imagens → gera o storyboard para você aprovar → renderiza.

## Usar na mão (sem o Claude)
```bash
python3 scripts/transcribe.py projeto/narracion.wav projeto/palavras.json --lang es
python3 scripts/fetch_images.py projeto/consultas.json projeto/candidatas --n 3
node scripts/make_map.mjs projeto/mapa_in.json projeto/mapa.json        # se tiver mapa
python3 scripts/build_project.py projeto/cenas.json projeto/palavras.json projeto/project.js
node scripts/storyboard.mjs projeto/project.js projeto/storyboard
node scripts/render.mjs projeto/project.js projeto/video.mp4
```
Formato das cenas: `references/cenas.md`. Exemplo completo de 2 minutos: `templates/cenas.exemplo.json`.
Regras do estilo: `references/estilo.md`.

## Créditos e licenças
- As fontes Inter e Lora estão na licença SIL Open Font License (arquivos em `engine/fonts/`).
- Mapas: dados Natural Earth (domínio público) via pacote `world-atlas`.
- Imagens: o buscador só traz licenças que permitem uso comercial. **Sempre** coloque o conteúdo de
  `creditos.json` na descrição do vídeo (autor, licença e link de cada imagem).
