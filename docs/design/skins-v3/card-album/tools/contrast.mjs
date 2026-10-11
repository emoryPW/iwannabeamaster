/* global document, getComputedStyle, URL, console */
import { chromium } from '/Users/qaxlaptop567423/Documents/iwannabeamaster/node_modules/@playwright/test/index.mjs';
const dir = new URL('..', import.meta.url).pathname;
const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
await p.goto('file://' + dir + 'index.html'); await p.waitForTimeout(600);
for (const lang of ['zh', 'en']) {
  if (lang === 'en') await p.click('#lang');
  const r = await p.evaluate(() => {
    const parse = c => { const m = c.match(/[\d.]+/g).map(Number); return { r: m[0], g: m[1], b: m[2], a: m[3] ?? 1 }; };
    const lum = ({ r, g, b }) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const out = []; let n = 0; const seen = new Set();
    document.querySelectorAll('body *').forEach(el => {
      const txt = [...el.childNodes].filter(c => c.nodeType === 3 && c.textContent.trim()).map(c => c.textContent.trim()).join('');
      if (!txt) return;
      const cs = getComputedStyle(el); const fg = parse(cs.color);
      let bg = null, e = el, note = '';
      while (e) { const s = getComputedStyle(e); const c = parse(s.backgroundColor);
        if (s.backgroundImage !== 'none' && !s.backgroundImage.includes('url(') && c.a < 1) { note = 'gradient'; }
        if (c.a > .95) { bg = c; break; } e = e.parentElement; }
      if (!bg) bg = { r: 15, g: 61, b: 53 }; // body felt
      n++;
      const rt = ratio(fg, bg); const size = parseFloat(cs.fontSize); const bold = +cs.fontWeight >= 700;
      const need = (size >= 24 || (size >= 18.66 && bold)) ? 3 : 4.5;
      const key = txt + cs.color + JSON.stringify(bg); if (seen.has(key)) return; seen.add(key);
      out.push({ txt: txt.slice(0, 24), rt: +rt.toFixed(2), need, fail: rt < need, note });
    });
    return { n, fails: out.filter(o => o.fail), min: out.reduce((m, o) => Math.min(m, o.rt), 99), notes: out.filter(o => o.note).length };
  });
  console.log(lang, JSON.stringify(r, null, 1));
}
await b.close();
