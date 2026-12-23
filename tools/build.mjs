// Сайтты жинау: node tools/build.mjs  ->  dist/
import { cpSync, mkdirSync, readFileSync, writeFileSync, rmSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { loadContent } from './parse.mjs';
const root = new URL('..', import.meta.url).pathname, out = join(root, 'dist');
const { authors, works } = loadContent(root);
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'data'), { recursive: true });
// .claude, .DS_Store сияқты жасырын файлдар сайтқа түспесін.
cpSync(join(root, 'site'), out, { recursive: true, filter: (f) => !/\/\.[^/]+$/.test(f) });
// Іздеу индексі: мазмұндамадағы, кейіпкерлердегі, сөздіктегі сөздер, әрқайсысы бір реттен.
const words = (w) => [...new Set(JSON.stringify([w.lead, w.theme, w.idea, w.summary, w.characters, w.vocab]).toLowerCase().match(/[\p{L}]{4,}/gu))].join(' ');
const catalog = works.map((w) => ({ id: w.id, grade: w.grade, title: w.title, author: w.author, genre: w.genre, kind: w.kind, year: w.year, lead: w.lead, n: w.tasks.length, auto: w.tasks.filter((t) => t.t !== 'open').length, find: words(w), check: w.check && 1 }));
writeFileSync(join(out, 'data/catalog.js'), `window.QA_CATALOG=${JSON.stringify({ authors, works: catalog })};\n`);
for (const w of works) writeFileSync(join(out, 'data', w.id + '.js'), `window.QA_WORK(${JSON.stringify(w)});\n`);
const h = createHash('sha256');
for (const f of ['app.js', 'styles.css', ...readdirSync(join(out, 'data')).map((x) => 'data/' + x)]) h.update(readFileSync(join(out, f)));
const v = h.digest('hex').slice(0, 10);
for (const f of ['index.html', '404.html']) writeFileSync(join(out, f), readFileSync(join(out, 'index.html'), 'utf8').replaceAll('__V__', v));
writeFileSync(join(out, '.nojekyll'), '');
console.log(`Дайын: ${works.length} шығарма, ${works.reduce((s, w) => s + w.tasks.length, 0)} тапсырма, нұсқа ${v}`);
