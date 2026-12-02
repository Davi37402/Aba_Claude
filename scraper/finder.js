// Niche Finder de Terror — scraper via navegador (Playwright), sem API do YouTube.
// Uso: node scraper/finder.js [--langs pt,es] [--fresh]
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
// NICHE=supernatural (ou --niche supernatural) usa scraper/config-supernatural.js
const NICHE = process.env.NICHE || (process.argv.includes('--niche') ? process.argv[process.argv.indexOf('--niche') + 1] : '');
const cfg = require(NICHE ? `./config-${NICHE}` : './config');
const SLACK = cfg.relativeSlackDays ?? 6;
const nicheTitle = cfg.nicheModule ? require(cfg.nicheModule).isSpnTitle : null;
const { detectLang } = require('./lang');

const DATA_DIR = path.join(__dirname, '..', 'data', cfg.dataSubdir || '');
const args = process.argv.slice(2);
const argVal = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
// --tag xx usa arquivos de dados separados (permite rodar idiomas em paralelo)
const TAG = argVal('--tag') ? '-' + argVal('--tag') : '';
const CAND_FILE = path.join(DATA_DIR, `candidates${TAG}.json`);
const CHECK_FILE = path.join(DATA_DIR, `checked${TAG}.json`);
const OUT_FILE = path.join(DATA_DIR, 'channels.json');
const LANGS = (argVal('--langs') || Object.keys(cfg.languages).join(',')).split(',');
const FRESH = args.includes('--fresh');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const load = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const save = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 2));

