import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
execFileSync(process.execPath, [path.join(root, 'tools/build.mjs')]);
const box = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(dist, 'data/catalog.js'), 'utf8'), box);
const cat = JSON.parse(JSON.stringify(box.window.QA_CATALOG));

test('каталогта 43 шығарма, әрқайсысының файлы ашылады', () => {
  assert.equal(cat.works.length, 43);
  const js = fs.readdirSync(path.join(dist, 'data'), { recursive: true }).map(String).filter((f) => f.endsWith('.js'));
  let n = 0;
  for (const f of js) {
    const b = { window: { QA_WORK: (w) => { n++; assert.ok(w.tasks.length >= 8); } }, QA_WORK: null };
    b.QA_WORK = b.window.QA_WORK;
    vm.runInNewContext(fs.readFileSync(path.join(dist, 'data', f), 'utf8'), b);
  }
  assert.equal(n, 43);
});

test('HTML мен CSS сілтеген файлдардың бәрі бар', () => {
  const refs = [];
  const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  for (const m of html.matchAll(/(?:src|href)="([^"#]+)"/g)) refs.push(m[1]);
  const css = fs.readFileSync(path.join(dist, 'styles.css'), 'utf8');
  for (const m of css.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) refs.push(m[1]);
  const local = refs.filter((r) => !/^(data:|https?:)/.test(r)).map((r) => r.split('?')[0]);
  assert.ok(local.length > 4);
  for (const r of local) assert.ok(fs.existsSync(path.join(dist, r)), r);
});

test('портрет файлдары бар және лицензиясы жазылған', () => {
  const list = Array.isArray(cat.authors) ? cat.authors : Object.values(cat.authors);
  const p = list.filter((a) => a.portrait).map((a) => a.portrait);
  assert.equal(p.length, 15);
  for (const x of p) {
    assert.ok(fs.existsSync(path.join(dist, 'img', path.basename(x.file))), x.file);
    assert.ok(x.license && x.page, x.file);
  }
});

test('бөгде сайттан ештеңе жүктелмейді, бақылау коды жоқ', () => {
  for (const f of ['index.html', 'app.js', 'styles.css']) {
    const s = fs.readFileSync(path.join(dist, f), 'utf8');
    assert.ok(!/google-analytics|gtag|metrika|facebook\.net|fonts\.googleapis/i.test(s), f);
    assert.ok(!/(?:src=|@import\s+|url\()["']?https?:/i.test(s), f);
    assert.ok(!/127\.0\.0\.1|localhost/.test(s), f);
  }
});
