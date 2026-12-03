// Gera index.html com os canais validados em cards.
// Uso: node scraper/build-html.js
const fs = require('fs');
const path = require('path');
const NICHE = process.env.NICHE || (process.argv.includes('--niche') ? process.argv[process.argv.indexOf('--niche') + 1] : '');
const cfg = require(NICHE ? `./config-${NICHE}` : './config');
const nicheFn = cfg.nicheModule ? require(cfg.nicheModule).nicheScore : (c) => { const h = require('./niche').horrorScore(c); return { ...h, ok: h.isHorror }; };
const PAGE = cfg.page || { title: 'Niche Finder · Terror', nicheLabel: '', nicheStat: '' };

const ROOT = path.join(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data', cfg.dataSubdir || '');
const CH_FILE = path.join(DATA_DIR, 'channels.json');
const data = fs.existsSync(CH_FILE) ? JSON.parse(fs.readFileSync(CH_FILE, 'utf8')) : { generatedAt: new Date().toISOString(), criteria: { maxFirstVideoAgeDays: cfg.maxFirstVideoAgeDays, ...cfg.performance, minLongVideoSeconds: cfg.minLongVideoSeconds }, channels: [] };
const { detectLang } = require('./lang');
const LANG_LABEL = Object.fromEntries(Object.entries(cfg.languages).map(([k, v]) => [k, v.label]));
function prepare(dir, list) {
// Se existirem os arquivos de análise (checked-*.json), junta todos os aprovados (inclui duplicados p/ dedupe abaixo)
  const checkedFiles = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^checked.*\.json$/.test(f)) : [];
  if (checkedFiles.length || dir !== DATA_DIR) {
    list = checkedFiles.flatMap((f) => Object.values(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))))
      .filter((r) => r.status === 'ok');
  }
  
  // Dados mínimos para a página
  // Remove duplicados (mesmo canal achado por idiomas diferentes): fica o registro mais completo
  const byUrl = {};
  list = list.filter((c) => c.name);
  for (const c of list) {
    const key = (c.handle || c.name || c.url).toLowerCase();
    const prev = byUrl[key];
    if (!prev || (c.originalTitles || []).length > (prev.originalTitles || []).length) byUrl[key] = c;
  }
  list = Object.values(byUrl);
  // Data aproximada: veio do texto relativo ("3 weeks ago") porque a página do vídeo não pôde ser lida.
  // Se o canal foi criado (Joined) há menos dias que isso, o 1º vídeo é limitado pela data de criação.
  for (const c of list) {
    if (c.firstVideoApprox === undefined && !c.firstVideoSource) c.firstVideoApprox = Number.isInteger(c.firstVideoAgeDays) && c.firstVideoAgeDays % 7 === 0;
    const j = c.joined ? new Date(c.joined + ' UTC') : null;
    if (j && !isNaN(j)) {
      const jd = (Date.now() - j.getTime()) / 864e5;
      if (jd < c.firstVideoAgeDays) { c.firstVideoAgeDays = +jd.toFixed(1); c.firstVideoDate = j.toISOString(); c.viewsPerDay = Math.round(c.longViews / Math.max(1, jd)); }
    }
  }
  // Filtro de nicho: só canais de terror
  const horror = list.filter((c) => {
    // re-detecta o idioma com os títulos originais
    const titles = (c.originalTitles && c.originalTitles.length ? c.originalTitles : (c.videos || []).map((v) => v.title)).join(' ');
    c.language = detectLang(titles + ' ' + (c.description || ''), [c.language]);
    if (!LANG_LABEL[c.language]) { console.log(`  fora dos idiomas: ${c.name}`); return false; }
    // Upload em massa (dezenas de vídeos longos "publicados" em ~1 dia) não é crescimento orgânico
    if (cfg.rejectIfShortsExceedLongs && c.shortsCount > c.longCount) { console.log(`  canal de shorts: ${c.name}`); return false; }
    if (c.firstVideoAgeDays < 2 && c.longCount > 30) { console.log(`  upload em massa: ${c.name} (${c.longCount} vídeos em ${c.firstVideoAgeDays}d)`); return false; }
    const h = nicheFn(c);
    c.nicheRatio = h.titleRatio;
    c.mixed = !!h.mixed;
    if (!h.ok && !h.mixed) console.log(`  fora do nicho: ${c.name} (títulos do nicho: ${Math.round(h.titleRatio * 100)}%)`);
    return h.ok || h.mixed;
  });
  // Consistência de datas: 1º vídeo nunca mais novo que o vídeo mais antigo listado
  for (const c of horror) {
    const gridMax = Math.max(0, ...(c.videos || []).map((v) => v.ageDays || 0));
    if (gridMax > c.firstVideoAgeDays + 1 && c.firstVideoSource !== 'joined') { c.firstVideoAgeDays = gridMax; c.firstVideoDate = new Date(Date.now() - gridMax * 864e5).toISOString(); c.viewsPerDay = Math.round(c.longViews / gridMax); }
  }
  return horror;
}
const horror = prepare(DATA_DIR, data.channels);
// Canais "quase lá": passada relaxada (ex.: 1º vídeo ≤ 6 meses). Mostrados em seção separada, com o motivo.
const NEAR_DIR = cfg.nearMissSubdir ? path.join(ROOT, 'data', cfg.nearMissSubdir) : null;
const mainKeys = new Set(horror.map((c) => (c.handle || c.name).toLowerCase()));
const near = NEAR_DIR && fs.existsSync(NEAR_DIR) ? prepare(NEAR_DIR, []).filter((c) => !c.mixed && c.longViews >= 5000 && !mainKeys.has((c.handle || c.name).toLowerCase())) : [];
for (const c of near) {
  const why = [];
  if (c.firstVideoAgeDays > cfg.maxFirstVideoAgeDays || (c.firstVideoApprox && c.firstVideoAgeDays >= cfg.maxFirstVideoAgeDays)) why.push(c.firstVideoApprox ? `1º vídeo há ~${Math.round(c.firstVideoAgeDays / 30)}+ meses (sem data exata)` : `1º vídeo há ${Math.round(c.firstVideoAgeDays)} dias`);
  if (c.longViews < cfg.performance.minTotalViews && (c.bestVideo || {}).views < cfg.performance.minBestVideoViews) why.push('views abaixo do critério');
  c.nearMiss = why.join(' · ') || 'critério limítrofe';
}
horror.push(...near);
const channels = horror.map((c) => ({
  name: c.name, handle: c.handle, url: c.url, avatar: c.avatar, subs: c.subs, language: c.language,
  country: c.country, joined: c.joined, firstVideoDate: c.firstVideoDate, firstVideoAgeDays: c.firstVideoAgeDays,
  longCount: c.longCount, shortsCount: c.shortsCount, longViews: c.longViews, avgViews: c.avgViews,
  viewsPerDay: c.viewsPerDay, description: c.description, firstVideoApprox: !!c.firstVideoApprox, firstVideoSource: c.firstVideoSource || '', nicheRatio: c.nicheRatio, mixed: !!c.mixed, nearMiss: c.nearMiss || '',
  bestVideo: c.bestVideo && { title: c.bestVideo.title, url: c.bestVideo.url, views: c.bestVideo.views, thumb: c.bestVideo.thumb, duration: c.bestVideo.duration },
  videos: (c.videos || []).slice(0, 4).map((v) => ({ title: v.title, url: v.url, views: v.views, thumb: v.thumb, ago: v.ago, duration: v.duration }))
}));

