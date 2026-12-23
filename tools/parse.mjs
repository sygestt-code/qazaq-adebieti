// Мазмұн файлдарын (.md) оқып, тексеріп, құрылымға айналдырады.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SECTIONS = { 'Контекст': 'context', 'Мазмұны': 'summary', 'Кейіпкерлер': 'characters', 'Талдау': 'analysis', 'Сөздік': 'vocab', 'Дереккөздер': 'sources', 'Ескерту': 'note', 'Тапсырмалар': 'tasks' };
const TYPES = { 'таңдау': 'choice', 'кім': 'who', 'ақиқат': 'tf', 'сәйкестік': 'match', 'рет': 'order', 'толтыр': 'gap', 'ашық': 'open' };
const paras = (s) => s.split(/\n\s*\n/).map((x) => x.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
const rows = (s, n, where) => s.split('\n').filter((l) => l.trim()).map((l) => {
  let p = l.replace(/^- /, '').split(' | ').map((x) => x.trim());
  if (/^https?:/.test(p.at(-1))) p = [p.slice(0, -1).join(' | '), p.at(-1)];
  if (!l.startsWith('- ') || p.length !== n || p.some((x) => !x)) throw new Error(`${where}: жол «- » деп басталып, ${n} бөліктен тұруы керек: ${l}`);
  return p;
});

export function parseTask(block, where) {
  const lines = block.split('\n').map((l) => l.trimEnd()).filter(Boolean);
  const m = lines[0].match(/^\[(.+?)\]\s+(.+)$/);
  if (!m || !TYPES[m[1]]) throw new Error(`${where}: белгісіз тапсырма түрі: ${lines[0]}`);
  const t = { t: TYPES[m[1]], q: m[2] };
  const o = [], good = [], pairs = [], items = [], crit = [], bad = (l) => { throw new Error(`${where}: түсініксіз жол: ${l}`); };
  for (const l of lines.slice(1)) {
    const v = l.slice(2).trim();
    if (l.startsWith('! ')) t.e = v;
    else if ((t.t === 'choice' || t.t === 'who') && /^[+-] /.test(l)) { if (l[0] === '+') good.push(o.length); o.push(v); }
    else if (t.t === 'tf' && l.startsWith('= ')) { if (!['иә', 'жоқ'].includes(v)) bad(l); t.a = v === 'иә'; }
    else if (t.t === 'match' && l.startsWith('- ')) { const p = v.split(' = '); if (p.length !== 2) bad(l); pairs.push(p.map((x) => x.trim())); }
    else if (t.t === 'order' && /^\d+\. /.test(l)) items.push(l.replace(/^\d+\. /, ''));
    else if (t.t === 'gap' && l.startsWith('= ')) t.a = v.split(' / ').map((x) => x.trim());
    else if (t.t === 'open' && l.startsWith('* ')) crit.push(v);
    else if (t.t === 'open' && l.startsWith('> ')) t.m = v;
    else bad(l);
  }
  const need = (c, msg) => { if (!c) throw new Error(`${where}: ${msg}: ${t.q}`); };
  if (t.t === 'choice' || t.t === 'who') { need(good.length === 1 && o.length >= 3, 'бір дұрыс жауап және кемінде 3 нұсқа керек'); need(new Set(o).size === o.length, 'нұсқа қайталанған'); t.o = o; t.a = good[0]; }
  if (t.t === 'tf') need(typeof t.a === 'boolean', '= иә немесе = жоқ керек');
  if (t.t === 'match') { need(pairs.length >= 3, 'кемінде 3 жұп керек'); need(new Set(pairs.map((p) => p[1])).size === pairs.length && new Set(pairs.map((p) => p[0])).size === pairs.length, 'жұптар бірегей болуы керек'); t.p = pairs; }
  if (t.t === 'order') { need(items.length >= 4 && new Set(items).size === items.length, 'кемінде 4 бірегей оқиға керек'); t.i = items; }
  if (t.t === 'gap') need(t.a?.length && t.q.split('___').length === 2, 'бір ___ және = жауап керек');
  if (t.t === 'open') need(crit.length >= 3 && t.m, 'кемінде 3 өлшем және үлгі жауап керек'), t.c = crit;
  else need(t.e, 'түсіндірме (!) керек');
  return t;
}

export function parseWork(text, id, grade) {
  const where = `${grade}-сынып/${id}`;
  const [head, ...secs] = text.replace(/\r/g, '').split(/^## /m);
  const title = head.match(/^# (.+)$/m)?.[1].trim();
  const meta = Object.fromEntries([...head.matchAll(/^([а-яәғқңөұүһі]+): (.+)$/gm)].map((m) => [m[1], m[2].trim()]));
  const w = { id, grade, title, author: meta['автор'], genre: meta['жанр'], kind: meta['түрі'], year: meta['жыл'], lead: meta['түйін'], check: meta['тексеру'] };
  for (const k of ['title', 'author', 'genre', 'kind', 'year', 'lead']) if (!w[k]) throw new Error(`${where}: «${k}» толтырылмаған`);
  for (const s of secs) {
    const nl = s.indexOf('\n'), name = s.slice(0, nl).trim(), body = s.slice(nl + 1).trim(), key = SECTIONS[name];
    if (!key) throw new Error(`${where}: белгісіз бөлім «${name}»`);
    if (key === 'characters') w.characters = rows(body, 3, where);
    else if (key === 'vocab' || key === 'sources') w[key] = rows(body, 2, where);
    else if (key === 'analysis') {
      const L = body.split('\n').filter((l) => l.trim());
      w.theme = L.find((l) => l.startsWith('Тақырыбы: '))?.slice(10); w.idea = L.find((l) => l.startsWith('Идеясы: '))?.slice(8);
      w.analysis = rows(L.filter((l) => l.startsWith('- ')).join('\n'), 2, where);
    } else if (key === 'tasks') w.tasks = body.split(/\n\s*\n/).map((b) => parseTask(b, where));
    else w[key] = paras(body);
  }
  for (const k of ['context', 'summary', 'theme', 'idea', 'analysis', 'vocab', 'sources', 'tasks']) if (!w[k]?.length) throw new Error(`${where}: «${k}» бөлімі жоқ`);
  return w;
}

export function loadContent(root) {
  const authors = JSON.parse(readFileSync(join(root, 'content/authors.json'), 'utf8'));
  const works = [];
  for (const d of readdirSync(join(root, 'content')).filter((x) => /^\d+-synyp$/.test(x)).sort((a, b) => parseInt(a) - parseInt(b)))
    for (const f of readdirSync(join(root, 'content', d)).filter((x) => x.endsWith('.md')).sort())
      works.push(parseWork(readFileSync(join(root, 'content', d, f), 'utf8'), f.replace(/^\d+-|\.md$/g, ''), parseInt(d)));
  for (const w of works) if (!authors[w.author]) throw new Error(`${w.id}: «${w.author}» авторы authors.json ішінде жоқ`);
  if (new Set(works.map((w) => w.id)).size !== works.length) throw new Error('Шығарма файлдарының аты қайталанған');
  return { authors, works };
}
