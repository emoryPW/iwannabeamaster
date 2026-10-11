/* Wiring: rank selector, material comparator, counter controls and the motion switch. All state is in memory and resets on reload. */
/* global window, document */
(function () {
  'use strict';
  var PQ = window.PQ, M = PQ.model, pix = PQ.pix, root = document.documentElement;
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  // ---- motion switch -------------------------------------------------------
  var pause = $('pause'), note = $('motion-note'), mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  function syncMotion() {
    if (mq.matches) {
      pause.disabled = true; pause.setAttribute('aria-pressed', 'true'); pause.textContent = '动画已静止';
      note.textContent = '系统设置要求减少动态效果，页面只显示静止画面。';
    } else {
      pause.disabled = false;
      var off = root.dataset.anim === 'paused';
      pause.setAttribute('aria-pressed', String(off)); pause.textContent = off ? '继续动画' : '暂停动画';
      note.textContent = off ? '动画已暂停，画面停在当前一帧。' : '动画为分步像素帧，窗口隐藏时自动暂停。';
    }
  }
  pause.addEventListener('click', function () {
    if (root.dataset.anim === 'paused') delete root.dataset.anim; else root.dataset.anim = 'paused';
    syncMotion();
  });
  if (mq.addEventListener) mq.addEventListener('change', syncMotion);
  syncMotion();
  function syncHidden() { if (document.hidden) root.dataset.hidden = ''; else delete root.dataset.hidden; }
  document.addEventListener('visibilitychange', syncHidden);
  syncHidden();

  // ---- rank ceremony -------------------------------------------------------
  var stack = $('hero-stack'), seg = $('rank-seg'), heroBurst = null, rankIdx = 2;
  function hoursText(r) { return r.hours + '小时'; }
  function mountRank(i, play) {
    var a = PQ.art.hero(i), r = M.RANKS[i];
    stack.textContent = '';
    stack.appendChild(a.bg);
    stack.appendChild(pix.layer('fx', a.halo.canvas, a.halo.n, '1.2s'));
    stack.appendChild(PQ.charUI.hero(r.n));
    stack.appendChild(pix.layer('fx', a.spark.canvas, a.spark.n, '1.2s'));
    heroBurst = pix.layer('fx burst', a.burst.canvas, a.burst.n, '0.9s');
    stack.appendChild(heroBurst);
    stack.setAttribute('aria-label', '段位 ' + r.name + '（' + hoursText(r) + '）的英雄示意图，含披风、冠饰与几何光环，脸型、发型和肤色可在下方选择');
    $('rank-n').textContent = String(r.n); $('rank-name').textContent = r.name;
    $('rank-hours').textContent = r.hours.toLocaleString('en-US') + ' 小时'; $('rank-line').textContent = r.line;
    Array.prototype.forEach.call(seg.children, function (b, k) { b.setAttribute('aria-pressed', String(k === i)); });
    rankIdx = i;
    if (play) pix.restart(heroBurst);
  }
  M.RANKS.forEach(function (r, i) {
    var b = el('button', 'btn seg'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.appendChild(el('span', 'num', hoursText(r))); b.appendChild(el('span', '', r.name));
    b.setAttribute('aria-label', r.name + '，' + hoursText(r));
    b.dataset.rankIndex = String(r.n);
    b.addEventListener('click', function () { mountRank(i, true); });
    seg.appendChild(b);
  });
  $('rank-replay').addEventListener('click', function () { pix.restart(heroBurst); });
  mountRank(rankIdx, false);

  // ---- material comparator -------------------------------------------------
  var grid = $('mat-grid'), cards = [], count = 20, lastIdx = -2;
  var rail = $('mat-rail'), railItems = [];
  M.MATERIALS.forEach(function (m) {
    var a = PQ.art.mat[m.id](), li = el('li', 'card'), st = el('div', 'stack');
    st.style.setProperty('--cells', '64'); st.setAttribute('role', 'img'); st.setAttribute('aria-label', m.name + '材质示意：' + m.look);
    st.appendChild(a.base);
    st.appendChild(pix.layer('fx', a.fx, a.n, a.dur));
    var b = pix.layer('fx burst', a.promotion.strip, a.promotion.n, a.promotion.dur);
    st.appendChild(b);
    li.appendChild(st);
    var name = el('h3'); name.appendChild(document.createTextNode(m.name + ' ')); name.appendChild(el('small', 'dim', m.en));
    var th = el('p', 'small'); th.appendChild(el('span', 'num', '达成 ' + m.at + ' 次')); th.appendChild(el('span', 'tag demo', '设计稿'));
    var chip = el('p', 'chip');
    li.appendChild(name); li.appendChild(el('p', 'small dim', m.look)); li.appendChild(th); li.appendChild(chip);
    grid.appendChild(li); cards.push({ li: li, chip: chip, burst: b });

    // rail item: fresh canvas copied from the base, 1 CSS px per art px
    var rc = pix.canvas(64, 64), ri = el('li'), rb = el('button'), nm = el('b', '', m.name);
    rc.getContext('2d').drawImage(a.base, 0, 0);
    rb.type = 'button'; rb.setAttribute('aria-label', m.name + '，' + m.at + ' 次，设为该次数');
    rb.appendChild(rc); rb.appendChild(nm); rb.appendChild(el('span', 'num', m.at + ' 次'));
    rb.addEventListener('click', function () { setCount(m.at, true); });
    ri.appendChild(rb); rail.appendChild(ri); railItems.push(ri);
  });

  function render(burstOn) {
    var t = M.tierOf(count);
    $('cnt').textContent = String(t.count); $('cnt-in').value = String(t.count);
    cards.forEach(function (c, i) {
      var s = i < t.index ? 'earned' : i === t.index ? 'cur' : 'locked';
      c.li.dataset.state = s;
      railItems[i].dataset.state = s;
      if (s === 'cur') railItems[i].setAttribute('aria-current', 'step'); else railItems[i].removeAttribute('aria-current');
      c.chip.textContent = s === 'cur' ? '当前材质' : s === 'earned' ? '已达成' : '未达成';
    });
    // keep the current grade centred in the rail (horizontal only, the page does not move)
    var cur = railItems[t.index];
    if (cur) rail.scrollLeft += cur.getBoundingClientRect().left - rail.getBoundingClientRect().left - (rail.clientWidth - cur.offsetWidth) / 2;
    var msg;
    if (t.index < 0) msg = '当前还没有达成任何材质，但下面十一档效果仍可预览。再达成 ' + t.remaining + ' 次获得银（至少 1 次）。';
    else if (t.next) msg = '当前材质是' + t.material.name + '。下一档' + t.next.name + '要达成 ' + t.next.at + ' 次，还差 ' + t.remaining + ' 次。';
    else msg = '已是最高档' + t.material.name + (t.over ? '，超出最高档 ' + t.over + ' 次，计数继续累加。' : '，刚好达到门槛。');
    $('cnt-status').textContent = msg;
    $('meter-fill').style.width = Math.round(t.progress * 100) + '%';
    $('btn-promote').disabled = !t.next;
    if (burstOn && t.index > lastIdx && t.index >= 0) pix.restart(cards[t.index].burst);
    lastIdx = t.index;
  }
  function setCount(v, burstOn) { count = M.clampCount(v); render(burstOn); }
  $('btn-add').addEventListener('click', function () { setCount(count + 1, true); });
  $('btn-promote').addEventListener('click', function () { var t = M.tierOf(count); if (t.next) setCount(t.next.at, true); });
  $('btn-zero').addEventListener('click', function () { setCount(0, false); });
  $('btn-over').addEventListener('click', function () { setCount(12345, true); });
  $('cnt-in').addEventListener('change', function (e) { setCount(e.target.value, true); });
  $('show-all').addEventListener('change', function (e) { grid.classList.toggle('mute', !e.target.checked); rail.classList.toggle('mute', !e.target.checked); });
  lastIdx = M.tierOf(count).index;
  render(false);

  PQ.calendar(document.getElementById('cal'));
})();
