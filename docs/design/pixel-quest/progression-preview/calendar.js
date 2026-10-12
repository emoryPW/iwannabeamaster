/* Activity calendar specimen: sample data from model.js, DOM grid with roving focus, readout and table view. */
/* global window, document */
(function () {
  'use strict';
  var PQ = window.PQ = window.PQ || {}, M = PQ.model;
  var WEEKS = 52, TODAY = '2026-10-10';
  function pct(d) { return (d.heat * 100).toFixed(1); }
  function heatText(d) { return d.min > 0 ? '相对热度 ' + pct(d) + '%' + (d.clipped ? '，远超平常的一天，按满格显示；时长为精确值' : '') : '无记录'; }
  function cls(d) { return d.future ? 'fut' : d.min > 0 ? 'heat' + (d.clipped ? ' cap' : '') : 'zero'; }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  PQ.calendar = function (root) {
    var days = M.buildSample('2025-10-13', WEEKS, TODAY), sum = M.summarize(days), cells = [], cur = 0;
    var fig = root.querySelector('#cal-fig'), grid = el('div', 'cal-grid'), months = el('div', 'cal-months'), wd = el('div', 'cal-wd');
    var readout = root.querySelector('#cal-readout');

    grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', '示例活动日历，一列为一周，方向键移动');
    ['一', '', '三', '', '五', '', '日'].forEach(function (t) { wd.appendChild(el('span', '', t)); });
    wd.setAttribute('aria-hidden', 'true'); months.setAttribute('aria-hidden', 'true');
    var prev = -1;
    days.forEach(function (d) {
      if (d.dow === 0 && d.month !== prev) {
        var lab = el('span', '', d.month === 1 ? '26年1月' : d.month + '月');
        lab.style.gridColumn = (d.week + 1) + ' / span ' + Math.min(3, WEEKS - d.week);
        months.appendChild(lab);
        prev = d.month;
      }
      var b = el('button', 'cell ' + cls(d));
      if (d.min > 0 && !d.future) b.style.setProperty('--h', (d.heat * 100).toFixed(3));
      b.type = 'button'; b.tabIndex = -1; b.dataset.i = String(d.i);
      b.setAttribute('aria-label', d.future ? d.date + ' ' + d.wd + '，未来日期，占位，没有记录'
        : d.date + ' ' + d.wd + '，示例 ' + d.min + ' 分钟，' + heatText(d));
      grid.appendChild(b); cells.push(b);
    });

    function show(i, focus) {
      var d = days[i];
      cells[cur].tabIndex = -1; cells[cur].classList.remove('sel');
      cur = i; cells[i].tabIndex = 0; cells[i].classList.add('sel');
      if (focus) cells[i].focus({ preventScroll: false });
      readout.querySelector('b').textContent = d.date + ' ' + d.wd;
      readout.querySelector('.rmin').textContent = d.future ? '未来' : d.min + ' 分钟';
      readout.querySelector('.rlvl').textContent = d.future ? '占位，没有记录' : heatText(d) + (d.min >= 60 ? '，计入 60 分钟日' : '');
      var sw = readout.querySelector('i'); sw.className = 'sw ' + cls(d);
      if (d.min > 0 && !d.future) sw.style.setProperty('--h', (d.heat * 100).toFixed(3)); else sw.style.removeProperty('--h');
    }
    grid.addEventListener('mouseover', function (e) { var b = e.target.closest('.cell'); if (b) show(+b.dataset.i, false); });
    grid.addEventListener('focusin', function (e) { var b = e.target.closest('.cell'); if (b) show(+b.dataset.i, false); });
    grid.addEventListener('keydown', function (e) {
      var step = { ArrowLeft: -7, ArrowRight: 7, ArrowUp: -1, ArrowDown: 1, PageUp: -28, PageDown: 28, Home: -cur, End: days.length }[e.key];
      if (step === undefined) return;
      e.preventDefault();
      show(Math.max(0, Math.min(days.length - 1, cur + step)), true);
    });

    var wrap = el('div', 'cal');
    wrap.appendChild(months); wrap.appendChild(wd); wrap.appendChild(grid);
    fig.appendChild(wrap);
    var start = 0; days.forEach(function (d) { if (d.clipped) start = d.i; });
    cells[0].tabIndex = 0; cells[0].classList.add('sel'); show(start, false);

    var stats = root.querySelector('#cal-stats');
    [['有记录的天', sum.credited, '天'], ['60 分钟以上的天', sum.long60, '天'], ['最长连续', sum.bestStreak, '天'], ['合计', Math.round(sum.total / 60), '小时']]
      .forEach(function (s) {
        var li = el('li'); li.appendChild(el('span', 'dim small', s[0]));
        var v = el('b', 'num', String(s[1])); v.appendChild(el('small', '', ' ' + s[2])); li.appendChild(v); stats.appendChild(li);
      });
    var tb = root.querySelector('#cal-table tbody');
    M.monthRows(days).forEach(function (r) {
      var tr = el('tr');
      [r.key, r.credited, r.long60, r.total].forEach(function (v, i) { tr.appendChild(el(i ? 'td' : 'th', i ? 'num' : '', String(v))); });
      tb.appendChild(tr);
    });
    var dt = root.querySelector('#cal-days tbody');
    days.filter(function (d) { return !d.future && d.min > 0; }).reverse().forEach(function (d) {
      var tr = el('tr');
      [d.date + ' ' + d.wd, d.min, pct(d) + '%' + (d.clipped ? '，远超平常，按满格显示' : '')].forEach(function (v, i) { tr.appendChild(el(i ? 'td' : 'th', i ? 'num' : '', String(v))); });
      dt.appendChild(tr);
    });
    var lg = root.querySelector('#cal-legend');
    var li0 = el('li'); li0.appendChild(el('span', '', '热度低')); li0.appendChild(el('i', 'grad')); li0.appendChild(el('span', '', '热度高'));
    lg.appendChild(li0);
    lg.appendChild(el('li', '', '相对热度 0 到 100：以你最长的正常练习日为满格的对数刻度；远超平常的一天按满格加缺口显示，不会压暗别的天。'));
    var li1 = el('li'); li1.appendChild(el('i', 'sw zero')); li1.appendChild(el('span', '', '没有记录')); lg.appendChild(li1);
    var li2 = el('li'); li2.appendChild(el('i', 'sw heat cap')); li2.appendChild(el('span', '', '带深色缺口：远超平常的一天，按满格显示，时长仍是精确值')); lg.appendChild(li2);
    var li3 = el('li'); li3.appendChild(el('i', 'sw fut')); li3.appendChild(el('span', '', '未来日期（占位，没有记录）')); lg.appendChild(li3);
    return days;
  };
})();
