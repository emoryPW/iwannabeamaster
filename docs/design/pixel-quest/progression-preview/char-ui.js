/* Character chooser, stage hero and accessory demo. All state lives in memory; the DEMO credit number is not connected to any save. */
/* global window, document */
(function () {
  'use strict';
  var PQ = window.PQ, C = PQ.char, D = PQ.faceData;
  var BASE = '2026-10-10';
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

  // headwear starts as 'none' so the complete head shows at once; the rank crown is a toggle to compare
  var st = { face: 'soft', hair: 'side', skin: 'warm', headwear: 'none', rank: 11, credits: 7, equipped: 'sky-tassel', preview: 'amethyst-orbit', simDays: 0 };
  // BOX and THUMB are the complete head: crown and halo area, hair beside the skull, chin and neck (art px, shown at x3)
  var BOX = { x: 11, y: 0, w: 27, h: 28 }, THUMB = BOX, CARD = { x: 8, y: 14, w: 32, h: 28 };
  var hero = null, closeup = null, figNow = null, figPrev = null, thumbs = [], cards = {};

  // ---- drawing -------------------------------------------------------------
  function lookOf(over) { return { face: over && over.face || st.face, hair: over && over.hair || st.hair, skin: over && over.skin || st.skin, headwear: C.headwearOf(over && over.headwear || st.headwear) }; }
  function withAcc(rows, id) {
    var gl = D.glyphs[id];
    if (!gl) return rows;
    var out = rows.slice();
    gl.rows.forEach(function (gr, j) {
      var r = out[gl.y + j].split('');
      for (var i = 0; i < gr.length; i++) if (gr[i] !== '.') r[gl.x + i] = gr[i];
      out[gl.y + j] = r.join('');
    });
    return out;
  }
  // Paint the crop of `rows` into a canvas at offset (ox, oy); `only` limits painting to those row indices.
  function paint(c, rows, pal, crop, ox, oy, only) {
    var x = c.getContext('2d'), y, i, ch, run;
    x.clearRect(0, 0, c.width, c.height);
    for (y = crop.y; y < crop.y + crop.h && y < rows.length; y++) {
      if (only && only.indexOf(y) < 0) continue;
      for (i = crop.x; i < crop.x + crop.w; i++) {
        ch = rows[y][i];
        if (ch === '.' || !pal[ch]) continue;
        run = i;
        while (i + 1 < crop.x + crop.w && rows[y][i + 1] === ch) i++;
        x.fillStyle = pal[ch];
        x.fillRect(run - crop.x + ox, y - crop.y + oy, i - run + 1, 1);
      }
    }
  }
  function canvas(w, h, cls) { var c = document.createElement('canvas'); c.width = w; c.height = h; if (cls) c.className = cls; c.setAttribute('aria-hidden', 'true'); return c; }
  // A figure holds the open-eyes canvas and a closed-eyes canvas that CSS shows for a short moment.
  function figure(w, h, cls) {
    var f = el('div', 'lookfig ' + (cls || ''));
    f.style.setProperty('--w', String(w)); f.style.setProperty('--h', String(h));
    f.appendChild(canvas(w, h, 'eo')); f.appendChild(canvas(w, h, 'ec'));
    return f;
  }
  function paintFigure(f, crop, ox, oy, rank, look, acc) {
    var pal = C.paletteOf(D, look), open = C.rowsOf(D, rank, look.face, look.hair, 'open', look.headwear), shut = C.rowsOf(D, rank, look.face, look.hair, 'closed', look.headwear), diff = [], y;
    for (y = 0; y < D.split; y++) if (open[y] !== shut[y]) diff.push(y);
    paint(f.firstChild, withAcc(open, acc || 'none'), pal, crop, ox, oy);
    paint(f.lastChild, shut, pal, crop, ox, oy, diff);
  }
  var FULL = { x: 0, y: 0, w: D.w, h: D.h };

  // ---- stage hero (part of the rank section) ---------------------------------
  function buildHero(rank) {
    st.rank = rank;
    hero = figure(120, 120, 'hero');
    renderLook();
    return hero;
  }
  function drawHero() { if (hero) paintFigure(hero, FULL, 36, 30, st.rank, lookOf(), 'none'); }

  // ---- chooser -----------------------------------------------------------------
  var GROUPS = [
    { key: 'face', ids: D.faces, names: C.FACE_NAMES, box: 'faces' },
    { key: 'hair', ids: D.hairs, names: C.HAIR_NAMES, box: 'hairs' },
    { key: 'skin', ids: D.skinIds, names: C.SKIN_NAMES, box: 'skins' }
  ];
  function buildChooser() {
    GROUPS.forEach(function (g) {
      var host = $(g.box);
      g.ids.forEach(function (id) {
        var b = el('button', 'opt'); b.type = 'button'; b.id = 'opt-' + g.key + '-' + id;
        b.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-label', g.names[id]);
        var c = canvas(THUMB.w, THUMB.h, 'th'); b.appendChild(c); b.appendChild(el('span', '', g.names[id]));
        b.style.setProperty('--w', String(THUMB.w)); b.style.setProperty('--h', String(THUMB.h));
        b.addEventListener('click', function () { st[g.key] = id; renderLook(); });
        host.appendChild(b); thumbs.push({ g: g, id: id, b: b, c: c });
      });
    });
    closeup = figure(BOX.w, BOX.h, 'closeup');
    $('closeup').appendChild(closeup);
  }
  function renderLook() {
    var look = lookOf();
    thumbs.forEach(function (t) {
      var l = lookOf(); l[t.g.key] = t.id;
      paint(t.c, C.rowsOf(D, st.rank, l.face, l.hair, 'open', l.headwear), C.paletteOf(D, l), THUMB, 0, 0);
      t.b.setAttribute('aria-pressed', String(st[t.g.key] === t.id));
    });
    paintFigure(closeup, BOX, 0, 0, st.rank, look, 'none');
    $('look-summary').textContent = '当前：脸型 ' + C.FACE_NAMES[look.face] + '，发型 ' + C.HAIR_NAMES[look.hair] + '，肤色 ' + C.SKIN_NAMES[look.skin] + '，头饰 ' + C.HEADWEAR_NAMES[look.headwear] + '。';
    $('closeup').setAttribute('aria-label', '头部特写：' + C.FACE_NAMES[look.face] + '脸，' + C.HAIR_NAMES[look.hair] + '，' + C.SKIN_NAMES[look.skin] + '，' + C.HEADWEAR_NAMES[look.headwear]);
    drawHero();
    paintCards();
    renderAcc();
  }

  // ---- accessory demo ------------------------------------------------------------
  function buildCards() {
    var grid = $('acc-grid');
    D.accessories.forEach(function (id) {
      var A = C.ACC[id], li = el('li', 'card acc'), media = el('div', 'acc-media'), worn = figure(CARD.w, CARD.h, 'worn');
      var gl = D.glyphs[id], icon = figure(gl ? gl.rows[0].length : 7, gl ? gl.rows.length : 8, 'gicon');
      li.dataset.acc = id;
      worn.lastChild.hidden = true;
      media.appendChild(worn); media.appendChild(icon); li.appendChild(media);
      var h = el('h3', '', A.name); li.appendChild(h);
      li.appendChild(el('p', 'small dim', (A.side ? A.side + '，' : '') + A.look));
      var need = el('p', 'small'); need.appendChild(el('span', 'num', D.cost[id] === 0 ? '免费' : D.cost[id] + ' 点')); li.appendChild(need);
      var chip = el('p', 'chip'); li.appendChild(chip);
      var row = el('div', 'row');
      var pv = el('button', 'btn', '预览'); pv.type = 'button'; pv.id = 'acc-pv-' + id; pv.setAttribute('aria-pressed', 'false');
      var eq = el('button', 'btn go', '装备'); eq.type = 'button'; eq.id = 'acc-eq-' + id;
      pv.addEventListener('click', function () { st.preview = id; renderAcc(); });
      eq.addEventListener('click', function () { if (C.isUnlocked(D.cost, id, st.credits)) { st.equipped = id; st.preview = id; renderAcc(); } });
      row.appendChild(pv); row.appendChild(eq); li.appendChild(row);
      grid.appendChild(li);
      cards[id] = { li: li, worn: worn, icon: icon, chip: chip, pv: pv, eq: eq };
    });
    figNow = figure(D.w, D.h, 'big'); figPrev = figure(D.w, D.h, 'big');
    $('fig-now').appendChild(figNow); $('fig-prev').appendChild(figPrev);
  }
  function paintCards() {
    var look = lookOf(), pal = C.paletteOf(D, look), rows = C.rowsOf(D, st.rank, look.face, look.hair, 'open', look.headwear);
    D.accessories.forEach(function (id) {
      var c = cards[id], gl = D.glyphs[id];
      paint(c.worn.firstChild, withAcc(rows, id), pal, CARD, 0, 0);
      if (gl) paint(c.icon.firstChild, gl.rows, pal, { x: 0, y: 0, w: gl.rows[0].length, h: gl.rows.length }, 0, 0);
      else c.icon.hidden = true;
      c.icon.lastChild.hidden = true;
    });
  }
  function renderAcc() {
    var cr = C.clampCredits(st.credits), eff = C.effective(D.cost, st.equipped, cr), look = lookOf(), A = C.ACC;
    st.credits = cr;
    $('credit-n').textContent = String(cr); $('credit-in').value = String(cr); $('credit-range').value = String(Math.min(cr, +$('credit-range').max));
    $('sim-date').textContent = C.simDate(BASE, st.simDays) + (st.simDays ? '（模拟）' : '（演示日）');
    $('sim-count').textContent = String(st.simDays);
    var nx = C.nextLocked(D.accessories, D.cost, cr);
    $('credit-status').textContent = nx
      ? '下一件是' + A[nx.id].name + '，还差 ' + nx.remaining + ' 点。点数只累积，不会被花掉。'
      : '目录里的挂件已全部解锁。点数仍会累积，没有别的用途。';
    paintFigure(figNow, FULL, 0, 0, st.rank, look, eff);
    paintFigure(figPrev, FULL, 0, 0, st.rank, look, st.preview);
    $('now-name').textContent = A[eff].name;
    var locked = C.effective(D.cost, st.equipped, cr) !== st.equipped;
    $('now-note').textContent = locked
      ? '已选择' + A[st.equipped].name + '，但还差 ' + (D.cost[st.equipped] - cr) + ' 点，当前不显示，选择会保留。'
      : st.equipped === 'none' ? '当前没有佩戴挂件。' : '已装备并显示。';
    $('prev-name').textContent = A[st.preview].name;
    $('prev-note').textContent = C.isUnlocked(D.cost, st.preview, cr) ? '已解锁，可以装备。' : '仅预览：需要 ' + D.cost[st.preview] + ' 点，现在还不能装备。';
    D.accessories.forEach(function (id) {
      var c = cards[id], open = C.isUnlocked(D.cost, id, cr), isEq = st.equipped === id;
      c.li.dataset.state = isEq && open ? 'cur' : open ? 'earned' : 'locked';
      c.chip.textContent = isEq ? (open ? '已装备' : '已选择，未解锁') : open ? '已解锁' : '未解锁，差 ' + (D.cost[id] - cr) + ' 点';
      c.pv.setAttribute('aria-pressed', String(st.preview === id));
      c.eq.disabled = !open || isEq;
      c.eq.textContent = isEq ? '已选择' : open ? '装备' : '未解锁';
    });
  }
  // Headwear control: the page owner adds <select id="preview-headwear"> (values rank, none) and optionally
  // <button id="preview-removeAll">. Both are looked up by id and skipped while the HTML does not have them.
  function bindHeadwear() {
    var sel = $('preview-headwear'), all = $('preview-removeAll');
    if (sel) {
      sel.value = st.headwear;
      sel.addEventListener('change', function (e) { st.headwear = C.headwearOf(e.target.value); renderLook(); });
    }
    if (all) all.addEventListener('click', function () {
      st.headwear = 'none'; st.equipped = 'none'; st.preview = 'none';
      if (sel) sel.value = 'none';
      renderLook();
    });
  }
  function bindControls() {
    bindHeadwear();
    $('credit-in').addEventListener('change', function (e) { st.credits = C.clampCredits(e.target.value); renderAcc(); });
    $('credit-range').addEventListener('input', function (e) { st.credits = C.clampCredits(e.target.value); renderAcc(); });
    $('btn-day').addEventListener('click', function () { st.simDays += 1; st.credits = C.clampCredits(st.credits + 1); renderAcc(); });
    $('btn-credit-reset').addEventListener('click', function () { st.credits = 0; st.simDays = 0; renderAcc(); });
  }

  buildChooser(); buildCards(); bindControls();
  renderLook();
  PQ.charUI = { hero: buildHero, render: renderLook, state: st };
})();
