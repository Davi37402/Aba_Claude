// Gera index.html com os canais validados em cards.
// Uso: node scraper/build-html.js   (NICHE=supernatural para o nicho Supernatural)
const fs = require('fs');
const path = require('path');
const cfg = require('./config');
const { nicheScore } = require('./niche');

const ROOT = path.join(__dirname, '..');
const DATA_DIR = cfg.niche === 'horror' ? path.join(ROOT, 'data') : path.join(ROOT, 'data', cfg.niche);
const CH_FILE = path.join(DATA_DIR, 'channels.json');
const data = fs.existsSync(CH_FILE) ? JSON.parse(fs.readFileSync(CH_FILE, 'utf8'))
  : { generatedAt: new Date().toISOString(), criteria: { maxFirstVideoAgeDays: cfg.maxFirstVideoAgeDays, ...cfg.performance, minLongVideoSeconds: cfg.minLongVideoSeconds }, channels: [] };
// Se existirem os arquivos de análise (checked-*.json), junta todos os aprovados (inclui duplicados p/ dedupe abaixo)
const checkedFiles = fs.existsSync(DATA_DIR) ? fs.readdirSync(DATA_DIR).filter((f) => /^checked(?!-near).*\.json$/.test(f)) : [];
if (checkedFiles.length) {
  data.channels = checkedFiles.flatMap((f) => Object.values(JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8'))))
    .filter((r) => r.status === 'ok');
}
// "Quase lá": canais analisados com limite de idade maior (MAX_AGE), em checked-near.json
const NEAR_FILE = path.join(DATA_DIR, 'checked-near.json');
if (fs.existsSync(NEAR_FILE)) {
  const main = new Set(data.channels.map((c) => c.href));
  for (const c of Object.values(JSON.parse(fs.readFileSync(NEAR_FILE, 'utf8')))) {
    // aprovados com limite maior, ou novos que só ficaram abaixo da meta de views
    const lowPerf = /^desempenho baixo/.test(c.reason || '') && c.longViews >= cfg.performance.minTotalViews / 2;
    if ((c.status === 'ok' || lowPerf) && !main.has(c.href)) data.channels.push({ ...c, near: true, nearReason: lowPerf ? 'abaixo da meta de views' : '' });
  }
}
data.criteria = { maxFirstVideoAgeDays: cfg.maxFirstVideoAgeDays, ...cfg.performance, minLongVideoSeconds: cfg.minLongVideoSeconds };
const LANG_LABEL = Object.fromEntries(Object.entries(cfg.languages).map(([k, v]) => [k, v.label]));

// Dados mínimos para a página
// Remove duplicados (mesmo canal achado por idiomas diferentes): fica o registro mais completo
const byUrl = {};
for (const c of data.channels) {
  const key = (c.handle || c.name || c.url).toLowerCase();
  const prev = byUrl[key];
  if (!prev || (prev.near && !c.near) || (prev.near === c.near && (c.originalTitles || []).length > (prev.originalTitles || []).length)) byUrl[key] = c;
}
data.channels = Object.values(byUrl);
// Data aproximada: veio do texto relativo ("3 weeks ago") porque a página do vídeo não pôde ser lida.
// Se o canal foi criado (Joined) há menos dias que isso, o 1º vídeo é limitado pela data de criação.
for (const c of data.channels) {
  if (c.firstVideoApprox === undefined) c.firstVideoApprox = Number.isInteger(c.firstVideoAgeDays) && c.firstVideoAgeDays % 7 === 0;
  const j = c.joined ? new Date(c.joined + ' UTC') : null;
  if (j && !isNaN(j)) {
    const jd = (Date.now() - j.getTime()) / 864e5;
    if (jd < c.firstVideoAgeDays) { c.firstVideoAgeDays = +jd.toFixed(1); c.firstVideoDate = j.toISOString(); c.viewsPerDay = Math.round(c.longViews / Math.max(1, jd)); }
  }
}
// Filtro de nicho
const { detectLang } = require('./lang');
const horror = data.channels.filter((c) => {
  // re-detecta o idioma com os títulos originais
  const titles = (c.originalTitles && c.originalTitles.length ? c.originalTitles : (c.videos || []).map((v) => v.title)).join(' ');
  c.language = detectLang(titles + ' ' + (c.description || ''), [c.language]);
  if (!LANG_LABEL[c.language]) { console.log(`  fora dos idiomas: ${c.name}`); return false; }
  // Upload em massa (dezenas de vídeos longos "publicados" em ~1 dia) não é crescimento orgânico
  if (c.firstVideoAgeDays < 2 && c.longCount > 30) { console.log(`  upload em massa: ${c.name} (${c.longCount} vídeos em ${c.firstVideoAgeDays}d)`); return false; }
  const h = nicheScore(cfg.niche, c);
  if (!h.isNiche) console.log(`  fora do nicho: ${c.name} (títulos do nicho: ${Math.round(h.titleRatio * 100)}%)`);
  return h.isNiche;
});
// Consistência de datas: 1º vídeo nunca mais novo que o vídeo mais antigo listado
for (const c of horror) {
  const gridMax = Math.max(0, ...(c.videos || []).map((v) => v.ageDays || 0));
  if (gridMax > c.firstVideoAgeDays + 1) { c.firstVideoAgeDays = gridMax; c.firstVideoDate = new Date(Date.now() - gridMax * 864e5).toISOString(); c.viewsPerDay = Math.round(c.longViews / gridMax); }
}
const channels = horror.map((c) => ({
  name: c.name, handle: c.handle, url: c.url, avatar: c.avatar, subs: c.subs, language: c.language,
  country: c.country, joined: c.joined, firstVideoDate: c.firstVideoDate, firstVideoAgeDays: c.firstVideoAgeDays,
  longCount: c.longCount, shortsCount: c.shortsCount, longViews: c.longViews, avgViews: c.avgViews,
  viewsPerDay: c.viewsPerDay, description: c.description, firstVideoApprox: !!c.firstVideoApprox,
  // quase lá: o 1º vídeo passou um pouco do limite
  nearReason: [c.firstVideoAgeDays > cfg.maxFirstVideoAgeDays + 0.99 ? '1º vídeo há ' + Math.round(c.firstVideoAgeDays) + ' dias' : '', c.nearReason].filter(Boolean).join(' · '),
  near: !!c.near || c.firstVideoAgeDays > cfg.maxFirstVideoAgeDays + 0.99,
  bestVideo: c.bestVideo && { title: c.bestVideo.title, url: c.bestVideo.url, views: c.bestVideo.views, thumb: c.bestVideo.thumb, duration: c.bestVideo.duration },
  videos: (c.videos || []).slice(0, 4).map((v) => ({ title: v.title, url: v.url, views: v.views, thumb: v.thumb, ago: v.ago, duration: v.duration }))
}));

const json = JSON.stringify({ generatedAt: data.generatedAt, criteria: data.criteria, langs: LANG_LABEL, channels })
  .replace(/</g, '\\u003c').replace(/\uFFFD/g, '');

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${cfg.title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Creepster&display=swap" rel="stylesheet">
<style>
:root{
  --bg:#f6f5f3; --surface:#ffffff; --surface-2:#f0eeea; --text:#1b1a19; --muted:#6b6762; --border:#e3dfd9;
  --accent:#b3261e; --accent-soft:#fbe9e7; --good:#1f7a4d; --chip:#efece7;
}
@media (prefers-color-scheme: dark){
  :root:not([data-theme="light"]){
    --bg:#0e0d0d; --surface:#181616; --surface-2:#211e1e; --text:#eeeae6; --muted:#9c958f; --border:#2d2928;
    --accent:#ef5350; --accent-soft:#2a1514; --good:#5fcf95; --chip:#262222;
  }
}
:root[data-theme="dark"]{
  --bg:#0e0d0d; --surface:#181616; --surface-2:#211e1e; --text:#eeeae6; --muted:#9c958f; --border:#2d2928;
  --accent:#ef5350; --accent-soft:#2a1514; --good:#5fcf95; --chip:#262222;
}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.5 Inter,system-ui,sans-serif}
a{color:inherit}
.wrap{max-width:1280px;margin:0 auto;padding:24px 16px 64px}
header h1{font-family:Creepster,Inter,sans-serif;font-weight:400;font-size:44px;letter-spacing:1px;margin:0;color:var(--accent)}
header p{margin:4px 0 0;color:var(--muted)}
.criteria{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 8px}
.criteria span{background:var(--chip);border:1px solid var(--border);border-radius:999px;padding:4px 12px;font-size:13px;color:var(--muted)}
.bar{position:sticky;top:0;z-index:5;background:var(--bg);padding:12px 0;display:flex;flex-wrap:wrap;gap:8px;align-items:center;border-bottom:1px solid var(--border);margin-bottom:20px}
.bar button,.bar select,.bar input{font:inherit;font-size:14px;border:1px solid var(--border);background:var(--surface);color:var(--text);border-radius:8px;padding:7px 12px;cursor:pointer}
.bar input{cursor:text;min-width:180px;flex:1;max-width:280px}
.bar button[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:#fff}
.bar .count{margin-left:auto;color:var(--muted);font-size:14px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:16px}
.card{background:var(--surface);border:1px solid var(--border);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.thumb{position:relative;display:block;aspect-ratio:16/9;background:var(--surface-2)}
.thumb img{width:100%;height:100%;object-fit:cover;display:block}
.thumb .dur{position:absolute;right:8px;bottom:8px;background:rgba(0,0,0,.8);color:#fff;font-size:12px;padding:2px 6px;border-radius:4px}
.thumb .badge{position:absolute;left:8px;top:8px;background:var(--accent);color:#fff;font-size:12px;font-weight:600;padding:3px 8px;border-radius:6px}
.body{padding:14px 16px 16px;display:flex;flex-direction:column;gap:12px;flex:1}
.ch{display:flex;gap:12px;align-items:center}
.ch img{width:48px;height:48px;border-radius:50%;object-fit:cover;background:var(--surface-2);flex:none}
.ch h2{font-size:16px;margin:0;line-height:1.25}
.ch h2 a{text-decoration:none}
.ch h2 a:hover{text-decoration:underline}
.ch small{color:var(--muted);display:block;font-size:13px}
.lang{margin-left:auto;font-size:12px;font-weight:600;background:var(--accent-soft);color:var(--accent);padding:3px 8px;border-radius:6px;white-space:nowrap}
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.stat{background:var(--surface-2);border-radius:10px;padding:8px 10px}
.stat b{display:block;font-size:17px;font-variant-numeric:tabular-nums}
.stat span{font-size:12px;color:var(--muted)}
.best{font-size:13px;color:var(--muted)}
.best a{color:var(--text);font-weight:500;text-decoration:none}
.best a:hover{text-decoration:underline}
.vids{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.vids a{display:block;aspect-ratio:16/9;border-radius:6px;overflow:hidden;background:var(--surface-2)}
.vids img{width:100%;height:100%;object-fit:cover;display:block}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--muted)}
.btn{background:var(--accent);color:#fff;text-decoration:none;font-weight:600;font-size:13px;padding:7px 12px;border-radius:8px}
.near-h{margin:40px 0 4px;font-size:22px}
.near-p{margin:0 0 16px;color:var(--muted)}
.card.is-near{opacity:.92}
.empty{padding:60px 0;text-align:center;color:var(--muted)}
@media (max-width:420px){.grid{grid-template-columns:1fr}header h1{font-size:34px}.bar .count{margin-left:0;width:100%}}
</style>
</head>
<body>
<div class="wrap">
<header>
  <h1>${cfg.title}</h1>
  <p id="sub"></p>
  <div class="criteria" id="criteria"></div>
</header>
<div class="bar">
  <div id="langs" style="display:flex;gap:6px;flex-wrap:wrap"></div>
  <select id="sort" aria-label="Ordenar">
    <option value="viewsPerDay">Views/dia</option>
    <option value="longViews">Total de views</option>
    <option value="avgViews">Média por vídeo</option>
    <option value="subs">Inscritos</option>
    <option value="firstVideoAgeDays">Mais novos</option>
  </select>
  <input id="q" type="search" placeholder="Buscar canal…">
  <span class="count" id="count"></span>
</div>
<div class="grid" id="grid"></div>
<section id="nearWrap" hidden>
  <h2 class="near-h">Quase lá</h2>
  <p class="near-p">Canais novos e focados na série que ficaram perto dos critérios: 1º vídeo há até 35 dias e/ou views um pouco abaixo da meta. Não entram na lista principal.</p>
  <div class="grid" id="nearGrid"></div>
</section>
</div>
<script>
const DATA = ${json};
const fmt = n => n >= 1e6 ? (n/1e6).toFixed(1).replace('.0','')+'M' : n >= 1e3 ? (n/1e3).toFixed(1).replace('.0','')+'K' : String(n||0);
const esc = s => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dt = s => s ? new Date(s).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'}) : '—';
let lang = 'all', sort = 'viewsPerDay', q = '';
try { const s = JSON.parse(localStorage.getItem('nf-state-${cfg.niche}')||'{}'); lang = s.lang||lang; sort = s.sort||sort; } catch {}

const MAIN = DATA.channels.filter(ch => !ch.near).length;
document.getElementById('sub').textContent = MAIN + ' canais validados' + (DATA.channels.length > MAIN ? ' + ' + (DATA.channels.length - MAIN) + ' quase lá' : '') + ' · gerado em ' + new Date(DATA.generatedAt).toLocaleString('pt-BR');
const c = DATA.criteria;
document.getElementById('criteria').innerHTML = [
  '1º vídeo há ≤ ' + c.maxFirstVideoAgeDays + ' dias',
  'Somente vídeos longos (≥ ' + Math.round(c.minLongVideoSeconds/60) + ' min)',
  '≥ ' + fmt(c.minTotalViews) + ' views totais ou 1 vídeo ≥ ' + fmt(c.minBestVideoViews),
  'Sem canais de Shorts',
  '~ = data aproximada (YouTube só mostra \"3 semanas atrás\")'
].map(t => '<span>'+esc(t)+'</span>').join('');

const langBox = document.getElementById('langs');
const counts = DATA.channels.reduce((a,ch) => (a[ch.language]=(a[ch.language]||0)+1, a), {});
[['all','Todos ('+DATA.channels.length+')'], ...Object.entries(DATA.langs).map(([k,v]) => [k, v+' ('+(counts[k]||0)+')'])].forEach(([k,label]) => {
  const b = document.createElement('button'); b.textContent = label; b.dataset.lang = k;
  b.onclick = () => { lang = k; render(); }; langBox.appendChild(b);
});
const sortSel = document.getElementById('sort'); sortSel.value = sort;
sortSel.onchange = () => { sort = sortSel.value; render(); };
document.getElementById('q').oninput = e => { q = e.target.value.toLowerCase(); render(); };

function card(ch) {
  const b = ch.bestVideo || {};
  return '<article class="card'+(ch.near?' is-near':'')+'">' +
    '<a class="thumb" href="'+esc(b.url)+'" target="_blank" rel="noopener"><img loading="lazy" src="'+esc(b.thumb)+'" alt="">' +
      '<span class="badge">'+fmt(b.views)+' views</span>' + (b.duration ? '<span class="dur">'+esc(b.duration)+'</span>' : '') + '</a>' +
    '<div class="body">' +
      '<div class="ch"><img loading="lazy" src="'+esc(ch.avatar)+'" alt="" referrerpolicy="no-referrer">' +
        '<div><h2><a href="'+esc(ch.url)+'" target="_blank" rel="noopener">'+esc(ch.name)+'</a></h2>' +
        '<small>'+esc(ch.handle)+(ch.country ? ' · '+esc(ch.country) : '')+'</small></div>' +
        '<span class="lang">'+esc(DATA.langs[ch.language]||ch.language)+'</span></div>' +
      '<div class="stats">' +
        '<div class="stat"><b>'+fmt(ch.subs)+'</b><span>inscritos</span></div>' +
        '<div class="stat"><b>'+fmt(ch.longViews)+'</b><span>views (longos)</span></div>' +
        '<div class="stat"><b>'+fmt(ch.viewsPerDay)+'</b><span>views/dia</span></div>' +
        '<div class="stat"><b>'+ch.longCount+'</b><span>vídeos longos</span></div>' +
        '<div class="stat"><b>'+fmt(ch.avgViews)+'</b><span>média/vídeo</span></div>' +
        '<div class="stat"><b>'+(ch.firstVideoApprox ? '~' : '')+Math.round(ch.firstVideoAgeDays)+'d</b><span>desde o 1º vídeo'+(ch.firstVideoApprox ? ' (aprox.)' : '')+'</span></div>' +
      '</div>' +
      (ch.near && ch.nearReason ? '<div class="best" style="color:var(--accent);font-weight:600">Quase lá: '+esc(ch.nearReason)+'</div>' : '') +
      '<div class="best">Melhor vídeo: <a href="'+esc(b.url)+'" target="_blank" rel="noopener">'+esc(b.title)+'</a></div>' +
      '<div class="vids">' + ch.videos.map(v => '<a href="'+esc(v.url)+'" target="_blank" rel="noopener" title="'+esc(v.title+' · '+fmt(v.views)+' views · '+v.ago)+'"><img loading="lazy" src="'+esc(v.thumb)+'" alt=""></a>').join('') + '</div>' +
      '<div class="foot"><span>1º vídeo: '+(ch.firstVideoApprox ? '~' : '')+dt(ch.firstVideoDate)+(ch.shortsCount ? ' · '+ch.shortsCount+' shorts' : '')+'</span>' +
      '<a class="btn" href="'+esc(ch.url)+'/videos" target="_blank" rel="noopener">Abrir canal</a></div>' +
    '</div></article>';
}
function render() {
  try { localStorage.setItem('nf-state-${cfg.niche}', JSON.stringify({lang, sort})); } catch {}
  langBox.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  let list = DATA.channels.filter(ch => (lang === 'all' || ch.language === lang) && (!q || (ch.name+' '+ch.handle).toLowerCase().includes(q)));
  list.sort((a,b) => sort === 'firstVideoAgeDays' ? a[sort]-b[sort] : b[sort]-a[sort]);
  const main = list.filter(ch => !ch.near), near = list.filter(ch => ch.near);
  document.getElementById('count').textContent = main.length + ' canais' + (near.length ? ' · ' + near.length + ' quase lá' : '');
  document.getElementById('grid').innerHTML = main.length ? main.map(card).join('') : '<div class="empty">Nenhum canal para esse filtro.</div>';
  document.getElementById('nearWrap').hidden = !near.length;
  document.getElementById('nearGrid').innerHTML = near.map(card).join('');
}
render();
</script>
</body>
</html>`;

fs.writeFileSync(path.join(ROOT, cfg.outPage), html);
console.log(`${cfg.outPage} gerado com ${channels.length} canais`);
