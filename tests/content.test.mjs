import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from '../tools/parse.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { authors, works } = loadContent(root);

// Мектеп бекіткен тізім. Реті де, жазылуы да маңызды.
const LIST = {
  5: ['Адамдық диқаншысы', 'Егіннің бастары', 'Менің атым Қожа', 'Бауыр', 'Анасын сағынған бала', 'Нағыз әже қайда?', 'Мексика ұлы'],
  6: ['Шығамын тірі болсам адам болып', 'Жусан иісі', 'Тортай мінер ақ боз ат', 'Қажымұқан', 'Прописка', 'Ана тілі'],
  7: ['Батыр Баян', 'Көксерек', 'Жау тылындағы бала', 'Тәмпіш қара', 'Нарынқұм зауалы', 'Тәуелсізбін', 'Қонақтар'],
  8: ['Бақытсыз Жамал', 'Ұшқан ұя', 'Аққулар ұйықтағанда', 'Әпке', 'Күй аңызы', 'Айдағы жасырынбақ', 'Мәңгілік бала бейне'],
  9: ['Құлагер', 'Шұғаның белгісі', 'Ұлпан', 'Сағыныш', 'Өлең, мен сені аялап өтем', 'Бәйтерек', 'Тар кезең'],
  10: ['Шақан шері', 'Алғашқы ұстаз', 'Біз түркілерміз', 'Тағдыр', 'Томирис', 'Тәуекел той'],
  11: ['Абай жолы', 'Қызыл кітап', 'Тойдан қайтқан қазақтар'],
};

test('43 шығарма мектеп тізімімен дәл сәйкес', () => {
  assert.equal(works.length, 43);
  for (const [g, titles] of Object.entries(LIST)) {
    assert.deepEqual(works.filter((w) => w.grade === Number(g)).map((w) => w.title), titles, `${g}-сынып`);
  }
});

test('әр шығарманың авторы, өмірбаяны және дереккөзі бар', () => {
  const byId = Array.isArray(authors) ? Object.fromEntries(authors.map((a) => [a.id, a])) : authors;
  const used = new Set();
  for (const w of works) {
    const a = byId[w.author];
    assert.ok(a, `${w.id}: автор жоқ`);
    used.add(w.author);
    assert.ok(a.bio && [].concat(a.bio).join(' ').length > 150, `${w.author}: өмірбаян қысқа`);
  }
  assert.equal(used.size, 41);
  assert.deepEqual(Object.keys(byId).filter((id) => !used.has(id)), [], 'артық автор');
});

test('әр шығармада 8-12 тапсырма, кемінде 5 түрі, ашық сұрақпен аяқталады', () => {
  for (const w of works) {
    assert.ok(w.tasks.length >= 8 && w.tasks.length <= 12, `${w.id}: ${w.tasks.length}`);
    assert.ok(new Set(w.tasks.map((t) => t.t)).size >= 5, `${w.id}: түрі аз`);
    assert.equal(w.tasks.at(-1).t, 'open', w.id);
  }
});

test('сұрақтар қайталанбайды', () => {
  const seen = new Map();
  for (const w of works) for (const t of w.tasks) {
    if (t.t === 'order' || t.t === 'match') continue; // нұсқау сөзі ортақ, мазмұны бөлек
    const k = t.q.toLowerCase();
    assert.ok(!seen.has(k), `${w.id} мен ${seen.get(k)}: ${t.q}`);
    seen.set(k, w.id);
  }
});

test('қате нұсқалар бір-бірін қайталамайды', () => {
  // Сандармен және «тек... ғана» құрылымымен берілген екі сұрақта ұқсастық әдейі.
  const ok = new Set(['bauyr/1', 'meksika-uly/6']);
  const key = (s) => new Set((s.toLowerCase().match(/\p{L}{3,}/gu) || []).map((x) => x.slice(0, 5)));
  for (const w of works) w.tasks.forEach((t, i) => {
    if (!t.o || ok.has(`${w.id}/${i + 1}`)) return;
    const K = t.o.map(key);
    for (let a = 0; a < K.length; a++) for (let b = a + 1; b < K.length; b++) {
      const min = Math.min(K[a].size, K[b].size), n = [...K[a]].filter((x) => K[b].has(x)).length;
      assert.ok(min < 2 || n / min < 0.6, `${w.id} ${i + 1}: «${t.o[a]}» / «${t.o[b]}»`);
    }
  });
});

test('мұғалім тексеретін шығармалар белгіленген', () => {
  const marked = works.filter((w) => w.check).map((w) => w.id).sort();
  // Түпнұсқа мәтіні табылмаған төртеуі белгісіз қалмауы керек.
  for (const id of ['aidagy-zhasyrynbaq', 'tagdyr', 'tomiris', 'toidan-qaitqan-qazaqtar']) assert.ok(marked.includes(id), id);
  for (const w of works.filter((x) => x.check)) assert.ok(w.check.length > 40, w.id);
});

test('бейтаныс әріп пен ұзын сызықша жоқ', () => {
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  const files = ['content', 'site', 'tools'].flatMap((d) => walk(path.join(root, d))).filter((f) => /\.(md|json|js|mjs|html|css)$/.test(f));
  assert.ok(files.length > 43);
  for (const f of files) {
    const s = fs.readFileSync(f, 'utf8');
    assert.ok(!s.includes(String.fromCharCode(0x2014)), `${f}: ұзын сызықша`);
    if (f.endsWith('.md')) for (const word of s.split(/[^\p{L}]+/u)) {
      assert.ok(!(/[a-z]/i.test(word) && /[а-яәіңғүұқөһ]/i.test(word)), `${f}: латын мен кирилл аралас: ${word}`);
    }
  }
});

test('жарияланатын файлдарда жеке жол, пошта, метадерек жоқ', () => {
  const skip = new Set(['node_modules', '.git', '.claude', '.DS_Store']);
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).filter((e) => !skip.has(e.name)).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
  for (const f of walk(root)) {
    const b = fs.readFileSync(f), s = b.toString('latin1');
    if (/\.jpe?g$/.test(f)) assert.ok(!s.includes('Exif\0') && !s.includes('ns.adobe.com/xap') && !s.includes('Photoshop 3.0'), `${f}: метадерек`);
    else if (!/\.(woff|png)$/.test(f) && !f.endsWith('content.test.mjs')) assert.ok(!/\/Users\/|\/home\/[a-z]|[\w.+-]+@[\w-]+\.[a-z]{2,}|ghp_\w{20}|sk-\w{20}/i.test(s), `${f}: жеке дерек`);
  }
});
