'use strict';
(() => {
  const { authors, works } = window.QA_CATALOG;
  const V = document.currentScript?.dataset.v || '';
  const GRADES = [...new Set(works.map((w) => w.grade))].sort((a, b) => a - b);
  const byId = Object.fromEntries(works.map((w) => [w.id, w]));
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const main = $('#main'), live = $('#live');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const say = (t) => { live.textContent = ''; setTimeout(() => { live.textContent = t; }, 30); };
  const norm = (s) => s.toLocaleLowerCase('kk').replace(/[«»"“”„.,!?:;()]/g, '').replace(/[‐‑–-]/g, ' ').replace(/i/g, 'і').replace(/\s+/g, ' ').trim();

  /* ---------- Сақтау: тек осы құрылғыда ---------- */
  const KEY = 'qazaq-adebieti.v1';
  let storageOk = true;
  const fresh = () => ({ v: 1, w: {}, last: null });
  const valid = (d) => d && d.v === 1 && d.w && typeof d.w === 'object' && !Array.isArray(d.w);
  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY)); return valid(d) ? d : fresh(); } catch { return fresh(); }
  }
  let S = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; } catch { storageOk = false; }
  }
  save();
  addEventListener('storage', (e) => { if (e.key === KEY) S = load(); });
  const rec = (id) => (S.w[id] ||= { a: {}, run: 0, best: null, read: false });
  const peek = (id) => S.w[id] || { a: {}, run: 0, best: null, read: false };
  const doneCount = (w) => Object.entries(peek(w.id).a).filter(([i, x]) => x.d && +i < w.n).length;
  const isDone = (w) => peek(w.id).best !== null;
  const status = (w) => (isDone(w) ? 'done' : doneCount(w) || peek(w.id).read ? 'going' : 'new');
  const points = (w) => Object.values(peek(w.id).a).reduce((s, x) => s + (x.p || 0), 0);
  const pct = (w) => Math.round((points(w) / (w.auto * 2)) * 100);
  const gradeWorks = (g) => works.filter((w) => w.grade === g);

  /* ---------- Ою-өрнек ---------- */
  const HORN = 'M50 100V56c0-20 11-31 25-31 12 0 20 9 20 20s-8 18-16 18-13-6-13-13 5-10 9-10';
  const horns = (c) => `<g class="${c || ''}"><path d="${HORN}"/><path d="${HORN}" transform="matrix(-1 0 0 1 100 0)"/></g>`;
  const medallion = (cls = '', text = '') => `<svg class="medal ${cls}" viewBox="0 0 240 240" aria-hidden="true"><g class="m-line">${[0, 90, 180, 270].map((r) => `<g transform="rotate(${r} 120 120) translate(70 -4)">${horns()}</g>`).join('')}${[45, 135, 225, 315].map((r) => `<path transform="rotate(${r} 120 120)" d="M120 78c-14-14-14-34 0-52 14 18 14 38 0 52Z"/>`).join('')}</g>${text ? `<circle class="m-disc" cx="120" cy="120" r="50"/><text x="120" y="122" text-anchor="middle" dominant-baseline="central">${esc(text)}</text>` : '<path class="m-core" d="M120 88l32 32-32 32-32-32Z"/>'}</svg>`;
  let pid = 0;
  const border = () => { const i = 'b' + ++pid; return `<svg class="border" height="34" aria-hidden="true"><defs><pattern id="${i}" width="68" height="34" patternUnits="userSpaceOnUse"><g transform="translate(17 1) scale(.32)">${horns()}</g><path class="b-dot" d="M0 9l7 8-7 8-7-8ZM68 9l7 8-7 8-7-8Z"/></pattern></defs><rect width="100%" height="34" fill="url(#${i})"/></svg>`; };

  const ICON = {
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>', arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>', back: '<path d="M20 12H5M11 6l-6 6 6 6"/>', check: '<path d="m4 12.5 5.2 5L20 6.500"/>', cross: '<path d="M6 6l12 12M18 6 6 18"/>', redo: '<path d="M20 11a8 8 0 1 0-2.300 6.300M20 4v7h-7"/>',
  };
  const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

  /* ---------- Портреттер ---------- */
  const initials = (n) => n.split(' ').slice(0, 2).map((x) => x[0]).join('');
  function portrait(id, cls = '') {
    const a = authors[id], p = a.portrait;
    if (!p) return `<div class="por por-m ${cls}" role="img" aria-label="${esc(a.name)}: әріптік белгі">${medallion('', initials(a.name))}</div>`;
    return `<svg class="por ${cls}" viewBox="${p.crop.join(' ')}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(a.name)}, ${esc(p.what || 'портреті')}"><image href="img/${p.file}" width="${p.size[0]}" height="${p.size[1]}"/></svg>`;
  }

  /* ---------- Тұрақты бөліктер ---------- */
  $('#top').innerHTML = `<div class="wrap bar"><a class="logo" href="#/">${medallion('sm')}<span>Қазақ әдебиеті</span></a><nav aria-label="Негізгі мәзір"><a href="#/synyptar" data-n="synyptar">Сыныптар</a><a href="#/avtorlar" data-n="avtorlar">Авторлар</a><a href="#/izdeu" data-n="izdeu">Іздеу</a><a href="#/natizhe" data-n="natizhe">Нәтижем</a></nav></div>`;
  $('#foot').innerHTML = `${border()}<div class="wrap foot-in"><p><b>Қазақ әдебиеті</b><br>Қазақ тілі мен әдебиеті бірлестігінің 5-11 сыныптарға арналған оқу сайты.</p><p><a href="#/nusqaulyq">Сайтты қалай қолдану керек</a><br><a href="#/turaly">Сайт туралы, дереккөздер және суреттер</a><br>Нәтиже тек осы құрылғыда сақталады.</p></div>`;

  const gradeLink = (g) => `<a href="#/synyp/${g}">${g}-сынып</a>`;
  const badge = (w) => { const s = status(w); return s === 'done' ? `<span class="st st-done">${icon('check')}${peek(w.id).best}%</span>` : s === 'going' ? `<span class="st st-going">${doneCount(w)}/${w.n}</span>` : `<span class="st">${w.n} тапсырма</span>`; };
  const row = (w, showGrade) => `<li><a class="row" href="#/shygarma/${w.id}">${portrait(w.author, 'por-s')}<span class="row-t"><strong>${esc(w.title)}</strong><span>${esc(authors[w.author].name)}</span></span><span class="row-g">${showGrade ? w.grade + '-сынып, ' : ''}${esc(w.genre.toLowerCase())}</span>${badge(w)}</a></li>`;

  /* ---------- Беттер ---------- */
  function lastCard() {
    const l = S.last, w = l && byId[l.id];
    if (!w) return '';
    const d = doneCount(w), href = l.i !== undefined && !isDone(w) ? `#/shygarma/${w.id}/tapsyrma/${l.i + 1}` : `#/shygarma/${w.id}`;
    return `<a class="resume" href="${href}">${portrait(w.author, 'por-s')}<span><small>Тоқтаған жерден жалғастыру</small><strong>${esc(w.title)}</strong><small>${isDone(w) ? `Аяқталған, үздік нәтиже ${peek(w.id).best}%` : d ? `${w.n} тапсырманың ${d}-і орындалды` : 'Мәтін ашылған, тапсырма әлі басталмаған'}</small></span>${icon('arrow')}</a>`;
  }
  const shelf = () => `<ol class="shelf">${GRADES.map((g) => { const ws = gradeWorks(g), d = ws.filter(isDone).length; return `<li><a class="spine s${g}" href="#/synyp/${g}" aria-label="${g}-сынып, ${ws.length} шығарма, ${d} аяқталды"><span class="sp-orn">${medallion()}</span><span class="sp-n">${g}</span><span class="sp-w">сынып</span><span class="sp-c">${ws.length} шығарма</span><progress max="${ws.length}" value="${d}" aria-hidden="true"></progress></a></li>`; }).join('')}</ol>`;

  const views = {
    home() {
      const done = works.filter(isDone).length;
      return { title: 'Қазақ әдебиеті', nav: '', html: `
<section class="hero"><div class="wrap hero-in"><div class="hero-t"><h1>Қазақ <br>әдебиеті</h1><p>43 шығарма, 41 автор. Оқы, талда, біліміңді тексер.</p>
<form class="find" role="search" data-find><label class="sr" for="q0">Шығарма немесе автор іздеу</label>${icon('search')}<input id="q0" name="q" type="search" autocomplete="off" placeholder="Шығарма немесе автор"><button class="btn gold">Іздеу</button></form></div>${medallion('hero-m')}</div>${border()}</section>
<section class="wrap pad">${lastCard()}<div class="h-row"><h2>Сыныбыңды таңда</h2>${done ? `<a class="more" href="#/natizhe">${done} шығарма аяқталды</a>` : ''}</div>${shelf()}</section>
<section class="band"><div class="wrap pad how"><h2>Әр шығарма төрт қадамнан тұрады</h2><ol><li><b>Таныс</b>Автордың өмірі мен шығарма жазылған дәуір.</li><li><b>Оқы</b>Мазмұны, кейіпкерлері, түсініксіз сөздердің мағынасы.</li><li><b>Талда</b>Тақырыбы, идеясы, көркемдік тәсілдері.</li><li><b>Тексер</b>Түсіндірмесі бар тапсырмалар мен жазба сұрақ.</li></ol></div></section>` };
    },
    synyptar() { return { title: 'Сыныптар', nav: 'synyptar', html: `<section class="wrap pad"><h1>Сыныптар</h1><p class="lead">Мектеп тізіміндегі 43 шығарма сынып бойынша бөлінген.</p>${shelf()}</section>` }; },
    synyp(g) {
      g = +g; if (!GRADES.includes(g)) return null;
      const ws = gradeWorks(g), d = ws.filter(isDone).length, i = GRADES.indexOf(g);
      return { title: `${g}-сынып`, nav: 'synyptar', html: `<section class="ghead"><div class="wrap ghead-in"><p class="crumb"><a href="#/synyptar">Сыныптар</a></p><h1><span>${g}</span>-сынып</h1><p>${ws.length} шығарма, ${d} аяқталды</p><progress max="${ws.length}" value="${d}" aria-label="Аяқталған шығармалар"></progress>${medallion('ghead-m')}</div>${border()}</section>
<section class="wrap pad"><ul class="rows">${ws.map((w) => row(w)).join('')}</ul><nav class="pn" aria-label="Көрші сыныптар">${i > 0 ? `<a href="#/synyp/${GRADES[i - 1]}">${icon('back')}${GRADES[i - 1]}-сынып</a>` : '<span></span>'}${i < GRADES.length - 1 ? `<a href="#/synyp/${GRADES[i + 1]}">${GRADES[i + 1]}-сынып${icon('arrow')}</a>` : ''}</nav></section>` };
    },
    avtorlar() {
      const L = Object.keys(authors).sort((a, b) => authors[a].sort.localeCompare(authors[b].sort, 'kk'));
      return { title: 'Авторлар', nav: 'avtorlar', html: `<section class="wrap pad"><h1>Авторлар</h1><p class="lead">Ашық лицензиялы портрет табылмаған авторларға әріптік белгі қойылды.</p><ul class="people">${L.map((id) => `<li><a href="#/avtor/${id}">${portrait(id)}<strong>${esc(authors[id].name)}</strong><span>${esc(authors[id].years)}</span></a></li>`).join('')}</ul></section>` };
    },
    avtor(id) {
      const a = authors[id]; if (!a) return null;
      return { title: a.name, nav: 'avtorlar', html: `<article class="wrap pad auth"><p class="crumb"><a href="#/avtorlar">Авторлар</a></p><div class="auth-in">${bigPortrait(id)}<div><h1>${esc(a.name)}</h1><p class="years">${esc(a.years)}</p><div class="prose">${a.bio.map((p) => `<p>${esc(p)}</p>`).join('')}</div>${srcList(a.sources)}<h2>Сайттағы шығармалары</h2><ul class="rows">${works.filter((w) => w.author === id).map((w) => row(w, 1)).join('')}</ul></div></div></article>` };
    },
    izdeu(_, q) {
      const kinds = [...new Set(works.map((w) => w.kind))].sort((a, b) => a.localeCompare(b, 'kk'));
      return { title: 'Іздеу', nav: 'izdeu', html: `<section class="wrap pad"><h1>Іздеу</h1><form class="filters" role="search" data-live><div class="find lt"><label class="sr" for="q1">Іздеу сөзі</label>${icon('search')}<input id="q1" name="q" type="search" autocomplete="off" placeholder="Атауы, авторы, кейіпкері" value="${esc(q.get('q') || '')}"></div>
<label>Сынып<select name="g"><option value="">Барлығы</option>${GRADES.map((g) => `<option value="${g}"${q.get('g') == g ? ' selected' : ''}>${g}-сынып</option>`).join('')}</select></label>
<label>Түрі<select name="k"><option value="">Барлығы</option>${kinds.map((k) => `<option${q.get('k') === k ? ' selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
<label>Күйі<select name="s">${[['', 'Барлығы'], ['new', 'Басталмаған'], ['going', 'Басталған'], ['done', 'Аяқталған']].map(([v, t]) => `<option value="${v}"${(q.get('s') || '') === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label></form><p class="count" id="count" role="status"></p><ul class="rows" id="hits"></ul></section>`, after: search };
    },
    natizhe() {
      const d = works.filter(isDone), avg = d.length ? Math.round(d.reduce((s, w) => s + peek(w.id).best, 0) / d.length) : 0, going = works.filter((w) => status(w) === 'going');
      const total = works.reduce((s, w) => s + doneCount(w), 0);
      return { title: 'Нәтижем', nav: 'natizhe', html: `<section class="wrap pad res"><h1>Нәтижем</h1>${storageOk ? '' : '<p class="warn">Браузер деректі сақтауға рұқсат бермей тұр. Бет жабылса, нәтиже жоғалады.</p>'}${!d.length && !going.length ? `<p class="lead">Әзірге нәтиже жоқ. Бір шығарманы ашып, тапсырмаларын орындап көр.</p><p><a class="btn" href="#/synyptar">Сынып таңдау</a></p>` : `
<dl class="sum"><div><dt>Аяқталған шығарма</dt><dd>${d.length}<small>/${works.length}</small></dd></div><div><dt>Орташа үздік нәтиже</dt><dd>${avg}<small>%</small></dd></div><div><dt>Осы айналымда орындалған тапсырма</dt><dd>${total}</dd></div></dl>
${going.length ? `<h2>Басталған шығармалар</h2><ul class="rows">${going.map((w) => row(w, 1)).join('')}</ul>` : ''}
<h2>Сынып бойынша</h2><div class="tbl"><table><thead><tr><th scope="col">Сынып</th><th scope="col">Аяқталды</th><th scope="col">Орташа</th></tr></thead><tbody>${GRADES.map((g) => { const ws = gradeWorks(g), x = ws.filter(isDone); return `<tr><th scope="row">${gradeLink(g)}</th><td>${x.length}/${ws.length}</td><td>${x.length ? Math.round(x.reduce((s, w) => s + peek(w.id).best, 0) / x.length) + '%' : 'әзірге жоқ'}</td></tr>`; }).join('')}</tbody></table></div>
${d.length ? `<h2>Аяқталған шығармалар</h2><div class="tbl"><table><thead><tr><th scope="col">Шығарма</th><th scope="col">Үздік</th><th scope="col">Соңғы рет</th></tr></thead><tbody>${d.map((w) => `<tr><th scope="row"><a href="#/shygarma/${w.id}">${esc(w.title)}</a></th><td>${peek(w.id).best}%</td><td>${esc(peek(w.id).at || '')}</td></tr>`).join('')}</tbody></table></div>` : ''}`}
<div class="acts"><button class="btn line" data-act="print">Басып шығару</button><button class="btn line" data-act="export">Файлға сақтау</button><label class="btn line filebtn">Файлдан қалпына келтіру<input type="file" accept="application/json,.json" data-import></label><button class="btn line danger" data-act="reset">Бәрін өшіру</button></div><p class="hint">Нәтиже сервер не интернетке жіберілмейді. Басқа құрылғыға өту үшін файлға сақтап, сол жерде қалпына келтір.</p><div id="msg" role="status"></div></section>` };
    },
    nusqaulyq() {
      return { title: 'Сайтты қалай қолдану керек', nav: '', html: `<article class="wrap pad about"><h1>Сайтты қалай қолдану керек</h1><div class="prose"><p>Тіркелудің қажеті жоқ. Телефонмен QR-кодты сканерле немесе сайт мекенжайын браузерде аш. Интернет керек.</p><h2>Оқушыға</h2><ol><li>«Сыныптар» бетінен сыныбыңды, содан кейін шығарманы таңда. Атауын білсең, «Іздеу» бетінен тап.</li><li>Автор, мазмұн, кейіпкерлер, талдау және сөздік бөлімдерін оқы. Мазмұндама шығарманың өзін алмастырмайды.</li><li>«Тапсырманы бастау» батырмасын бас. Бірінші реттен дұрыс жауап екі ұпай, екінші реттен бір ұпай береді. «Дұрыс па, бұрыс па» сұрағында мүмкіндік біреу ғана.</li><li>Нәтиже өзі сақталады. Бетті жауып, кейін сол құрылғыда, сол браузерде жалғастыра бересің.</li><li>Басқа құрылғыға өту үшін «Нәтижем» бетінде «Файлға сақтау» батырмасын бас, жаңа құрылғыда сол файлды «Файлдан қалпына келтіру» арқылы аш.</li></ol><h2>Мұғалімге</h2><ol><li>Сабаққа керек шығарманың бетін ашып, мекенжайын оқушыларға жіберіңіз: сілтеме бірден сол шығарманы ашады.</li><li>Оқушы нәтижесі ешқайда жіберілмейді, оны қашықтан көру мүмкін емес. Оқушы «Нәтижем» бетін көрсетеді немесе басып шығарады.</li><li>Жазбаша жауап пайызға кірмейді, оны мұғалім бағалайды.</li><li>Сары түсті «Мұғалім тексеруі қажет» белгісі бар беттің деректерін алдымен оқулықпен салыстырыңыз. Ондай беттердің тізімі <a href="#/turaly">«Сайт туралы»</a> бетінде.</li><li>Ортақ компьютерде сабақ соңында «Нәтижем» бетіндегі «Бәрін өшіру» батырмасын басыңыз.</li></ol></div></article>` };
    },
    turaly() {
      const P = Object.values(authors).filter((a) => a.portrait);
      return { title: 'Сайт туралы', nav: '', html: `<article class="wrap pad about"><h1>Сайт туралы</h1><div class="prose"><p>Бұл сайт қазақ тілі мен әдебиеті бірлестігінің 5-11 сыныптарға ұсынған тізімі бойынша жасалған. Мұнда 43 шығарманың оқу материалы мен интерактивті тапсырмалары жинақталған.</p><p>Авторлық құқықпен қорғалған шығармалардың толық мәтіні берілмейді: мазмұндамалар мен талдаулар осы сайт үшін қайта жазылған. Шығарманың өзін оқулықтан немесе кітапханадан оқы. Мазмұндама түпнұсқаны алмастырмайды.</p><h2>Ұпай қалай есептеледі</h2><p>Бірінші реттен дұрыс жауап екі ұпай, екінші реттен бір ұпай береді. Содан кейін дұрыс жауап көрсетіледі. Ашық сұрақтың жауабын өзің өлшемдермен салыстырасың, сондықтан ол пайызға қосылмайды.</p><h2>Жеке дерек</h2><p>Тіркелу, жарнама және бақылау кодтары жоқ. Нәтиже тек осы браузерде сақталады. Мектептің ортақ компьютерінде жұмыс соңында оны «Нәтижем» бетінен өшіруге болады.</p><h2>Автор есімдері мен атаулар</h2><p>Мектеп тізіміндегі кейбір есім мен атаудың жазылуы дереккөздерден өзгеше болды. Ондай жерлер шығарма бетінің соңында ескерту ретінде көрсетілген.</p><h2>Мұғалім тексеруі қажет беттер</h2><p>Мына шығармалардың толық мәтіні ашық қордан табылмады немесе мазмұндама онымен салыстырылмады. Беттерінде сары белгі тұр, деректерін оқулықтан нақтылау керек.</p><ul class="credits">${works.filter((w) => w.check).map((w) => `<li><a href="#/shygarma/${w.id}">${esc(w.title)}</a>, ${w.grade}-сынып</li>`).join('')}</ul><h2>Суреттер</h2><p>Портреттер Wikimedia Commons қорынан алынды. Бетте олардың бір бөлігі ғана қиып көрсетіледі.</p><ul class="credits">${P.map((a) => credit(a.name, a.portrait)).join('')}${EXTRA.map((x) => credit(x.name, x)).join('')}</ul><p>Қаріптер: PT Serif және PT Sans, ParaType, <a href="fonts/OFL.txt">SIL Open Font License 1.1</a>. Ою-өрнек осы сайт үшін салынды.</p></div></article>` };
    },
  };
  const EXTRA = [
    { name: 'Қажымұқан Мұңайтпасұлы, 1910 жылғы фотосурет', artist: 'белгісіз', license: 'Қоғамдық игілік', page: 'https://commons.wikimedia.org/wiki/File:Kazhymukan_Munaitpasov.jpg' },
    { name: 'Рубенс, «Кирдің басын Томирис ханымға әкелу», шамамен 1622-1623', artist: 'Питер Пауль Рубенс', license: 'Қоғамдық игілік', page: 'https://commons.wikimedia.org/wiki/File:Head_of_Cyrus_Brought_to_Queen_Tomyris,_Peter_Paul_Rubens.jpg' },
  ];
  const PLATES = { qajymuqan: { file: 'qajymuqan.jpg', w: 630, h: 943, cap: 'Қажымұқан Мұңайтпасұлы, 1910 жылғы сурет' }, tomiris: { file: 'rubens.jpg', w: 960, h: 547, cap: 'Питер Пауль Рубенс, «Кирдің басын Томирис ханымға әкелу», шамамен 1622-1623' } };
  const ext = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
  const lic = (l) => { const m = l.match(/^CC BY-SA (\d\.\d)$/); return m ? ext(`https://creativecommons.org/licenses/by-sa/${m[1]}/`, l) : esc(l); };
  const credit = (n, p) => `<li>${ext(p.page, n)}. Авторы: ${esc(p.artist)}. ${lic(p.license)}.</li>`;
  const srcList = (s) => `<details class="src"><summary>Дереккөздер</summary><ul>${s.map(([t, u]) => `<li>${ext(u, t)}</li>`).join('')}</ul></details>`;
  const bigPortrait = (id) => { const p = authors[id].portrait; return `<figure class="big">${portrait(id, 'por-l')}<figcaption>${p ? `${ext(p.page, 'Wikimedia Commons')}, ${esc(p.artist)}, ${lic(p.license)}` : 'Ашық лицензиялы портреті табылмады'}</figcaption></figure>`; };

  // Қазақ пернетақтасы жоқ оқушы да таба алсын: қ = к, ә = а, ө = о
  const FOLD = { ә: 'а', ғ: 'г', қ: 'к', ң: 'н', ө: 'о', ұ: 'у', ү: 'у', һ: 'х', і: 'и' };
  const fold = (x) => norm(x || '').replace(/[әғқңөұүһі]/g, (c) => FOLD[c]);
  function search() {
    const f = $('[data-live]');
    const run = () => {
      const v = Object.fromEntries(new FormData(f)), words = fold(v.q).split(' ').filter(Boolean);
      const top = (w) => fold(`${w.title} ${authors[w.author].name} ${authors[w.author].alt || ''}`), rank = new Map(works.map((w) => [w.id, words.every((x) => ` ${top(w)}`.includes(` ${x}`)) ? 0 : words.every((x) => top(w).includes(x)) ? 1 : 2]));
      const hits = works.filter((w) => (!v.g || w.grade == v.g) && (!v.k || w.kind === v.k) && (!v.s || status(w) === v.s) && words.every((x) => (top(w) + ' ' + fold(w.genre + ' ' + w.find)).includes(x))).sort((a, b) => rank.get(a.id) - rank.get(b.id));
      $('#hits').innerHTML = hits.map((w) => row(w, 1)).join('');
      $('#count').textContent = hits.length ? `${hits.length} шығарма табылды` : 'Ештеңе табылмады. Сөзді қысқартып көр немесе сүзгіні алып таста.';
      const q = new URLSearchParams(Object.entries(v).filter(([, x]) => x)); history.replaceState(null, '', '#/izdeu' + (q.size ? '?' + q : ''));
    };
    f.addEventListener('input', run); f.addEventListener('submit', (e) => { e.preventDefault(); run(); }); run();
  }

  /* ---------- Шығарма ---------- */
  const cache = {}, wait = {};
  window.QA_WORK = (w) => { cache[w.id] = w; };
  const getWork = (id) => cache[id] ? Promise.resolve(cache[id]) : (wait[id] ||= new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = `data/${id}.js?v=${V}`;
    s.onload = () => ok(cache[id]); s.onerror = () => { delete wait[id]; s.remove(); no(new Error('load')); }; document.head.append(s);
  }));

  function workView(w) {
    const a = authors[w.author], ws = gradeWorks(w.grade), i = ws.findIndex((x) => x.id === w.id), nx = ws[i + 1], pr = ws[i - 1], c = byId[w.id];
    const sec = [['avtor', 'Авторы'], ['kontekst', 'Дәуірі'], ['mazmuny', 'Мазмұны'], w.characters && ['keiipker', 'Кейіпкерлері'], ['taldau', 'Талдау'], ['sozdik', 'Сөздік'], ['derek', 'Дереккөз']].filter(Boolean);
    const p = (x) => x.map((t) => `<p>${esc(t)}</p>`).join('');
    const cta = isDone(c) ? 'Тапсырмаға оралу' : doneCount(c) ? 'Тапсырманы жалғастыру' : 'Тапсырманы бастау', plate = PLATES[w.id];
    return { title: w.title, nav: 'synyptar', html: `<section class="whead"><div class="wrap whead-in"><div><p class="crumb"><a href="#/synyp/${w.grade}">${w.grade}-сынып</a></p><h1>${esc(w.title)}</h1><p class="by"><a href="#/avtor/${w.author}">${esc(a.name)}</a></p><p class="wlead">${esc(w.lead)}</p><dl class="facts"><div><dt>Жанры</dt><dd>${esc(w.genre)}</dd></div><div><dt>Уақыты</dt><dd>${esc(w.year)}</dd></div></dl><p class="cta"><a class="btn gold" href="#/shygarma/${w.id}/tapsyrma">${cta}</a>${badge(c)}</p></div>${portrait(w.author, 'por-h')}</div>${border()}</section>
<div class="wrap work"><nav class="toc" aria-label="Бет мазмұны"><ol>${sec.map(([k, t]) => `<li><button type="button" data-go="${k}">${t}</button></li>`).join('')}</ol></nav><article class="prose">${w.check ? `
<aside class="check" aria-label="Мұғалім тексеруі қажет"><b>Мұғалім тексеруі қажет</b><p>${esc(w.check)}</p></aside>` : ''}
<section id="avtor"><h2>Авторы туралы</h2>${p(a.bio)}</section>
<section id="kontekst"><h2>Тарихи және әдеби дәуірі</h2>${p(w.context)}${plate ? `<figure class="plate"><img src="img/${plate.file}" width="${plate.w}" height="${plate.h}" loading="lazy" alt="${esc(plate.cap)}"><figcaption>${esc(plate.cap)}. Wikimedia Commons, қоғамдық игілік.</figcaption></figure>` : ''}</section>
<section id="mazmuny"><h2>Қысқаша мазмұны</h2>${p(w.summary)}</section>
${w.characters ? `<section id="keiipker"><h2>Кейіпкерлері</h2><dl class="cast">${w.characters.map(([n, r, d]) => `<div><dt>${esc(n)}<small>${esc(r)}</small></dt><dd>${esc(d)}</dd></div>`).join('')}</dl></section>` : ''}
<section id="taldau"><h2>Талдау</h2><div class="ideas"><p><b>Тақырыбы</b>${esc(w.theme)}</p><p><b>Идеясы</b>${esc(w.idea)}</p></div>${w.analysis.map(([h, t]) => `<h3>${esc(h)}</h3><p>${esc(t)}</p>`).join('')}</section>
<section id="sozdik"><h2>Сөздік</h2><dl class="dict">${w.vocab.map(([x, d]) => `<div><dt>${esc(x)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></section>
<section id="derek"><h2>Дереккөздер</h2><ul class="srcs">${[...w.sources, ...a.sources.filter((s) => !w.sources.some((x) => x[1] === s[1]))].map(([t, u]) => `<li>${ext(u, t)}</li>`).join('')}</ul>${w.note ? `<aside class="note"><b>Ескерту.</b> ${esc(w.note.join(' '))}</aside>` : ''}</section>
<section class="end"><div><h2>Енді біліміңді тексер</h2><p>${w.tasks.length} тапсырма, шамамен ${Math.round(w.tasks.length * 1.5)} минут.</p></div><a class="btn gold" href="#/shygarma/${w.id}/tapsyrma">${cta}</a></section>
</article></div><nav class="wrap pn" aria-label="Көрші шығармалар">${pr ? `<a href="#/shygarma/${pr.id}">${icon('back')}${esc(pr.title)}</a>` : '<span></span>'}${nx ? `<a href="#/shygarma/${nx.id}">${esc(nx.title)}${icon('arrow')}</a>` : ''}</nav>`, after() {
      const r = rec(w.id); r.read = true; if (S.last?.id !== w.id) S.last = { id: w.id }; save();
      const T = $$('[data-go]');
      T.forEach((b) => b.addEventListener('click', () => { const el = document.getElementById(b.dataset.go); el.scrollIntoView(); const h = $('h2', el); h.tabIndex = -1; h.focus({ preventScroll: true }); }));
      if (window.IntersectionObserver) { const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) T.forEach((b) => b.toggleAttribute('data-on', b.dataset.go === e.target.id)); }), { rootMargin: '-20% 0px -70% 0px' }); $$('.work section[id]').forEach((s) => io.observe(s)); cleanup = () => io.disconnect(); }
    } };
  }

  /* ---------- Тапсырма ---------- */
  const NAMES = { choice: 'Бір жауап таңда', who: 'Кейіпкерді таны', tf: 'Дұрыс па, бұрыс па', match: 'Сәйкестендір', order: 'Ретімен қой', gap: 'Бос орынды толтыр', open: 'Ойланып жаз' };
  const seeded = (n, seed) => { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const a = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; const j = h % (i + 1);[a[i], a[j]] = [a[j], a[i]]; } if (n > 1 && a.every((x, i) => x === i)) a.push(a.shift()); return a; };

  function finish(w) {
    const r = rec(w.id), c = byId[w.id];
    if (doneCount(c) < w.tasks.length) return;
    const p = pct(c); r.best = Math.max(r.best ?? 0, p); r.at = new Date().toLocaleDateString('ru-RU'); save();
  }

  function taskView(w, i) {
    const r = rec(w.id), n = w.tasks.length, t = w.tasks[i], c = byId[w.id];
    S.last = { id: w.id, i }; save();
    const st = (r.a[i] ||= { n: 0, d: false, p: 0 }), auto = t.t !== 'open';
    const seed = `${w.id}/${i}/${r.run}`, letters = 'АӘБВГҒ';
    const step = `<nav class="steps" aria-label="Тапсырмалар"><ol>${w.tasks.map((x, k) => { const s = r.a[k], cls = s?.d ? (x.t === 'open' ? 'ok' : s.p === 2 ? 'ok' : s.p === 1 ? 'half' : 'no') : ''; return `<li><a class="${cls}" href="#/shygarma/${w.id}/tapsyrma/${k + 1}" ${k === i ? 'aria-current="step"' : ''} aria-label="${k + 1}-тапсырма${s?.d ? ', орындалды' : ''}">${k + 1}</a></li>`; }).join('')}</ol></nav>`;
    let body = '';
    if (t.t === 'choice' || t.t === 'who') body = `<div class="opts" role="radiogroup" aria-labelledby="tq">${seeded(t.o.length, seed).map((o, k) => `<button type="button" class="opt" role="radio" aria-checked="false" data-o="${o}"><i>${letters[k]}</i><span>${esc(t.o[o])}</span></button>`).join('')}</div>`;
    if (t.t === 'tf') body = `<div class="opts two" role="radiogroup" aria-labelledby="tq"><button type="button" class="opt" role="radio" aria-checked="false" data-o="true"><i>${icon('check')}</i><span>Дұрыс</span></button><button type="button" class="opt" role="radio" aria-checked="false" data-o="false"><i>${icon('cross')}</i><span>Бұрыс</span></button></div>`;
    if (t.t === 'match') body = `<p class="hint" id="mh">Сол жақтан біреуін, кейін оң жақтан сыңарын таңда.</p><div class="match" aria-describedby="mh"><ul>${t.p.map((p, k) => `<li><button type="button" class="opt" data-l="${k}" aria-pressed="false"><i></i><span>${esc(p[0])}</span></button></li>`).join('')}</ul><ul>${seeded(t.p.length, seed).map((k) => `<li><button type="button" class="opt" data-r="${k}" aria-pressed="false"><i></i><span>${esc(t.p[k][1])}</span></button></li>`).join('')}</ul></div>`;
    if (t.t === 'order') body = `<p class="hint">Оқиғаларды болған ретімен бас. Қайта бассаң, нөмірі алынады.</p><div class="opts">${seeded(t.i.length, seed).map((k) => `<button type="button" class="opt" data-k="${k}" aria-pressed="false"><i></i><span>${esc(t.i[k])}</span></button>`).join('')}</div>`;
    if (t.t === 'gap') { const [x, y] = t.q.split('___'); body = `<p class="gap">${esc(x)}<input id="gi" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Бос орындағы сөз">${esc(y)}</p><div class="keys" role="group" aria-label="Қазақ әріптері">${[...'әғқңөұүһі'].map((k) => `<button type="button" data-key="${k}">${k}</button>`).join('')}</div>`; }
    if (t.t === 'open') body = `<label class="sr" for="oa">Жауабың</label><textarea id="oa" rows="7" placeholder="Кемінде екі-үш сөйлем жаз">${esc(st.v || '')}</textarea><p class="hint" id="oc"></p>`;
    return { title: `${i + 1}-тапсырма. ${w.title}`, nav: 'synyptar', cls: 'quiz', html: `<section class="wrap pad task"><div class="t-top"><a class="crumb" href="#/shygarma/${w.id}">${icon('back')}${esc(w.title)}</a>${step}</div><p class="t-kind">${NAMES[t.t]}</p><h1 class="t-q" id="tq">${esc(t.t === 'gap' ? 'Сөйлемді аяқта' : t.q)}</h1>${body}<div class="fb" id="fb" role="status"></div><div class="t-act"><button type="button" class="btn" id="go" disabled>${auto ? 'Тексеру' : 'Өлшемдерді көру'}</button>${i + 1 < n || doneCount(c) < n ? `<a class="btn line" id="skip" href="${i + 1 < n ? `#/shygarma/${w.id}/tapsyrma/${i + 2}` : `#/shygarma/${w.id}/qorytyndy`}">Өткізіп жіберу</a>` : ''}</div></section>`, after: () => run(w, i, t, st) };
  }

  function run(w, i, t, st) {
    const go = $('#go'), fb = $('#fb'), skip = $('#skip'), n = w.tasks.length, O = $$('.opt'), next = i + 1 < n ? `#/shygarma/${w.id}/tapsyrma/${i + 2}` : `#/shygarma/${w.id}/qorytyndy`;
    let val = null, closed = false;
    const ready = (v) => { go.disabled = !v; };
    const mark = (el, ok) => { el.classList.remove('sel'); el.classList.add(ok ? 'good' : 'bad'); el.insertAdjacentHTML('beforeend', `<em>${ok ? icon('check') : icon('cross')}<b class="sr">${ok ? 'дұрыс' : 'қате'}</b></em>`); };
    const wipe = () => O.forEach((b) => { b.classList.remove('good', 'bad', 'sel'); $('em', b)?.remove(); });
    const toNext = () => { go.textContent = i + 1 < n ? 'Келесі тапсырма' : 'Қорытынды'; ready(true); go.classList.add('gold'); skip?.remove(); };
    function close(focus) {
      closed = true; O.forEach((b) => { b.disabled = true; }); $$('.keys button').forEach((b) => { b.disabled = true; });
      const kind = t.t === 'open' ? 'ok' : st.p === 2 ? 'ok' : st.p === 1 ? 'half' : 'no';
      const cur = $('.steps [aria-current]'); cur.classList.add(kind);
      if (t.t !== 'open') fb.innerHTML = `<div class="ans ${kind}"><strong>${{ ok: 'Дұрыс', half: 'Екінші реттен дұрыс', no: 'Дұрыс жауабы көрсетілді' }[kind]}</strong><p>${esc(t.e)}</p></div>`;
      toNext(); if (focus) go.focus({ preventScroll: true });
    }
    function reveal() {
      if (t.t === 'choice' || t.t === 'who') { wipe(); mark($(`[data-o="${t.a}"]`), true); if (st.v !== t.a && st.v !== undefined) mark($(`[data-o="${st.v}"]`), false); }
      if (t.t === 'tf') { wipe(); mark($(`[data-o="${t.a}"]`), true); }
      if (t.t === 'match') { wipe(); t.p.forEach((_, k) => { const L = $(`[data-l="${k}"]`), R = $(`[data-r="${k}"]`); $('i', L).textContent = $('i', R).textContent = k + 1; L.classList.add('good'); R.classList.add('good'); }); }
      if (t.t === 'order') { wipe(); const box = $('.opts'); t.i.forEach((_, k) => { const b = $(`[data-k="${k}"]`); $('i', b).textContent = k + 1; b.classList.add('good'); box.append(b); }); }
      if (t.t === 'gap') { const g = $('#gi'); g.value = t.a[0]; g.disabled = true; g.classList.add('good'); }
    }
    function settle(ok, retry) {
      st.n++;
      if (ok) { st.d = true; st.p = st.n === 1 ? 2 : st.n === 2 ? 1 : 0; }
      else if (st.n >= 2 || t.t === 'tf') { st.d = true; st.p = 0; }
      save(); finish(w);
      if (st.d) { reveal(); close(true); say(st.p ? 'Дұрыс. ' + t.e : 'Қате. ' + t.e); return; }
      fb.innerHTML = '<div class="ans try"><strong>Әзірге дұрыс емес</strong><p>Тағы бір мүмкіндігің бар. Мәтінді еске түсіріп, қайта көр.</p></div>'; ready(false); retry();
    }

    if (t.t === 'open') {
      const ta = $('#oa'), oc = $('#oc');
      const upd = () => { const k = ta.value.trim().length; oc.textContent = k < 40 ? `Кемінде 40 таңба жаз: ${k}/40` : `${k} таңба`; if (!closed) ready(k >= 40); };
      const crit = () => { fb.innerHTML = `<div class="crit"><h2>Жауабыңды өлшемдермен салыстыр</h2><ul>${t.c.map((x, k) => `<li><label><input type="checkbox" data-c="${k}" ${st.c?.includes(k) ? 'checked' : ''}><span>${esc(x)}</span></label></li>`).join('')}</ul><h3>Үлгі пайымдау</h3><p>${esc(t.m)}</p><p class="hint">Бұл жалғыз дұрыс жауап емес. Өз ойыңды мәтінмен дәлелдесең жеткілікті.</p></div>`; $$('[data-c]', fb).forEach((x) => x.addEventListener('change', () => { st.c = $$('[data-c]:checked', fb).map((y) => +y.dataset.c); save(); })); };
      ta.addEventListener('input', () => { st.v = ta.value; save(); upd(); });
      if (st.d) { crit(); close(false); }
      upd();
      go.addEventListener('click', () => { if (closed) { location.hash = next; return; } st.d = true; st.v = ta.value; save(); finish(w); crit(); close(false); fb.firstChild.scrollIntoView({ block: 'nearest' }); say('Өлшемдер мен үлгі жауап ашылды'); });
      return;
    }
    if (t.t === 'choice' || t.t === 'who' || t.t === 'tf') {
      const pick = (b) => { if (closed || b.disabled) return; if (O.some((x) => x.classList.contains('bad') && x === b)) return; O.forEach((x) => { x.classList.toggle('sel', x === b); x.setAttribute('aria-checked', x === b); x.tabIndex = x === b ? 0 : -1; }); val = t.t === 'tf' ? b.dataset.o === 'true' : +b.dataset.o; ready(true); };
      O.forEach((b, k) => { b.tabIndex = k ? -1 : 0; b.addEventListener('click', () => pick(b)); b.addEventListener('keydown', (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); let j = k; do j = (j + d + O.length) % O.length; while (O[j].disabled && j !== k); O[j].focus(); pick(O[j]); } }); });
      go.addEventListener('click', () => { if (closed) { location.hash = next; return; } st.v = val; const b = O.find((x) => x.dataset.o === String(val)); settle(val === t.a, () => { mark(b, false); b.disabled = true; b.tabIndex = -1; const f = O.find((x) => !x.disabled); f.tabIndex = 0; f.focus(); }); });
    }
    if (t.t === 'match') {
      const pair = {}; let l = null;
      const draw = () => { $$('[data-l]').forEach((b) => { const k = +b.dataset.l; $('i', b).textContent = k in pair ? k + 1 : ''; b.classList.toggle('sel', l === k); b.classList.toggle('set', k in pair); b.setAttribute('aria-pressed', l === k); }); $$('[data-r]').forEach((b) => { const k = Object.keys(pair).find((x) => pair[x] === +b.dataset.r); $('i', b).textContent = k !== undefined ? +k + 1 : ''; b.classList.toggle('set', k !== undefined); b.setAttribute('aria-pressed', k !== undefined); }); ready(Object.keys(pair).length === t.p.length); };
      $$('[data-l]').forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.l; if (closed) return; if (k in pair) { delete pair[k]; l = k; } else l = l === k ? null : k; draw(); }));
      $$('[data-r]').forEach((b) => b.addEventListener('click', () => { if (closed) return; const r = +b.dataset.r, had = Object.keys(pair).find((x) => pair[x] === r); if (had !== undefined) delete pair[had]; if (l !== null) { pair[l] = r; say(`${t.p[l][0]}: ${t.p[r][1]}`); const nx = t.p.findIndex((_, k) => !(k in pair)); l = nx < 0 ? null : nx; } else if (had === undefined) { l = null; say('Алдымен сол жақтан таңда'); } draw(); }));
      go.addEventListener('click', () => { if (closed) { location.hash = next; return; } settle(t.p.every((_, k) => pair[k] === k), () => { let kept = 0; Object.keys(pair).forEach((k) => { if (pair[k] !== +k) delete pair[k]; else kept++; }); l = t.p.findIndex((_, k) => !(k in pair)); draw(); $('.ans p').textContent = kept ? `${kept} жұп дұрыс, олар орнында қалды. Қалғанын қайта байланыстыр.` : 'Бірде-бір жұп дұрыс емес. Қайта көр.'; $(`[data-l="${l}"]`).focus(); }); });
      draw();
    }
    if (t.t === 'order') {
      let seq = [];
      const draw = () => { O.forEach((b) => { const p = seq.indexOf(+b.dataset.k); $('i', b).textContent = p < 0 ? '' : p + 1; b.classList.toggle('set', p >= 0); b.setAttribute('aria-pressed', p >= 0); }); ready(seq.length === t.i.length); };
      O.forEach((b) => b.addEventListener('click', () => { if (closed) return; const k = +b.dataset.k; seq = seq.includes(k) ? seq.filter((x) => x !== k) : [...seq, k]; draw(); }));
      go.addEventListener('click', () => { if (closed) { location.hash = next; return; } settle(seq.every((x, k) => x === k), () => { let k = 0; while (seq[k] === k) k++; seq = seq.slice(0, k); draw(); $('.ans p').textContent = k ? `Алғашқы ${k} оқиғаның орны дұрыс. Одан кейінгісін қайта рет-ретімен бас.` : 'Бірінші оқиғадан бастап қайта ойлан.'; O.find((b) => !b.classList.contains('set')).focus(); }); });
    }
    if (t.t === 'gap') {
      const g = $('#gi');
      g.addEventListener('input', () => ready(!closed && g.value.trim()));
      g.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !go.disabled) { e.preventDefault(); go.click(); } });
      $$('[data-key]').forEach((b) => b.addEventListener('click', () => { const s = g.selectionStart ?? g.value.length, z = g.selectionEnd ?? s; g.setRangeText(b.dataset.key, s, z, 'end'); g.focus(); ready(true); }));
      go.addEventListener('click', () => { if (closed) { location.hash = next; return; } settle(t.a.some((x) => norm(x) === norm(g.value)), () => { $('.ans p').textContent = `Тағы бір мүмкіндігің бар. Сөздің бірінші әрпі: «${t.a[0][0]}».`; g.select(); ready(true); g.focus(); }); });
    }
    if (st.d) { reveal(); close(false); }
    else if (st.n === 1 && (t.t === 'choice' || t.t === 'who')) { const b = O.find((x) => x.dataset.o === String(st.v)); if (b) { mark(b, false); b.disabled = true; O.find((x) => !x.disabled).tabIndex = 0; } }
  }

  function doneView(w) {
    const c = byId[w.id], r = rec(w.id), left = w.tasks.map((_, k) => k).filter((k) => !r.a[k]?.d);
    if (left.length) return { title: 'Қорытынды', nav: 'synyptar', cls: 'quiz', html: `<section class="wrap pad fin"><h1>Тағы ${left.length} тапсырма қалды</h1><p class="lead">Нәтиже бәрін орындаған соң сақталады.</p><ul class="left">${left.map((k) => `<li><a href="#/shygarma/${w.id}/tapsyrma/${k + 1}">${k + 1}. ${esc(w.tasks[k].t === 'gap' ? 'Бос орынды толтыр' : w.tasks[k].q)}</a></li>`).join('')}</ul></section>` };
    const p = pct(c), word = p >= 85 ? 'Өте жақсы' : p >= 60 ? 'Жақсы' : 'Мәтінге қайта оралған дұрыс', ws = gradeWorks(w.grade), nx = ws[ws.findIndex((x) => x.id === w.id) + 1];
    const weak = w.tasks.map((t, k) => [t, k]).filter(([t, k]) => t.t !== 'open' && r.a[k].p < 2);
    return { title: 'Қорытынды', nav: 'synyptar', cls: 'quiz', html: `<section class="wrap pad fin"><div class="score">${medallion('ring', p + '%')}</div><h1>${word}</h1><p class="lead">«${esc(w.title)}»: ${points(c)} ұпай, ең көбі ${c.auto * 2}. Үздік нәтижең ${r.best}%.</p>${weak.length ? `<h2>Қайта қарап шық</h2><ul class="left">${weak.map(([t, k]) => `<li><a href="#/shygarma/${w.id}/tapsyrma/${k + 1}">${k + 1}. ${esc(t.t === 'gap' ? t.q.replace('___', '…') : t.q)}</a></li>`).join('')}</ul>` : ''}<div class="acts"><button class="btn line" data-act="again" data-id="${w.id}">${icon('redo')}Қайта орындау</button><a class="btn line" href="#/shygarma/${w.id}">Мәтінге оралу</a>${nx ? `<a class="btn" href="#/shygarma/${nx.id}">Келесі: ${esc(nx.title)}</a>` : `<a class="btn" href="#/synyp/${w.grade}">${w.grade}-сыныпқа оралу</a>`}</div></section>` };
  }

  /* ---------- Бағдарлауыш ---------- */
  let token = 0, cleanup = null, first = true;
  const nf = () => ({ title: 'Бет табылмады', nav: '', html: `<section class="wrap pad"><h1>Бет табылмады</h1><p class="lead">Сілтеме қате немесе ескірген болуы мүмкін.</p><p><a class="btn" href="#/">Басты бетке</a></p></section>` });
  async function route() {
    const me = ++token, [path, qs] = (location.hash.slice(1) || '/').split('?'), s = path.split('/').filter(Boolean);
    let v = null;
    try {
      if (!s.length) v = views.home();
      else if (s[0] === 'shygarma' && byId[s[1]]) {
        const w = await getWork(s[1]); if (me !== token) return;
        if (!s[2]) v = workView(w);
        else if (s[2] === 'qorytyndy') v = doneView(w);
        else if (s[2] === 'tapsyrma') { let k = s[3] ? +s[3] - 1 : w.tasks.findIndex((_, x) => !peek(w.id).a[x]?.d); if (!s[3] && k < 0) { location.replace(`#/shygarma/${w.id}/qorytyndy`); return; } if (!s[3]) { location.replace(`#/shygarma/${w.id}/tapsyrma/${k + 1}`); return; } if (w.tasks[k]) v = taskView(w, k); }
      } else if (Object.hasOwn(views, s[0])) v = views[s[0]](s[1], new URLSearchParams(qs));
    } catch { v = { title: 'Жүктелмеді', nav: '', html: `<section class="wrap pad"><h1>Материал жүктелмеді</h1><p class="lead">Интернет байланысын тексеріп, қайта көр.</p><p><button class="btn" data-act="reload">Қайта жүктеу</button></p></section>` }; }
    v ||= nf();
    cleanup?.(); cleanup = null;
    document.title = v.title === 'Қазақ әдебиеті' ? v.title : `${v.title} | Қазақ әдебиеті`;
    document.body.className = v.cls || '';
    main.innerHTML = `<div class="view">${v.html}</div>`;
    $$('#top nav a').forEach((a) => { if (a.dataset.n === v.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    scrollTo(0, 0); v.after?.();
    if (!first) main.focus({ preventScroll: true }); first = false;
  }
  addEventListener('hashchange', route);
  $('.skip').addEventListener('click', (e) => { e.preventDefault(); main.focus(); });
  document.addEventListener('submit', (e) => { if (e.target.matches('[data-find]')) { e.preventDefault(); location.hash = '#/izdeu?' + new URLSearchParams({ q: e.target.q.value.trim() }); } });
  document.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-import]')) return;
    const f = e.target.files[0]; if (!f) return;
    try {
      const d = JSON.parse(await f.text()); if (!valid(d)) throw 0;
      const clean = fresh();
      for (const [id, r] of Object.entries(d.w)) if (byId[id] && r && typeof r === 'object') { const a = {}; for (const [k, x] of Object.entries(r.a || {})) if (+k < byId[id].n && x && typeof x === 'object') a[+k] = { n: +x.n || 0, d: !!x.d, p: Math.min(2, Math.max(0, +x.p || 0)), ...(x.v !== undefined && { v: x.v }), ...(Array.isArray(x.c) && { c: x.c.map(Number) }) }; clean.w[id] = { a, run: +r.run || 0, best: r.best === null || r.best === undefined ? null : Math.min(100, Math.max(0, +r.best || 0)), read: !!r.read, at: String(r.at || '').slice(0, 12) }; }
      if (byId[d.last?.id]) clean.last = { id: d.last.id, ...(Number.isInteger(d.last.i) && { i: d.last.i }) };
      S = clean; save(); await route(); $('#msg').textContent = 'Нәтиже қалпына келтірілді.';
    } catch { $('#msg').textContent = 'Файл оқылмады. Осы сайттан сақталған файлды таңда.'; }
  });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'print') print();
    if (act === 'reload') location.reload();
    if (act === 'export') { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' })); a.download = 'qazaq-adebieti-natizhe.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); $('#msg').textContent = 'Файл сақталды.'; }
    if (act === 'reset') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Иә, бәрін өшіру'; $('#msg').textContent = 'Барлық нәтиже өшеді, қайтару мүмкін емес. Растау үшін батырманы тағы бас.'; return; } S = fresh(); save(); route(); }
    if (act === 'again') { const r = rec(b.dataset.id); r.run++; for (const k of Object.keys(r.a)) r.a[k] = r.a[k].v && typeof r.a[k].v === 'string' ? { n: 0, d: false, p: 0, v: r.a[k].v } : { n: 0, d: false, p: 0 }; save(); location.hash = `#/shygarma/${b.dataset.id}/tapsyrma/1`; }
  });
  route();
})();
