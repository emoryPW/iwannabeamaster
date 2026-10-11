/* global document, window, URL, console */
import { chromium } from '/Users/qaxlaptop567423/Documents/iwannabeamaster/node_modules/@playwright/test/index.mjs';
const dir = new URL('..', import.meta.url).pathname;
const b = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = []; p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
await p.goto('file://' + dir + 'index.html'); await p.waitForTimeout(800);
await p.screenshot({ path: dir + 'shots/zh.png' });
await p.screenshot({ path: dir + 'shots/zh-full.png', fullPage: true });
await p.click('#lang'); await p.waitForTimeout(200);
await p.screenshot({ path: dir + 'shots/en.png' });
await p.screenshot({ path: dir + 'shots/en-full.png', fullPage: true });
await p.click('#lang');
await p.check('#flashy', { force: true });
await p.waitForTimeout(100);
await p.evaluate(() => window.__sweepNow(5)); // scene window
await p.waitForTimeout(100);
await p.evaluate(() => document.getAnimations().forEach(a => { a.pause(); a.currentTime = 650; }));
await p.screenshot({ path: dir + 'shots/flashy.png' });
await p.evaluate(() => document.getAnimations().forEach(a => a.cancel()));
await p.screenshot({ path: dir + 'shots/flashy-full.png', fullPage: true });
console.log('errors', errs);
await b.close();