// ---------- parsing helpers (interface em inglês: hl=en) ----------
function parseCount(t) {
  if (!t) return 0;
  t = t.replace(/,/g, '').trim();
  if (/^no /i.test(t)) return 0;
  const m = t.match(/([\d.]+)\s*([KMB])?/i);
  if (!m) return 0;
  const mult = { K: 1e3, M: 1e6, B: 1e9 }[(m[2] || '').toUpperCase()] || 1;
  return Math.round(parseFloat(m[1]) * mult);
}
// "3 weeks ago", "2w ago", "Streamed 5 days ago", "1mo ago"
function parseAgoDays(t) {
  if (!t) return null;
  // a ordem importa: "mo" (mês) precisa vir antes de "m"/"min" (minuto)
  const m = t.match(/(\d+)\s*(years?|yrs?|y|months?|mo|weeks?|wks?|w|days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\s+ago/i);
  if (!m) return null;
  const n = +m[1]; const u = m[2].toLowerCase();
  if (u === 'mo' || u.startsWith('month')) return n * 30;
  if (u === 'y' || u.startsWith('year')) return n * 365;
  if (u === 'w' || u.startsWith('week')) return n * 7;
  if (u === 'd' || u.startsWith('day')) return n;
  return 0; // horas/minutos/segundos
}
function parseDuration(t) {
  if (!t) return 0;
  const m = t.trim().match(/^(\d+):(\d{2})(?::(\d{2}))?$/);
  if (!m) return 0;
  return m[3] ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : (+m[1]) * 60 + (+m[2]);
}

async function newContext(browser) {
  const ctx = await browser.newContext({
    locale: 'en-US',
    viewport: { width: 1366, height: 900 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'
  });
  // Bloqueia mídia pesada para acelerar
  await ctx.route('**/*', (route) => {
    const t = route.request().resourceType();
    if (t === 'media' || t === 'font' || /googlevideo\.com|doubleclick|googleads|googlesyndication/.test(route.request().url())) return route.abort();
    return route.continue();
  });
  return ctx;
}

async function handleConsent(page) {
  if (page.url().includes('consent.')) {
    const btn = page.locator('button:has-text("Accept all"), button:has-text("Aceitar tudo")').first();
    if (await btn.count()) { await btn.click(); await page.waitForLoadState('domcontentloaded'); }
  }
}

async function gotoYT(page, url) {
  for (let i = 0; i < 3; i++) {
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
      await handleConsent(page);
      return true;
    } catch (e) { await sleep(2000 * (i + 1)); }
  }
  return false;
}

async function scrollToLoad(page, selector, maxScrolls, maxItems = Infinity) {
  let last = -1;
  for (let i = 0; i < maxScrolls; i++) {
    const n = await page.locator(selector).count();
    if (n === last || n >= maxItems) break;
    last = n;
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(1800);
  }
}

// ---------- Fase 1: busca ----------
async function searchPhase(browser, candidates) {
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  for (const lang of LANGS) {
    const L = cfg.languages[lang];
    for (const q of L.queries) {
      for (const sp of cfg.searchFilters) {
        const key = `${lang}|${q}|${sp}`;
        if (candidates._done[key]) continue;
        const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=${sp}&hl=en&gl=${L.gl}`;
        if (!(await gotoYT(page, url))) continue;
        await page.waitForSelector('ytd-video-renderer', { timeout: 15000 }).catch(() => {});
        await scrollToLoad(page, 'ytd-video-renderer', cfg.searchScrolls);
        const vids = await page.$$eval('ytd-video-renderer', (els) => els.map((e) => {
          const a = e.querySelector('a#video-title');
          const ch = e.querySelector('ytd-channel-name a, #channel-info a#channel-thumbnail, #channel-info a');
          const meta = [...e.querySelectorAll('#metadata-line span')].map((s) => s.innerText.trim());
          const dur = e.querySelector('ytd-thumbnail-overlay-time-status-renderer, badge-shape');
          return {
            title: a ? (a.getAttribute('title') || a.innerText).trim() : '',
            href: a ? a.getAttribute('href') : '',
            channelName: (e.querySelector('ytd-channel-name a') || {}).innerText || '',
            channelHref: ch ? ch.getAttribute('href') : '',
            meta, duration: dur ? dur.innerText.trim() : '',
            channelId: (() => { try { const d = e.data || {}; const r = ((d.ownerText || d.longBylineText || {}).runs || [])[0]; return r.navigationEndpoint.browseEndpoint.browseId; } catch { return ''; } })()
          };
        }));
        let added = 0;
        for (const v of vids) {
          if (!v.href || v.href.includes('/shorts/') || !v.channelHref) continue;
          const views = parseCount(v.meta.find((m) => /view/i.test(m)) || v.meta.find((m) => /^[\d.,]+\s*[KMB]?$/i.test(m)));
          const age = parseAgoDays(v.meta.find((m) => /ago/i.test(m)));
          if (age === null || age > cfg.maxFirstVideoAgeDays + SLACK + 1) continue;
          if (views < cfg.minSearchVideoViews) continue;
          if (parseDuration(v.duration) && parseDuration(v.duration) < cfg.minLongVideoSeconds) continue;
          const chKey = decodeURIComponent(v.channelHref.split('?')[0]);
          const c = candidates.channels[chKey] || (candidates.channels[chKey] = {
            href: chKey, name: v.channelName.trim(), langs: {}, seenVideos: []
          });
          if (v.channelId) c.channelId = v.channelId;
          c.langs[lang] = (c.langs[lang] || 0) + 1;
          if (!c.seenVideos.find((s) => s.href === v.href)) { c.seenVideos.push({ title: v.title, href: v.href, views, age }); added++; }
        }
        if (!vids.length) {
          // Busca vazia: geralmente bloqueio anti-bot ("sorry") ou falha de carregamento. Não marca como feita.
          console.log(`[busca] ${lang} "${q}" sem resultados (${/sorry/.test(page.url()) ? 'bloqueado' : 'vazio'}) — tentando depois`);
          await page.waitForTimeout(20000);
          continue;
        }
        candidates._done[key] = true;
        save(CAND_FILE, candidates);
        console.log(`[busca] ${lang} "${q}" ${sp.slice(0, 6)} → ${vids.length} vídeos, ${added} novos | canais: ${Object.keys(candidates.channels).length}`);
        await page.waitForTimeout(800 + Math.random() * 1200);
      }
    }
  }
  await ctx.close();
}

// ---------- Fase 2: análise de canal ----------
async function readGrid(page) {
  return page.$$eval('ytd-rich-item-renderer', (els) => els.map((e) => {
    const a = e.querySelector('a[href*="watch?v="], a[href*="/shorts/"]');
    const lines = e.innerText.split('\n').map((s) => s.trim()).filter(Boolean);
    const img = e.querySelector('img');
    return { href: a ? a.getAttribute('href') : '', lines, thumb: img ? img.src : '' };
  }));
}

function parseLongItem(it) {
  const durLine = it.lines.find((l) => /^\d+:\d{2}(:\d{2})?$/.test(l));
  const agoLine = it.lines.find((l) => /ago$/i.test(l));
  const agoIdx = it.lines.indexOf(agoLine);
  const viewsLine = agoIdx > 0 ? it.lines[agoIdx - 1] : '';
  const title = it.lines.find((l) => l !== durLine && l !== agoLine && l !== viewsLine && !/^(LIVE|Premiere|Members only|SHORTS|Now playing)$/i.test(l)) || '';
  const id = (it.href.match(/v=([\w-]{11})/) || [])[1];
  return {
    id, title, url: id ? `https://www.youtube.com/watch?v=${id}` : '',
    durationSec: parseDuration(durLine), duration: durLine || '',
    views: parseCount(viewsLine), ageDays: parseAgoDays(agoLine), ago: agoLine || '',
    thumb: id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : ''
  };
}

async function sortOldest(page) {
  const firstBefore = await page.$eval('ytd-rich-item-renderer a[href]', (a) => a.getAttribute('href')).catch(() => '');
  const direct = page.locator('chip-bar-view-model button, yt-chip-cloud-chip-renderer').filter({ hasText: /^Oldest$/ });
  if (await direct.count()) { await direct.first().click(); }
  else {
    const dd = page.locator('chip-bar-view-model button').first();
    if (!(await dd.count())) return false;
    await dd.click();
    const opt = page.locator('yt-list-item-view-model, tp-yt-paper-item').filter({ hasText: /^Oldest$/ });
    try { await opt.first().waitFor({ timeout: 4000 }); } catch { return false; }
    await opt.first().click();
  }
  // espera a grade realmente mudar para a ordem "mais antigos"
  for (let i = 0; i < 16; i++) {
    await page.waitForTimeout(500);
    const now = await page.$eval('ytd-rich-item-renderer a[href]', (a) => a.getAttribute('href')).catch(() => '');
    if (now && now !== firstBefore) return true;
  }
  return false;
}

async function exactPublishDate(page, videoId) {
  if (cfg.tryWatchPage === false) return null;
  if (!(await gotoYT(page, `https://www.youtube.com/watch?v=${videoId}&hl=en`))) return null;
  if (/google\.com\/sorry/.test(page.url())) return null; // bloqueio anti-bot: não tenta contornar
  try {
    await page.waitForFunction(() => (window.ytInitialPlayerResponse && window.ytInitialPlayerResponse.microformat) ||
      document.querySelector('meta[itemprop="datePublished"], meta[itemprop="uploadDate"]'), null, { timeout: 10000 });
    return await page.evaluate(() => {
      const r = window.ytInitialPlayerResponse;
      const m = (r && r.microformat && r.microformat.playerMicroformatRenderer) || {};
      const meta = document.querySelector('meta[itemprop="datePublished"], meta[itemprop="uploadDate"]');
      return m.publishDate || m.uploadDate || (meta && meta.content) || null;
    });
  } catch { return null; }
}

// Pré-filtro leve: feed RSS do canal (últimos 15 uploads, inclui shorts/lives) aberto no navegador
async function rssCheck(page, channelId) {
  if (!channelId) return null;
  if (!(await gotoYT(page, `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`))) return null;
  const entries = await page.evaluate(() => [...document.getElementsByTagName('entry')]
    .map((e) => ({ d: (e.getElementsByTagName('published')[0] || {}).textContent, t: (e.getElementsByTagName('title')[0] || {}).textContent, id: (e.getElementsByTagName('yt:videoId')[0] || {}).textContent }))).catch(() => null);
  if (!entries) return null;
  const dates = entries.map((e) => e.d).filter(Boolean);
  const sorted = dates.map((d) => new Date(d).getTime()).sort((a, b) => a - b);
  return { count: dates.length, oldest: sorted.length ? new Date(sorted[0]).toISOString() : null, complete: dates.length < 15, titles: entries.map((e) => e.t || ''), titleById: Object.fromEntries(entries.filter((e) => e.id).map((e) => [e.id, e.t])) };
}

async function readAbout(page, base) {
  let about = '';
  if (await gotoYT(page, `${base}/about?hl=en`)) {
    about = await page.waitForSelector('ytd-about-channel-renderer', { timeout: 10000 })
      .then(() => page.$eval('ytd-about-channel-renderer', (e) => e.innerText)).catch(() => '');
  }
  return { about, joined: (about.match(/Joined\s+([A-Za-z]{3} \d{1,2}, \d{4})/) || [])[1] || '' };
}

function daysSince(iso) { return iso ? (Date.now() - new Date(iso).getTime()) / 86400000 : null; }

async function analyzeChannel(page, cand) {
  const base = `https://www.youtube.com${cand.href}`;
  const res = { href: cand.href, url: base, status: 'rejected', reason: '' };

  // 0) Pré-filtro RSS
  const rss = await rssCheck(page, cand.channelId);
  if (rss) {
    if (rss.count === 0) { res.reason = 'feed vazio'; return res; }
    const a = daysSince(rss.oldest);
    if (a > cfg.maxFirstVideoAgeDays + 0.99) { res.reason = `tem vídeos antigos (RSS: ${a.toFixed(0)}d)`; return res; }
  }

  // 1) Aba de vídeos longos
  if (!(await gotoYT(page, `${base}/videos?hl=en`))) { res.reason = 'falha ao abrir /videos'; return res; }
  const hasGrid = await page.waitForSelector('ytd-rich-item-renderer', { timeout: 15000 }).then(() => true).catch(() => false);
  if (!hasGrid) { res.reason = 'sem vídeos longos'; return res; }

  const header = await page.$eval('yt-page-header-renderer, #page-header', (e) => e.innerText).catch(() => '');
  const avatar = await page.$eval('yt-page-header-renderer img, #page-header img', (e) => e.src).catch(() => '');
  const name = await page.$eval('yt-page-header-renderer h1, #page-header h1', (e) => e.innerText.trim()).catch(() => cand.name);
  const subs = parseCount((header.match(/([\d.,]+[KMB]?)\s+subscribers?/i) || [])[1]);
  const totalVideosHdr = parseCount((header.match(/([\d.,]+[KMB]?)\s+videos?/i) || [])[1]);
  const handle = (header.match(/@[^\s•]+/) || [])[0] || '';

  let latest = (await readGrid(page)).map(parseLongItem);
  // Corte rápido: se o vídeo mais antigo visível já é velho, rejeita
  const anyOld = latest.some((v) => v.ageDays !== null && v.ageDays > cfg.maxFirstVideoAgeDays + SLACK);
  if (anyOld) { res.reason = 'tem vídeos antigos'; return res; }

  if (latest.length >= 30) {
    await scrollToLoad(page, 'ytd-rich-item-renderer', 6, 200);
    latest = (await readGrid(page)).map(parseLongItem);
    if (latest.some((v) => v.ageDays !== null && v.ageDays > cfg.maxFirstVideoAgeDays + SLACK)) { res.reason = 'tem vídeos antigos'; return res; }
  }
  let oldest = latest[latest.length - 1];
  let oldestReliable = latest.length < 30;
  if (!oldestReliable && (await sortOldest(page))) {
    const o = (await readGrid(page)).map(parseLongItem);
    if (o[0]) { oldest = o[0]; oldestReliable = true; }
  }
  if (!oldestReliable && !(rss && rss.complete)) { res.reason = 'não consegui ordenar por mais antigos'; return res; }
  if (oldest && oldest.ageDays !== null && oldest.ageDays > cfg.maxFirstVideoAgeDays + SLACK) { res.reason = 'primeiro vídeo longo antigo'; return res; }

  const longs = latest.filter((v) => v.id && (v.durationSec === 0 || v.durationSec >= cfg.minLongVideoSeconds));
  if (!longs.length) { res.reason = 'sem vídeos longos (>= 4 min)'; return res; }

  // 2) Aba de Shorts
  let shortsCount = 0; let oldestShortId = null;
  if (await gotoYT(page, `${base}/shorts?hl=en`)) {
    const has = await page.waitForSelector('ytd-rich-item-renderer', { timeout: 6000 }).then(() => true).catch(() => false);
    if (has && page.url().includes('/shorts')) {
      await scrollToLoad(page, 'ytd-rich-item-renderer', 6, 300);
      const s = await readGrid(page);
      shortsCount = s.length;
      if (cfg.rejectIfShortsExceedLongs && shortsCount > longs.length) { res.reason = `canal de shorts (${shortsCount} shorts vs ${longs.length} longos)`; return res; }
      if (await sortOldest(page)) {
        const so = await readGrid(page);
        oldestShortId = so[0] && (so[0].href.match(/shorts\/([\w-]{11})/) || [])[1];
      } else {
        const last = s[s.length - 1];
        oldestShortId = last && (last.href.match(/shorts\/([\w-]{11})/) || [])[1];
      }
    }
  }

  // 3) Datas exatas do primeiro vídeo (longo e short). Se o RSS tem < 15 itens, ele já contém o 1º upload.
  if (rss && rss.complete) oldestShortId = null;
  const firstLongDate = rss && rss.complete ? rss.oldest : (oldest && oldest.id ? await exactPublishDate(page, oldest.id) : null);
  let firstDate = firstLongDate;
  // Fallback: data relativa do grid ("2 weeks ago") quando a página do vídeo não informa a data
  const firstVideoApprox = !firstDate;
  if (!firstDate && oldestReliable && oldest && oldest.ageDays !== null) firstDate = new Date(Date.now() - oldest.ageDays * 86400000).toISOString();
  if (oldestShortId) {
    const sd = await exactPublishDate(page, oldestShortId);
    if (sd && (!firstDate || new Date(sd) < new Date(firstDate))) firstDate = sd;
  }
  let firstAge = daysSince(firstDate);
  let firstVideoSource = firstLongDate ? (rss && rss.complete ? 'rss' : 'watch') : 'relative';
  // Sem data exata: a data de criação do canal ("Joined") é um limite superior seguro
  let aboutPre = null;
  if (firstVideoSource === 'relative' && cfg.approxMustBeBelowMax) {
    aboutPre = await readAbout(page, base);
    const jd = aboutPre.joined ? daysSince(new Date(aboutPre.joined + ' UTC').toISOString()) : null;
    if (jd !== null && !isNaN(jd) && jd <= cfg.maxFirstVideoAgeDays + 0.99) { firstAge = jd; firstDate = new Date(aboutPre.joined + ' UTC').toISOString(); firstVideoSource = 'joined'; }
    else if (firstAge !== null && firstAge >= cfg.maxFirstVideoAgeDays) { res.reason = `1º vídeo ~${firstAge.toFixed(0)}+ dias (sem data exata)`; return res; }
  }
  // Consistência: o 1º vídeo não pode ser mais novo que o vídeo mais antigo visível na grade
  const gridMax = Math.max(0, ...latest.map((v) => v.ageDays || 0));
  if (firstAge !== null && gridMax > firstAge + 1 && firstVideoSource !== 'joined') { firstAge = gridMax; firstDate = new Date(Date.now() - gridMax * 86400000).toISOString(); }
  if (firstAge === null) { res.reason = 'sem data do primeiro vídeo'; return res; }
  if (firstAge > cfg.maxFirstVideoAgeDays + 0.99) { res.reason = `primeiro vídeo há ${firstAge.toFixed(0)} dias`; return res; }

  // 4) Aba "Sobre"
  const { about, joined } = aboutPre || await readAbout(page, base);
  const totalViews = parseCount((about.match(/([\d,]+)\s+views/i) || [])[1]);
  const aboutLines = about.split('\n').map((s) => s.trim()).filter(Boolean);
  const countryIdx = aboutLines.findIndex((l) => /^Joined /.test(l));
  const country = countryIdx > 0 && !/youtube\.com|^www\.|@/.test(aboutLines[countryIdx - 1]) ? aboutLines[countryIdx - 1] : '';
  const description = (about.split(/\nLinks\n|\nMore info\n/)[0] || '').replace(/^Description\n/, '').trim().slice(0, 400);

  // 5) Métricas de desempenho (só vídeos longos)
  const longViews = longs.reduce((s, v) => s + v.views, 0);
  const best = longs.reduce((a, b) => (b.views > a.views ? b : a), longs[0]);
  const perf = longViews >= cfg.performance.minTotalViews || best.views >= cfg.performance.minBestVideoViews;

  // Títulos originais (o RSS não traduz; a interface hl=en traduz automaticamente)
  const origTitles = (rss && rss.titles && rss.titles.length) ? rss.titles : cand.seenVideos.map((v) => v.title);
  const lang = detectLang(origTitles.join(' ') + ' ' + description, Object.keys(cand.langs));
  res.originalTitles = origTitles.slice(0, 15);
  if (rss && rss.titleById) for (const v of longs) if (rss.titleById[v.id]) v.title = rss.titleById[v.id];

  Object.assign(res, {
    name, handle, avatar, subs, totalVideosHdr, joined, country, description,
    language: lang, firstVideoDate: firstDate, firstVideoApprox: firstVideoSource === 'relative', firstVideoSource, firstVideoAgeDays: +firstAge.toFixed(1),
    longCount: longs.length, shortsCount, longViews, totalViews,
    avgViews: Math.round(longViews / longs.length),
    viewsPerDay: Math.round(longViews / Math.max(1, firstAge)),
    bestVideo: best, videos: longs.slice(0, 12)
  });
  if (!perf) { res.reason = `desempenho baixo (${longViews} views)`; return res; }
  res.status = 'ok'; res.reason = '';
  return res;
}

async function checkPhase(browser, candidates, checked) {
  const queue = Object.values(candidates.channels)
    .filter((c) => !checked[c.href] && Object.keys(c.langs).some((l) => LANGS.includes(l)))
    // Pré-filtro de nicho: só analisa canais com pelo menos 1 vídeo encontrado que seja do nicho
    .filter((c) => !nicheTitle || c.seenVideos.filter((v) => nicheTitle(v.title)).length / c.seenVideos.length >= (cfg.prefilterMinShare || 0.01) || nicheTitle(c.name))
    .sort((a, b) => Math.max(...b.seenVideos.map((v) => v.views)) - Math.max(...a.seenVideos.map((v) => v.views)));
  console.log(`[canais] ${queue.length} canais para analisar`);
  let done = 0;
  const worker = async () => {
    const ctx = await newContext(browser);
    let page = await ctx.newPage();
    while (queue.length) {
      const c = queue.shift();
      let r;
      try { r = await analyzeChannel(page, c); }
      catch (e) { r = { href: c.href, status: 'error', reason: String(e.message).slice(0, 200) }; await page.close().catch(() => {}); page = await ctx.newPage(); }
      r.checkedAt = new Date().toISOString();
      r.foundVia = c.seenVideos.slice(0, 3);
      checked[c.href] = r;
      done++;
      if (done % 5 === 0 || r.status === 'ok') save(CHECK_FILE, checked);
      console.log(`[${done}] ${r.status === 'ok' ? '✅' : '·'} ${c.name || c.href} ${r.reason || `(${r.language}, 1º vídeo há ${r.firstVideoAgeDays}d, ${r.longViews} views)`}`);
    }
    await ctx.close();
  };
  await Promise.all(Array.from({ length: cfg.concurrency }, worker));
  save(CHECK_FILE, checked);
}

(async () => {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const candidates = FRESH ? { _done: {}, channels: {} } : load(CAND_FILE, { _done: {}, channels: {} });
  const checked = FRESH ? {} : load(CHECK_FILE, {});
  const browser = await chromium.launch({ headless: true });
  try {
    if (!args.includes('--skip-search')) await searchPhase(browser, candidates);
    await checkPhase(browser, candidates, checked);
  } finally { await browser.close(); }
  // Junta os resultados de todas as execuções (checked*.json)
  const all = {};
  for (const f of fs.readdirSync(DATA_DIR).filter((f) => /^checked.*\.json$/.test(f))) Object.assign(all, load(path.join(DATA_DIR, f), {}));
  const ok = Object.values(all).filter((r) => r.status === 'ok')
    .sort((a, b) => b.viewsPerDay - a.viewsPerDay);
  save(OUT_FILE, { generatedAt: new Date().toISOString(), criteria: { maxFirstVideoAgeDays: cfg.maxFirstVideoAgeDays, ...cfg.performance, minLongVideoSeconds: cfg.minLongVideoSeconds }, channels: ok });
  console.log(`\n✔ ${ok.length} canais validados salvos em data/channels.json`);
})();
