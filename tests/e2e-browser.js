// Нақты браузерде барлық шығарманы ашып, барлық тапсырманы басып орындайды.
// Консольден (CSP eval-ді тыяды, сондықтан скрипт ретінде қосылады):
// const s = document.createElement('script'); s.src = '../tests/e2e-browser.js'; s.onload = () => QA_E2E.all().then(console.log); document.head.append(s)
// Назар аудар: осы браузердегі нәтиже тексеру жауаптарымен ауысады.
window.QA_E2E = (() => {
  const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
  const tick = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
  const until = async (f, what) => { const t = performance.now(); while (!f()) { if (performance.now() - t > 4000) throw Error('timeout: ' + what); await tick(); } };
  const pause = async (ms) => { const e = performance.now() + ms; while (performance.now() < e) await tick(); };
  const load = async (id) => { const src = await (await fetch(`data/${id}.js`)).text(); return JSON.parse(src.slice(src.indexOf('(') + 1, src.lastIndexOf(')'))); };
  const go = async (h, sel) => {
    await pause(60); // Chrome 10 секундта 200-ден көп өтуді тежейді
    const old = $('main .view');
    if (location.hash === h) dispatchEvent(new Event('hashchange')); else location.hash = h;
    await until(() => $('main .view') !== old && $(sel), h + ' ' + sel);
  };
  const type = (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); };
  const has = (el, c) => el.classList.contains(c);
  const right = (t) => {
    if (['choice', 'who', 'tf'].includes(t.t)) $(`[data-o="${t.a}"]`).click();
    if (t.t === 'match') t.p.forEach((_, k) => { const L = $(`[data-l="${k}"]`); if (has(L, 'set')) return; if (!has(L, 'sel')) L.click(); $(`[data-r="${k}"]`).click(); });
    if (t.t === 'order') t.i.forEach((_, k) => { const b = $(`[data-k="${k}"]`); if (!has(b, 'set')) b.click(); });
    if (t.t === 'gap') type($('#gi'), '  ' + t.a[0].toUpperCase() + ' ');
    if (t.t === 'open') type($('#oa'), 'Бұл тексеруге арналған жауап, оның ұзындығы қырық таңбадан асады.');
  };
  const wrong = (t) => {
    if (t.t === 'choice' || t.t === 'who') $$('[data-o]').find((b) => +b.dataset.o !== t.a && !b.disabled).click();
    if (t.t === 'tf') $(`[data-o="${!t.a}"]`).click();
    if (t.t === 'match') {
      $$('[data-l]').filter((b) => has(b, 'set')).forEach((b) => b.click());
      t.p.forEach((_, k) => { const L = $(`[data-l="${k}"]`); if (!has(L, 'sel')) L.click(); $(`[data-r="${(k + 1) % t.p.length}"]`).click(); });
    }
    if (t.t === 'order') { $$('.opt').filter((b) => has(b, 'set')).forEach((b) => b.click()); t.i.map((_, k) => k).reverse().forEach((k) => $(`[data-k="${k}"]`).click()); }
    if (t.t === 'gap') type($('#gi'), 'қате');
  };
  const st = (id, i) => JSON.parse(localStorage.getItem('qazaq-adebieti.v1')).w[id].a[i];

  // mode: 0 бірден дұрыс, 1 екінші реттен дұрыс, 2 екі рет қате
  async function work(id, mode = 0) {
    const w = await load(id), err = [];
    await go(`#/shygarma/${id}`, 'h1');
    for (const s of ['avtor', 'kontekst', 'mazmuny', 'taldau', 'sozdik', 'derek']) if (!document.getElementById(s)) err.push(`${id}: бөлім жоқ ${s}`);
    // Бұрын орындалған болса, «Қайта орындау» батырмасын да осы жерде тексереміз.
    const saved = JSON.parse(localStorage.getItem('qazaq-adebieti.v1') || '{}').w?.[id]?.a || {};
    if (Object.values(saved).some((x) => x.d)) {
      await go(`#/shygarma/${id}/qorytyndy`, 'h1');
      const again = $('[data-act="again"]');
      if (!again) throw Error('аяқталмаған айналым қалған, алдымен нәтижені өшір');
      const old = $('main .view'); again.click(); await until(() => $('main .view') !== old && $('#go'), 'қайта орындау');
    }
    for (let i = 0; i < w.tasks.length; i++) {
      const t = w.tasks[i], tag = `${id}/${i + 1} ${t.t}`;
      await go(`#/shygarma/${id}/tapsyrma/${i + 1}`, '#go');
      if (!$('#go').disabled && !$('#oa')?.value) err.push(`${tag}: бос жауаппен батырма ашық`);
      try {
        const auto = t.t !== 'open';
        if (!mode || !auto) { right(t); $('#go').click(); } else {
          wrong(t); $('#go').click();
          if (t.t !== 'tf') { if (st(id, i).d) err.push(`${tag}: қайталау берілмеді`); if (mode === 1) right(t); else wrong(t); $('#go').click(); }
        }
        const s = st(id, i), want = !auto ? 0 : mode === 0 ? 2 : mode === 1 && t.t !== 'tf' ? 1 : 0;
        if (!s.d || s.p !== want) err.push(`${tag}: ұпай ${s.p}, керегі ${want}`);
        if (!$('#fb').textContent.trim()) err.push(`${tag}: түсіндірме жоқ`);
      } catch (e) { err.push(`${tag}: ${e.message}`); }
    }
    await go(`#/shygarma/${id}/qorytyndy`, 'h1');
    return { err, tasks: w.tasks.length, score: $('.score')?.textContent.trim() };
  }

  async function all(mode = 0, from = 0, to = 99) {
    const err = [], ids = window.QA_CATALOG.works.map((w) => w.id).slice(from, to), scores = {};
    let tasks = 0;
    for (const id of ids) {
      try { const r = await work(id, mode); err.push(...r.err); tasks += r.tasks; scores[r.score] = (scores[r.score] || 0) + 1; } catch (e) { err.push(`${id}: ${e.message}`); }
    }
    return { works: ids.length, tasks, scores, err };
  }
  return { all, work };
})();
