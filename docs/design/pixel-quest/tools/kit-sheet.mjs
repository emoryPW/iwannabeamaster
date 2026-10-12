/* global console, process */
// Builds grain-tests/kit-sheet.html: the Pixel Quest HD component kit at 2 CSS px per art pixel.
// It is the reference rendering for the CSS recipes in DESIGN-SYSTEM.md section 5 (9-slice frames as data-URI SVG,
// segmented meters as CSS masks, pixel icons from raster-icons.mjs, composite pixel fonts from font-tests/pixel-fonts.css).
// usage (repo root): node docs/design/pixel-quest/tools/kit-sheet.mjs docs/design/pixel-quest/grain-tests/kit-sheet.html
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const { rasterize, svgOf } = await import(
  pathToFileURL(resolve('docs/design/pixel-quest/tools/raster-icons.mjs')).href
)

const C = {
  void: '#1A1C2C',
  navy: '#29366F',
  deep: '#12131F',
  blue: '#3B5DC9',
  silver: '#94B0C2',
  white: '#F4F4F4',
  yellow: '#FFCD75',
  yellowHi: '#FFEBB5',
  orange: '#EF7D57',
  cyan: '#73EFF7',
  lime: '#A7F070',
  rose: '#FF8FA3',
  ink: '#333C57',
  slate: '#566C86',
  red: '#B13E53'
}

