// QR-код жасайды: node tools/qr.mjs https://сайт-мекенжайы/
// Сыртқы кітапханасыз. Byte режимі, M деңгейі (15% қалпына келтіру), 1-10 нұсқа.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

// [блоктағы түзету байты, 1-топ блок саны, дерек байты, 2-топ саны, дерек байты], M деңгейі
const EC = [, [10, 1, 16, 0, 0], [16, 1, 28, 0, 0], [26, 1, 44, 0, 0], [18, 2, 32, 0, 0], [24, 2, 43, 0, 0], [16, 4, 27, 0, 0], [18, 4, 31, 0, 0], [22, 2, 38, 2, 39], [22, 3, 36, 2, 37], [26, 4, 43, 1, 44]];
const ALIGN = [, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);

function rs(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) { const h = Array(g.length + 1).fill(0); g.forEach((c, j) => { h[j] ^= c; h[j + 1] ^= mul(c, EXP[i]); }); g = h; }
  const r = [...data, ...Array(n).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= mul(c, f); }); }
  return r.slice(data.length);
}

export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const cap = (v) => EC[v][1] * EC[v][2] + EC[v][3] * EC[v][4];
  let v = 1;
  while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > cap(v) * 8) v++;
  if (v > 10) throw Error('Мекенжай тым ұзын');
  const bits = [], put = (x, n) => { for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => put(b, 8));
  put(0, Math.min(4, cap(v) * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  const data = []; for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let k = 0; data.length < cap(v); k++) data.push(k % 2 ? 17 : 236);
  const [en, a, al, b, bl] = EC[v], blocks = []; let o = 0;
  for (let i = 0; i < a + b; i++) { const l = i < a ? al : bl; blocks.push(data.slice(o, o + l)); o += l; }
  const ecc = blocks.map((x) => rs(x, en)), out = [];
  for (let i = 0; i < Math.max(al, bl); i++) blocks.forEach((x) => { if (i < x.length) out.push(x[i]); });
  for (let i = 0; i < en; i++) ecc.forEach((x) => out.push(x[i]));

  const n = 17 + 4 * v, m = Array.from({ length: n }, () => Array(n).fill(null));
  const set = (r, c, x) => { if (r >= 0 && c >= 0 && r < n && c < n) m[r][c] = x ? 1 : 0; };
  for (const [r, c] of [[3, 3], [3, n - 4], [n - 4, 3]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); set(r + y, c + x, d !== 2 && d !== 4); }
  const L = ALIGN[v], z = L.length - 1;
  L.forEach((r, i) => L.forEach((c, j) => { if ((i === 0 && j === 0) || (i === 0 && j === z) || (i === z && j === 0)) return; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(r + y, c + x, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
  for (let i = 8; i < n - 8; i++) { if (m[6][i] === null) set(6, i, i % 2 === 0); if (m[i][6] === null) set(i, 6, i % 2 === 0); }
  if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25); const w = (v << 12) | r; for (let i = 0; i < 18; i++) { const x = (w >> i) & 1; set(Math.floor(i / 3), n - 11 + (i % 3), x); set(n - 11 + (i % 3), Math.floor(i / 3), x); } }
  const format = (t, mask) => {
    const d = mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537);
    const w = ((d << 10) | r) ^ 0x5412, bit = (i) => (w >> i) & 1;
    for (let i = 0; i < 6; i++) t[i][8] = bit(i);
    t[7][8] = bit(6); t[8][8] = bit(7); t[8][7] = bit(8);
    for (let i = 9; i < 15; i++) t[8][14 - i] = bit(i);
    for (let i = 0; i < 8; i++) t[8][n - 1 - i] = bit(i);
    for (let i = 8; i < 15; i++) t[n - 15 + i][8] = bit(i);
    t[n - 8][8] = 1;
  };
  format(m, 0);
  const free = m.map((r) => r.map((x) => x === null));
  let k = 0;
  for (let c = n - 1, up = true; c > 0; c -= 2, up = !up) { if (c === 6) c--; for (let i = 0; i < n; i++) { const r = up ? n - 1 - i : i; for (const x of [c, c - 1]) if (free[r][x]) { m[r][x] = k < out.length * 8 ? (out[k >> 3] >> (7 - (k & 7))) & 1 : 0; k++; } } }
  const F = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2, (r, c) => ((r * c) % 2) + ((r * c) % 3), (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2];
  const score = (t) => {
    let s = 0; const cols = t[0].map((_, i) => t.map((r) => r[i]));
    for (const l of [...t, ...cols]) { let run = 1; for (let i = 1; i <= n; i++) { if (l[i] === l[i - 1]) run++; else { if (run >= 5) s += run - 2; run = 1; } } const j = l.join(''); for (let i = 0; i + 11 <= n; i++) { const w = j.slice(i, i + 11); if (w === '10111010000' || w === '00001011101') s += 40; } }
    for (let r = 0; r < n - 1; r++) for (let c = 0; c < n - 1; c++) if (t[r][c] === t[r][c + 1] && t[r][c] === t[r + 1][c] && t[r][c] === t[r + 1][c + 1]) s += 3;
    return s + 10 * Math.floor(Math.abs((t.flat().reduce((x, y) => x + y, 0) * 100) / (n * n) - 50) / 5);
  };
  let best = null, bs = Infinity;
  F.forEach((f, id) => { const t = m.map((r, y) => r.map((x, c) => (free[y][c] && f(y, c) === 0 ? x ^ 1 : x))); format(t, id); const s = score(t); if (s < bs) { bs = s; best = t; } });
  return best;
}

export function svg(text) {
  const m = qr(text), q = 4, n = m.length + q * 2;
  const d = m.flatMap((r, y) => r.map((x, c) => (x ? `M${c + q} ${y + q}h1v1h-1z` : ''))).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="100mm" height="100mm" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path fill="#172C26" d="${d}"/></svg>\n`;
}

export function png(text, px = 60) {
  const m = qr(text), q = 4, n = (m.length + q * 2) * px, raw = Buffer.alloc((n + 1) * n, 255);
  for (let y = 0; y < n; y++) { raw[y * (n + 1)] = 0; const r = m[Math.floor(y / px) - q]; if (r) r.forEach((x, c) => { if (x) raw.fill(0, y * (n + 1) + 1 + (c + q) * px, y * (n + 1) + 1 + (c + q + 1) * px); }); }
  const chunk = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), l = Buffer.alloc(4), c = Buffer.alloc(4); l.writeUInt32BE(d.length); c.writeUInt32BE(zlib.crc32(b)); return Buffer.concat([l, b, c]); };
  const h = Buffer.alloc(13); h.writeUInt32BE(n, 0); h.writeUInt32BE(n, 4); h[8] = 8;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const here = fileURLToPath(import.meta.url);
if (process.argv[1] && fs.realpathSync(process.argv[1]) === here) {
  const url = process.argv[2];
  const u = URL.canParse(url || '') ? new URL(url) : null;
  const local = u && /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[)|\.local$/.test(u.hostname);
  if (!u || u.protocol !== 'https:' || local) { console.error('Тек жалпыға ашық https:// мекенжайы керек. Мысалы: node tools/qr.mjs https://site.example/'); process.exit(1); }
  const dir = path.join(path.dirname(here), '..', 'docs', 'qr'); fs.mkdirSync(dir, { recursive: true });
  const s = svg(u.href);
  fs.writeFileSync(path.join(dir, 'qr.svg'), s);
  fs.writeFileSync(path.join(dir, 'qr.png'), png(u.href));
  const esc = (x) => x.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  fs.writeFileSync(path.join(dir, 'plakat.html'), `<!doctype html><html lang="kk"><meta charset="utf-8"><title>Қазақ әдебиеті: QR плакаты</title><style>@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;display:grid;place-items:center}main{width:210mm;height:296mm;background:#254D42;color:#F7F3E8;padding:24mm;text-align:center;font-family:"PT Serif",Georgia,serif;print-color-adjust:exact;-webkit-print-color-adjust:exact}h1{font-size:54pt;line-height:1;margin:0 0 6mm}p{font-size:19pt;margin:0 0 12mm}svg{width:125mm;height:125mm;display:block;margin:0 auto 10mm;border:3mm solid #D6B56B}small{font:14pt "PT Sans",Arial,sans-serif;overflow-wrap:anywhere}</style><main><h1>Қазақ әдебиеті</h1><p>5-11 сынып. 43 шығарма.<br>Камераны бағыттап, сайтты аш.</p>${s}<small>${esc(u.href)}</small></main></html>\n`);
  console.log('Дайын: docs/qr/qr.svg және qr.png (баспаға), docs/qr/plakat.html (A4)');
}