const json = JSON.stringify({ generatedAt: data.generatedAt, criteria: data.criteria, langs: LANG_LABEL, page: PAGE, channels })
  .replace(/</g, '\\u003c').replace(/\uFFFD/g, '');

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${PAGE.title}</title>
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
.sec{font-size:22px;margin:40px 0 4px}.secp{color:var(--muted);margin:0 0 16px;font-size:14px}.why{font-size:12px;font-weight:600;color:var(--accent);background:var(--accent-soft);padding:6px 10px;border-radius:8px}
#mixed{min-width:0;flex:none;max-width:none}
.empty{grid-column:1/-1;padding:60px 0;text-align:center;color:var(--muted)}
@media (max-width:420px){.grid{grid-template-columns:1fr}header h1{font-size:34px}.bar .count{margin-left:0;width:100%}}
</style>
</head>
<body>
<div class="wrap">
<header>
  <h1>${PAGE.title}</h1>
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
  <label id="mixedBox" style="display:none;font-size:14px;color:var(--muted);gap:6px;align-items:center"><input type="checkbox" id="mixed"> Incluir canais mistos</label>
  <span class="count" id="count"></span>
</div>
<div class="grid" id="grid"></div>
<section id="nearSec" style="display:none"><h2 class="sec">Quase lá</h2><p class="secp">Canais focados em Supernatural que ficaram fora por pouco (1º vídeo há até 6 meses ou views abaixo do critério). O motivo aparece em cada card.</p><div class="grid" id="nearGrid"></div></section>
</div>
<script>
const DATA = ${json};
const fmt = n => n >= 1e6 ? (n/1e6).toFixed(1).replace('.0','')+'M' : n >= 1e3 ? (n/1e3).toFixed(1).replace('.0','')+'K' : String(n||0);
const esc = s => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dt = s => s ? new Date(s).toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'}) : '—';
let lang = 'all', sort = 'viewsPerDay', q = '', showMixed = false;
const nMixed = DATA.channels.filter(ch => ch.mixed && !ch.nearMiss).length;
const nNear = DATA.channels.filter(ch => ch.nearMiss).length;
if (nMixed) { const mb = document.getElementById('mixedBox'); mb.style.display = 'flex'; mb.lastChild.textContent = ' Incluir canais mistos (' + nMixed + ')'; document.getElementById('mixed').onchange = e => { showMixed = e.target.checked; render(); }; }
try { const s = JSON.parse(localStorage.getItem('nf-state-'+(DATA.page.title||''))||'{}'); lang = s.lang||lang; sort = s.sort||sort; } catch {}