/** 9-slice frame as a data-URI SVG. rings = [outline, line, bevel(hi, lo)], notch = corner stair size. Interior stays transparent. */
function frame({ outline, line, hi, lo, notch = 0, rings = 3 }) {
  const c = rings + notch
  const S = 2 * c + 1
  const rects = {}
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const r = S - 1 - x,
        b = S - 1 - y
      const d = Math.min(x, y, r, b, x + y - notch, r + y - notch, x + b - notch, r + b - notch)
      if (d < 0 || d >= rings) continue
      let col
      if (d === 0) col = outline
      else if (rings === 3 && d === 1) col = line
      else col = (y === d || x === d) && !(r === d || b === d) ? hi : r === d || b === d ? lo : hi
      if (rings === 2 && d === 1) col = (y === d || x === d) && !(r === d || b === d) ? hi : lo
      ;(rects[col] ||= []).push(`M${x} ${y}h1v1h-1z`)
    }
  }
  const body = Object.entries(rects)
    .map(([col, d]) => `<path fill='${col}' d='${d.join('')}'/>`)
    .join('')
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${S}' height='${S}' viewBox='0 0 ${S} ${S}' shape-rendering='crispEdges'>${body}</svg>`
  return { url: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`, c, rings }
}
const F = {
  win: frame({ outline: C.void, line: C.silver, hi: C.blue, lo: C.ink, notch: 2 }),
  btnY: frame({ outline: C.void, hi: C.yellowHi, lo: C.orange, notch: 1, rings: 2 }),
  btnYP: frame({ outline: C.void, hi: C.orange, lo: C.yellowHi, notch: 1, rings: 2 }),
  btnB: frame({ outline: C.void, hi: '#6C8BE6', lo: '#2B469C', notch: 1, rings: 2 }),
  btnG: frame({ outline: C.silver, hi: C.silver, lo: C.silver, notch: 1, rings: 2 }),
  inp: frame({ outline: C.silver, hi: C.void, lo: C.ink, notch: 0, rings: 2 }),
  inpBad: frame({ outline: C.rose, hi: C.void, lo: C.ink, notch: 0, rings: 2 }),
  slot: frame({ outline: C.void, line: C.silver, hi: C.ink, lo: C.deep, notch: 1 })
}
const fcss = (f) =>
  `border-image-source:${f.url};border-image-slice:${f.c};border-image-width:calc(${f.c} * var(--px));border-image-repeat:stretch;border-style:solid;border-width:calc(${f.rings} * var(--px));`

const ico = (ref, N, ramp, bold = 0) => svgOf(rasterize(ref, N, { bold }), ramp, 2)
const MENU = [
  ['Home', 'delapouite/house', 0],
  ['Plan', 'delapouite/calendar', 0],
  ['Masteries', 'delapouite/island', 14],
  ['Achievements', 'lorc/trophy', 0],
  ['Stats', 'delapouite/chart', 14],
  ['Benchmarks', 'delapouite/flag-objective', 14],
  ['Log', 'lorc/scroll-unfurled', 0],
  ['Settings', 'lorc/cog', 0]
]
const MENU_ZH = ['首页', '计划', '目标', '成就', '统计', '里程碑', '练习记录', '设置']
const HAND = [
  '..........',
  '..KK......',
  '.KWWKKKKK.',
  'KWWWWWWWWK',
  'KWWWWWWWWK',
  '.KWWWKKKK.',
  '..KKK.....'
]
const handSvg = (() => {
  const by = {}
  HAND.forEach((r, y) => {
    let x = 0
    while (x < r.length) {
      const ch = r[x]
      if (ch === 'K' || ch === 'W') {
        let x2 = x
        while (x2 < r.length && r[x2] === ch) x2++
        ;(by[ch] ||= []).push(`M${x} ${y}h${x2 - x}v1h-${x2 - x}z`)
        x = x2
      } else x++
    }
  })
  return `<svg viewBox="0 0 10 7" width="20" height="14" shape-rendering="crispEdges"><path fill="${C.void}" d="${by.K.join('')}"/><path fill="${C.white}" d="${by.W.join('')}"/></svg>`
})()
const calendar = (() => {
  const R = [
    '........................',
    '........................',
    '..oooooooooooooooooooo..',
    '..oooooooooooooooooooo..',
    '..oo................oo..',
    '..oo..oo..oo..oo....oo..',
    '..oo..oo..oo..oo....oo..',
    '..oooooooooooooooooooo..',
    '..oooooooooooooooooooo..',
    '..oo................oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo................oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo................oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo.oo.oo.oo.oo.oo.oo..',
    '..oo................oo..',
    '..oooooooooooooooooooo..',
    '........................',
    '........................',
    '........................',
    '........................'
  ]
  return R.map((r) => Array.from(r.padEnd(24, '.'), (c) => (c === 'o' ? 3 : 0)))
})()

const tier = (n, ramp, label, name, date) =>
  `<div class="slot t${n}"><div class="sprite">${ico('lorc/stopwatch', 32, ramp)}</div><div class="pips">${'<i></i>'.repeat(n)}</div><div class="nm">${name}</div><div class="dt">${date}</div></div>`
const menuHtml = (lang) =>
  (lang === 'en' ? MENU.map((m) => m[0]) : MENU_ZH)
    .map((label, i) => {
      const m = MENU[i]
      const svg = i === 1 ? svgOf(calendar, 'ui', 2) : ico(m[1], 24, 'ui', m[2])
      return `<a class="mrow${i === (lang === 'en' ? 0 : 3) ? ' on' : ''}">${i === (lang === 'en' ? 0 : 3) ? `<span class="hand">${handSvg}</span>` : ''}<span class="mi">${svg}</span><span class="ml">${label}</span></a>`
    })
    .join('')
const barBlocks = (pct) =>
  `<div class="blocks" style="--v:${pct}" role="progressbar" aria-valuenow="${parseFloat(pct)}"><i data-testid="progress-fill"></i></div>`

const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Pixel Quest HD kit sheet</title>
<link rel="stylesheet" href="../font-tests/pixel-fonts.css">
<link rel="stylesheet" href="../../../../node_modules/@fontsource-variable/noto-sans-sc/wght.css">
<style>
:root{--px:2px;--void:${C.void};--navy:${C.navy};--deep:${C.deep};--blue:${C.blue};--silver:${C.silver};--white:${C.white};--yellow:${C.yellow};--cyan:${C.cyan};--lime:${C.lime};--rose:${C.rose};--ink:${C.ink};--slate:${C.slate}}
*{box-sizing:border-box;margin:0}
body{width:1280px;height:800px;background:var(--void);color:var(--white);overflow:hidden;position:relative;-webkit-font-smoothing:none;font:12px/16px 'PQ Text';font-synthesis:none;font-feature-settings:'tnum' 1}
.win{position:absolute;background:var(--navy);background-clip:padding-box;${fcss(F.win)}box-shadow:calc(var(--px)*2) calc(var(--px)*2) 0 0 var(--void)}
.title{height:calc(11*var(--px));margin:calc(-1*var(--px)) calc(-1*var(--px)) calc(2*var(--px));padding:0 calc(3*var(--px));background:var(--blue);display:flex;align-items:center;justify-content:space-between;color:var(--white);font:12px/16px 'PQ Text';box-shadow:inset 0 var(--px) 0 0 #6C8BE6}
.title b{font-weight:400;color:var(--yellow)}
.num{font-family:'PQ Num','PQ Text';font-size:12px;line-height:20px}.head{font:600 20px/32px 'PQ Head','Noto Sans SC Variable'}.disp{font:600 28px/40px 'PQ Display','Noto Sans SC Variable'}
.u{color:var(--silver)}.y{color:var(--yellow)}.c{color:var(--cyan)}.s{color:var(--silver)}
.xp{width:calc(165*var(--px));height:calc(6*var(--px));background:repeating-linear-gradient(90deg,var(--ink) 0 calc(4*var(--px)),transparent 0 calc(5*var(--px)));position:relative;-webkit-mask:repeating-linear-gradient(90deg,#000 0 calc(4*var(--px)),transparent 0 calc(5*var(--px)))}
.xp .fill{position:absolute;left:0;top:0;bottom:0;background:var(--yellow);display:block}
.xp:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,var(--silver) 0 calc(4*var(--px)),transparent 0 calc(5*var(--px)));z-index:0;opacity:.0}
.xpwrap{position:relative;width:calc(165*var(--px));height:calc(6*var(--px))}
.xpwrap .tr{position:absolute;inset:0;background:linear-gradient(90deg,var(--silver) 0 100%);-webkit-mask:repeating-linear-gradient(90deg,#000 0 calc(4*var(--px)),transparent 0 calc(5*var(--px)))}
.xpwrap .in{position:absolute;left:0;right:0;top:var(--px);bottom:var(--px);background:var(--ink);-webkit-mask:repeating-linear-gradient(90deg,transparent 0 var(--px),#000 var(--px) calc(3*var(--px)),transparent calc(3*var(--px)) calc(5*var(--px)))}
.xpwrap .lit{position:absolute;left:0;top:0;bottom:0;background:var(--yellow);-webkit-mask:repeating-linear-gradient(90deg,#000 0 calc(4*var(--px)),transparent 0 calc(5*var(--px)))}
.xpwrap .lit:after{content:'';position:absolute;left:0;right:0;top:0;height:var(--px);background:#FFEBB5;-webkit-mask:repeating-linear-gradient(90deg,#000 0 calc(4*var(--px)),transparent 0 calc(5*var(--px)))}
.blocks{--b:calc(13*var(--px));width:calc(10*14*var(--px) - var(--px));height:calc(8*var(--px));position:relative}
.blocks:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,var(--silver) 0 var(--b),transparent 0 calc(14*var(--px)));-webkit-mask:repeating-linear-gradient(90deg,#000 0 var(--b),transparent 0 calc(14*var(--px)))}
.blocks:after{content:'';position:absolute;inset:var(--px) 0 var(--px) 0;background:repeating-linear-gradient(90deg,var(--ink) 0 calc(var(--b) - 2*var(--px)),transparent 0 calc(14*var(--px)));-webkit-mask:none;left:var(--px);right:var(--px)}
.blocks i{position:absolute;left:0;top:0;bottom:0;width:calc(var(--v) * 1);background:var(--yellow);-webkit-mask:repeating-linear-gradient(90deg,#000 0 var(--b),transparent 0 calc(14*var(--px)));z-index:2;max-width:100%}
.mrow{display:flex;align-items:center;gap:calc(3*var(--px));height:calc(28*var(--px));padding:0 calc(3*var(--px)) 0 calc(18*var(--px));position:relative;color:var(--white)}
.mrow.on{background:var(--blue);box-shadow:inset 0 var(--px) 0 0 #6C8BE6,inset 0 calc(-1*var(--px)) 0 0 #2B469C}
.mrow .hand{position:absolute;left:calc(2*var(--px));top:50%;transform:translateY(-50%);line-height:0}
.mi{line-height:0;display:block}.ml{font:12px/16px 'PQ Text'}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:calc(2*var(--px));height:calc(14*var(--px));padding:0 calc(4*var(--px));font:12px/16px 'PQ Text';color:var(--white);background:var(--blue);background-clip:padding-box;${fcss(F.btnB)}}
.btn.y{background:var(--yellow);color:var(--void);${fcss(F.btnY)}}
.btn.p{transform:translate(var(--px),var(--px));background:#E6B25A;${fcss(F.btnYP)}}
.btn.g{background:transparent;color:var(--white);${fcss(F.btnG)}}
.btn.d{background:var(--deep);color:var(--rose);${fcss({ ...frame({ outline: C.rose, hi: C.rose, lo: C.rose, notch: 1, rings: 2 }) })}}
.btn.x{background:repeating-conic-gradient(var(--ink) 0 25%,var(--deep) 0 50%) 0 0/calc(2*var(--px)) calc(2*var(--px));color:var(--slate);${fcss(F.btnG)}border-image-source:${frame({ outline: C.slate, hi: C.slate, lo: C.slate, notch: 1, rings: 2 }).url}}
.btn.f{outline:calc(2*var(--px)) solid var(--cyan);outline-offset:var(--px)}
.field{height:calc(14*var(--px));min-width:calc(60*var(--px));padding:0 calc(3*var(--px));display:inline-flex;align-items:center;justify-content:space-between;gap:calc(3*var(--px));background:var(--deep);background-clip:padding-box;${fcss(F.inp)}color:var(--white)}
.field.bad{${fcss(F.inpBad)}}
.sw{width:calc(18*var(--px));height:calc(10*var(--px));background:var(--deep);${fcss(F.btnG)}position:relative;display:inline-block;vertical-align:middle}
.sw:after{content:'';position:absolute;top:calc(1*var(--px));width:calc(6*var(--px));height:calc(6*var(--px));background:var(--silver)}
.sw.off:after{left:calc(1*var(--px))}.sw.on{background:var(--lime)}.sw.on:after{right:calc(1*var(--px));background:var(--void)}
.tabs{display:flex;gap:calc(1*var(--px));align-items:flex-end}
.tab{height:calc(11*var(--px));padding:0 calc(4*var(--px));display:flex;align-items:center;background:var(--deep);color:var(--silver);box-shadow:inset 0 0 0 var(--px) var(--silver)}
.tab.on{height:calc(13*var(--px));background:var(--yellow);color:var(--void);box-shadow:inset 0 0 0 var(--px) var(--void)}
.slot{width:calc(61*var(--px));height:calc(78*var(--px));position:relative;display:flex;flex-direction:column;align-items:center;padding-top:calc(3*var(--px));background:var(--deep);background-clip:padding-box;${fcss(F.slot)}}
.slot .sprite{line-height:0}.slot .pips{position:absolute;right:calc(3*var(--px));top:calc(3*var(--px));display:flex;gap:var(--px)}
.slot .pips i{width:calc(3*var(--px));height:calc(3*var(--px));background:var(--white);display:block}
.slot .nm{margin-top:calc(2*var(--px));font:12px/16px 'PQ Text';min-height:calc(16*var(--px));text-align:center;color:var(--white)}.slot .dt{font:12px/20px 'PQ Text';color:var(--silver);white-space:nowrap}.slot .dt .n{font-family:'PQ Num','PQ Text';color:var(--white)}
.slot.lock{opacity:1}.slot.lock .nm{color:var(--silver)}
.tt{position:absolute;padding:calc(2*var(--px)) calc(4*var(--px));background:var(--deep);color:var(--white);box-shadow:inset 0 0 0 var(--px) var(--silver)}
.toast{position:absolute;display:flex;gap:calc(3*var(--px));align-items:center;padding:calc(3*var(--px)) calc(4*var(--px));background:var(--navy);box-shadow:inset 0 0 0 var(--px) var(--silver),0 0 0 var(--px) var(--void)}
.hudbox{position:absolute;top:calc(4*var(--px));height:calc(32*var(--px))}
.led{position:absolute;right:calc(2*var(--px));top:calc(20*var(--px));width:calc(6*var(--px));height:calc(6*var(--px));background:#38B764;box-shadow:0 0 0 var(--px) var(--void)}
.badge{display:inline-flex;align-items:center;height:calc(8*var(--px));padding:0 calc(2*var(--px));background:var(--cyan);color:var(--void)}
.badge.ok{background:var(--lime)}
.bar{position:absolute;left:0;right:0;bottom:0;height:calc(44*var(--px));background:var(--navy);box-shadow:inset 0 calc(2*var(--px)) 0 0 var(--silver),inset 0 calc(3*var(--px)) 0 0 var(--blue),0 calc(-1*var(--px)) 0 0 var(--void)}
.chip{position:absolute;top:calc(6*var(--px));height:calc(32*var(--px));padding:calc(2*var(--px)) calc(3*var(--px));background:var(--deep);box-shadow:inset 0 0 0 var(--px) var(--silver)}
.cap{color:var(--silver)}
table{border-collapse:collapse;width:100%}td{height:calc(14*var(--px));padding:0 calc(3*var(--px));border-bottom:var(--px) dotted var(--slate)}td.r{text-align:right}tr.sel td{background:var(--blue)}
</style></head><body>
<!-- HUD -->
<div class="hudbox win" style="left:calc(4*var(--px));width:calc(36*var(--px));height:calc(36*var(--px));top:calc(4*var(--px));display:flex;align-items:center;justify-content:center;background:var(--deep)"><span style="line-height:0">${ico('lorc/barbute', 32, 'silver')}</span></div>
<div class="win" style="left:calc(46*var(--px));top:calc(4*var(--px));width:calc(196*var(--px));height:calc(36*var(--px));padding:calc(1*var(--px)) calc(4*var(--px))">
  <div style="display:flex;align-items:baseline;gap:calc(5*var(--px))"><span class="head" style="line-height:24px">AI</span><span class="num y" style="font-size:12px">Lv 16</span><span class="c">Practitioner</span></div>
  <div class="xpwrap" style="margin-top:2px"><div class="tr"></div><div class="in"></div><div class="lit" style="width:calc(17.52*5*var(--px))"></div></div>
  <div style="margin-top:2px"><span class="num">17/33</span> <span class="u">h</span> <span class="s">to Lv 17:</span> <span class="num">16</span> <span class="u">h</span> <span class="s">(</span><span class="num">1,022 / 1,980</span> <span class="u">XP</span><span class="s">)</span></div></div>
<div class="win" style="left:calc(248*var(--px));top:calc(4*var(--px));width:calc(76*var(--px));height:calc(36*var(--px));padding:0 calc(4*var(--px))"><div class="y" style="margin-top:2px">Practice Lv 22</div><div><span class="num" style="font-size:12px;font-family:'PQ Num'">492</span> <span class="u">h</span> <span class="num">17</span> <span class="u">min</span></div><div class="cap">all time</div></div>
<div class="win" style="left:calc(330*var(--px));top:calc(4*var(--px));width:calc(104*var(--px));height:calc(36*var(--px));padding:0 calc(4*var(--px))"><div style="margin-top:2px">Guitar <span class="y num">Lv 14</span></div><div><span class="num">206.7</span> <span class="u">h</span> Apprentice</div><div class="cap">43.3 h to Practitioner</div></div>
<div class="win" style="left:calc(440*var(--px));top:calc(4*var(--px));width:calc(70*var(--px));height:calc(36*var(--px));padding:0 calc(4*var(--px));opacity:1"><div class="cap" style="margin-top:2px">Japanese <span class="num">Lv 3</span></div><div><span class="num">12.5</span> <span class="u">h</span></div><div class="cap">Archived</div></div>
<div class="win" style="left:calc(516*var(--px));top:calc(4*var(--px));width:calc(70*var(--px));height:calc(36*var(--px));padding:0 calc(3*var(--px));display:flex;align-items:center;gap:calc(2*var(--px))"><span style="line-height:0">${ico('carl-olsen/flame', 24, 'gold')}</span><span><span class="num y" style="font-family:'PQ Head';font-size:20px;line-height:24px">7</span> <span class="u">days</span><br><span class="cap">best 24</span></span></div>
<div class="win" style="left:calc(588*var(--px));top:calc(4*var(--px));width:calc(44*var(--px));height:calc(36*var(--px));padding:calc(2*var(--px)) calc(2*var(--px))"><div class="cap">Rest Tokens</div><div style="display:flex;gap:2px">${ico('delapouite/camping-tent', 16, 'gold')}${ico('delapouite/camping-tent', 16, 'silver')}${ico('delapouite/camping-tent', 16, 'silver')}</div></div>
<!-- MENU -->
<div class="win" style="left:calc(4*var(--px));top:calc(48*var(--px));width:calc(104*var(--px));height:calc(244*var(--px));padding-top:calc(1*var(--px))"><div class="title"><span>Menu</span></div>${menuHtml('en')}</div>
<div class="win" style="left:calc(4*var(--px));top:calc(298*var(--px));width:calc(104*var(--px));height:calc(54*var(--px));padding:0"><div class="title"><span>菜单</span></div><div class="mrow on" style="height:calc(14*var(--px));padding-left:calc(18*var(--px))"><span class="hand">${handSvg}</span><span class="ml">成就 · 连续练习 7 天</span></div><div class="mrow" style="height:calc(14*var(--px))"><span class="ml">休息券 1 / 3 张</span></div></div>
<!-- Controls window -->
<div class="win" style="left:calc(116*var(--px));top:calc(48*var(--px));width:calc(268*var(--px));height:calc(120*var(--px));padding:calc(1*var(--px)) calc(4*var(--px))"><div class="title"><span>Controls</span><b>states</b></div>
 <div style="display:flex;gap:calc(5*var(--px));align-items:center;flex-wrap:wrap"><span class="btn y">Start practice</span><span class="btn">Secondary</span><span class="btn g">Ghost</span><span class="btn d">Delete</span><span class="btn x">Disabled</span><span class="btn y p">Pressed</span><span class="btn f">Focused</span></div>
 <div class="tabs" style="margin-top:calc(5*var(--px))"><span class="tab on">Outline</span><span class="tab">Graph</span><span class="tab">Mosaic</span></div>
 <div style="display:flex;gap:calc(5*var(--px));align-items:center;margin-top:calc(5*var(--px));flex-wrap:wrap"><span class="field">Artificial Intelligence</span><span class="field" style="min-width:calc(56*var(--px))">Hours <span class="y">&#9662;</span></span><span class="sw on"></span><span class="u">On</span><span class="sw off"></span><span class="u">Off</span></div>
 <div style="display:flex;gap:calc(5*var(--px));align-items:center;margin-top:calc(5*var(--px))"><span class="field bad">1h 30x</span><span style="color:var(--rose)">Use a number such as 90 or 1h30.</span></div></div>
<!-- Meters -->
<div class="win" style="left:calc(392*var(--px));top:calc(48*var(--px));width:calc(240*var(--px));height:calc(120*var(--px));padding:calc(1*var(--px)) calc(4*var(--px))"><div class="title"><span>Horizon</span><b>1 pip = 1 h</b></div>
 <div class="cap">Level 16 to 17</div><div class="xpwrap" style="margin:calc(1*var(--px)) 0"><div class="tr"></div><div class="in"></div><div class="lit" style="width:calc(17.52*5*var(--px))"></div></div><div><span class="num">17 / 33</span> <span class="u">h</span> <span class="y">51.6 %</span></div>
 <div class="cap" style="margin-top:4px">Rank Practitioner to Journeyman</div>${barBlocks('9.2%')}<div><span class="num">23 / 250</span> <span class="u">h</span> <span class="y">9.2 %</span></div>
 <div class="cap" style="margin-top:4px">Master</div>${barBlocks('2.7%')}<div><span class="num">273.0 / 10,000</span> <span class="u">h</span> <span class="y">2.7 %</span></div></div>
<!-- Slots -->
<div class="win" style="left:calc(116*var(--px));top:calc(176*var(--px));width:calc(268*var(--px));height:calc(110*var(--px));padding:calc(1*var(--px)) calc(4*var(--px))"><div class="title"><span>Items 34/111</span><b>30.6 %</b></div>
 <div style="display:flex;gap:calc(4*var(--px))">${tier(1, 'bronze', 'T1', 'The First Hour', '4/3/2025')}${tier(2, 'silver', 'T2', 'Warming Up', '4/9/2025')}${tier(3, 'gold', 'T3', 'Rain or Shine', '10/5/2026')}<div class="slot lock"><div class="sprite">${ico('lorc/padlock', 32, 'silver')}</div><div class="nm">Three Hundred Strong</div><div class="dt"><span class="n">234 / 300</span> h</div></div></div></div>
<!-- Table -->
<div class="win" style="left:calc(392*var(--px));top:calc(176*var(--px));width:calc(240*var(--px));height:calc(110*var(--px));padding:calc(1*var(--px)) calc(4*var(--px))"><div class="title"><span>Outline</span><b>goal tree</b></div>
<table><tr class="sel"><td>AI</td><td class="y num">Lv 16</td><td class="r num">273.0 / 10,000 <span class="u">h</span></td></tr><tr><td>&nbsp;&nbsp;Math</td><td class="y num">Lv 7</td><td class="r num">51.8 / 1,000 <span class="u">h</span></td></tr><tr><td>&nbsp;&nbsp;&nbsp;&nbsp;Math: Basics</td><td class="y num">Lv 4</td><td class="r num">19.4 / 200 <span class="u">h</span></td></tr><tr><td>&nbsp;&nbsp;&nbsp;&nbsp;Math: Drills</td><td class="y num">Lv 2</td><td class="r num">8.9 / 200 <span class="u">h</span></td></tr><tr><td>&nbsp;&nbsp;Programming</td><td class="y num">Lv 6</td><td class="r num">41.8 / 1,000 <span class="u">h</span></td></tr></table></div>
<!-- toast / tooltip / badges -->
<div class="toast" style="left:calc(116*var(--px));top:calc(294*var(--px))"><span style="line-height:0">${ico('lorc/hourglass', 16, 'green')}</span><span>Saved. <span class="num">45</span> min added.</span><span class="u">Undo</span></div>
<div class="tt" style="left:calc(262*var(--px));top:calc(294*var(--px))">One more hour adds <span class="num y">+3.0 %</span> to this level</div>
<div style="position:absolute;left:calc(116*var(--px));top:calc(322*var(--px));display:flex;gap:calc(4*var(--px));align-items:center"><span class="badge">New</span><span class="badge ok">Sent to Steam</span><span class="u">Tier 3</span><span class="num y">&#9632;&#9632;&#9632;</span></div>
<!-- bottom bar -->
<div class="bar">
 <span class="btn y" style="position:absolute;left:calc(4*var(--px));top:calc(6*var(--px));height:calc(32*var(--px));width:calc(140*var(--px));justify-content:space-between;padding:0 calc(6*var(--px))"><span style="line-height:0">${ico('lorc/hourglass', 24, 'bronze')}</span><span><span class="head" style="line-height:24px">Start</span><br><span>practice</span></span><span class="head">&#9654;</span></span>
 <div class="chip" style="left:calc(150*var(--px));width:calc(134*var(--px))"><span class="cap">Node</span><br>AI &#8250; Math &#8250; Math: Review &#8250;<br><span class="y">Exercise 3</span></div>
 <div class="chip" style="left:calc(290*var(--px));width:calc(46*var(--px));text-align:center"><span class="disp" style="line-height:24px;display:block;font-size:20px;font-family:'PQ Head'">00:00</span><span class="cap">elapsed</span></div>
 <div class="chip" style="left:calc(342*var(--px));width:calc(138*var(--px));display:flex;gap:calc(2*var(--px));align-items:center;padding:calc(3*var(--px))"><span style="line-height:0">${ico('lorc/stopwatch', 24, 'gold')}</span><span class="btn y" style="flex:1;padding:0 calc(1*var(--px))">Stopwatch</span><span style="line-height:0">${ico('lorc/hourglass', 24, 'silver')}</span><span class="btn g" style="flex:1;padding:0 calc(1*var(--px))">Countdown</span></div>
 <div class="chip" style="left:calc(486*var(--px));width:calc(44*var(--px));padding:calc(2*var(--px))"><span class="cap">Next level</span><br><span class="num y" style="font-family:'PQ Head';font-size:20px;line-height:24px">16</span> <span class="u">h</span></div>
 <div class="chip" style="left:calc(536*var(--px));width:calc(44*var(--px));padding:calc(2*var(--px))"><span class="cap">Next rank</span><br><span class="num y" style="font-family:'PQ Head';font-size:20px;line-height:24px">227</span> <span class="u">h</span></div>
 <div class="chip" style="left:calc(586*var(--px));width:calc(46*var(--px));padding:calc(2*var(--px))"><span class="cap">Next item</span><br><span class="num y" style="font-family:'PQ Head';font-size:20px;line-height:24px">66</span> <span class="u">h</span></div>
</div>
<div class="led"></div>
<script>document.fonts.ready.then(()=>{window.__ready=true})</script>
</body></html>`
writeFileSync(process.argv[2], html)
console.log('wrote', process.argv[2])
