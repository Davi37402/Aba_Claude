// Gera um mapa estilizado (SVG 1920x1080) para a cena "map" do motor.
// Uso: node scripts/make_map.mjs mapa.json saida.svg.json
// mapa.json = { "bbox": [lonMin, latMin, lonMax, latMax], "pins": [{"id":"aldea","lon":-2.85,"lat":52.40}], "detail": "10m" }
// Saída: { svg: "<path…>", pins: {id: [x,y]}, width, height } — usada pelo motor para desenhar e animar a câmera.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { geoMercator, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
const require = createRequire(import.meta.url);

const [,, inFile, outFile] = process.argv;
const cfg = JSON.parse(fs.readFileSync(inFile, 'utf8'));
const W = 1920, H = 1080;
const topo = require(`world-atlas/countries-${cfg.detail || '10m'}.json`);
const land = feature(topo, topo.objects.countries);
const [x0, y0, x1, y1] = cfg.bbox;
const box = { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[[x0, y0], [x0, y1], [x1, y1], [x1, y0], [x0, y0]]] } };
const proj = geoMercator().fitExtent([[0, 0], [W, H]], box).clipExtent([[-400, -400], [W + 400, H + 400]]);
const path = geoPath(proj).digits(1);
// ignora polígonos com anel invertido, que projetados cobririam a tela inteira (ex.: Maldivas, Antártida)
const full = (W + 800) * (H + 800) * 0.9;
const d = land.features.filter(f => path.area(f) < full).map(f => path(f)).filter(Boolean).join('');
const pins = {};
for (const p of cfg.pins || []) pins[p.id] = proj([p.lon, p.lat]).map(v => +v.toFixed(1));
fs.writeFileSync(outFile, JSON.stringify({ width: W, height: H, d, pins }));
console.log(`mapa salvo em ${outFile} (${(d.length / 1024).toFixed(0)} KB), pinos:`, pins);