document.getElementById('sub').textContent = (DATA.channels.length - nMixed - nNear) + ' canais validados' + (nMixed ? ' + ' + nMixed + ' mistos' : '') + (nNear ? ' + ' + nNear + ' quase lá' : '') + ' · gerado em ' + new Date(DATA.generatedAt).toLocaleString('pt-BR');
const c = DATA.criteria;
document.getElementById('criteria').innerHTML = [
  '1º vídeo há ≤ ' + c.maxFirstVideoAgeDays + ' dias',
  'Somente vídeos longos (≥ ' + Math.round(c.minLongVideoSeconds/60) + ' min)',
  '≥ ' + fmt(c.minTotalViews) + ' views totais ou 1 vídeo ≥ ' + fmt(c.minBestVideoViews),
  'Sem canais de Shorts',
  DATA.page.nicheLabel,
  DATA.page.nicheStat ? '≤ = canal criado nessa data (o 1º vídeo não pode ser anterior)' : '~ = data aproximada (YouTube só mostra \"3 semanas atrás\")'
].filter(Boolean).map(t => '<span>'+esc(t)+'</span>').join('');

const langBox = document.getElementById('langs');
const counts = DATA.channels.filter(ch => !ch.mixed && !ch.nearMiss).reduce((a,ch) => (a[ch.language]=(a[ch.language]||0)+1, a), {});
[['all','Todos ('+(DATA.channels.length - nMixed - nNear)+')'], ...Object.entries(DATA.langs).map(([k,v]) => [k, v+' ('+(counts[k]||0)+')'])].forEach(([k,label]) => {
  const b = document.createElement('button'); b.textContent = label; b.dataset.lang = k;
  b.onclick = () => { lang = k; render(); }; langBox.appendChild(b);
});
const sortSel = document.getElementById('sort'); sortSel.value = sort;
sortSel.onchange = () => { sort = sortSel.value; render(); };
document.getElementById('q').oninput = e => { q = e.target.value.toLowerCase(); render(); };

