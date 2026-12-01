// Renderiza um projeto em MP4 1920x1080.
// Uso: node scripts/render.mjs pasta_do_projeto/project.js saida.mp4 [--workers 4] [--from 0] [--to 120] [--fps 30]
// Precisa: Node 18+, ffmpeg no PATH e Playwright com Chromium (npx playwright install chromium).
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d; };
const projectJs = path.resolve(args[0]);
const out = path.resolve(args[1] || 'video.mp4');
const here = path.dirname(fileURLToPath(import.meta.url));
const player = path.resolve(here, '../engine/player.html');

// lê duração/fps/áudio do project.js sem executar o navegador
const P = (() => { const ctx = {}; new Function('window', fs.readFileSync(projectJs, 'utf8'))(ctx); return ctx.PROJECT; })();
const fps = +opt('fps', P.fps || 30);
const t0 = +opt('from', 0), t1 = +opt('to', P.duration);
const workers = +opt('workers', Math.max(1, Math.min(4, os.cpus().length)));
const f0 = Math.round(t0 * fps), f1 = Math.round(t1 * fps), total = f1 - f0;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'render-'));
const exe = process.env.PW_EXECUTABLE; // opcional: caminho de um Chromium já instalado

console.log(`Renderizando ${total} quadros (${t0}s–${t1}s) com ${workers} processo(s)…`);
const browser = await chromium.launch(exe ? { executablePath: exe } : {});
let done = 0; const started = Date.now();

async function renderPart(k) {
  const a = f0 + Math.floor(total * k / workers), b = f0 + Math.floor(total * (k + 1) / workers);
  const file = path.join(tmp, `part${k}.mp4`);
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  page.on('console', m => m.type() === 'warning' || m.type() === 'error' ? console.log('[página]', m.text()) : null);
  page.on('pageerror', e => console.log('[erro na página]', e.message));
  await page.goto('file://' + player + '?project=' + encodeURIComponent(projectJs));
  await page.waitForFunction('window.READY === true', null, { timeout: 120000 });
  const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = a; f < b; f++) {
    await page.evaluate(t => Engine.seek(t), f / fps);
    const buf = await page.screenshot({ type: 'jpeg', quality: 93 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if (++done % 150 === 0) {
      const el = (Date.now() - started) / 1000;
      console.log(`  ${done}/${total} quadros · ${(done / el).toFixed(1)} q/s · faltam ~${Math.round((total - done) / (done / el))}s`);
    }
  }
  ff.stdin.end();
  await new Promise((res, rej) => ff.on('close', c => c ? rej(new Error('ffmpeg ' + c)) : res()));
  await page.close();
  return file;
}

const parts = await Promise.all(Array.from({ length: workers }, (_, k) => renderPart(k)));
await browser.close();
fs.writeFileSync(path.join(tmp, 'list.txt'), parts.map(p => `file '${p}'`).join('\n'));

const audio = P.audio ? path.resolve(path.dirname(projectJs), P.audio) : null;
const mux = ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt')];
if (audio && fs.existsSync(audio)) mux.push('-ss', String(t0), '-t', String(t1 - t0), '-i', audio, '-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k');
mux.push('-c:v', 'copy', '-movflags', '+faststart', '-shortest', out);
await new Promise((res, rej) => spawn('ffmpeg', mux, { stdio: 'inherit' }).on('close', c => c ? rej(new Error('mux ' + c)) : res()));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`Pronto: ${out} (${((Date.now() - started) / 1000).toFixed(0)}s)`);
