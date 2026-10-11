/* Pure demo model: ranks, material ladder, sample calendar. No DOM, no clock, no randomness beyond a seeded hash. */
/* global module, window */
(function (g) {
  'use strict';
  var RANKS = [
    { n: 9, name: '登峰造极', hours: 7500, tone: 'sky', line: '攀到别人看不见的高度。' },
    { n: 10, name: '出神入化', hours: 9000, tone: 'violet', line: '技艺已经融进日常。' },
    { n: 11, name: '大师', hours: 10000, tone: 'gold', line: '一万小时，最高段位。' }
  ];
  var MATERIALS = [
    { id: 'silver', name: '银', en: 'Silver', at: 1, look: '雕纹金属圆章，只有克制的一道反光。' },
    { id: 'gold', name: '金', en: 'Gold', at: 5, look: '王冠剪影，暖色扫光加宝石闪点。' },
    { id: 'diamond', name: '钻石', en: 'Diamond', at: 10, look: '切面晶体，打光射线与切面闪烁。' },
    { id: 'obsidian', name: '黑曜', en: 'Obsidian', at: 20, look: '碎裂黑色印记，裂纹流光与升腾火星。' },
    { id: 'crystal', name: '晶钻', en: 'Crystal', at: 50, look: '紫色晶簇，轨道符文与光环。' },
    { id: 'starlight', name: '星耀', en: 'Starlight', at: 100, look: '夜空圆盘上的四角星，星座连线与流星。' },
    { id: 'master', name: '大师', en: 'Master', at: 200, look: '赤金盾徽，金星与桂叶，深红光焰。' },
    { id: 'grandmaster', name: '宗师', en: 'Grand Master', at: 500, look: '盾徽展开象牙白羽翼，金色光环与十二道光芒。' },
    { id: 'legend', name: '传奇', en: 'Legend', at: 1000, look: '浴火凤凰自火焰中升起，双翼燃起，火星炸开后上升。' },
    { id: 'myth', name: '神话', en: 'Myth', at: 5000, look: '青玉龙环抱宝珠，祥云与青玉涟漪。' },
    { id: 'eternal', name: '永恒', en: 'Eternal', at: 10000, look: '交错星仪环绕白金光核，四色光环与十六道光芒，全页最强。' }
  ];
  var MAX_COUNT = 99999;

  function clampCount(v) {
    var n = Math.floor(Number(v));
    if (!isFinite(n) || n < 0) return 0;
    return n > MAX_COUNT ? MAX_COUNT : n;
  }

  // index -1 means nothing earned yet (zero is allowed and stays unearned).
  function tierOf(count) {
    var c = clampCount(count), idx = -1, i;
    for (i = 0; i < MATERIALS.length; i++) if (c >= MATERIALS[i].at) idx = i;
    var next = idx + 1 < MATERIALS.length ? MATERIALS[idx + 1] : null;
    var from = idx >= 0 ? MATERIALS[idx].at : 0;
    var progress = next ? (c - from) / (next.at - from) : 1;
    return {
      count: c, index: idx, material: idx >= 0 ? MATERIALS[idx] : null, next: next,
      remaining: next ? next.at - c : 0, progress: progress,
      over: c > MATERIALS[MATERIALS.length - 1].at ? c - MATERIALS[MATERIALS.length - 1].at : 0
    };
  }

  function mulberry32(a) {
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Continuous relative heat (same rule as the app's heatScale.ts), seconds in, 0..1 out.
  // R = max(1800, largest practiced day <= F), F = q3 * max(2, (q3 / q1) ^ 1.5) with q1/q3 = x[floor(.25/.75 (n-1))];
  // h = ln(1 + 6 sec / R) / ln(7), clipped = sec > R (only true outliers).
  function heatReference(secs) {
    var x = secs.filter(function (v) { return isFinite(v) && v > 0; }).sort(function (a, b) { return a - b; }), n = x.length, i, top = 0;
    if (!n) return 1800;
    var q1 = x[Math.floor(0.25 * (n - 1))], q3 = x[Math.floor(0.75 * (n - 1))];
    var fence = q3 * Math.max(2, Math.pow(q3 / q1, 1.5));
    for (i = 0; i < n; i++) if (x[i] <= fence) top = x[i];
    return Math.max(1800, top);
  }
  function heatOf(sec, ref) {
    if (!(isFinite(sec) && sec > 0)) return { h: 0, clipped: false };
    return { h: Math.max(0, Math.min(1, Math.log(1 + 6 * sec / ref) / Math.log(7))), clipped: sec > ref };
  }
  // Legacy tier, kept only for old callers; the visible calendar no longer uses it.
  function levelOf(min) { return min <= 0 ? 0 : min < 30 ? 1 : min < 60 ? 2 : min < 120 ? 3 : 4; }

  var WEEKDAYS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  function iso(t) {
    var d = new Date(t);
    return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
  }

  // Sample year: 52 Monday-first weeks from a fixed start. Entirely invented minutes.
  // todayIso marks later days as future placeholders: no minutes, no heat. Minutes become seconds (sec) for the heat scale.
  function buildSample(startIso, weeks, todayIso) {
    var p = startIso.split('-'), t0 = Date.UTC(+p[0], +p[1] - 1, +p[2]), days = [], w, d;
    for (w = 0; w < weeks; w++) {
      var rw = mulberry32(9100 + w * 31)();
      var rest = w % 11 === 7, sprint = rw > 0.82;
      for (d = 0; d < 7; d++) {
        var i = w * 7 + d, r = mulberry32(4000 + i * 17), skip = r(), amt = r();
        var pSkip = rest ? 0.8 : (d >= 5 ? 0.42 : 0.16), min = 0, dateIso = iso(t0 + i * 86400000);
        var future = !!todayIso && dateIso > todayIso;
        if (!future && skip >= pSkip) {
          var base = sprint ? 130 : (d >= 5 ? 55 : 75);
          min = Math.max(5, Math.round(base * (0.35 + 1.5 * amt) / 5) * 5);
        }
        var dt = t0 + i * 86400000;
        days.push({ i: i, week: w, dow: d, date: iso(dt), month: new Date(dt).getUTCMonth() + 1, mday: new Date(dt).getUTCDate(),
          wd: WEEKDAYS[d], min: min, sec: min * 60, future: future, level: future ? -1 : levelOf(min) });
      }
    }
    var ref = heatReference(days.filter(function (x) { return !x.future; }).map(function (x) { return x.sec; }));
    days.forEach(function (x) { var r = heatOf(x.sec, ref); x.heat = r.h; x.clipped = r.clipped; x.refSec = ref; });
    return days;
  }

  function summarize(days) {
    var credited = 0, long60 = 0, total = 0, run = 0, best = 0;
    days.forEach(function (x) {
      total += x.min;
      if (x.min > 0) { credited++; run++; if (run > best) best = run; } else run = 0;
      if (x.min >= 60) long60++;
    });
    return { credited: credited, long60: long60, total: total, bestStreak: best };
  }
  function monthRows(days) {
    var rows = [], cur = null;
    days.forEach(function (x) {
      var key = x.date.slice(0, 7);
      if (!cur || cur.key !== key) { cur = { key: key, credited: 0, long60: 0, total: 0 }; rows.push(cur); }
      if (x.min > 0) cur.credited++;
      if (x.min >= 60) cur.long60++;
      cur.total += x.min;
    });
    return rows;
  }

  var api = { RANKS: RANKS, MATERIALS: MATERIALS, clampCount: clampCount, tierOf: tierOf, levelOf: levelOf, heatReference: heatReference, heatOf: heatOf,
    buildSample: buildSample, summarize: summarize, monthRows: monthRows };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  g.PQ = g.PQ || {};
  g.PQ.model = api;
})(typeof window !== 'undefined' ? window : globalThis);
