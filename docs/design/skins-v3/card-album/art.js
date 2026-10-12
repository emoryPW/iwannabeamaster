/* global document, window, setTimeout, setInterval, clearInterval, clearTimeout */
/* Card Album mockup: dictionary, generated rank cards, material ladder, flashy mode. */
(function () {
  'use strict';

  var D = {
    zh: {
      strip: '卡册 · 皮肤样稿 · 首页', flashy: '炫彩模式',
      m_ai: '人工智能', rank_cur: '登堂入室', m_xp: '17 / 33 小时，距 Lv 17 还差 16 小时',
      plv: '练习等级', h: '小时', min: '分钟',
      guitar: '吉他', r_xc: '小有所成', guitar_gap: '距登堂入室还差 43.3 小时',
      jp: '日语', r_cx: '初窥门径', archived: '已归档',
      days: '天', best: '最长：24 天', rest: '休息券',
      menu: '菜单', n_home: '首页', n_plan: '计划', n_goal: '目标', n_ach: '成就', n_stats: '统计', n_ms: '里程碑', n_log: '练习记录', n_set: '设置',
      camp: '营地', camp_sub: '连续练习第 7 天',
      sign: '下一段位：驾轻就熟<br>还差 227 小时',
      fire1: '营火：点燃了 7 根木柴，再点 17 根就追平最佳（24）', fire2: '今天已经算数，火焰亮着。',
      plan: '今日计划', addblock: '＋ 添加计划块', start: '开始', plan30: '计划 30 分钟',
      s_done: '已完成', s_doing: '进行中', s_todo: '已计划',
      path1: '人工智能 › 数学 › 数学: 基础 › 练习 4', path2: '人工智能 › 数学 › 数学: 复习 › 练习 3', path3: '人工智能 › 数学 › 数学: 复习 › 练习 3', path4: '人工智能 › 数学 › 数学: 复习 › 练习 3',
      p30: '30 分钟 / 30 分钟', p15: '15 分钟 / 30 分钟', p0: '0 分钟 / 30 分钟',
      today: '今天', goalmet: '今日目标达成。多练的都是额外收获。', extra: '额外 +15 分钟', blocks: '已完成 1 / 3 个计划块',
      route: '段位路线', route_sub: '你在：登堂入室。按最近 30 天的节奏，约 18 个月后到达驾轻就熟（约 2028 年 4 月 19 日）。',
      now: '当前', nextcard: '下一张',
      pg_lv: '等级 16 到 17', pg_lv_v: '17 / 33 小时，51.6 %',
      pg_rk: '段位：登堂入室到驾轻就熟', pg_rk_v: '23 / 250 小时，9.2 %',
      pg_ms: '大师', pg_ms_v: '273 / 10,000 小时，2.7 %',
      startpr: '开始练习', what: '你在练习什么？', used: '已用', fwd: '正向计时', pause: '暂停', stop: '停止',
      nx_lv: '下一等级', nx_rk: '下一段位', nx_ach: '下一件成就',
      pb: '练习徽章', pb_sub: '六枚徽章，拿得越多，材质越高。',
      b1: '练习日', b1r: '某一天累计练习至少 15 分钟。', b1m: '再 149 次升级为宗师',
      b2: '长练日', b2r: '某一天累计练习至少 1 小时。', b2m: '再 299 次升级为宗师',
      b3: '专注时段', b3r: '一次计时连续练满至少 25 分钟，暂停和恢复算同一次。', b3m: '再 62 次升级为宗师',
      b4: '守约日', b4r: '某个计划日里，按计划完成了练习。',
      b5: '突破', b5r: '超过了一个里程碑。',
      b6: '攻克', b6r: '完成了一个 10 小时以上的目标。',
      times: '次', not_yet: '尚未获得', silver1: '再 1 次升级为银', mat_master: '大师',
      ach: '成就', ach_sum: '已获得 34 / 111',
      t_h: '小时 5/12', t_f: '流水 6/12', t_fl: '火焰 12/65', t_d: '日常与特别 11/22',
      a1: '第一个小时', a2: '热身完毕', a3: '动真格了', a4: '百分之一', a5: '风雨无阻', a6: '三百壮士',
      a5r: '在同一个目标上累计练习 200 小时',
      gr_cu: '铜', gr_ag: '银', gr_au: '金', gr_di: '钻石', got: '已获得', notgot: '尚未获得',
      foot: '样稿：静态页面，数值与像素主皮肤一致。',
      ranks: ['初出茅庐', '初窥门径', '渐入佳境', '小有所成', '登堂入室', '驾轻就熟', '得心应手', '融会贯通', '炉火纯青', '登峰造极', '出神入化', '大师'],
      mats: ['银', '金', '钻石', '黑曜', '晶钻', '星耀', '大师', '宗师', '传奇', '神话', '永恒']
    },
    en: {
      strip: 'Card Album · skin mockup · Home', flashy: 'Flashy mode',
      m_ai: 'AI', rank_cur: 'Practitioner', m_xp: '17 / 33 h, 16 h to Lv 17',
      plv: 'Practice Lv', h: 'h', min: 'min',
      guitar: 'Guitar', r_xc: 'Some Success', guitar_gap: '43.3 h to Practitioner',
      jp: 'Japanese', r_cx: 'First Steps', archived: 'Archived',
      days: 'days', best: 'Best: 24 days', rest: 'Rest tokens',
      menu: 'Menu', n_home: 'Home', n_plan: 'Plan', n_goal: 'Goals', n_ach: 'Achievements', n_stats: 'Stats', n_ms: 'Milestones', n_log: 'Practice log', n_set: 'Settings',
      camp: 'Camp', camp_sub: 'Practice streak: day 7',
      sign: 'Next rank: At Ease<br>227 h to go',
      fire1: 'Campfire: 7 logs lit, 17 more to match your best (24)', fire2: 'Today counts. The fire is burning.',
      plan: "Today's plan", addblock: '+ Add block', start: 'Start', plan30: 'Planned 30 min',
      s_done: 'Done', s_doing: 'In progress', s_todo: 'Planned',
      path1: 'AI › Math › Math: Basics › Practice 4', path2: 'AI › Math › Math: Review › Practice 3', path3: 'AI › Math › Math: Review › Practice 3', path4: 'AI › Math › Math: Review › Practice 3',
      p30: '30 min / 30 min', p15: '15 min / 30 min', p0: '0 min / 30 min',
      today: 'Today', goalmet: "Today's goal met. Anything more is a bonus.", extra: 'Extra +15 min', blocks: '1 / 3 blocks done',
      route: 'Rank route', route_sub: 'You are at Practitioner. At your 30-day pace you reach At Ease in about 18 months (around 19 Apr 2028).',
      now: 'Now', nextcard: 'Next',
      pg_lv: 'Level 16 to 17', pg_lv_v: '17 / 33 h, 51.6 %',
      pg_rk: 'Rank: Practitioner to At Ease', pg_rk_v: '23 / 250 h, 9.2 %',
      pg_ms: 'Master', pg_ms_v: '273 / 10,000 h, 2.7 %',
      startpr: 'Start practice', what: 'What are you practising?', used: 'Elapsed', fwd: 'Count up', pause: 'Pause', stop: 'Stop',
      nx_lv: 'Next level', nx_rk: 'Next rank', nx_ach: 'Next achievement',
      pb: 'Practice badges', pb_sub: 'Six badges. The more you earn, the finer the material.',
      b1: 'Practice day', b1r: 'Practise at least 15 minutes in one day.', b1m: '149 more for Grand Master',
      b2: 'Long day', b2r: 'Practise at least 1 hour in one day.', b2m: '299 more for Grand Master',
      b3: 'Focus session', b3r: 'One timer run of 25 minutes or more. Pause and resume count as one.', b3m: '62 more for Grand Master',
      b4: 'Promise kept', b4r: 'Practise as planned on a planned day.',
      b5: 'Breakthrough', b5r: 'Pass a milestone.',
      b6: 'Conquest', b6r: 'Finish a goal of 10 hours or more.',
      times: 'times', not_yet: 'Not earned yet', silver1: '1 more for Silver', mat_master: 'Master',
      ach: 'Achievements', ach_sum: 'Earned 34 / 111',
      t_h: 'Hours 5/12', t_f: 'Flow 6/12', t_fl: 'Flame 12/65', t_d: 'Daily and special 11/22',
      a1: 'First hour', a2: 'Warmed up', a3: 'Getting serious', a4: 'One percent', a5: 'Come rain or shine', a6: 'The three hundred',
      a5r: 'Practise 200 hours on one goal',
      gr_cu: 'Copper', gr_ag: 'Silver', gr_au: 'Gold', gr_di: 'Diamond', got: 'Earned', notgot: 'Not earned yet',
      foot: 'Mockup: static page, numbers match the pixel skin.',
      ranks: ['Newcomer', 'First Steps', 'Finding Pace', 'Some Success', 'Practitioner', 'At Ease', 'In Command', 'Synthesis', 'Refined', 'Pinnacle', 'Transcendent', 'Master'],
      mats: ['Silver', 'Gold', 'Diamond', 'Obsidian', 'Crystal', 'Starlight', 'Master', 'Grand Master', 'Legend', 'Myth', 'Eternal']
    }
  };

  var HOURS = ['0', '10', '50', '100', '250', '500', '1,000', '2,500', '5,000', '7,500', '9,000', '10,000'];
  var GLYPH = ['tent', 'sign', 'paw', 'anvil', 'hero', 'sun', 'boat', 'tree', 'castle', 'gem', 'star', 'crown'];
  var CANDY = ['coral', 'lemon', 'mint', 'lav', 'orange'];
  var MATS = ['silver', 'gold', 'diamond', 'obsidian', 'crystal', 'starlight', 'master', 'grandmaster', 'legend', 'myth', 'eternal'];

  var lang = 'zh';

  // ---- generated: rank cards -------------------------------------------
  var ranksEl = document.getElementById('ranks');
  var cur = 4;
  HOURS.forEach(function (h, i) {
    var st = i < cur ? 'past' : i === cur ? 'cur' : i === cur + 1 ? 'next' : 'lock';
    var c = CANDY[i % 5];
    var el = document.createElement('div');
    el.className = 'rk ' + st;
    el.innerHTML =
      '<span class="rk-win bg-' + c + '"><svg viewBox="0 0 40 40" aria-hidden="true"><use href="#g-' + GLYPH[i] + '"/></svg>' +
      (st === 'lock' ? '<span class="rk-lock"><svg viewBox="0 0 40 40" aria-hidden="true"><use href="#g-lock"/></svg></span>' : '') + '</span>' +
      '<span class="rk-name" data-rank="' + i + '"></span>' +
      '<span class="rk-h"><b class="num">' + h + '</b> h</span>' +
      (st === 'cur' ? '<span class="rk-tag cur" data-i18n="now"></span>' : '') +
      (st === 'next' ? '<span class="rk-tag nxt" data-i18n="nextcard"></span>' : '');
    ranksEl.appendChild(el);
  });

  // ---- generated: material ladder --------------------------------------
  var ladder = document.getElementById('ladder');
  MATS.forEach(function (m, i) {
    var el = document.createElement('div');
    el.className = 'mat' + (m === 'master' ? ' here' : '');
    el.innerHTML = '<span class="mat-sw m-' + m + '"></span><span class="mat-n" data-mat="' + i + '"></span>';
    ladder.appendChild(el);
  });

  // ---- i18n -------------------------------------------------------------
  function apply() {
    var d = D[lang];
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = lang === 'zh' ? '卡册 · 皮肤样稿' : 'Card Album · skin mockup';
    document.querySelectorAll('[data-i18n]').forEach(function (n) {
      var v = d[n.getAttribute('data-i18n')];
      if (v != null) n.innerHTML = v;
    });
    document.querySelectorAll('[data-rank]').forEach(function (n) { n.textContent = d.ranks[+n.getAttribute('data-rank')]; });
    document.querySelectorAll('[data-mat]').forEach(function (n) { n.textContent = d.mats[+n.getAttribute('data-mat')]; });
    document.getElementById('lang').textContent = lang === 'zh' ? 'EN' : '中';
    document.body.classList.toggle('en', lang === 'en');
  }
  document.getElementById('lang').addEventListener('click', function () { lang = lang === 'zh' ? 'en' : 'zh'; apply(); });

  // ---- flashy mode ------------------------------------------------------
  var flashy = document.getElementById('flashy');
  var wins = Array.prototype.slice.call(document.querySelectorAll('[data-sweep]'));
  var idx = 0, timer = null, first = null;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  function sweepOne() {
    wins.forEach(function (w) { w.classList.remove('sweeping'); });
    var w = wins[idx % wins.length];
    idx++;
    void w.offsetWidth;
    w.classList.add('sweeping');
    setTimeout(function () { w.classList.remove('sweeping'); }, 1300);
  }
  function stop() { clearInterval(timer); clearTimeout(first); timer = first = null; wins.forEach(function (w) { w.classList.remove('sweeping'); }); }
  function run() {
    stop();
    if (!flashy.checked || reduce.matches || document.hidden) return;
    first = setTimeout(sweepOne, 900);
    timer = setInterval(sweepOne, 8000);
  }
  flashy.addEventListener('change', function () { document.body.classList.toggle('flashy', flashy.checked); run(); });
  document.addEventListener('visibilitychange', run);
  if (reduce.addEventListener) reduce.addEventListener('change', run);

  // test hook for the screenshot tool
  window.__sweepNow = function (i) { idx = i || 0; sweepOne(); };

  apply();
  run();
})();