function card(ch) {
  const b = ch.bestVideo || {};
  return '<article class="card">' +
    '<a class="thumb" href="'+esc(b.url)+'" target="_blank" rel="noopener"><img loading="lazy" src="'+esc(b.thumb)+'" alt="">' +
      '<span class="badge">'+fmt(b.views)+' views</span>' + (ch.mixed ? '<span class="badge" style="top:auto;bottom:8px;background:#555">misto</span>' : '') + (b.duration ? '<span class="dur">'+esc(b.duration)+'</span>' : '') + '</a>' +
    '<div class="body">' +
      '<div class="ch"><img loading="lazy" src="'+esc(ch.avatar)+'" alt="" referrerpolicy="no-referrer">' +
        '<div><h2><a href="'+esc(ch.url)+'" target="_blank" rel="noopener">'+esc(ch.name)+'</a></h2>' +
        '<small>'+esc(ch.handle)+(ch.country ? ' · '+esc(ch.country) : '')+'</small></div>' +
        '<span class="lang">'+esc(DATA.langs[ch.language]||ch.language)+'</span></div>' +
      (ch.nearMiss ? '<div class="why">Fora por: '+esc(ch.nearMiss)+'</div>' : '') +
      '<div class="stats">' +
        '<div class="stat"><b>'+fmt(ch.subs)+'</b><span>inscritos</span></div>' +
        '<div class="stat"><b>'+fmt(ch.longViews)+'</b><span>views (longos)</span></div>' +
        '<div class="stat"><b>'+fmt(ch.viewsPerDay)+'</b><span>views/dia</span></div>' +
        '<div class="stat"><b>'+ch.longCount+'</b><span>vídeos longos</span></div>' +
        '<div class="stat"><b>'+fmt(ch.avgViews)+'</b><span>média/vídeo</span></div>' +
        '<div class="stat"><b>'+(ch.firstVideoApprox ? '~' : ch.firstVideoSource === 'joined' ? '≤' : '')+Math.round(ch.firstVideoAgeDays)+'d</b><span>desde o 1º vídeo'+(ch.firstVideoApprox ? ' (aprox.)' : '')+'</span></div>' +
      '</div>' +
      (DATA.page.nicheStat && ch.nicheRatio != null ? '<div class="best">'+Math.round(ch.nicheRatio*100)+'% dos '+esc(DATA.page.nicheStat)+'</div>' : '') +
      '<div class="best">Melhor vídeo: <a href="'+esc(b.url)+'" target="_blank" rel="noopener">'+esc(b.title)+'</a></div>' +
      '<div class="vids">' + ch.videos.map(v => '<a href="'+esc(v.url)+'" target="_blank" rel="noopener" title="'+esc(v.title+' · '+fmt(v.views)+' views · '+v.ago)+'"><img loading="lazy" src="'+esc(v.thumb)+'" alt=""></a>').join('') + '</div>' +
      '<div class="foot"><span>1º vídeo: '+(ch.firstVideoApprox ? '~' : ch.firstVideoSource === 'joined' ? 'após ' : '')+dt(ch.firstVideoDate)+(ch.shortsCount ? ' · '+ch.shortsCount+' shorts' : '')+(ch.joined ? '<br>Canal criado: '+esc(ch.joined) : '')+'</span>' +
      '<a class="btn" href="'+esc(ch.url)+'/videos" target="_blank" rel="noopener">Abrir canal</a></div>' +
    '</div></article>';
}
function render() {
  try { localStorage.setItem('nf-state-'+(DATA.page.title||''), JSON.stringify({lang, sort})); } catch {}
  langBox.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === lang));
  let all = DATA.channels.filter(ch => (showMixed || !ch.mixed) && (lang === 'all' || ch.language === lang) && (!q || (ch.name+' '+ch.handle).toLowerCase().includes(q)));
  all.sort((a,b) => sort === 'firstVideoAgeDays' ? a[sort]-b[sort] : b[sort]-a[sort]);
  const list = all.filter(ch => !ch.nearMiss), near = all.filter(ch => ch.nearMiss);
  document.getElementById('count').textContent = list.length + ' canais' + (near.length ? ' · ' + near.length + ' quase lá' : '');
  document.getElementById('grid').innerHTML = list.length ? list.map(card).join('') : '<div class="empty">Nenhum canal atende a todos os critérios para esse filtro.</div>';
  document.getElementById('nearSec').style.display = near.length ? '' : 'none';
  document.getElementById('nearGrid').innerHTML = near.map(card).join('');
}
render();
</script>
</body>
</html>`;

fs.writeFileSync(path.join(ROOT, cfg.outHtml || 'index.html'), html);
console.log(`${cfg.outHtml || 'index.html'} gerado com ${channels.length} canais`);
