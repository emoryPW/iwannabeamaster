/* global document, window, setTimeout, getComputedStyle, matchMedia */
/* 浮世绘 skin mockup: all art is hand-drawn inline SVG, all text is bilingual via L(zh, en). */
(function () {
  let lang = 'zh';
  let flashy = false;
  const L = (zh, en) => (lang === 'zh' ? zh : en);
  const C = { washi:'#F3E9D2', washi3:'#FBF5E6', ink:'#1E1A17', ink2:'#5A4E43', prus:'#2B4C7E', shu:'#C8432B', shud:'#A83420', ochre:'#C99A3B', matsu:'#3F6B4A', sakura:'#E7A9A2' };

  /* ---------- 24px line icons ---------- */
  const ICON = {
    home:'<path d="M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6"/>',
    plan:'<rect x="4" y="5" width="16" height="15"/><path d="M4 10h16M8 3v4M16 3v4M8 14h2M12 14h2M8 17h2"/>',
    goal:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M12 12l7-7"/>',
    ach:'<path d="M9 3h6v7l3 3v3H6v-3l3-3z"/><path d="M5 20h14"/>',
    stats:'<path d="M4 4v16h16M7 15l4-4 3 3 5-6"/>',
    mile:'<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>',
    log:'<path d="M6 4h12v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zM9 8h6M9 12h6M9 16h4"/>',
    set:'<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    cal:'<rect x="4" y="5" width="16" height="15"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2 2M16.4 16.4l2 2M18.4 5.6l-2 2M7.6 16.4l-2 2"/>',
    hour:'<path d="M7 3h10M7 21h10M8 3c0 6 8 6 8 9s-8 3-8 9M16 3c0 6-8 6-8 9s8 3 8 9"/>',
    check:'<path d="M5 12l5 5 9-10"/>',
    flag:'<path d="M6 21V4M6 5h12l-3 4 3 4H6"/>',
    cup:'<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 20h8"/>'
  };
  const ic = (k, extra = '') => `<svg viewBox="0 0 24 24" aria-hidden="true" ${extra}>${ICON[k]}</svg>`;

  /* ---------- hero (a traveller in a sedge hat) ---------- */
  const heroFig = (s = 1) => `
   <g transform="scale(${s})">
    <path d="M-16 -50 L0 -68 L16 -50 Z" fill="${C.ochre}" stroke="${C.ink}" stroke-width="2"/>
    <path d="M-16 -50 H16" stroke="${C.ink}" stroke-width="2"/>
    <ellipse cx="0" cy="-42" rx="9" ry="10" fill="#F0CBA0" stroke="${C.ink}" stroke-width="2"/>
    <path d="M-4 -44h2M3 -44h2" stroke="${C.ink}" stroke-width="2" stroke-linecap="round"/>
    <path d="M-14 -32 L-18 0 H18 L14 -32 Q0 -28 -14 -32Z" fill="${C.shu}" stroke="${C.ink}" stroke-width="2"/>
    <path d="M-15 -14 H15 V-8 H-15Z" fill="${C.ochre}" stroke="${C.ink}" stroke-width="2"/>
    <path d="M-10 0 V16 M10 0 V16" stroke="${C.ink}" stroke-width="3"/>
    <path d="M-14 17 H-5 M5 17 H14" stroke="${C.ink}" stroke-width="3" stroke-linecap="round"/>
    <path d="M22 -50 V17" stroke="${C.ink2}" stroke-width="3"/>
   </g>`;

  const portrait = () => `
   <svg viewBox="0 0 60 60" width="60" height="60" aria-hidden="true">
     <rect width="60" height="60" fill="${C.ochre}"/>
     <path d="M0 48 Q15 40 30 48 T60 48 V60 H0Z" fill="${C.prus}"/>
     <path d="M8 44 Q15 36 22 44 M26 46 Q33 38 40 46" stroke="${C.washi}" stroke-width="1.6" fill="none"/>
     <path d="M12 26 L30 6 L48 26Z" fill="${C.matsu}" stroke="${C.ink}" stroke-width="2"/>
     <ellipse cx="30" cy="32" rx="10.5" ry="12" fill="#F0CBA0" stroke="${C.ink}" stroke-width="2"/>
     <path d="M25 32h2.5M33 32h2.5" stroke="${C.ink}" stroke-width="2" stroke-linecap="round"/>
     <path d="M27 38q3 2 6 0" stroke="${C.shud}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
     <path d="M14 56 Q18 46 30 46 Q42 46 46 56Z" fill="${C.shu}" stroke="${C.ink}" stroke-width="2"/>
   </svg>`;

  /* ---------- Tokaido station tiles (44px) ---------- */
  const TILEBG = [C.matsu, C.ochre, C.sakura, C.shu, C.ochre, C.matsu, C.prus, C.sakura, C.shu, C.ochre, C.matsu, C.shu];
  const stIcon = [
    `<path d="M8 22 22 10l14 12z"/><rect x="12" y="22" width="20" height="12"/><path d="M19 34v-8h6v8"/>`,
    `<path d="M22 8v28"/><rect x="10" y="10" width="24" height="10"/><path d="M14 15h16"/>`,
    `<path d="M6 30Q22 8 38 30"/><path d="M6 30h32M12 30v6M32 30v6"/>`,
    `<path d="M8 12h28M11 18h22M14 12v24M30 12v24"/>`,
    `<path d="M6 18 22 8l16 10z"/><rect x="10" y="18" width="24" height="16"/><path d="M14 18v8h6v-8" /><path d="M24 24h6"/>`,
    `<path d="M22 6 12 18h6L9 28h8L8 36h28l-9-8h8L26 18h6z"/><path d="M22 36v4"/>`,
    `<path d="M22 6v24M22 8 34 26H22M20 12 11 26h9"/><path d="M8 30h28l-4 6H12z"/>`,
    `<path d="M6 30a8 8 0 0 1 16 0M22 30a8 8 0 0 1 16 0M12 30a8 8 0 0 1 16 0"/><path d="M6 36a8 8 0 0 1 16 0M22 36a8 8 0 0 1 16 0"/>`,
    `<path d="M8 36h28M11 36V24h22v12M8 24l14-8 14 8M14 16l8-6 8 6"/>`,
    `<ellipse cx="22" cy="22" rx="9" ry="12"/><path d="M13 19h18M13 25h18M22 6v4M22 34v4"/>`,
    `<path d="M8 28a6 6 0 0 1 4-10 8 8 0 0 1 15-3 7 7 0 0 1 9 11 5 5 0 0 1-3 5H11a4 4 0 0 1-3-3z"/>`,
    `<path d="M4 36 22 8l18 28z"/><path d="M14 22l4 4 4-4 4 4 4-4" />`
  ];
  const tile = (i, state) => {
    const lock = state === 'lock';
    const bg = lock ? '#E4D8BC' : TILEBG[i];
    const stroke = lock ? '#7A6C58' : C.ink;
    const fillIcon = lock ? 'none' : (bg === C.shu || bg === C.prus || bg === C.matsu ? C.washi3 : C.washi3);
    const dash = lock ? 'stroke-dasharray="3 3"' : '';
    const cap = (i === 11) ? `<path d="M15 23l4 4 3-3 3 3 4-4 5 9H8z" fill="#fff" stroke="none"/>` : '';
    return `<svg class="tile" viewBox="0 0 44 44" width="52" height="52" aria-hidden="true">
      <rect x="2" y="2" width="40" height="40" rx="3" fill="${bg}" stroke="${stroke}" stroke-width="2.4" ${dash}/>
      <g fill="${fillIcon}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${stIcon[i]}${lock ? '' : cap}</g>
      ${state === 'cur' ? `<g transform="translate(34 40) scale(.34)">${heroFig(1)}</g>` : ''}
    </svg>`;
  };

  /* ---------- seals ---------- */
  // shape: round | square | gourd | gold ; mat: fill key ; icon key
  const SHAPES = {
    round:  `<circle cx="50" cy="50" r="38"/>`,
    square: `<rect x="14" y="14" width="72" height="72" rx="6"/>`,
    gourd:  `<path d="M50 8c9 0 14 6 14 14 0 6-3 9-6 12 12 4 22 14 22 28 0 16-13 26-30 26S20 78 20 62c0-14 10-24 22-28-3-3-6-6-6-12 0-8 5-14 14-14z"/>`,
    gold:   `<path d="M50 8l10 8 13-2 4 13 11 7-5 12 5 12-11 7-4 13-13-2-10 8-10-8-13 2-4-13-11-7 5-12-5-12 11-7 4-13 13 2z"/>`
  };
  const FILL = { shu:C.shu, silver:'url(#silverG)', gold:'url(#goldG)', eternal:'url(#eternalG)', none:'none', lock:'#E4D8BC' };
  const seal = (shape, mat, icon, size = 84, locked = false) => {
    const fill = locked ? FILL.lock : FILL[mat];
    const light = (mat === 'shu') && !locked;
    const stroke = locked ? '#7A6C58' : C.ink;
    const ik = locked ? '#7A6C58' : (light ? '#FFFFFF' : C.ink);
    return `<svg class="sealwrap" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">
      <g class="sealshape" fill="${fill}" stroke="${stroke}" stroke-width="3" ${locked ? 'stroke-dasharray="5 4"' : ''} stroke-linejoin="round">${SHAPES[shape]}</g>
      ${!locked && shape !== 'gold' ? `<g fill="none" stroke="${light ? '#fff' : C.ink}" stroke-width="1.2" opacity=".6">${shape === 'round' ? '<circle cx="50" cy="50" r="32"/>' : shape === 'square' ? '<rect x="20" y="20" width="60" height="60" rx="3"/>' : ''}</g>` : ''}
      <g transform="translate(26 26) scale(2.0)" fill="none" stroke="${ik}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${ICON[icon]}</g>
    </svg>`;
  };

  /* ---------- camp scene ---------- */
  const scene = () => `
  <svg viewBox="0 -34 700 374" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${L('浪边茶屋营地', 'Teahouse camp by the waves')}">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#E7A9A2"/><stop offset=".45" stop-color="#F3D9BE"/><stop offset=".8" stop-color="#F3E9D2"/>
      </linearGradient>
      <pattern id="seiga" width="36" height="18" patternUnits="userSpaceOnUse">
        <rect width="36" height="18" fill="#2B4C7E"/>
        <g fill="none" stroke="#F3E9D2" stroke-width="1.3">
          <circle cx="0" cy="18" r="16"/><circle cx="0" cy="18" r="11"/><circle cx="0" cy="18" r="6"/>
          <circle cx="36" cy="18" r="16"/><circle cx="36" cy="18" r="11"/><circle cx="36" cy="18" r="6"/>
          <circle cx="18" cy="9" r="16"/><circle cx="18" cy="9" r="11"/><circle cx="18" cy="9" r="6"/>
        </g>
      </pattern>
    </defs>
    <rect y="-34" width="700" height="374" fill="url(#sky)"/>
    <circle cx="590" cy="70" r="34" fill="${C.ochre}" stroke="${C.ink}" stroke-width="2.5"/>
    <!-- Fuji -->
    <path d="M250 232 L420 78 Q440 66 460 78 L640 232Z" fill="${C.shu}" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/>
    <path d="M388 106 L420 78 Q440 66 460 78 L484 104 L468 98 L458 112 L444 100 L432 114 L418 100 L404 114Z" fill="#fff" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/>
    <path d="M300 200 Q330 150 372 128 M560 190 Q530 160 500 134" stroke="${C.shud}" stroke-width="2.5" fill="none"/>
    <!-- kasumi -->
    <rect x="150" y="150" width="520" height="16" rx="8" fill="${C.washi3}" stroke="${C.ochre}" stroke-width="1.5"/>
    <rect x="60" y="176" width="420" height="14" rx="7" fill="${C.washi3}" stroke="${C.sakura}" stroke-width="1.5"/>
    <rect x="360" y="206" width="330" height="12" rx="6" fill="${C.washi3}" stroke="${C.ochre}" stroke-width="1.5"/>
    <rect x="30" y="128" width="190" height="10" rx="5" fill="${C.ochre}" opacity=".55"/>
    <!-- sea -->
    <rect x="0" y="226" width="700" height="114" fill="url(#seiga)"/>
    <path d="M0 226H700" stroke="${C.ink}" stroke-width="2.5"/>
    <!-- sail -->
    <g transform="translate(560 244)"><path d="M0 0v-30l24 26z" fill="${C.washi3}" stroke="${C.ink}" stroke-width="2"/><path d="M-14 4h46l-6 8h-34z" fill="${C.ochre}" stroke="${C.ink}" stroke-width="2"/></g>
    <!-- land -->
    <path d="M0 256 Q120 236 250 258 T470 290 Q500 340 480 340 H0Z" fill="${C.matsu}" stroke="${C.ink}" stroke-width="2.5"/>
    <path d="M0 290 Q130 270 260 296 T470 322 L480 340 H0Z" fill="#E3C98A" stroke="${C.ink}" stroke-width="2"/>
    <path d="M60 318 Q200 296 330 318" stroke="${C.ochre}" stroke-width="2" fill="none"/>
    <!-- pine -->
    <g transform="translate(34 262)">
      <path d="M0 0 C-4-40 8-70 2-100" stroke="${C.ink}" stroke-width="6" fill="none"/>
      <path d="M-34 -78q34-26 70-6q-10 14-35 10q-20-10-35-4zM-30 -52q30-20 60-4q-8 12-30 8q-18-8-30-4z" fill="${C.matsu}" stroke="${C.ink}" stroke-width="2.4" stroke-linejoin="round"/>
    </g>
    <!-- teahouse -->
    <g transform="translate(96 214)">
      <rect x="10" y="24" width="150" height="58" fill="${C.washi3}" stroke="${C.ink}" stroke-width="2.5"/>
      <path d="M-10 26 L85 -8 L180 26 Q85 14 -10 26Z" fill="${C.ink2}" stroke="${C.ink}" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M-10 26 Q85 14 180 26" fill="none" stroke="${C.ochre}" stroke-width="2"/>
      <path d="M22 36h42v46H22z" fill="${C.washi}" stroke="${C.ink}" stroke-width="2"/>
      <path d="M43 36v46M22 59h42" stroke="${C.ink2}" stroke-width="1.4"/>
      <path d="M78 30h76v14H78z" fill="${C.shu}" stroke="${C.ink}" stroke-width="2"/>
      <path d="M86 44v26M104 44v26M122 44v26M140 44v26" stroke="${C.ink}" stroke-width="2"/>
      <path d="M78 44h76v22H78z" fill="${C.shu}" stroke="${C.ink}" stroke-width="2" opacity=".95"/>
      <text x="116" y="62" text-anchor="middle" font-size="20" font-weight="800" fill="#fff" font-family="Shippori Mincho,Songti SC,serif">茶</text>
      <g transform="translate(168 50)"><path d="M0 -14v8" stroke="${C.ink}" stroke-width="2"/><ellipse cx="0" cy="4" rx="9" ry="12" fill="${C.shu}" stroke="${C.ink}" stroke-width="2"/><path d="M-8 0h16M-8 8h16" stroke="${C.ink}" stroke-width="1.4"/></g>
    </g>
    <!-- hero -->
    <g transform="translate(350 292)">${heroFig(1.18)}</g>
    <!-- signpost -->
    <g transform="translate(486 316)">
      <path d="M0 0V-76" stroke="${C.ink}" stroke-width="5"/>
      <rect x="-86" y="-120" width="150" height="46" fill="${C.ochre}" stroke="${C.ink}" stroke-width="2.5"/>
      <text x="-11" y="-100" text-anchor="middle" font-size="12.5" font-weight="800" fill="${C.ink}" font-family="Shippori Mincho,Songti SC,serif">${L('下一段位：驾轻就熟', 'Next: Journeyman')}</text>
      <text x="-11" y="-82" text-anchor="middle" font-size="12.5" font-weight="800" fill="${C.ink}" font-family="Shippori Mincho,Songti SC,serif">${L('还差 227 小时', '227 h to go')}</text>
    </g>
    <!-- sakura petals -->
    <g fill="${C.sakura}" stroke="${C.shud}" stroke-width="1">
      <path d="M300 60q6-6 10 0q-4 8-10 0z"/><path d="M200 100q6-6 10 0q-4 8-10 0z"/><path d="M110 70q6-6 10 0q-4 8-10 0z"/>
      <path d="M520 40q6-6 10 0q-4 8-10 0z"/><path d="M650 130q6-6 10 0q-4 8-10 0z"/><path d="M420 190q6-6 10 0q-4 8-10 0z"/>
    </g>
    <!-- +13 -->
    <g transform="translate(302 276)"><rect x="-4" y="-16" width="46" height="22" fill="${C.washi3}" stroke="${C.ink}" stroke-width="2"/><text x="19" y="1" text-anchor="middle" font-size="16" font-weight="900" fill="${C.shud}" font-family="Zen Old Mincho,serif">+13</text></g>
  </svg>`;

  /* ---------- data ---------- */
  const RANKS = [
    ['初出茅庐','Newcomer',0],['初窥门径','Explorer',10],['渐入佳境','Learner',50],['小有所成','Apprentice',100],
    ['登堂入室','Practitioner',250],['驾轻就熟','Journeyman',500],['得心应手','Adept',1000],['融会贯通','Specialist',2500],
    ['炉火纯青','Expert',5000],['登峰造极','Virtuoso',7500],['出神入化','Luminary',9000],['大师','Master',10000]
  ];
  const fmt = n => n.toLocaleString('en-US');

  const segs = (n, on, cls = '') => `<div class="seg ${cls}">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</div>`;

  /* ---------- sections ---------- */
  const hud = () => `
  <div class="hud" id="hud">
    <div class="portrait win-h">${portrait()}</div>
    <div class="who">
      <div class="nm"><b>人工智能${lang === 'zh' ? '' : ''}</b><span class="lv">Lv 16</span><span class="rk">${L('登堂入室', 'Practitioner')}</span></div>
      ${segs(33, 17)}
      <div class="small" style="color:var(--ink)"><span class="num"><b>17/33</b></span> ${L('小时，距 Lv 17 还差', 'h to Lv 17:')} <b class="num">16</b> ${L('小时', 'h')}</div>
    </div>
    <div>
      <div class="hd"><span>${L('练习等级', 'Practice Lv')}</span><span class="lvn">22</span></div>
      <div class="big">492 <small class="small">${L('小时', 'h')}</small> 17 <small class="small">${L('分钟', 'min')}</small></div>
      <div class="small">${L('累计', 'all time')}</div>
    </div>
    <div>
      <div class="hd"><span>${L('吉他', 'Guitar')}</span><span class="lvn">Lv 14</span></div>
      <div class="big">206.7 <small class="small">${L('小时 小有所成', 'h Apprentice')}</small></div>
      <div class="small">${L('距登堂入室还差 43.3 小时', '43.3 h to Practitioner')}</div>
    </div>
    <div class="arch">
      <div class="hd"><span>${L('日语', 'Japanese')}</span><span class="lvn" style="color:var(--ink2)">Lv 3</span></div>
      <div class="big">12.5 <small class="small">${L('小时 初窥门径', 'h Explorer')}</small></div>
      <div class="small"><span class="stampmini">${L('已归档', 'Archived')}</span></div>
    </div>
    <div class="streak">
      <svg viewBox="0 0 34 40" width="34" height="40" aria-hidden="true"><path d="M17 3c2 8 11 11 11 22a11 11 0 0 1-22 0c0-6 4-8 5-14 3 2 4 4 4 7 3-3 3-9 2-15z" fill="${C.shu}" stroke="${C.ink}" stroke-width="2" stroke-linejoin="round"/><path d="M17 20c1 4 5 5 5 9a5 5 0 0 1-10 0c0-3 4-4 5-9z" fill="${C.ochre}" stroke="${C.ink}" stroke-width="1.6"/></svg>
      <div><div class="big">7 <small class="small">${L('天', 'days')}</small></div><div class="small">${L('最长：24 天', 'Best: 24')}</div></div>
    </div>
    <div class="rest">
      <div class="coins" aria-label="${L('休息券 1/3', 'Rest tokens 1/3')}">${[1, 0, 0].map(on => `<svg viewBox="0 0 24 24" width="24" height="24"><circle cx="12" cy="12" r="10" fill="${on ? C.ochre : C.washi2}" stroke="${on ? C.ink : C.ink2}" stroke-width="2" ${on ? '' : 'stroke-dasharray="3 3"'}/><rect x="9" y="9" width="6" height="6" fill="${on ? C.washi3 : 'none'}" stroke="${on ? C.ink : C.ink2}" stroke-width="1.6"/></svg>`).join('')}</div>
      <div class="small">${L('休息券 1/3', 'Rest tokens 1/3')}</div>
    </div>
  </div>`;

  const MENU = [['home', '首页', 'Home'], ['plan', '计划', 'Plan'], ['goal', '目标', 'Masteries'], ['ach', '成就', 'Achievements'], ['stats', '统计', 'Stats'], ['mile', '里程碑', 'Benchmarks'], ['log', '练习记录', 'Log'], ['set', '设置', 'Settings']];
  const side = () => `
  <div class="side">
    <nav class="win menu"><span class="tag matsu">${L('菜单', 'Menu')}</span>
      <ul>${MENU.map(([k, z, e], i) => `<li class="${i === 0 ? 'on' : ''}"><button>${ic(k)}<span>${L(z, e)}</span></button></li>`).join('')}</ul>
    </nav>
    <div class="win today">
      <div class="row"><span><b>${L('今天', 'Today')}</b></span><span class="small">${L('10月5日 周一', 'Mon, Oct 5')}</span></div>
      <div><span class="big">45</span> <span class="small">/ 30 ${L('分钟', 'min')}</span> <span class="ok">${L('今日目标达成', 'Target met')}</span></div>
      <div class="small">${L('多练', 'Extra')} <b class="num" style="color:var(--matsu)">+15</b> ${L('分钟', 'min')}</div>
    </div>
  </div>`;

  const mid = () => `
  <section class="win scene" id="scene">
    <span class="tag shu">${L('营地　浪边茶屋', 'Camp: the teahouse by the waves')}</span>
    <div class="frame">${scene()}
      <div class="cap">${L('茶屋：点燃了 7 盏灯笼，再点 17 盏就追平最佳（24）。<em> 今天已经算数，灯笼亮着。</em>', 'Teahouse: 7 lanterns lit, 17 more to match your best (24). <em>Today counts. The lanterns are lit.</em>')}</div>
    </div>
  </section>`;

  const BLOCKS = () => [
    ['done', L('已完成', 'Done'), '08:00', L('人工智能 > 数学 > 数学: 基础 > 练习 4', 'Artificial Intelligence > Math > Math: Basics > Exercise 4'), 100, '30', L('分钟', 'min')],
    ['prog', L('进行中', 'In progress'), '14:00', L('人工智能 > 数学 > 数学: 复习 > 练习 3', 'Artificial Intelligence > Math > Math: Review > Exercise 3'), 50, '15', L('分钟', 'min')],
    ['plnd', L('已计划', 'Planned'), '20:00', L('人工智能 > 数学 > 数学: 复习 > 练习 3', 'Artificial Intelligence > Math > Math: Review > Exercise 3'), 0, '0', L('分钟', 'min')]
  ];
  const plan = () => `
  <section class="win plan">
    <span class="tag">${L('今日计划', "Today's plan")}</span>
    <button class="add">${L('＋ 添加计划块', '+ Add a block')}</button>
    <div class="blocks">
      ${BLOCKS().map(([k, st, tm, path, pct, got, mn]) => `
      <div class="blk ${k}"><div class="strip"></div>
        <div style="min-width:0">
          <div class="l1"><span class="chip">${st}</span><span class="num">${tm}</span><span class="small">${L('计划 30 分钟', 'plan 30 min')}</span></div>
          <div class="path">${path}</div>
          <div class="bar"><i style="width:${pct}%"></i></div>
          <div class="mins num">${got} ${mn} / 30 ${mn}</div>
        </div>
        <div class="btns"><button class="btn go">${L('开始', 'Start')}</button>${k === 'plnd' ? '' : `<button class="btn">${k === 'done' ? L('已完成', 'Done') : L('完成', 'Done')}</button>`}</div>
      </div>`).join('')}
    </div>
    <div class="sum">
      <svg viewBox="0 0 60 60" width="56" height="56" aria-hidden="true"><circle cx="30" cy="30" r="24" fill="none" stroke="${C.ochre}" stroke-width="7"/><circle cx="30" cy="30" r="24" fill="none" stroke="${C.shu}" stroke-width="7" stroke-dasharray="40 112" transform="rotate(-90 30 30)"/><circle cx="30" cy="30" r="10" fill="${C.shu}" stroke="${C.ink}" stroke-width="2"/></svg>
      <div><p><b>45</b> ${L('分钟', 'min')} / <b>30</b> ${L('分钟', 'min')}</p>
      <p>${L('今日目标达成，多练的都是额外收获。', 'Daily target met. Anything more is a bonus.')} <span class="ex">+15 ${L('分钟', 'min')}</span></p>
      <p class="small">${L('已完成 1 / 3 个计划块', '1 of 3 blocks done')}</p></div>
    </div>
  </section>`;

  const route = () => {
    const curI = 4;
    const cols = RANKS.map(([z, e, h], i) => {
      const state = i === curI ? 'cur' : i < curI ? 'done' : 'lock';
      const cls = i === curI ? 'cur' : i === curI + 1 ? 'nxt lock' : state === 'lock' ? 'lock' : '';
      return `<div class="st ${cls}"><span class="rn">${L(z, e)}</span>${tile(i, state)}<span class="hrs">${fmt(h)}<small>h</small></span></div>`;
    }).join('');
    // road: zig-zag through the tile centres
    const pts = RANKS.map((_, i) => `${(i + 0.5) * 100},${i % 2 ? 40 : 24}`);
    const d = 'M' + pts.join(' L');
    return `
  <section class="win route">
    <div class="vt"><span>${L('东海道', 'Tokaido')}</span></div>
    <span class="tag prus">${L('大地图　你在：山城（登堂入室）', 'Overworld: you are in Hilltop Town (Practitioner)')}</span>
    <div class="road">
      <svg class="path" viewBox="0 0 1200 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="${d}" fill="none" stroke="${C.ink}" stroke-width="11" stroke-linejoin="round"/>
        <path d="${d}" fill="none" stroke="#E3C98A" stroke-width="7" stroke-linejoin="round"/>
        <path d="${d}" fill="none" stroke="${C.ink}" stroke-width="1.4" stroke-dasharray="6 7" stroke-linejoin="round"/>
      </svg>
      ${cols}
    </div>
    <div class="prog3">
      <div><div class="t"><span>${L('等级 16 到 17', 'Level 16 to 17')}</span><b>17 / 33 ${L('小时', 'h')}, 51.6%</b></div>${segs(24, 12)}</div>
      <div><div class="t"><span>${L('段位：登堂入室到驾轻就熟', 'Rank: Practitioner to Journeyman')}</span><b>23 / 250 ${L('小时', 'h')}, 9.2%</b></div>${segs(24, 2, 'g')}</div>
      <div><div class="t"><span>${L('大师', 'Master')}</span><b>273 / 10,000 ${L('小时', 'h')}, 2.7%</b></div>${segs(24, 1, 'r')}</div>
    </div>
  </section>`;
  };

  const timer = () => `
  <div class="timer">
    <button class="startb">${'<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON.hour + '</svg>'}<span>${L('开始练习', 'Start practice')}</span></button>
    <div class="what"><span>${L('你在练习什么？', 'What are you practicing?')}</span><div class="field">${L('人工智能 > 数学 > 数学: 复习 > 练习 3', 'Artificial Intelligence > Math > Math: Review > Exercise 3')}</div></div>
    <div class="el"><span>${L('已用', 'Elapsed')}</span><b>00:00</b></div>
    <div class="mode">${L('正向计时', 'Stopwatch')}</div>
    <div class="sq"><svg viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>${L('暂停', 'Pause')}</div>
    <div class="sq"><svg viewBox="0 0 24 24"><path d="M6 6h12v12H6z"/></svg>${L('停止', 'Stop')}</div>
    <div class="nx a"><span>${L('下一等级', 'Next level')}</span><b>16<small>${L('小时', 'h')}</small></b></div>
    <div class="nx b"><span>${L('下一段位', 'Next rank')}</span><b>227<small>${L('小时', 'h')}</small></b></div>
    <div class="nx c"><span>${L('下一件成就', 'Next item')}</span><b>66<small>${L('小时', 'h')}</small></b></div>
  </div>`;

  /* ---------- achievements ---------- */
  const ACH = [
    ['round', 'shu', 'check', '初次落笔', 'First stroke', '完成第一次计时练习。', 'Finish your first timed session.', '圆印', 'Round seal', 1],
    ['round', 'shu', 'sun', '七日不辍', 'Seven in a row', '连续练习 7 天。', 'Practice 7 days in a row.', '圆印', 'Round seal', 1],
    ['square', 'shu', 'hour', '百小时', 'One hundred hours', '累计练习 100 小时。', 'Reach 100 hours in total.', '方印', 'Square seal', 1],
    ['square', 'shu', 'cal', '二十一日', 'Twenty-one days', '连续练习 21 天。', 'Practice 21 days in a row.', '方印', 'Square seal', 1],
    ['gourd', 'shu', 'flag', '稳步前行', 'Steady march', '单项累计 339 小时。', 'Reach 339 hours in one mastery.', '葫芦印', 'Gourd seal', 0, 273, 339],
    ['gold', 'gold', 'cup', '登峰在望', 'Summit in sight', '累计练习 1,000 小时。', 'Reach 1,000 hours in total.', '金印', 'Gold seal', 0, 492, 1000]
  ];
  const achSection = () => `
    <div class="sect"><div class="win"><span class="tag">${L('成就　34 / 111 已获得', 'Achievements: 34 of 111 earned')}</span>
      <div class="grid6">${ACH.map(a => {
        const [sh, mat, icn, zn, en, zd, ed, zg, eg, got, cur, max] = a;
        return `<div class="card ${got ? '' : 'lockd'}">
          ${seal(sh, mat, icn, 78, !got)}
          <h3>${L(zn, en)}</h3><p>${L(zd, ed)}</p>
          <span class="gr" style="background:${got ? (mat === 'gold' ? C.ochre : C.sakura) : 'transparent'};${got ? '' : 'color:var(--ink2);border-style:dashed'}">${L(zg, eg)}</span>
          ${got ? `<span class="st2" style="color:var(--matsu)">${L('已获得', 'Earned')}</span>` : `<span class="st2 num">${cur} / ${fmt(max)} ${L('小时', 'h')}</span>${segs(12, Math.round(12 * cur / max))}`}
        </div>`;
      }).join('')}</div>
    </div></div>`;

  const PB = [
    ['round', 'cal', '练习日', 'Practice day', '一天至少有 15 分钟计入的练习。', 'A day with at least 15 minutes of credited practice.', 351, 149, 4],
    ['square', 'sun', '长练日', 'Long day', '一天至少有一小时计入的练习。', 'A day with at least an hour of credited practice.', 201, 299, 0],
    ['gourd', 'hour', '专注时段', 'Focus session', '一次计时至少 25 分钟，含暂停。', 'One timer run of at least 25 minutes, pauses included.', 438, 62, 6],
    ['round', 'check', '守约日', 'Plan kept', '按计划完成当天所有计划块。', 'A planned day where the blocks were practiced as planned.'],
    ['square', 'flag', '突破', 'Breakthrough', '打破一项基准。', 'A benchmark you have beaten.'],
    ['gourd', 'cup', '攻克', 'Conquest', '完成一个 10 小时以上的目标。', 'A goal of 10 hours or more that you have completed.']
  ];
  const pbSection = () => `
    <div class="sect"><div class="win"><span class="tag shu">${L('练习徽章', 'Practice badges')}</span>
      <div class="grid6">${PB.map(p => {
        const [sh, icn, zn, en, zd, ed, n, more, on] = p;
        const got = n !== undefined;
        return `<div class="card ${got ? '' : 'lockd'}">
          ${seal(sh, got ? 'eternal' : 'none', icn, 92, !got)}
          <h3>${L(zn, en)}</h3><p>${L(zd, ed)}</p>
          ${got ? `<span class="st2">${L('获得', 'Earned')} <b class="num">${n}</b> ${L('次', 'times')}</span>
            <span class="gr" style="background:var(--shu-d);color:#fff">${L('大师', 'Master')}</span>
            <span class="small">${L(`距宗师还差 ${more} 次`, `${more} more for Grand Master`)}</span>${segs(10, on)}`
          : `<span class="st2" style="color:var(--ink2)">${L('尚未获得', 'Not earned yet')}</span><span class="small">${L('再来 1 次升银', '1 more for Silver')}</span>${segs(10, 0)}`}
        </div>`;
      }).join('')}</div>
      <div class="ladder"><b>${L('材质阶梯（示意）', 'Material ladder (illustrative)')}</b>
        <span class="sw">${seal('round', 'silver', 'check', 26)}${L('银', 'Silver')}</span><span class="arrow">›</span>
        <span class="sw">${seal('round', 'gold', 'check', 26)}${L('金', 'Gold')}</span><span class="arrow">›</span>
        <span class="sw">${seal('round', 'shu', 'check', 26)}${L('大师（朱漆）', 'Master (vermilion)')}</span><span class="arrow">›</span>
        <span class="sw">${seal('round', 'eternal', 'check', 26)}${L('永恒（珍珠彩）', 'Eternal (pearl)')}</span>
        <em>${L('这一格在样稿里仍以珍珠彩画出大师徽章，仅作质感示意。', 'Mockup shows the Master badges in pearl finish as a texture idea.')}</em>
      </div>
    </div></div>`;

  /* ---------- app ---------- */
  const app = document.getElementById('app');
  function render() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.body.dataset.lang = lang;
    document.body.classList.toggle('flashy', flashy);
    app.innerHTML = `
    <main class="home">
      ${hud()}
      <div class="mid">${side()}${mid()}${plan()}</div>
      ${route()}
      ${timer()}
    </main>
    <section class="ach">
      <h2>${L('成就', 'Achievements')}</h2>
      <p class="lead">${L('朱红印章按品阶分为圆印、方印、葫芦印、金印；练习徽章用同一枚印的质感表示次数。', 'Vermilion seals grow from round to square to gourd to gold; practice badges show how often you earned them through the seal finish.')}</p>
      ${achSection()}${pbSection()}
    </section>`;
    // switches inside the camp window
    const sc = document.querySelector('#scene .frame');
    const sw = document.createElement('div');
    sw.className = 'switches';
    sw.style.cssText = 'position:absolute;right:8px;top:8px;display:flex;gap:6px;z-index:9';
    sw.innerHTML = `<button class="sw-btn" id="bLang" aria-label="language">${lang === 'zh' ? 'EN' : '中文'}</button>
      <button class="sw-btn" id="bFlash" aria-pressed="${flashy}"><span class="dot"></span>${L('炫彩模式', 'Flashy mode')}</button>`;
    sc.appendChild(sw);
    sw.querySelectorAll('.sw-btn').forEach(b => b.style.cssText = 'background:#FBF5E6;border:2px solid #1E1A17;padding:2px 9px;font-weight:800;font-size:12px;cursor:pointer;display:flex;gap:6px;align-items:center;font-family:inherit');
    document.getElementById('bLang').onclick = () => { lang = lang === 'zh' ? 'en' : 'zh'; render(); };
    document.getElementById('bFlash').onclick = () => { flashy = !flashy; render(); };
    // gold ring layers on windows, HUD cells, badge cards, timer bits
    document.querySelectorAll('.win,.hud>*,.card,.timer .startb,.timer .nx,.timer .mode,.timer .field').forEach(el => {
      if (!el.querySelector(':scope>.ring')) {
        if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
        const r = document.createElement('b'); r.className = 'ring'; r.innerHTML = '<i></i>'; el.appendChild(r);
      }
    });
    windows = [...document.querySelectorAll('.mid .win,.route.win,.sect .win')];
  }

  /* ---------- sweep: one window at a time, ~1.2 s every ~8 s, transform only ---------- */
  let windows = [], idx = 0, timerId = null;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function sweepOnce(i) {
    const w = windows[(i ?? idx) % windows.length];
    if (!w) return;
    const bar = w.querySelector(':scope>.ring>i');
    if (!bar) return;
    bar.animate([{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(420%) skewX(-18deg)' }], { duration: 1200, easing: 'ease-in-out' });
  }
  function tick() {
    timerId = null;
    if (flashy && !document.hidden && !reduced()) { sweepOnce(); idx = (idx + 1) % Math.max(1, windows.length); }
    schedule();
  }
  function schedule() { if (!timerId) timerId = setTimeout(tick, document.hidden ? 1000 : 8000); }
  document.addEventListener('visibilitychange', () => {
    document.getAnimations().forEach(a => (document.hidden ? a.pause() : a.play()));
  });
  window.__sweepNow = i => sweepOnce(i);
  window.__setState = (l, f) => { lang = l; flashy = f; render(); };

  render();
  schedule();
})();
