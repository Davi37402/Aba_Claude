// Gera um storyboard (HTML + imagens) com um quadro real de cada cena, para aprovação antes do render.
// Uso: node scripts/storyboard.mjs pasta/project.js pasta_saida
// Saída: pasta_saida/storyboard.html e pasta_saida/quadros/cena_XX.jpg
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [projectJs, outDir] = process.argv.slice(2).map(p => path.resolve(p));
const here = path.dirname(fileURLToPath(import.meta.url));
const player = path.resolve(here, '../engine/player.html');
const P = (() => { const c = {}; new Function('window', fs.readFileSync(projectJs, 'utf8'))(c); return c.PROJECT; })();
fs.mkdirSync(path.join(outDir, 'quadros'), { recursive: true });

const browser = await chromium.launch(process.env.PW_EXECUTABLE ? { executablePath: process.env.PW_EXECUTABLE } : {});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', e => console.log('[erro na página]', e.message));
await page.goto('file://' + player + '?project=' + encodeURIComponent(projectJs));
await page.waitForFunction('window.READY === true', null, { timeout: 120000 });

const fmt = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rows = [];
for (let i = 0; i < P.scenes.length; i++) {
  const s = P.scenes[i], end = P.scenes[i + 1]?.start ?? P.duration, dur = end - s.start;
  const t = s.start + Math.min(Math.max(dur * .7, .6), dur - .05);     // quadro com tudo já na tela
  await page.evaluate(t => Engine.seek(t), t);
  const file = `quadros/cena_${String(i + 1).padStart(2, '0')}.jpg`;
  await page.screenshot({ path: path.join(outDir, file), type: 'jpeg', quality: 82 });
  const said = P.words.filter(w => w[0] >= s.start - .05 && w[0] < end - .05).map(w => w[2]).join(' ');
  const what = s.type === 'image' ? `Imagem: ${s.src}` : s.type === 'title' ? `Cartela: ${(s.title || '').replace(/\n/g, ' ')}`
    : s.type === 'list' ? `Lista: ${s.items.map(x => x.text).join(' / ')}` : s.type;
  const cam = s.kb ? `Ken Burns ${s.kb.from[0]}→${s.kb.to[0]} (x ${s.kb.from[1]}→${s.kb.to[1]})` : s.cam ? `Zoom do mapa ${s.cam.from[0]}×→${s.cam.to[0]}×` : '';
  rows.push(`<article><img src="${file}" loading="lazy"><div><h3>${i + 1}. ${esc(what)} <small>${fmt(s.start)}–${fmt(end)} · ${dur.toFixed(1)} s</small></h3>
<p class="vo">“${esc(said)}”</p><p>${s.tag ? `<b>Etiqueta:</b> ${esc(s.tag)} · ` : ''}${cam ? `<b>Câmera:</b> ${esc(cam)} · ` : ''}<b>Entrada:</b> ${s.dip ? `mergulho no preto ${s.dip}s` : i ? `fusão ${s.fade ?? P.fade ?? .3}s` : 'abre do preto'}</p></div></article>`);
  process.stdout.write(`\r  cena ${i + 1}/${P.scenes.length}`);
}
await browser.close();
fs.writeFileSync(path.join(outDir, 'storyboard.html'), `<!doctype html><meta charset="utf-8"><title>Storyboard</title>
<style>body{background:#15100d;color:#f3e9dc;font:16px/1.5 system-ui,sans-serif;margin:0;padding:32px max(4vw,16px)}h1{margin:0 0 6px}
article{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:24px;padding:20px 0;border-top:1px solid #3a2c22}
img{width:100%;border-radius:8px;display:block}h3{margin:0 0 6px;font-size:19px}small{color:#f2a127;font-family:monospace;margin-left:8px}
.vo{font-style:italic;color:#e8dccb}@media(max-width:760px){article{grid-template-columns:1fr}}</style>
<h1>Storyboard</h1><p>${P.scenes.length} cenas · ${P.duration.toFixed(1)} s · quadros gerados pelo próprio motor de render</p>${rows.join('\n')}`);
console.log(`\nStoryboard: ${path.join(outDir, 'storyboard.html')}`);
