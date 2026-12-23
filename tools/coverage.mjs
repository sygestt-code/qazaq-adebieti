// docs/QAMTU.md: тізімнің қамтылуы. node tools/coverage.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './parse.mjs';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { works, authors } = loadContent(root);
const N = { choice: 'таңдау', who: 'кім', tf: 'ақиқат', match: 'сәйкестік', order: 'рет', gap: 'толтыр', open: 'ашық' };
let s = `# Тізімнің қамтылуы\n\nБарлығы: ${works.length} шығарма, ${works.reduce((a, w) => a + w.tasks.length, 0)} тапсырма, ${new Set(works.map((w) => w.author)).size} автор. Файл автоматты түрде жасалады: \`node tools/coverage.mjs\`.\n`;
for (const g of [...new Set(works.map((w) => w.grade))]) {
  s += `\n## ${g}-сынып\n\n| Шығарма | Автор | Портрет | Кейіпкер | Сөздік | Дереккөз | Тапсырма |\n|---|---|---|---|---|---|---|\n`;
  for (const w of works.filter((x) => x.grade === g)) {
    const c = {}; w.tasks.forEach((t) => { c[N[t.t]] = (c[N[t.t]] || 0) + 1; });
    s += `| ${w.title} | ${authors[w.author].name} | ${authors[w.author].portrait ? 'бар' : 'белгі'} | ${w.characters?.length || 'жоқ'} | ${w.vocab.length} | ${w.sources.length} | ${w.tasks.length}: ${Object.entries(c).map(([k, v]) => `${k} ${v}`).join(', ')} |\n`;
  }
}
const ch = works.filter((w) => w.check);
s += `\n## Мұғалім тексеруі қажет: ${ch.length} шығарма\n\nБұл беттерде сайттың өзінде де ескерту тұр. Тексерілген соң, .md файлынан «тексеру:» жолын алып таста.\n\n${ch.map((w) => `- [ ] ${w.grade}-сынып, «${w.title}»: ${w.check}`).join('\n')}\n`;
fs.writeFileSync(path.join(root, 'docs', 'QAMTU.md'), s);
console.log('docs/QAMTU.md');
