/* Motor de edição estilo documentário.
 * Tudo é determinístico: Engine.seek(t) desenha exatamente o quadro do instante t (segundos).
 * O renderizador (scripts/render.mjs) chama seek() quadro a quadro e grava a tela.
 * No modo prévia (player.html?preview=1) o vídeo toca em tempo real com o áudio.
 */
(function () {
  'use strict';
  const W = 1920, H = 1080;
  const $ = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, p) => a + (b - a) * p;
  const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;      // easeInOutQuad
  const easeOut = p => 1 - Math.pow(1 - p, 3);
  const prog = (t, at, dur) => clamp((t - at) / dur);
  const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

  let P, base, stage, capEl, scenes = [], chunks = [], words = [];

  /* ---------------- camadas reutilizáveis ---------------- */

  // Imagem com Ken Burns. kb: {from:[escala, x%, y%], to:[escala, x%, y%]}
  function kenBurns(parent, src, kb) {
    const box = $('div', 'kb', parent), img = $('img', null, box);
    img.src = base + src;
    kb = kb || { from: [1.0, 0, 0], to: [1.08, 0, 0] };
    return p => {
      const s = lerp(kb.from[0], kb.to[0], p), x = lerp(kb.from[1], kb.to[1], p), y = lerp(kb.from[2], kb.to[2], p);
      img.style.transform = `scale(${s}) translate(${x}%,${y}%)`;
      if (kb.pos) img.style.objectPosition = `50% ${lerp(kb.pos[0], kb.pos[1], p)}%`;   // tilt em imagem vertical: [y inicial %, y final %]
    };
  }

  // Poeira flutuando sobre as cartelas (posição depende só do tempo absoluto)
  function dust(parent, seed = 7, n = 70) {
    const c = $('canvas', 'layer', parent); c.width = W; c.height = H;
    const g = c.getContext('2d'), r = rng(seed);
    const ps = Array.from({ length: n }, () => ({ x: r() * W, y: r() * H, s: .8 + r() * 2.2, a: .15 + r() * .45, vx: (r() - .5) * 14, vy: -6 - r() * 16, ph: r() * 6.28 }));
    return T => {
      g.clearRect(0, 0, W, H);
      for (const p of ps) {
        const x = ((p.x + p.vx * T) % W + W) % W, y = ((p.y + p.vy * T) % H + H) % H;
        g.globalAlpha = p.a * (.6 + .4 * Math.sin(T * 1.3 + p.ph));
        g.fillStyle = '#f0c09a'; g.beginPath(); g.arc(x, y, p.s, 0, 6.283); g.fill();
      }
    };
  }

  // Fumaça subindo (animação em código para cenas de fogo/lareira). cfg: {x:%, y:%, spread:px}
  function smoke(parent, cfg = {}) {
    const c = $('canvas', 'layer', parent); c.width = W; c.height = H;
    const g = c.getContext('2d'), r = rng(cfg.seed || 11);
    const ox = (cfg.x ?? 50) / 100 * W, oy = (cfg.y ?? 80) / 100 * H, n = 46;
    const ps = Array.from({ length: n }, (_, i) => ({ off: i / n, dx: (r() - .5) * (cfg.spread || 220), sw: r() * 6.28, life: 5 + r() * 3, size: 120 + r() * 160 }));
    return T => {
      g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'screen';
      for (const p of ps) {
        const k = ((T / p.life + p.off) % 1);
        const x = ox + p.dx * k + Math.sin(T * .6 + p.sw) * 60 * k, y = oy - k * H * .85;
        const rad = p.size * (.4 + k * 1.6), a = Math.sin(k * Math.PI) * (cfg.alpha ?? .16);
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, `rgba(200,190,175,${a})`); gr.addColorStop(1, 'rgba(200,190,175,0)');
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
      g.globalCompositeOperation = 'source-over';
    };
  }

  // Fogo animado em código (lareira). cfg: {x:%, y:%, w:px, pot:true para caldeirão}
  function fire(parent, cfg = {}) {
    const c = $('canvas', 'layer', parent); c.width = W; c.height = H;
    const g = c.getContext('2d'), r = rng(cfg.seed || 21);
    const ox = (cfg.x ?? 50) / 100 * W, oy = (cfg.y ?? 88) / 100 * H, fw = cfg.w || 420;
    const tongues = Array.from({ length: 26 }, () => ({ dx: (r() - .5) * fw, h: 160 + r() * 260, f: 3 + r() * 5, ph: r() * 6.28, w: 50 + r() * 70 }));
    const embers = Array.from({ length: 60 }, () => ({ dx: (r() - .5) * fw * .8, life: 1.5 + r() * 2.5, off: r(), sw: r() * 6.28, s: 1 + r() * 2.5 }));
    const steam = cfg.pot ? smoke(parent, { x: cfg.x ?? 50, y: (cfg.y ?? 88) - 30, spread: 200, seed: 5, alpha: .05 }) : smoke(parent, { x: cfg.x ?? 50, y: (cfg.y ?? 88) - 25, spread: 700, alpha: .045 });
    return T => {
      g.clearRect(0, 0, W, H);
      const fl = .85 + .15 * Math.sin(T * 9.1) * Math.sin(T * 5.3 + 1);
      let gr = g.createRadialGradient(ox, oy, 0, ox, oy, 900);            // luz do fogo no ambiente
      gr.addColorStop(0, `rgba(255,140,40,${.42 * fl})`); gr.addColorStop(.5, `rgba(160,50,10,${.16 * fl})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      for (const t of tongues) {
        const hh = t.h * (.7 + .3 * Math.sin(T * t.f + t.ph)), x = ox + t.dx * (1 - .25 * Math.sin(T * 2 + t.ph)), y = oy - hh * .45;
        gr = g.createRadialGradient(x, y, 0, x, y, hh * .6);
        gr.addColorStop(0, 'rgba(255,220,120,.30)'); gr.addColorStop(.35, 'rgba(255,120,30,.20)'); gr.addColorStop(1, 'rgba(120,20,0,0)');
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, t.w, hh * .6, 0, 0, 6.283); g.fill();
      }
      for (const e of embers) {
        const k = (T / e.life + e.off) % 1, x = ox + e.dx + Math.sin(T * 2 + e.sw) * 30 * k, y = oy - k * 520;
        g.globalAlpha = (1 - k) * (.6 + .4 * Math.sin(T * 20 + e.sw)); g.fillStyle = '#ffb347';
        g.beginPath(); g.arc(x, y, e.s, 0, 6.283); g.fill();
      }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (cfg.pot) {                                                         // caldeirão em silhueta
        const px = ox, py = oy - 210, pw = 300, ph = 220;
        g.fillStyle = '#0d0907'; g.beginPath(); g.ellipse(px, py + 40, pw * .55, ph * .55, 0, 0, 6.283); g.fill();
        g.fillRect(px - pw * .5, py - 40, pw, 60);
        g.beginPath(); g.ellipse(px, py - 40, pw * .52, 26, 0, 0, 6.283); g.fillStyle = '#1c1410'; g.fill();
        g.beginPath(); g.ellipse(px, py - 42, pw * .44, 18, 0, 0, 6.283); g.fillStyle = '#3a2a1c'; g.fill();
        g.strokeStyle = `rgba(255,150,60,${.55 * fl})`; g.lineWidth = 4; g.beginPath(); g.ellipse(px, py + 40, pw * .55, ph * .55, 0, .15, Math.PI - .15); g.stroke();
        g.strokeStyle = '#120c09'; g.lineWidth = 8; g.beginPath(); g.moveTo(px - pw * .45, py - 50); g.quadraticCurveTo(px, py - 330, px + pw * .45, py - 50); g.stroke();
        for (let i = 0; i < 7; i++) {                                        // bolhas
          const k = ((T * 1.3 + i * .37) % 1), bx = px + Math.sin(i * 12.9) * pw * .3;
          g.globalAlpha = 1 - k; g.strokeStyle = '#8a6a48'; g.lineWidth = 2;
          g.beginPath(); g.arc(bx, py - 44, 4 + k * 10, Math.PI, 0); g.stroke();
        }
        g.globalAlpha = 1;
      }
      steam(T);
    };
  }

  function tagEl(parent, text) { if (text) $('div', 'tag', parent, text); }

  /* ---------------- tipos de cena ----------------
   * Cada construtor recebe (el, spec) e devolve draw(local, dur, T)
   * local = segundos desde o início da cena, dur = duração visível, T = tempo absoluto
   */
  const TYPES = {
    image(el, s) {
      const kb = s.src ? kenBurns(el, s.src, s.kb) : ($('div', 'ember', el), () => {});
      if (s.dim) { const dm = $('div', 'dim', el); dm.style.opacity = s.dim; }
      const fx = s.effect === 'smoke' ? smoke(el, s.smoke) : s.effect === 'fire' ? fire(el, s.fire) : null;
      $('div', 'vig', el); tagEl(el, s.tag);
      return (l, d, T) => { kb(clamp(l / d)); fx && fx(T); };
    },

    title(el, s) {
      let under = null, dimEl = null;
      if (s.under) { under = build(s.under, el); dimEl = $('div', 'dim', el); dimEl.style.opacity = s.dim ?? .68; }
      else $('div', 'ember', el);
      const d = dust(el, s.seed || 3);
      const lines = (s.title || '').split('\n').length, size = s.size || (lines > 1 ? 118 : 150);
      const blockH = lines * size * 1.02, top = 540 - blockH / 2 - 20;
      const k = s.kicker ? $('div', 'kicker', el, s.kicker) : null;
      const t = $('div', 'title', el, (s.title || '').replace(/\n/g, '<br>'));
      t.style.fontSize = size + 'px'; t.style.top = top + 'px';
      if (k) k.style.top = (top - 56) + 'px';
      const sb = s.sub ? $('div', 'sub', el, s.sub) : null;
      if (sb) sb.style.top = (top + blockH + 22) + 'px';
      tagEl(el, s.tag);
      return (l, dd, T) => {
        under && under(l + (s.underOffset || 0), dd + (s.underOffset || 0) + 3, T);
        d(T);
        const p = easeOut(prog(l, .05, .5));
        t.style.transform = `scale(${lerp(.965, 1, p) + l * .004})`; t.style.opacity = p;
        if (s.count) {                      // número contando: {"from":0,"to":80,"suffix":"%","dur":1.4}
          const c = s.count, q = easeOut(prog(l, c.at || 0, c.dur || 1.4));
          const v = lerp(c.from || 0, c.to, q), dec = c.decimals || 0;
          const txt = v.toLocaleString(c.locale || 'es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: c.to >= 10000 });
          t.textContent = (c.prefix || '') + txt + (c.suffix || '');
        }
        if (k) k.style.opacity = easeOut(prog(l, .15, .5));
        if (sb) sb.style.opacity = easeOut(prog(l, .3, .5));
      };
    },

    // Lista empilhada: itens surgem no instante falado; strike risca o item.
    list(el, s) {
      $('div', 'ember', el); const d = dust(el, s.seed || 5);
      const n = s.items.length, size = s.size || (n > 3 ? 74 : 84), lh = size * 1.1;
      const blockH = n * lh, top = 560 - blockH / 2;
      if (s.kicker) { const k = $('div', 'kicker', el, s.kicker); k.style.top = (top - 62) + 'px'; }
      const box = $('div', 'list', el); box.style.top = top + 'px'; box.style.fontSize = size + 'px';
      const items = s.items.map(it => {
        const e = $('span', 'it', box, it.text);
        const st = it.strike != null ? $('span', 'strike', e) : null;
        return { e, st, it };
      });
      tagEl(el, s.tag);
      return (l, dd, T) => {
        d(T);
        for (const { e, st, it } of items) {
          const p = easeOut(prog(l, it.at ?? 0, .4));
          e.style.opacity = p; e.style.transform = `translateY(${(1 - p) * 26}px)`;
          if (st) {
            const q = easeOut(prog(l, it.strike, .45));
            st.style.transform = `scaleX(${q})`; e.style.color = q > 0 ? `rgba(244,231,210,${1 - .55 * q})` : '';
          }
        }
      };
    },

    // Mapa gerado por scripts/make_map.mjs. cam: {from:[escala,cx,cy], to:[...], at, dur}
    map(el, s) {
      el.classList.add('map');
      const m = P.maps[s.map];
      const svg = `<svg viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" style="fill:var(--sea)"/><g id="cam"><path d="${m.d}" style="fill:var(--land)" stroke="#7d6a55" stroke-width="1.6" vector-effect="non-scaling-stroke"/></g><g id="route"></g></svg>`;
      el.insertAdjacentHTML('beforeend', svg);
      const cam = el.querySelector('#cam'), route = el.querySelector('#route');
      const labels = (s.labels || []).map(L => ({ L, e: $('div', 'maplabel', el, L.text) }));
      const pins = (s.pins || []).map(pn => {
        const e = $('div', 'pin' + (pn.side === 'left' ? ' left' : ''), el, `<div class="dot"></div><div class="lbl"><b>${pn.label}</b>${pn.sub ? `<i>${pn.sub}</i>` : ''}</div>`);
        return { pn, e, xy: m.pins[pn.id] };
      });
      $('div', 'vig', el); tagEl(el, s.tag);
      const c = s.cam || { from: [1, W / 2, H / 2], to: [1, W / 2, H / 2], at: 0, dur: 1 };
      return (l) => {
        const p = ease(prog(l, c.at || 0, c.dur || 3));
        const sc = Math.exp(lerp(Math.log(c.from[0]), Math.log(c.to[0]), p));
        const cx = lerp(c.from[1], c.to[1], p), cy = lerp(c.from[2], c.to[2], p);
        const toScreen = ([x, y]) => [W / 2 + (x - cx) * sc, H / 2 + (y - cy) * sc];
        cam.setAttribute('transform', `translate(${W / 2} ${H / 2}) scale(${sc}) translate(${-cx} ${-cy})`);
        for (const { L, e } of labels) {
          const [x, y] = toScreen(L.xy); e.style.left = x + 'px'; e.style.top = y + 'px';
          e.style.opacity = L.until != null ? 1 - prog(l, L.until, .6) : 1;
        }
        for (const { pn, e, xy } of pins) {
          const [x, y] = toScreen(xy); e.style.left = x + 'px'; e.style.top = y + 'px';
          const q = easeOut(prog(l, pn.at ?? 0, .35));
          e.style.opacity = q; e.style.transform = `translate(-50%,-50%) scale(${lerp(.6, 1, q)})`;
        }
        route.innerHTML = '';
        if (s.route) {
          const a = toScreen(m.pins[s.route.from]), b = toScreen(m.pins[s.route.to]);
          const q = ease(prog(l, s.route.at, s.route.dur || .8)), len = Math.hypot(b[0] - a[0], b[1] - a[1]) * q;
          const ux = (b[0] - a[0]) / (len / (q || 1) || 1), uy = (b[1] - a[1]) / (len / (q || 1) || 1);
          let dsh = '';
          for (let o = 0; o < len; o += 22) {
            const e2 = Math.min(o + 12, len);
            dsh += `<line x1="${a[0] + ux * o}" y1="${a[1] + uy * o}" x2="${a[0] + ux * e2}" y2="${a[1] + uy * e2}" stroke="var(--orange)" stroke-width="5" stroke-linecap="round"/>`;
          }
          route.innerHTML = dsh;
        }
      };
    },

    // Duas imagens lado a lado que entram deslizando de lados opostos
    split(el, s) {
      const L = $('div', 'half', el), R = $('div', 'half', el); L.style.left = 0; R.style.left = '50%';
      const kl = kenBurns(L, s.left.src, s.left.kb), kr = kenBurns(R, s.right.src, s.right.kb);
      $('div', 'vig', L); $('div', 'vig', R);
      $('div', 'lab', L, s.left.label || ''); $('div', 'lab', R, s.right.label || '');
      const dv = $('div', 'divider', el); tagEl(el, s.tag);
      return (l, d) => {
        const p = s.static ? 1 : easeOut(prog(l, 0, .8));
        L.style.transform = `translateX(${(p - 1) * 100}%)`; R.style.transform = `translateX(${(1 - p) * 100}%)`;
        dv.style.transform = `scaleY(${p})`;
        kl(clamp(l / d)); kr(clamp(l / d));
      };
    },

    // Barras comparativas que crescem quando a palavra é falada
    bars(el, s) {
      $('div', 'ember', el); const d = dust(el, s.seed || 9);
      const box = $('div', 'bars', el);
      const rows = s.rows.map(r => {
        const single = r.b == null;
        const inner = single
          ? `<div class="one"><div class="b" style="width:${r.a}%;background:${r.color || 'var(--orange)'}"></div><span class="val">${r.value || ''}</span></div>`
          : `<div class="b" style="width:${r.a}%;background:#a8998a"></div><div class="b" style="width:${r.b}%;background:var(--orange)"></div>`;
        const row = $('div', 'row', box, `<div class="lab">${r.label}</div><div class="tr">${inner}</div>`);
        return { row, r, bs: row.querySelectorAll('.b') };
      });
      tagEl(el, s.tag);
      if (s.rows.length <= 3) box.style.top = (540 - s.rows.length * 70) + 'px';   // poucas linhas: centraliza
      if (s.legend) $('div', 'legend', el, `<b style="background:#a8998a"></b>${s.legend[0]}<b style="background:var(--orange)"></b>${s.legend[1]}`);
      return (l, dd, T) => {
        d(T);
        for (const { row, r, bs } of rows) {
          const p = easeOut(prog(l, r.at, .7));
          row.style.opacity = clamp(p * 3); bs[0].style.transform = `scaleX(${p})`;
          if (bs[1]) bs[1].style.transform = `scaleX(${easeOut(prog(l, r.at + .15, .8))})`;
          const val = row.querySelector('.val'); if (val) val.style.opacity = prog(l, r.at + .5, .3);
        }
      };
    },

    // Citação em serifa itálica (estilo "Gênesis 19:24" da referência)
    quote(el, s) {
      let under = null;
      if (s.under) { under = build(s.under, el); const dm = $('div', 'dim', el); dm.style.opacity = s.dim ?? .62; } else $('div', 'ember', el);
      const q = $('div', 'quote', el, s.text), r = $('div', 'qref', el, s.ref || '');
      return (l, d, T) => {
        under && under(l, d, T);
        q.style.opacity = easeOut(prog(l, .1, .7));
        r.style.top = (q.offsetTop + q.offsetHeight + 26) + 'px'; r.style.opacity = easeOut(prog(l, .5, .6));
      };
    },
  };

  function build(spec, parent) {
    const el = $('div', 'layer', parent);
    const f = TYPES[spec.type];
    if (!f) throw new Error('Tipo de cena desconhecido: ' + spec.type);
    return f(el, spec);
  }

  /* ---------------- legendas karaokê ---------------- */
  function makeChunks(ws, maxWords = 6) {
    const out = []; let cur = [];
    ws.forEach((w, i) => {
      cur.push(w);
      const next = ws[i + 1], txt = w[2].trim();
      const brk = /[.!?…]$/.test(txt) || (/[,;:]$/.test(txt) && cur.length >= 3) || cur.length >= maxWords || (next && next[0] - w[1] > .5) || !next;
      if (brk) { out.push(cur); cur = []; }
    });
    return out.map((c, i) => {
      const nx = out[i + 1];
      const end = nx && nx[0][0] - c[c.length - 1][1] < 1.2 ? nx[0][0] : c[c.length - 1][1] + .5;
      return { start: c[0][0], end, words: c };
    });
  }

  function drawCaptions(t) {
    const ch = chunks.find(c => t >= c.start && t < c.end);
    if (!ch) { capEl.innerHTML = ''; capEl._c = null; return; }
    if (capEl._c !== ch) {
      capEl.innerHTML = ch.words.map(w => `<span class="w">${w[2].trim()}</span>`).join(' ');
      capEl._c = ch;
    }
    const spans = capEl.children;
    let active = -1;
    ch.words.forEach((w, i) => { if (t >= w[0] - .04) active = i; });
    for (let i = 0; i < spans.length; i++) spans[i].classList.toggle('on', i === active);
  }

  /* ---------------- overlays globais ---------------- */
  let subEl, cursorEl, grainC, grainTiles = [], fadeEl;
  function setupOverlays() {
    const subs = (P.overlays || []).filter(x => x.type === 'subscribe'), o = subs[0];
    if (o) {
      const lang = P.lang || 'es';
      const txt = { es: ['SUSCRIBIRSE', 'SUSCRITO ✓'], pt: ['INSCREVER-SE', 'INSCRITO ✓'], en: ['SUBSCRIBE', 'SUBSCRIBED ✓'] }[lang];
      subEl = $('div', null, stage); subEl.id = 'subscribe';
      subEl.innerHTML = `<div class="av">${o.logo ? `<img src="${base + o.logo}">` : (o.initials || o.name.slice(0, 1)).toUpperCase()}</div><div class="nm"><b>${o.name}</b>${o.handle ? `<i>${o.handle}</i>` : ''}</div><div class="btn">${txt[0]}</div><svg class="bell" viewBox="0 0 24 24"><path fill="#fff" d="M12 22a2 2 0 0 0 2-2h-4a2 2 0 0 0 2 2zm6-6V11a6 6 0 0 0-5-5.9V4a1 1 0 0 0-2 0v1.1A6 6 0 0 0 6 11v5l-2 2v1h16v-1z"/></svg>`;
      cursorEl = $('div', null, stage); cursorEl.id = 'cursor';
      cursorEl.innerHTML = '<svg viewBox="0 0 24 24" width="34" height="34"><path d="M4 2l16 10-7 1.5L16 21l-3 1.2-3-7.5L4 19z" fill="#fff" stroke="#000" stroke-width="1.2"/></svg>';
      subEl._subs = subs; subEl._txt = txt;
    }
    grainC = $('canvas', null, stage); grainC.id = 'grain'; grainC.width = 960; grainC.height = 540;
    const r = rng(99);
    for (let k = 0; k < 6; k++) {
      const c = document.createElement('canvas'); c.width = 960; c.height = 540;
      const g = c.getContext('2d'), im = g.createImageData(960, 540);
      for (let i = 0; i < im.data.length; i += 4) { const v = r() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      g.putImageData(im, 0, 0); grainTiles.push(c);
    }
    fadeEl = $('div', null, stage); fadeEl.id = 'fadeblack';
  }

  function drawOverlays(t) {
    if (subEl) {
      const o = subEl._subs.find(x => t >= x.start && t <= x.end) || subEl._subs[0], l = t - o.start, d = o.end - o.start;
      const pin = easeOut(prog(l, 0, .4)), pout = ease(prog(l, d - .4, .4));
      const vis = l >= 0 && l <= d;
      subEl.style.opacity = vis ? pin * (1 - pout) : 0;
      subEl.style.transform = `translateX(${(pin - 1) * 60 - pout * 60}px)`;
      const btn = subEl.querySelector('.btn'), clicked = l > 1.6;
      btn.textContent = clicked ? subEl._txt[1] : subEl._txt[0];
      btn.style.background = clicked ? '#3a3a3a' : '#cc1f1f'; btn.style.color = '#fff';
      const bx = subEl.offsetLeft + btn.offsetLeft + btn.offsetWidth / 2, by = subEl.offsetTop + btn.offsetTop + btn.offsetHeight / 2;
      const cp = ease(prog(l, .6, .9));
      cursorEl.style.opacity = vis && l < d - .6 ? clamp(l * 3 - 1.5) : 0;
      cursorEl.style.left = lerp(bx + 160, bx, cp) + 'px'; cursorEl.style.top = lerp(by + 120, by, cp) + 'px';
      cursorEl.style.transform = `scale(${l > 1.5 && l < 1.7 ? .85 : 1})`;
    }
    const f = Math.round(t * (P.fps || 30));
    const g = grainC.getContext('2d'); g.drawImage(grainTiles[f % grainTiles.length], 0, 0);
    // fade de entrada e saída do vídeo
    const fi = P.fadeIn ?? .6, fo = P.fadeOut ?? 1.2;
    fadeEl.style.opacity = Math.max(1 - clamp(t / fi), clamp((t - (P.duration - fo)) / fo));
  }

  /* ---------------- linha do tempo ---------------- */
  function seek(t) {
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i], fade = sc.fade;
      const vis = t >= sc.start && t < sc.end + (scenes[i + 1]?.fade || 0);
      sc.el.style.display = vis ? 'block' : 'none';
      if (!vis) continue;
      const l = t - sc.start;
      let op = fade > 0 ? clamp(l / fade) : 1;
      if (sc.dip) {               // mergulho no preto: 1ª metade escurece, 2ª metade revela a cena
        op = clamp(l / (sc.dip / 2));
        sc.black.style.opacity = 1 - clamp((l - sc.dip / 2) / (sc.dip / 2));
      }
      sc.el.style.opacity = op;
      sc.el.style.zIndex = i + 1;
      sc.draw(l, sc.end - sc.start, t);
    }
    drawCaptions(t);
    drawOverlays(t);
  }

  async function init(project, baseUrl) {
    P = project; base = baseUrl || '';
    stage = document.getElementById('stage');
    words = P.words;
    chunks = makeChunks(words, P.captionWords || 6);
    P.scenes.forEach((s, i) => {
      const el = $('div', 'scene', stage);
      const draw = TYPES[s.type](el, s);
      const nx = P.scenes[i + 1];
      const sc = { el, draw, start: s.start, end: nx ? nx.start : P.duration, fade: i === 0 ? 0 : (s.dip || s.fade || P.fade || .3), dip: s.dip || 0 };
      if (sc.dip) { sc.black = $('div', 'layer', el); sc.black.style.cssText += 'background:#000;z-index:50'; }
      scenes.push(sc);
    });
    capEl = $('div', null, stage); capEl.id = 'captions';
    setupOverlays();
    await document.fonts.ready;
    await Promise.all([...stage.querySelectorAll('img')].map(im => im.decode().catch(() => console.warn('imagem falhou', im.src))));
    seek(0);
    window.READY = true;
  }

  window.Engine = { init, seek, makeChunks };
})();
