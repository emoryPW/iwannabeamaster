/* global document, window, innerHeight, setTimeout, setInterval, clearInterval, location */
/* 丹青 skin mockup: dictionary, hand-drawn SVG art, toggles. No external images. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- dictionary [zh, en] ---------- */
  var T = {
    m1: ['人工智能', 'Artificial Intelligence'], m2: ['吉他', 'Guitar'], m3: ['日语', 'Japanese'],
    rank1: ['初窥门径', 'Explorer'], rank3: ['小有所成', 'Apprentice'], rank5: ['登堂入室', 'Practitioner'],
    hudXp: ['<b>17/33</b> 小时，距 Lv 17 还差 <b>16</b> 小时', '<b>17/33</b> h to Lv 17: <b>16</b> h (1,022 / 1,980 XP)'],
    practiceLv: ['练习等级', 'Practice Lv'], hUnit: ['小时', 'h'], minUnit: ['分钟', 'min'], allTime: ['累计', 'all time'],
    guitarTo: ['距登堂入室还差 43.3 小时', '43.3 h to Practitioner'], archived: ['已归档', 'Archived'],
    streak: ['7 天', '7 days'], best: ['最长：24 天', 'Best: 24'], rest: ['休息令牌', 'Rest tokens'],
    restAria: ['休息令牌：1 枚可用，2 枚未获得', 'Rest tokens: 1 available, 2 not earned'],
    flash: ['炫彩模式', 'Flashy'], on: ['开', 'On'], off: ['关', 'Off'],
    menu: ['菜单', 'Menu'], today: ['今天', 'Today'], date: ['10月5日周一', 'Mon, Oct 5'],
    goalMet: ['✓ 今日目标达成', '✓ Daily target met'], extra: ['多练', '+'],
    camp: ['山亭', 'Mountain pavilion'], campSub: ['连续练习第 7 天', 'Day 7 of your chain'],
    nextRankSign: ['下一段位：驾轻就熟', 'Next: Journeyman'], nextRankTo: ['还差 227 小时', '227 h to go'],
    lanterns: ['灯笼：点亮了 7 盏，再点 17 盏就追平最佳（24）', 'Lanterns: 7 lit, 17 more to match your best (24)'],
    lit: ['今天已经算数，灯火亮着。', 'Today counts. The lanterns are lit.'],
    plan: ['今日计划', "Today's plan"], addBlock: ['添加计划块', 'Add a block'],
    stDone: ['已完成', 'Done'], stNow: ['进行中', 'In progress'], stPlan: ['已计划', 'Planned'],
    plan30: ['计划 30 分钟', '30 min'], start: ['开始', 'Start'], doneBtn: ['✓ 已完成', '✓ Done'],
    path4: ['人工智能 > 数学 > 数学: 基础 > 练习 4', 'Artificial Intelligence > Math > Math: Basics > Exercise 4'],
    path3: ['人工智能 > 数学 > 数学: 复习 > 练习 3', 'Artificial Intelligence > Math > Math: Review > Exercise 3'],
    p3030: ['30 分钟 / 30 分钟', '30 min of 30 min'], p1530: ['15 分钟 / 30 分钟', '15 min of 30 min'], p030: ['0 分钟 / 30 分钟', '0 min of 30 min'],
    min45: ['今天 <b>45</b> 分钟 / 30 分钟', '<b>45</b> of 30 min today'],
    goalNote: ['今日目标达成。多练的都是额外收获。', 'Daily target met. Anything more is a bonus.'],
    extra15: ['额外 +15 分钟', '+15 min extra'], blocks13: ['已完成 1 / 3 个计划块', '1 of 3 blocks done'],
    route: ['山路', 'Mountain road'],
    routeSub: ['你在：第五座山门（登堂入室）按最近 30 天的节奏，约 18 个月后到达驾轻就熟，约在 2028 年 4 月 19 日。', 'You are at gate 5 (Practitioner). At your 30-day pace, Journeyman in about 18 months, around Apr 19, 2028.'],
    asTable: ['以表格查看', 'Show as table'], here: ['你在此', 'You are here'],
    pgLv: ['等级 16 到 17', 'Level 16 to 17'], pgLvV: ['17 / 33 小时，51.6 %', '17 / 33 h, 51.6 %'],
    pgRk: ['段位：登堂入室到驾轻就熟', 'Rank: Practitioner to Journeyman'], pgRkV: ['23 / 250 小时，9.2 %', '23 / 250 h, 9.2 %'],
    pgMs: ['大师', 'Master'], pgMsV: ['273 / 10,000 小时，2.7 %', '273 / 10,000 h, 2.7 %'],
    startPractice: ['开始<br>练习', 'Start<br>practice'], whatQ: ['你在练习什么？', 'What are you practicing?'],
    fieldPath: ['人工智能 > 数学 > 数学: 复习 > 练习 3', 'Artificial Intelligence > Math > Math: Review > Exercise 3'],
    elapsed: ['已用', 'Elapsed'], fwd: ['正向计时', 'Stopwatch'], pause: ['暂停', 'Pause'], stop: ['停止', 'Stop'],
    nLevel: ['下一等级', 'Next level'], nRank: ['下一段位', 'Next rank'], nItem: ['下一件成就', 'Next item'],
    badgeTitle: ['练习徽章', 'Practice badges'], badgeLede: ['六枚徽章，拿得越多，材质越高。', 'Six badges, each one grows a material the more often you earn it.'],
    ladderT: ['材质阶梯：同一枚徽章越拿越多，材质一路升到永恒', 'Material ladder: earn the same badge again and again, up to Eternal'],
    achTitle: ['已获得 34 / 111', 'Earned 34 / 111'],
    tabH: ['小时 5/12', 'Hours 5/12'], tabS: ['流水 6/12', 'Flow 6/12'], tabF: ['火焰 12/65', 'Streak 12/65'], tabD: ['日常与特别 11/22', 'Daily and special 11/22'],
    note: ['样稿说明：数字与像素主皮肤一致（Lv 16、492 小时 17 分钟、273 / 10,000 小时）。山门、玉佩、铜钱、玉璧只是主题说明，真实段位名和材质名始终可见。',
           'Mockup note: numbers match the pixel skin (Lv 16, 492 h 17 min, 273 / 10,000 h). Gates, jade and coins are theme dressing; the real rank and material names always stay visible.'],
    doneLabel: ['已获得', 'Earned'], never: ['尚未获得', 'Not earned yet'], times: ['已获得 <b>%n</b> 次', 'Earned <b>%n</b> times'],
    more: ['再 %n 次升级为%m', '%n more for %m'], up1: ['再 1 次升级为银', '1 more for Silver'],
    tier: ['品阶 %t（%m）', 'Tier %t (%m)'], locked: ['尚未获得', 'Locked']
  };
  var MENU = [
    ['首页', 'Home', 'home'], ['计划', 'Plan', 'plan'], ['目标', 'Masteries', 'goal'], ['成就', 'Achievements', 'ach'],
    ['统计', 'Stats', 'stats'], ['里程碑', 'Benchmarks', 'flag'], ['练习记录', 'Log', 'log'], ['设置', 'Settings', 'gear']
  ];
  var RANKS = [
    ['初出茅庐', 'Newcomer', '0'], ['初窥门径', 'Explorer', '10'], ['渐入佳境', 'Learner', '50'], ['小有所成', 'Apprentice', '100'],
    ['登堂入室', 'Practitioner', '250'], ['驾轻就熟', 'Journeyman', '500'], ['得心应手', 'Adept', '1,000'], ['融会贯通', 'Specialist', '2,500'],
    ['炉火纯青', 'Expert', '5,000'], ['登峰造极', 'Virtuoso', '7,500'], ['出神入化', 'Luminary', '9,000'], ['大师', 'Master', '10,000']
  ];
  var MATS = [
    ['银', 'Silver', 'silver'], ['金', 'Gold', 'gold'], ['钻石', 'Diamond', 'diamond'], ['黑曜石', 'Obsidian', 'obsidian'],
    ['水晶', 'Crystal', 'crystal'], ['星光', 'Starlight', 'starlight'], ['大师', 'Master', 'master'], ['宗师', 'Grand Master', 'grandmaster'],
    ['传奇', 'Legend', 'legend'], ['神话', 'Myth', 'myth'], ['永恒', 'Eternal', 'eternal']
  ];
  var BADGES = [
    { z: '练习日', e: 'Practice day', rz: '某一天累计练习至少 15 分钟。', re: 'A day with at least 15 minutes of credited practice.', n: 351, left: 149, shape: 'bi', icon: 'cal' },
    { z: '长练日', e: 'Long day', rz: '某一天累计练习至少 1 小时。', re: 'A day with at least an hour of credited practice.', n: 201, left: 299, shape: 'coin', icon: 'sun' },
    { z: '专注时段', e: 'Focus session', rz: '一次计时连续练满至少 25 分钟，暂停和恢复算同一次。', re: 'One timer run of at least 25 minutes, pauses included.', n: 438, left: 62, shape: 'pei', icon: 'glass' },
    { z: '守约日', e: 'Plan kept', rz: '某个计划日里，按计划完成了练习。', re: 'A planned day where the blocks were practiced as planned.', n: 0, shape: 'fang', icon: 'check' },
    { z: '突破', e: 'Breakthrough', rz: '超过了一个里程碑。', re: 'A benchmark you have beaten.', n: 0, shape: 'shan', icon: 'flag' },
    { z: '攻克', e: 'Conquest', rz: '完成了一个 10 小时以上的目标。', re: 'A goal of 10 hours or more that you have completed.', n: 0, shape: 'ding', icon: 'cup' }
  ];
  var ITEMS = [
    { z: '第一个小时', e: 'First Hour', tier: 1, have: 1 }, { z: '热身完毕', e: 'Warming Up', tier: 2, have: 1 },
    { z: '百分之一', e: 'The First Percent', tier: 3, have: 1 }, { z: '风雨无阻', e: 'Rain or Shine', tier: 3, have: 1, sel: 1 },
    { z: '三百壮士', e: 'Three Hundred Strong', tier: 3, have: 0 }, { z: '半千', e: 'Half a Thousand', tier: 4, have: 0 }
  ];
  var METAL = { 1: ['铜', 'Bronze'], 2: ['银', 'Silver'], 3: ['金', 'Gold'], 4: ['赤金', 'Red gold'] };

  var lang = 'zh';
  var li = function () { return lang === 'zh' ? 0 : 1; };
  var tr = function (k) { return T[k][li()]; };

  /* ---------- shared gradients ---------- */
  var FIN = {
    silver: ['#F3F4F6', '#9CA0A8', '#CBCED4', '#7C808A'], gold: ['#F6DE8D', '#B98E2E', '#E8C766', '#8F6A1C'],
    diamond: ['#EAFBFF', '#7FD0E4', '#BFEFFA', '#4FA8C0'], obsidian: ['#6B5A74', '#2A1E30', '#3B2C42', '#120B16'],
    crystal: ['#EDE2FC', '#A58AD6', '#CDB6EE', '#7C5FB8'], starlight: ['#FFF6C8', '#E9B84A', '#FFE9A0', '#C98F22'],
    master: ['#F6DE8D', '#B98E2E', '#58C79E', '#1F6B52'], grandmaster: ['#F6DE8D', '#B98E2E', '#E0553A', '#7E1E10'],
    legend: ['#F0B46A', '#9A5A1C', '#5FA5C6', '#1E4A5E'], myth: ['#F6DE8D', '#B98E2E', '#58C79E', '#E0553A'],
    eternal: ['#FFFDF2', '#E8CF86', '#FFF6D2', '#E2BE62'],
    bronze: ['#F0B58A', '#8A4E26', '#C98A58', '#6A3A1A'], redgold: ['#FFB27A', '#A8421F', '#E8834F', '#8A2E12'], dim: ['#6B6155', '#3A332C', '#4A4238', '#2A241F']
  };
  function defs() {
    var s = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>';
    Object.keys(FIN).forEach(function (k) {
      var f = FIN[k];
      s += '<linearGradient id="r-' + k + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + f[0] + '"/><stop offset=".5" stop-color="' + f[1] + '"/><stop offset="1" stop-color="' + f[0] + '"/></linearGradient>';
      s += '<linearGradient id="c-' + k + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + f[2] + '"/><stop offset="1" stop-color="' + f[3] + '"/></linearGradient>';
    });
    s += '<linearGradient id="c-myth" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#58C79E"/><stop offset=".35" stop-color="#F6DE8D"/><stop offset=".7" stop-color="#E0553A"/><stop offset="1" stop-color="#5FA5C6"/></linearGradient>';
    s += '</defs></svg>';
    document.body.insertAdjacentHTML('afterbegin', s);
  }

  /* ---------- small icons ---------- */
  var ICON = {
    home: 'M3 14Q8 13 11 7H19Q22 13 27 14M7 14V25M23 14V25M5 25H25M13 25V19H17V25M15 3V7',
    plan: 'M5 7H25V25H5ZM5 12H25M10 4V9M20 4V9M10 17H13M17 17H20M10 21H13',
    goal: 'M2 25L11 10L16 18L20 13L28 25ZM11 10V3L17 5L11 7',
    ach: 'M15 4A11 11 0 1 0 15.01 4ZM15 11A4 4 0 1 0 15.01 11ZM15 1V3M15 27V29',
    stats: 'M4 4V25H27M8 20L13 13L18 17L26 7',
    flag: 'M8 27V4M8 5H24L20 10L24 15H8',
    log: 'M6 4H22V26H6ZM10 4V26M13 9H19M13 13H19',
    gear: 'M15 7A8 8 0 1 0 15.01 7ZM15 12A3 3 0 1 0 15.01 12ZM15 2V5M15 25V28M2 15H5M25 15H28M6 6L8 8M22 22L24 24M24 6L22 8M8 22L6 24'
  };
  function icon(k) { return '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="' + ICON[k] + '"/></svg>'; }

  function seal(kind) {
    var g = {
      cal: '<path d="M96 96h16v14H96zM96 100h16M100 93v5M108 93v5"/>',
      sun: '<circle cx="104" cy="103" r="4"/><path d="M104 94v3M104 109v3M95 103h3M110 103h3"/>',
      glass: '<path d="M97 94h14M97 112h14M99 94c0 8 10 8 10 18M109 94c0 8-10 8-10 18"/>',
      check: '<path d="M96 103l6 6 10-12"/>',
      flag: '<path d="M99 112V94h12l-3 5 3 5H99"/>',
      cup: '<path d="M97 94h14v6a7 7 0 0 1-14 0zM104 107v5M99 112h10"/>'
    };
    return '<rect x="88" y="88" width="28" height="28" rx="3" fill="#1A1210" stroke="#D9B45A" stroke-width="2"/><g fill="none" stroke="#EAE2CF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + g[kind] + '</g>';
  }

  /* material objects: rim/core gradient names */
  function matSvg(shape, fin, iconKey, vb) {
    var rim = 'url(#r-' + fin + ')', core = 'url(#c-' + fin + ')', dark = '#1A1210', s = '';
    var f = FIN[fin];
    if (shape === 'bi') {
      s += '<circle cx="60" cy="60" r="54" fill="' + rim + '"/><circle cx="60" cy="60" r="47" fill="' + core + '"/>';
      for (var i = 0; i < 14; i++) { var a = i / 14 * Math.PI * 2; s += '<circle cx="' + (60 + 33 * Math.cos(a)).toFixed(1) + '" cy="' + (60 + 33 * Math.sin(a)).toFixed(1) + '" r="3.2" fill="' + f[0] + '" opacity=".75"/>'; }
      s += '<circle cx="60" cy="60" r="19" fill="' + rim + '"/><circle cx="60" cy="60" r="14" fill="' + dark + '"/>';
    } else if (shape === 'coin') {
      s += '<circle cx="60" cy="60" r="54" fill="' + rim + '"/><circle cx="60" cy="60" r="46" fill="' + core + '"/>';
      s += '<rect x="42" y="42" width="36" height="36" fill="' + rim + '"/><rect x="47" y="47" width="26" height="26" fill="' + dark + '"/>';
      s += '<g fill="' + f[0] + '"><rect x="56" y="14" width="8" height="18" rx="2"/><rect x="56" y="88" width="8" height="18" rx="2"/><rect x="14" y="56" width="18" height="8" rx="2"/><rect x="88" y="56" width="18" height="8" rx="2"/></g>';
    } else if (shape === 'pei') {
      var p = 'M60 6C78 6 84 22 76 31C90 35 100 52 92 68C88 78 78 86 60 102C42 86 32 78 28 68C20 52 30 35 44 31C36 22 42 6 60 6Z';
      s += '<path d="' + p + '" fill="' + rim + '"/><path d="' + p + '" fill="' + core + '" transform="translate(60 54) scale(.86) translate(-60 -54)"/>';
      s += '<circle cx="60" cy="44" r="10" fill="' + rim + '"/><circle cx="60" cy="44" r="6" fill="' + dark + '"/>';
      s += '<path d="M60 102V116" stroke="#C2412D" stroke-width="3"/><path d="M60 110l-6 12h12z" fill="#C2412D"/>';
    } else {
      var d = { fang: 'M44 14L82 52L44 90L6 52ZM74 30L112 68L74 106L36 68Z', shan: 'M8 100L44 28L64 62L80 40L114 100Z', ding: 'M26 36H94M34 36V68Q34 94 60 94Q86 94 86 68V36M44 94L36 112M76 94L84 112' }[shape];
      s += '<path d="' + d + '" fill="#241713" stroke="#8F8470" stroke-width="2.5" stroke-dasharray="5 4" stroke-linejoin="round"/>';
    }
    if (fin === 'starlight' || fin === 'eternal') s += '<path d="M96 24l3 8 8 3-8 3-3 8-3-8-8-3 8-3zM22 84l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FFFDF2"/>';
    if (iconKey) s += seal(iconKey);
    return '<svg viewBox="' + (vb || '0 0 124 124') + '" class="art" aria-hidden="true">' + s + '</svg>';
  }

  /* ---------- hero, scene, route ---------- */
  function portrait() {
    $('#portrait').innerHTML = '<rect width="56" height="56" fill="#1F5A46"/><path d="M0 40Q14 30 28 38T56 34V56H0Z" fill="#285F7B"/>' +
      '<path d="M10 56Q12 42 28 42T46 56Z" fill="#A3301E"/><path d="M22 42L28 50L34 42" fill="#EAE2CF"/>' +
      '<circle cx="28" cy="27" r="11" fill="#E2B58C"/><path d="M16 26Q16 12 28 12T40 26Q38 19 28 18T16 26Z" fill="#150E0C"/><circle cx="28" cy="9" r="4.5" fill="#150E0C"/><path d="M22 10H34" stroke="#D9B45A" stroke-width="2"/>' +
      '<circle cx="24" cy="28" r="1.4" fill="#150E0C"/><circle cx="32" cy="28" r="1.4" fill="#150E0C"/><path d="M25 33Q28 35 31 33" stroke="#7A3A24" fill="none" stroke-width="1.2"/>';
  }
  function smallArt() {
    $('#flame').innerHTML = '<path d="M16 2C18 10 28 14 28 26C28 34 22 38 16 38C10 38 4 34 4 26C4 20 8 18 9 12C12 15 13 17 14 17C14 10 14 6 16 2Z" fill="#C2412D" stroke="#D9B45A" stroke-width="1.5"/><path d="M16 18C18 24 22 26 22 31C22 35 19 36 16 36C13 36 10 35 10 31C10 27 14 24 16 18Z" fill="#F4C65A"/>';
    var t = '';
    [0, 1, 2].forEach(function (i) {
      var x = 14 + i * 28;
      t += '<path d="M' + x + ' 3C' + (x + 8) + ' 3 ' + (x + 9) + ' 11 ' + (x + 5) + ' 14C' + (x + 9) + ' 17 ' + (x + 8) + ' 25 ' + x + ' 25C' + (x - 8) + ' 25 ' + (x - 9) + ' 17 ' + (x - 5) + ' 14C' + (x - 9) + ' 11 ' + (x - 8) + ' 3 ' + x + ' 3Z" ' + (i === 0 ? 'fill="#D9B45A" stroke="#F6E3A0"' : 'fill="none" stroke="#8F8470" stroke-dasharray="3 2"') + ' stroke-width="1.6"/>';
      if (i === 0) t += '<circle cx="' + x + '" cy="14" r="3" fill="#A3301E"/>';
    });
    $('#tokens').innerHTML = t;
    var sun = '<circle cx="30" cy="30" r="27" fill="none" stroke="#D9B45A" stroke-width="2.5" stroke-dasharray="2 5" stroke-linecap="round"/><circle cx="30" cy="30" r="20" fill="#150E0C" stroke="#C2412D" stroke-width="2"/>';
    for (var i = 0; i < 8; i++) sun += '<ellipse cx="30" cy="17" rx="3.6" ry="7" fill="#3E9C7A" transform="rotate(' + i * 45 + ' 30 30)"/>';
    $('#sun').innerHTML = sun + '<circle cx="30" cy="30" r="6" fill="#D9B45A"/>';
    $('#glass').innerHTML = '<path d="M3 2H25M3 30H25M6 2C6 14 22 14 22 30M22 2C22 14 6 14 6 30" fill="none" stroke="#FFF3DE" stroke-width="2.4" stroke-linecap="round"/><path d="M9 28Q14 20 19 28Z" fill="#F4C65A"/>';
  }

  function cloud(x, y, s, o) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')" opacity="' + o + '"><path d="M0 26Q-2 14 10 14Q14 2 28 8Q40 0 50 12Q64 10 62 24Q70 28 64 36H6Q-4 34 0 26Z" fill="#2A1A1C" stroke="#D9B45A" stroke-width="1.6"/><path d="M20 22A6 6 0 1 1 26 28M44 24A5 5 0 1 1 49 29" fill="none" stroke="#D9B45A" stroke-width="1.4"/></g>';
  }
  function pine(x, y, s) {
    var g = '<g transform="translate(' + x + ' ' + y + ') scale(' + s + ')"><path d="M-3 0L-2 -44L2 -44L3 0Z" fill="#4A2A18"/>';
    [[-34, 18, 20], [-52, 14, 17], [-68, 10, 14]].forEach(function (a) { g += '<ellipse cx="0" cy="' + a[0] + '" rx="' + a[1] + 'px" ry="' + (a[2] / 2.4) + '" fill="#1F5A46" stroke="#D9B45A" stroke-width="1" opacity=".95"/>'.replace('px', ''); });
    return g + '</g>';
  }
  function scene() {
    var s = '<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#150E12"/><stop offset=".55" stop-color="#3B2120"/><stop offset="1" stop-color="#6A3A26"/></linearGradient>' +
      '<linearGradient id="far" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A82A3"/><stop offset="1" stop-color="#1E4A5E"/></linearGradient>' +
      '<linearGradient id="mid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3E9C7A"/><stop offset="1" stop-color="#1F5A46"/></linearGradient>' +
      '<linearGradient id="ter" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7A4A26"/><stop offset="1" stop-color="#2A1A12"/></linearGradient>' +
      '<radialGradient id="glow"><stop offset="0" stop-color="#FFB070" stop-opacity=".85"/><stop offset="1" stop-color="#FFB070" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="halo"><stop offset="0" stop-color="#EAE2CF" stop-opacity=".35"/><stop offset="1" stop-color="#EAE2CF" stop-opacity="0"/></radialGradient></defs>';
    s += '<rect width="704" height="346" fill="url(#sky)"/>';
    [[40, 30], [150, 18], [260, 44], [380, 22], [470, 60], [690, 20], [640, 120], [20, 110]].forEach(function (p) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="1.5" fill="#F6E3A0"/>'; });
    s += '<circle cx="590" cy="64" r="64" fill="url(#halo)"/><circle cx="590" cy="64" r="24" fill="#EAE2CF"/><circle cx="582" cy="58" r="22" fill="#F3EDDD"/>';
    s += cloud(60, 54, 1, .9) + cloud(300, 26, .8, .85) + cloud(440, 96, .7, .8) + cloud(640, 150, .6, .7);
    s += '<path d="M0 214L40 166L84 196L132 124L194 190L246 146L304 204L360 112L424 196L486 152L546 208L604 132L664 188L704 156V272H0Z" fill="url(#far)"/>';
    s += '<path d="M132 124L148 150L120 150ZM360 112L378 140L346 140ZM604 132L620 156L590 158Z" fill="#EAE2CF" opacity=".35"/>';
    s += '<path d="M0 214L40 166L84 196L132 124L194 190L246 146L304 204L360 112L424 196L486 152L546 208L604 132L664 188L704 156" fill="none" stroke="#D9B45A" stroke-width="1.5" opacity=".75"/>';
    s += '<path d="M366 124C364 150 372 170 368 196" fill="none" stroke="#EAE2CF" stroke-width="3" opacity=".55"/>';
    s += '<path d="M0 252L72 198L124 236L194 176L266 240L338 210L428 254L508 200L588 244L654 206L704 232V300H0Z" fill="url(#mid)"/>';
    s += '<path d="M0 252L72 198L124 236L194 176L266 240L338 210L428 254L508 200L588 244L654 206L704 232" fill="none" stroke="#D9B45A" stroke-width="1.5" opacity=".7"/>';
    s += '<ellipse cx="300" cy="238" rx="190" ry="10" fill="#EAE2CF" opacity=".12"/><ellipse cx="560" cy="226" rx="150" ry="8" fill="#EAE2CF" opacity=".1"/>';
    s += '<path d="M0 276Q80 262 150 272L704 276V346H0Z" fill="url(#ter)"/>';
    for (var r = 0; r < 4; r++) { s += '<path d="M0 ' + (292 + r * 16) + 'H704" stroke="#150E0C" stroke-width="1.2" opacity=".7"/>'; for (var c = 0; c < 14; c++) s += '<path d="M' + (c * 54 + (r % 2) * 27) + ' ' + (292 + r * 16) + 'v16" stroke="#150E0C" stroke-width="1.2" opacity=".7"/>'; }
    /* cliff + pavilion */
    s += '<path d="M0 262L0 232Q40 222 78 236Q130 222 200 244L248 280H0Z" fill="#6A4224" stroke="#D9B45A" stroke-width="1.5"/><path d="M16 250Q60 244 100 256" stroke="#3A2414" stroke-width="2" fill="none"/>';
    s += '<rect x="58" y="232" width="116" height="8" fill="#2C2A30" stroke="#D9B45A"/>';
    [[70, 0], [96, 0], [138, 0], [162, 0]].forEach(function (p) { s += '<rect x="' + p[0] + '" y="196" width="6" height="36" fill="#C2412D"/>'; });
    s += '<rect x="68" y="214" width="106" height="4" fill="#A3301E"/>';
    s += '<path d="M40 198Q62 204 70 188L162 188Q172 204 192 198L174 208H58Z" fill="#2C2A30" stroke="#D9B45A" stroke-width="1.6"/>';
    s += '<path d="M66 188Q92 184 100 170H132Q140 184 166 188Z" fill="#34323A" stroke="#D9B45A" stroke-width="1.6"/><path d="M116 170V154" stroke="#D9B45A" stroke-width="2"/><circle cx="116" cy="152" r="4" fill="#C2412D" stroke="#D9B45A"/>';
    s += '<circle cx="116" cy="212" r="22" fill="url(#glow)"/><ellipse cx="116" cy="212" rx="6" ry="8" fill="#E0553A" stroke="#D9B45A"/>';
    /* lantern rope */
    s += '<path d="M192 202Q262 226 332 200" fill="none" stroke="#D9B45A" stroke-width="1.6"/><path d="M332 200V276" stroke="#6A4224" stroke-width="5"/><circle cx="332" cy="198" r="4" fill="#D9B45A"/>';
    for (var l = 0; l < 7; l++) {
      var t = (l + 1) / 8, x = 192 + 140 * t, y = 202 + (1 - Math.pow(2 * t - 1, 2)) * 17 + (-2 * t);
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + (y + 11).toFixed(1) + '" r="15" fill="url(#glow)"/><path d="M' + x.toFixed(1) + ' ' + y.toFixed(1) + 'v3" stroke="#D9B45A"/><ellipse cx="' + x.toFixed(1) + '" cy="' + (y + 11).toFixed(1) + '" rx="5.5" ry="7.5" fill="#E0553A" stroke="#D9B45A" stroke-width="1.2"/>';
    }
    s += pine(668, 288, 1.3);
    /* hero */
    s += '<g transform="translate(446 316)"><ellipse cx="0" cy="2" rx="26" ry="6" fill="#000" opacity=".4"/>' +
      '<path d="M-12 -12V0H-3V-12ZM3 -12V0H12V-12Z" fill="#150E0C"/>' +
      '<path d="M-15 -66L15 -66L24 -8H-24Z" fill="#2F6F8F" stroke="#D9B45A" stroke-width="1"/>' +
      '<path d="M-15 -66L0 -48L15 -66L10 -68L0 -56L-10 -68Z" fill="#C2412D"/><rect x="-18" y="-38" width="36" height="6" fill="#D9B45A"/><path d="M0 -32V-14" stroke="#1F4A60" stroke-width="2"/>' +
      '<path d="M15 -62L28 -44L24 -40L12 -52Z" fill="#285F7B"/><circle cx="27" cy="-42" r="4" fill="#E2B58C"/>' +
      '<path d="M27 -96V6" stroke="#6A4224" stroke-width="3"/><ellipse cx="27" cy="-84" rx="7" ry="9" fill="#E0553A" stroke="#D9B45A" stroke-width="1.4"/><circle cx="27" cy="-84" r="18" fill="url(#glow)" opacity=".8"/>' +
      '<circle cx="0" cy="-77" r="12" fill="#E2B58C"/><path d="M-13 -78Q-13 -94 0 -94T13 -78Q10 -86 0 -86T-13 -78Z" fill="#150E0C"/><circle cx="0" cy="-98" r="5.5" fill="#150E0C"/><path d="M-8 -97H8" stroke="#D9B45A" stroke-width="2"/>' +
      '<circle cx="-4.5" cy="-76" r="1.4" fill="#150E0C"/><circle cx="4.5" cy="-76" r="1.4" fill="#150E0C"/><path d="M-3 -70Q0 -68 3 -70" stroke="#7A3A24" fill="none" stroke-width="1.2"/></g>';
    s += '<path d="M590 226V282" stroke="#6A4224" stroke-width="5"/>';
    $('#sceneSvg').innerHTML = s;
  }

  function gate(x, y, st) {
    var roof = st === 'cur' ? '#D9B45A' : st === 'past' ? '#C2412D' : '#241713';
    var pil = st === 'cur' ? '#C2412D' : st === 'past' ? '#A3301E' : '#241713';
    var ln = st === 'fut' ? '#8F8470' : '#F6E3A0';
    var d = st === 'fut' ? ' stroke-dasharray="3 2"' : '';
    return '<g transform="translate(' + x + ' ' + y + ')" stroke="' + ln + '" stroke-width="1.2"' + d + ' stroke-linejoin="round">' +
      '<rect x="-10" y="-8" width="3.5" height="12" fill="' + pil + '"/><rect x="6.5" y="-8" width="3.5" height="12" fill="' + pil + '"/><rect x="-11" y="-9" width="22" height="3.5" fill="' + pil + '"/>' +
      '<path d="M-17 -19Q-11 -14 -9 -15H9Q11 -14 17 -19L14 -10H-14Z" fill="' + roof + '"/></g>';
  }
  function route() {
    var N = 12, pts = [], i;
    for (i = 0; i < N; i++) pts.push([48 + i * 85.5, 70 - i * 3 + 6 * Math.sin(i * 1.3)]);
    var s = '<defs><linearGradient id="rf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2F6F8F"/><stop offset="1" stop-color="#1B3C4C"/></linearGradient>' +
      '<linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3E9C7A"/><stop offset="1" stop-color="#1D5240"/></linearGradient></defs>';
    s += '<path d="M0 78L70 34L130 64L210 16L290 66L380 28L470 68L560 18L650 64L750 12L850 62L940 8L1036 50V80Z" fill="url(#rf)" opacity=".85"/>';
    s += '<path d="M0 82L90 50L170 74L260 42L350 78L440 54L540 80L630 46L720 78L820 40L910 76L1036 34V84H0Z" fill="url(#rg)" opacity=".9"/>';
    s += '<path d="M0 82L90 50L170 74L260 42L350 78L440 54L540 80L630 46L720 78L820 40L910 76L1036 34" fill="none" stroke="#D9B45A" stroke-width="1.2" opacity=".6"/>';
    s += '<rect x="0" y="80" width="1036" height="40" fill="#1B120F"/>';
    var d = 'M' + pts[0][0] + ' ' + pts[0][1];
    for (i = 1; i < N; i++) { var mx = (pts[i - 1][0] + pts[i][0]) / 2; d += ' C' + mx + ' ' + pts[i - 1][1] + ' ' + mx + ' ' + pts[i][1] + ' ' + pts[i][0] + ' ' + pts[i][1]; }
    s += '<path d="' + d + '" fill="none" stroke="#150E0C" stroke-width="6" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#EAE2CF" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round" opacity=".9"/>';
    for (i = 0; i < N; i++) {
      var st = i < 4 ? 'past' : i === 4 ? 'cur' : 'fut', x = pts[i][0], y = pts[i][1];
      if (st === 'cur') s += '<circle cx="' + x + '" cy="' + (y - 8) + '" r="26" fill="#D9B45A" opacity=".18"/>';
      s += gate(x, y, st);
      var nm = RANKS[i][li()], fill = st === 'fut' ? '#B8AC94' : st === 'cur' ? '#D9B45A' : '#EAE2CF';
      if (st === 'cur') s += '<rect x="' + (x - 38) + '" y="82" width="76" height="16" rx="2" fill="#3A2A12" stroke="#D9B45A"/>';
      s += '<text x="' + x + '" y="95" text-anchor="middle" font-family="LXGW WenKai TC,Kaiti SC,STKaiti,serif" font-size="' + (lang === 'zh' ? 14 : 12.5) + '" font-weight="700" fill="' + fill + '">' + nm + '</text>';
      s += '<text x="' + x + '" y="110" text-anchor="middle" font-family="Noto Serif SC,Songti SC,serif" font-size="12.5" fill="' + (st === 'cur' ? '#EAE2CF' : '#B8AC94') + '">' + RANKS[i][2] + (lang === 'zh' ? ' 小时' : ' h') + '</text>';
      if (st === 'cur') s += '<path d="M' + x + ' ' + (y - 24) + 'l-5 -8h10z" fill="#D9B45A"/><text x="' + (x + 9) + '" y="' + (y - 28) + '" font-size="12.5" font-weight="700" fill="#D9B45A" font-family="LXGW WenKai TC,Kaiti SC,STKaiti,serif">' + tr('here') + '</text>';
    }
    $('#routeSvg').innerHTML = s;
  }

  /* ---------- content builders ---------- */
  function menu() {
    $('#menuList').innerHTML = MENU.map(function (m, i) { return '<li' + (i === 0 ? ' class="on" aria-current="page"' : '') + '>' + icon(m[2]) + '<span>' + m[li()] + '</span></li>'; }).join('');
  }
  function badges() {
    $('#badges').innerHTML = BADGES.map(function (b) {
      var have = b.n > 0, fin = have ? 'master' : 'dim', L = li();
      var cnt = have ? tr('times').replace('%n', b.n) : tr('never');
      var mat = have ? (L ? 'Master' : '大师') : '';
      var nxt = have ? tr('more').replace('%n', b.left).replace('%m', L ? 'Grand Master' : '宗师') : tr('up1');
      var p = have ? ({ 351: 70, 201: 40, 438: 88 })[b.n] : 0;
      return '<article class="bd win ' + (have ? 'have' : 'none') + '">' + matSvg(b.shape, fin, b.icon) + '<h3>' + (L ? b.e : b.z) + '</h3><div class="rule">' + (L ? b.re : b.rz) + '</div><div class="cnt">' + cnt + '</div>' +
        (have ? '<div class="mat">' + mat + '</div>' : '') + '<div class="nxt">' + nxt + '</div><div class="bar" style="--p:' + p + '"><i></i></div></article>';
    }).join('');
  }
  function ladder() {
    $('#ladder').innerHTML = MATS.map(function (m) {
      return '<div' + (m[2] === 'master' ? ' class="cur"' : '') + '>' + matSvg('bi', m[2], null) + '<span>' + m[li()] + '</span></div>';
    }).join('');
  }
  function items() {
    var L = li();
    $('#items').innerHTML = ITEMS.map(function (it) {
      var fin = it.have ? ['', 'bronze', 'silver', 'gold', 'redgold'][it.tier] : 'dim';
      return '<div class="it' + (it.sel ? ' sel' : '') + (it.have ? '' : ' lock') + '">' + matSvg('coin', fin, null).replace('class="art"', '') + '<span class="n">' + (L ? it.e : it.z) + '</span><span class="t">' + (it.have ? METAL[it.tier][L] : tr('locked')) + '</span></div>';
    }).join('');
    var d = ITEMS[3];
    $('#detail').innerHTML = '<div class="wt"><span>' + (L ? 'Item' : '物品') + '</span></div><div class="dbody">' + matSvg('coin', 'gold', null).replace('class="art"', '') +
      '<h3>' + (L ? d.e : d.z) + '</h3><div class="tl">' + tr('tier').replace('%t', 3).replace('%m', METAL[3][L]) + '</div><p>' + (L ? 'Practice 200 hours in total on one goal.' : '在同一个目标上累计练习 200 小时。') + '</p></div>';
  }

  /* ---------- i18n + toggles ---------- */
  function apply() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = lang === 'zh' ? '丹青 皮肤样稿 · 我要成为大师' : 'Danqing skin mockup · I Wanna Be A Master';
    $$('[data-i]').forEach(function (e) { e.innerHTML = tr(e.getAttribute('data-i')); });
    $$('[data-ia]').forEach(function (e) { e.setAttribute('aria-label', tr(e.getAttribute('data-ia'))); });
    $('#langV').textContent = lang === 'zh' ? '中' : 'EN';
    $('#langBtn').setAttribute('aria-pressed', lang === 'en');
    $('#flashV').textContent = tr(document.documentElement.classList.contains('flashy') ? 'on' : 'off');
    menu(); route(); badges(); ladder(); items(); decorate();
  }
  function decorate() {
    $$('.win').forEach(function (w) { if (!w.querySelector(':scope>.sh')) w.insertAdjacentHTML('beforeend', '<span class="gl" aria-hidden="true"><i></i></span><span class="sh" aria-hidden="true"><i></i></span>'); });
  }

  /* sweep: one window at a time, ~1.2 s every ~8 s, transform-only */
  var timer = null, idx = 0;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  function visibleWins() {
    return $$('.win').filter(function (w) {
      if (w.classList.contains('bd') || w.classList.contains('hud-cell') || w.classList.contains('hud-ctl') || w.classList.contains('hud-streak') || w.classList.contains('hud-rest')) return false;
      var r = w.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 150 && r.height > 60;
    });
  }
  function sweepOnce() {
    if (document.hidden || reduce.matches) return;
    var list = visibleWins(); if (!list.length) return;
    $$('.win.sweeping').forEach(function (w) { w.classList.remove('sweeping'); });
    var w = list[idx++ % list.length];
    void w.offsetWidth; w.classList.add('sweeping');
    var i = $('.sh i', w);
    if (i) i.addEventListener('animationend', function () { w.classList.remove('sweeping'); }, { once: true });
  }
  window.__wins = visibleWins;
  window.__sweep = function (n) { idx = n || 0; sweepOnce(); };
  function sync() {
    clearInterval(timer); timer = null;
    if (document.documentElement.classList.contains('flashy') && !document.hidden && !reduce.matches) {
      setTimeout(sweepOnce, 600); timer = setInterval(sweepOnce, 8000);
    }
  }
  function setFlash(on) {
    document.documentElement.classList.toggle('flashy', on);
    $('#flashBtn').setAttribute('aria-pressed', on);
    $('#flashV').textContent = tr(on ? 'on' : 'off');
    sync();
  }
  document.addEventListener('visibilitychange', sync);
  if (reduce.addEventListener) reduce.addEventListener('change', sync);

  defs(); portrait(); smallArt(); scene();
  $('#langBtn').addEventListener('click', function () { lang = lang === 'zh' ? 'en' : 'zh'; apply(); });
  $('#flashBtn').addEventListener('click', function () { setFlash(!document.documentElement.classList.contains('flashy')); });
  apply();
  var q = location.search; if (/lang=en/.test(q)) { lang = 'en'; apply(); } if (/flash=1/.test(q)) setFlash(true);
})();
