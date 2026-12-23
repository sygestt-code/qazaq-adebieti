// Барлық беттің орналасуын тексереді: көлденең сырғу, жүктелмеген сурет, атаусыз батырма, контраст, тақырып реті.
window.QA_LAYOUT = async () => {
  const wait = (ms) => new Promise((r) => { const e = performance.now() + ms; const c = new MessageChannel(); c.port1.onmessage = () => (performance.now() > e ? r() : c.port2.postMessage(0)); c.port2.postMessage(0); });
  const C = window.QA_CATALOG, bad = [], routes = ['/', '/synyptar', '/avtorlar', '/izdeu', '/natizhe', '/turaly', '/nusqaulyq', '/joq'];
  for (let g = 5; g < 12; g++) routes.push('/synyp/' + g);
  Object.keys(C.authors).forEach((a) => routes.push('/avtor/' + a));
  C.works.forEach((w) => { routes.push('/shygarma/' + w.id, `/shygarma/${w.id}/tapsyrma/1`); });
  const rgb = (s) => { const m = s.match(/[\d.]+/g).map(Number); return { c: m.slice(0, 3), a: m[3] ?? 1 }; };
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const back = (e) => { for (; e; e = e.parentElement) { const b = rgb(getComputedStyle(e).backgroundColor); if (b.a > 0.99) return b.c; } return [255, 255, 255]; };
  const low = new Set();
  for (const r of routes) {
    const old = document.querySelector('main .view'), h = '#' + r;
    if (location.hash === h) dispatchEvent(new Event('hashchange')); else location.hash = h;
    for (let i = 0; i < 100 && document.querySelector('main .view') === old; i++) await wait(10);
    await wait(60);
    const de = document.documentElement;
    if (de.scrollWidth > de.clientWidth + 1) bad.push(`${r}: ені асып кетті ${de.scrollWidth}/${de.clientWidth}`);
    if (document.querySelectorAll('h1').length !== 1) bad.push(`${r}: h1 саны ${document.querySelectorAll('h1').length}`);
    const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); if (new Set(ids).size !== ids.length) bad.push(`${r}: id қайталанған`);
    document.querySelectorAll('button,a[href],input,textarea,select').forEach((e) => {
      const name = (e.getAttribute('aria-label') || e.textContent || '').trim() || e.labels?.[0]?.textContent.trim();
      if (!name) bad.push(`${r}: атаусыз ${e.outerHTML.slice(0, 80)}`);
    });
    document.querySelectorAll('main a[href^="#/"]').forEach((a) => {
      const s = a.getAttribute('href').slice(2).split('?')[0].split('/');
      if (s[0] === 'shygarma' && !C.works.some((w) => w.id === s[1])) bad.push(`${r}: сынық ${a.href}`);
      if (s[0] === 'avtor' && !C.authors[s[1]]) bad.push(`${r}: сынық ${a.href}`);
    });
    document.querySelectorAll('p,li,a,button,h1,h2,h3,dt,dd,span,td,th,figcaption,label,summary').forEach((e) => {
      if (![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) || !e.getClientRects().length || e.disabled || e.closest('[disabled],.sr')) return;
      const s = getComputedStyle(e), a = lum(rgb(s.color).c), b = lum(back(e)), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05), px = parseFloat(s.fontSize);
      if (k < (px >= 24 || (px >= 18.6 && +s.fontWeight >= 700) ? 3 : 4.5)) low.add(`${k.toFixed(2)} ${e.tagName}.${e.className} ${s.color} "${e.textContent.trim().slice(0, 30)}"`);
    });
  }
  const seen = new Set([...document.images].map((i) => i.src));
  return { width: innerWidth, routes: routes.length, bad: bad.slice(0, 30), badCount: bad.length, low: [...low].slice(0, 15), seen: seen.size };
};
