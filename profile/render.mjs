// Draws every card (dark/light, desktop/phone) into profile/cards/ and writes README.md.
// To change the words or links, edit intro-source.md and run: npm run build
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';
import * as si from 'simple-icons';

const here = p => new URL(p, import.meta.url);
const require = createRequire(import.meta.url);
const font = f => readFileSync(require.resolve(f));
const MONO = font('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2');
const BOLD = font('@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff2');
const HANS = font('@fontsource/noto-sans-sc/files/noto-sans-sc-chinese-simplified-400-normal.woff2');
const source = readFileSync(here('./intro-source.md'), 'utf8');
const { total, days } = JSON.parse(readFileSync(here('./data/contributions.json'), 'utf8'));

const THEMES = {
  light: { card: '#FBF3EC', border: '#EAD3CC', text: '#1E0B0C', dim: '#7A5E5A', sq: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'] },
  dark: { card: '#140A0B', border: '#2E1A1C', text: '#FBF3EC', dim: '#A98F8B', sq: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'] },
};
const LOOP = 16;
const n = x => +x.toFixed(2);
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function faces(text, boldText = '') {
  const out = [];
  const add = async (buf, chars, family, weight) => {
    if (!chars) return;
    const b = await subsetFont(buf, chars, { targetFormat: 'woff2' });
    out.push(`@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${b.toString('base64')}) format("woff2")}`);
  };
  await add(MONO, text.replace(/[^\x20-\x7e]/g, ''), 'JB', 400);
  await add(BOLD, boldText, 'JB', 700);
  await add(HANS, text.replace(/[\x00-\x7f]/g, ''), 'SC', 400);
  return out.join('');
}

// The finished card is the resting state. Motion only exists when the viewer allows it.
const MOTION = `@media (prefers-reduced-motion:no-preference){
.p{animation:p ${LOOP}s cubic-bezier(.2,.8,.3,1.2) infinite backwards;transform-box:fill-box;transform-origin:center}
.f{animation:f ${LOOP}s ease-out infinite backwards}
.n{animation:n ${LOOP}s ease-out infinite backwards}
.t{animation:t .7s ease-out backwards}
.o{animation:o 3s ease-in-out backwards}
.wa{animation:wa ${LOOP}s step-end infinite}.wb{animation:wb ${LOOP}s step-end infinite}}
@keyframes p{0%{opacity:0;transform:scale(.2)}3%,82%{opacity:1;transform:none}85%,100%{opacity:0;transform:scale(.2)}}
@keyframes f{0%{opacity:0;transform:translateX(-8px)}4%,82%{opacity:1;transform:none}85%,100%{opacity:0;transform:none}}
@keyframes t{0%{opacity:.22}100%{opacity:1}}
@keyframes o{0%{stroke-dashoffset:1}100%{stroke-dashoffset:0}}
@keyframes n{0%{opacity:0}2%,6%{opacity:1}12%,100%{opacity:0}}
@keyframes wa{0%,22%,28%,34%,56%,62%,100%{opacity:1}19%,25%,31%,53%,59%{opacity:0}}
@keyframes wb{0%,22%,28%,34%,56%,62%,100%{opacity:0}19%,25%,31%,53%,59%{opacity:1}}`;

const svg = (w, h, t, body, { css = '', label, r = 14 }) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}"><style>${css}text{font-family:JB,SC,ui-monospace,Menlo,monospace;fill:${t.text}}.n,.wb{opacity:0}${MOTION}</style><rect x=".75" y=".75" width="${w - 1.5}" height="${h - 1.5}" rx="${r}" fill="${t.card}" stroke="${t.border}" stroke-width="1.5"/>${body}</svg>`;

const delay = s => `style="animation-delay:${n(s)}s"`;
const cellPath = (cells, g) => cells.map(([c, r]) => {
  const s = g.pitch * .84, k = s * .2, x = g.x + c * g.pitch, y = g.y + r * g.pitch, a = n(s - 2 * k), q = n(k);
  return `M${n(x + k)} ${n(y)}h${a}q${q} 0 ${q} ${q}v${a}q0 ${q} -${q} ${q}h-${a}q-${q} 0 -${q} -${q}v-${a}q0 -${q} ${q} -${q}z`;
}).join('');
const cell = (c, r, g, fill, cls, d) => {
  const s = n(g.pitch * .84);
  return `<rect ${cls ? `class="${cls}" ${delay(d)} ` : ''}x="${n(g.x + c * g.pitch)}" y="${n(g.y + r * g.pitch)}" width="${s}" height="${s}" rx="${n(s * .2)}" fill="${fill}"/>`;
};

// ---------- 1. Header: "Hi There" + waving hand ----------
const GLYPH = {
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  i: ['.#.', '...', '##.', '.#.', '.#.', '.#.', '###'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  h: ['#....', '#....', '#.##.', '##..#', '#...#', '#...#', '#...#'],
  e: ['.....', '.....', '.###.', '#...#', '#####', '#....', '.###.'],
  r: ['....', '....', '#.##', '##..', '#...', '#...', '#...'],
};
const HAND = ['...#.#.....', '.#.#.#.#...', '.#.#.#.#...', '.#.#.#.#..#', '.#######.##', '.#########.', '.########..', '.########..', '..######...', '...####....', '...####....'];
const on = rows => rows.flatMap((row, r) => [...row].flatMap((ch, c) => ch === '#' ? [[c, r]] : []));
const word = (s, c0, r0) => { const out = []; let c = c0; for (const ch of s) { out.push(...on(GLYPH[ch]).map(([x, y]) => [x + c, y + r0])); c += GLYPH[ch][0].length + 1; } return out; };
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

function header(t, phone) {
  const g = phone ? { x: 16.9, y: 17, pitch: 10.25 } : { x: 41.6, y: 40, pitch: 20 };
  const [W, H, cols, rows] = phone ? [360, 268, 32, 23] : [1280, 337, 60, 13];
  const text = phone ? [...word('Hi', 4, 4), ...word('There', 2, 14)] : [...word('Hi', 3, 3), ...word('There', 15, 3)];
  const [hc, hr] = phone ? [17, 1] : [46, 1];
  const hand = on(HAND);
  const taken = new Set([...text, ...hand.flatMap(([c, r]) => [[c + hc, r + hr], [c + hc + 1, r + hr]])].map(String));
  const blank = []; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) blank.push([c, r]);
  const rand = rng(41), step = phone ? .05 : .03;
  const noise = blank.filter(p => !taken.has(String(p)) && rand() < .2).map(([c, r]) => cell(c, r, g, t.sq[rand() < .65 ? 1 : 2], 'n', .3 + rand() * .9));
  const lit = text.map(([c, r]) => cell(c, r, g, t.sq[3], 'p', .9 + c * step + r * .02));
  const upright = hand.map(([c, r]) => cell(c + hc, r + hr, g, t.sq[4], 'p', 1.1 + (c + hc) * step + (10 - r) * .03));
  const tilted = hand.map(([c, r]) => cell(c + hc + (r < 4 ? 1 : 0), r + hr, g, t.sq[4]));
  return svg(W, H, t, `<path fill="${t.sq[0]}" d="${cellPath(blank, g)}"/>${noise.join('')}${lit.join('')}<g class="wa">${upright.join('')}</g><g class="wb">${tilted.join('')}</g>`, { label: 'Hi There 👋' });
}

// ---------- 2. Intro card: wording comes straight from intro-source.md ----------
const paragraphs = source.split(/\n\s*\n/).map(s => s.trim()).filter(s => s && !s.startsWith('<'));
const plain = paragraphs.map(p => p.replaceAll('**', ''));
const width = s => [...s].reduce((a, ch) => a + (ch.charCodeAt(0) > 127 ? 1 / .6 : 1), 0);
async function intro(t, phone) {
  const L = phone ? { W: 360, x: 46, node: 24, size: 16, lh: 25, gap: 20, top: 40, right: 16, sq: 10 } : { W: 1280, x: 92, node: 50, size: 25, lh: 41, gap: 32, top: 66, right: 50, sq: 16 };
  const max = Math.floor((L.W - L.x - L.right) / (L.size * .6));
  let y = L.top, i = 0; const nodes = [], texts = [];
  for (const p of paragraphs) {
    const at = .7 + i * .75;
    const lines = [[]]; let len = 0;
    for (const w of p.split(/\s+/)) {
      const k = width(w.replaceAll('**', ''));
      if (len && len + 1 + k > max) { lines.push([]); len = 0; }
      lines.at(-1).push(w); len += (len ? 1 : 0) + k;
    }
    nodes.push([y - L.size * .34, at]);
    lines.forEach((ws, j) => {
      const inner = esc(ws.join(' ')).replace(/\*\*(.+?)\*\*/g, `<tspan font-weight="700" fill="${t.sq[t === THEMES.dark ? 4 : 3]}">$1</tspan>`);
      texts.push(`<text class="t" ${delay(at + .15 + j * .12)} x="${L.x}" y="${n(y)}" font-size="${L.size}">${inner}</text>`);
      y += L.lh;
    });
    y += L.gap; i++;
  }
  const H = Math.round(y - L.gap - L.lh + L.top - L.size * .5);
  const line = `<path class="o" ${delay(.6)} d="M${L.node} ${n(nodes[0][0])}V${n(nodes.at(-1)[0])}" pathLength="1" stroke-dasharray="1" stroke="${t.sq[2]}" stroke-width="${phone ? 2 : 3}" fill="none"/>`;
  const dots = nodes.map(([cy, at]) => `<rect class="t" ${delay(at)} x="${L.node - L.sq / 2}" y="${n(cy - L.sq / 2)}" width="${L.sq}" height="${L.sq}" rx="${L.sq * .2}" fill="${t.sq[3]}"/>`).join('');
  const bold = [...source.matchAll(/\*\*(.+?)\*\*/g)].map(m => m[1]).join('');
  return svg(L.W, H, t, line + dots + texts.join(''), { css: await faces(plain.join(' '), bold), label: plain.join(' ') });
}

// ---------- 3. The year ----------
async function year(t, phone) {
  const first = new Date(days[0].date + 'T00:00Z').getUTCDay();
  const pos = days.map((d, i) => ({ ...d, w: Math.floor((i + first) / 7), r: (i + first) % 7 }));
  const weeks = pos.at(-1).w + 1, half = Math.ceil(weeks / 2);
  const caption = `${total.toLocaleString('en-US')} contributions in the last year`;
  const g = phone ? { x: 17, y: 50, pitch: 327 / half } : { x: 42, y: 88, pitch: 1198 / weeks };
  const place = ({ w, r }) => phone && w >= half ? [w - half, r + 8] : [w, r];
  const H = phone ? Math.round(50 + 15 * g.pitch + 15) : Math.round(88 + 7 * g.pitch + 36);
  const lit = pos.filter(d => d.level).map(d => cell(...place(d), g, t.sq[d.level], 'p', .6 + d.w * .05 + d.r * .015));
  const s = phone ? { x: 17, y: 31, f: 14, q: 9 } : { x: 42, y: 56, f: 24, q: 15 };
  const head = `<rect x="${s.x}" y="${s.y - s.q}" width="${s.q}" height="${s.q}" rx="${s.q * .2}" fill="${t.sq[3]}"/><text x="${s.x + s.q * 1.8}" y="${s.y}" font-size="${s.f}">${caption}</text>`;
  return svg(phone ? 360 : 1280, H, t, `${head}<path fill="${t.sq[0]}" d="${cellPath(pos.map(place), g)}"/>${lit.join('')}`, { css: await faces(caption), label: caption });
}

// ---------- 4. Links: addresses come from intro-source.md ----------
const linkedin = Buffer.from(source.match(/base64,([^"]+?)"/)[1], 'base64').toString().match(/ d="([^"]+)"/)[1];
const ICON = { X: si.siX.path, LinkedIn: linkedin, Instagram: si.siInstagram.path, YouTube: si.siYoutube.path, Gmail: si.siGmail.path };
const links = [...source.matchAll(/<a href="([^"]+)"><img src="[^"]+" alt="([^"]+)">/g)].map(([, href, name]) => ({ href, name }));
async function link(t, phone, name, i) {
  const at = .5 + i * .18, fill = t.sq[t === THEMES.dark ? 4 : 3];
  const css = await faces(name);
  const body = phone
    ? `<g class="p" ${delay(at)}><g transform="translate(41 24) scale(1.6)"><path fill="${fill}" d="${ICON[name]}"/></g></g><text class="f" ${delay(at + .2)} x="60" y="98" text-anchor="middle" font-size="18">${name}</text>`
    : (() => { const w = 34 + 14 + name.length * 13.2, x = (240 - w) / 2; return `<g class="p" ${delay(at)}><g transform="translate(${n(x)} 23) scale(1.4167)"><path fill="${fill}" d="${ICON[name]}"/></g></g><text class="f" ${delay(at + .2)} x="${n(x + 48)}" y="48" font-size="22">${name}</text>`; })();
  return svg(phone ? 120 : 240, phone ? 120 : 80, t, body, { css, label: name });
}

rmSync(here('./cards/'), { recursive: true, force: true }); mkdirSync(here('./cards/'), { recursive: true });
for (const [theme, t] of Object.entries(THEMES)) for (const phone of [false, true]) {
  const save = (name, s) => writeFileSync(here(`./cards/${name}-${phone ? 'phone-' : ''}${theme}.svg`), s);
  save('header', header(t, phone));
  save('intro', await intro(t, phone));
  save('year', await year(t, phone));
  for (const [i, l] of links.entries()) save(`link-${l.name.toLowerCase()}`, await link(t, phone, l.name, i));
}

// GitHub only keeps <picture> intact when it is written on one line.
const pic = (name, alt, w = '100%') => { const f = v => `profile/cards/${name}-${v}.svg`; return `<picture><source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="${f('phone-dark')}"><source media="(max-width: 600px)" srcset="${f('phone-light')}"><source media="(prefers-color-scheme: dark)" srcset="${f('dark')}"><img src="${f('light')}" width="${w}" alt="${esc(alt)}"></picture>`; };
const yearAlt = `${total.toLocaleString('en-US')} contributions in the last year`;
writeFileSync(here('../README.md'), [
  '![Profile views](https://komarev.com/ghpvc/?username=zhoulinhua0-star)',
  `<p align="center">${pic('header', 'Hi There 👋')}</p>`,
  `<p align="center">${pic('intro', plain.join(' '))}</p>`,
  `<p align="center">${pic('year', yearAlt)}</p>`,
  `<p align="center">${links.map(l => `<a href="${l.href}">${pic('link-' + l.name.toLowerCase(), l.name, '18%')}</a>`).join(' ')}</p>`,
].join('\n\n') + '\n');
