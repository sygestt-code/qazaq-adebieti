// Дереккөз сілтемелерін тексереді: node tools/links.mjs
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './parse.mjs';

const { works, authors } = loadContent(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const urls = new Map();
const add = (u, who) => u && urls.set(u, [...(urls.get(u) || []), who]);
const scan = (o, who) => {
  if (typeof o === 'string') { if (/^https?:\/\//.test(o)) add(o, who); } else if (o && typeof o === 'object') Object.values(o).forEach((v) => scan(v, who));
};
works.forEach((w) => scan(w.sources, w.id));
(Array.isArray(authors) ? authors : Object.entries(authors).map(([id, a]) => ({ id, ...a }))).forEach((a) => scan(a, a.id));

const byHost = Map.groupBy([...urls.keys()], (u) => new URL(u).host);
const bad = [];
await Promise.all([...byHost.values()].map(async (list) => {
  for (const u of list) {
    let s;
    for (let i = 0; i < 3; i++) {
      try {
        const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (link check)' }, signal: AbortSignal.timeout(20000) });
        await r.body?.cancel();
        s = r.status;
        if (s !== 429) break;
      } catch (e) { s = e.cause?.code || e.name; }
      await new Promise((r) => setTimeout(r, 2500 * (i + 1)));
    }
    if (s !== 200) bad.push(`${s}  ${u}  (${urls.get(u).join(', ')})`);
    await new Promise((r) => setTimeout(r, 250));
  }
}));
console.log(`Сілтеме: ${urls.size}, ашылмағаны: ${bad.length}`);
bad.sort().forEach((b) => console.log(b));
