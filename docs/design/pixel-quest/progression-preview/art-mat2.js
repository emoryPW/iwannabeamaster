/* Material specimens, part 2: obsidian sigil shard and crystal (晶钻) cluster with orbital runes. */
/* global window */
(function () {
  'use strict';
  var PQ = window.PQ = window.PQ || {}, pix = PQ.pix, T = pix.T, S = 64;
  var art = PQ.art = PQ.art || { mat: {} };

  function pts(poly) {
    var out = [], rec = { fillStyle: '', fillRect: function (x, y) { out.push([x, y]); } }, i;
    for (i = 0; i + 1 < poly.length; i++) pix.line(rec, poly[i][0], poly[i][1], poly[i + 1][0], poly[i + 1][1], '#000');
    return out;
  }

  function obsidian() {
    var base = pix.canvas(S, S), ctx = base.getContext('2d');
    var sh = [[30, 4], [44, 10], [49, 16], [58, 28], [52, 40], [48, 53], [33, 60], [24, 55], [12, 50], [6, 33], [11, 20], [18, 11]];
    var i;
    for (i = 0; i < sh.length; i++) {
      var a = sh[i], b = sh[(i + 1) % sh.length], m = (a[0] + b[0] + a[1] + b[1]) / 2;
      pix.poly(ctx, [[32, 32], a, b], m < 60 ? T('--m-ob-3') : m > 96 ? T('--m-ob-1') : T('--m-ob-2'));
      if (m < 60) pix.line(ctx, a[0], a[1], b[0], b[1], T('--m-ob-4'));
    }
    var cracks = [
      [[32, 32], [27, 26], [29, 19], [24, 13], [20, 9]], [[32, 32], [39, 28], [38, 21], [45, 15], [47, 11]],
      [[32, 32], [40, 38], [46, 36], [51, 42], [52, 47]], [[32, 32], [25, 39], [27, 46], [21, 50], [18, 53]],
      [[38, 21], [44, 22], [49, 20]]
    ];
    var cp = cracks.map(pts);
    cp.forEach(function (list) { list.forEach(function (p) { pix.P(ctx, p[0], p[1], T('--m-ob-c1')); }); });
    function sigil(c, col) {
      var x, y;
      for (y = -8; y <= 8; y++) for (x = -8; x <= 8; x++) if (Math.abs(x) + Math.abs(y) === 8) pix.P(c, 32 + x, 32 + y, col);
      pix.P(c, 31, 31, col, 2, 2);
      pix.P(c, 32, 21, col, 1, 3); pix.P(c, 32, 40, col, 1, 3); pix.P(c, 21, 32, col, 3, 1); pix.P(c, 40, 32, col, 3, 1);
    }
    sigil(ctx, T('--m-ob-c1'));
    pix.outline(base, T('--k-ink'));
    var n = 12, fx = pix.strip(n, S, S, function (c, f) {
      var head = f / (n - 1) * 1.4;
      cp.forEach(function (list, li) {
        list.forEach(function (p, k) {
          var t = k / list.length + (li === 4 ? 0.4 : 0), d = head - t;
          if (d >= 0 && d < 0.4) pix.P(c, p[0], p[1], d < 0.07 ? T('--m-ob-c4') : d < 0.2 ? T('--m-ob-c3') : T('--m-ob-c2'));
        });
      });
      sigil(c, f < 4 ? T('--m-ob-c3') : f < 8 ? T('--m-ob-c2') : T('--m-ob-c1'));
      var e;
      for (e = 0; e < 4; e++) {
        var age = (f + e * 3) % 12, ex = [19, 29, 40, 46][e], ey = 54 - age * 4;
        if (pix.inPoly(sh, ex, ey)) pix.P(c, ex, ey, age < 4 ? T('--m-ob-c4') : age < 8 ? T('--m-ob-c3') : T('--m-ob-c2'), age < 6 ? 2 : 1, age < 6 ? 2 : 1);
      }
    });
    function promotion() {
      var N = 14, rnd = pix.rng(31), walks = [], e;
      cp.forEach(function (list) { walks.push(list); });
      // extra jagged cracks walk outward from the core, fixed at build time
      var a;
      for (a = 0; a < 6; a++) {
        var x = 32, y = 32, ang = a * 1.05 + 0.3, list = [];
        while (list.length < 30) { ang += (rnd() - 0.5) * 0.9; x += Math.cos(ang); y += Math.sin(ang); list.push([Math.round(x), Math.round(y)]); }
        walks.push(list);
      }
      var embers = [];
      for (e = 0; e < 9; e++) embers.push([14 + rnd() * 36, 50 + rnd() * 8, 0.6 + rnd() * 0.8, rnd() * 6.28]);
      return { strip: pix.promo(N, S, function (c, f, t) {
        walks.forEach(function (list) {
          var upto = Math.floor(list.length * Math.min(1, t * 1.5));
          list.forEach(function (p, k) { if (k <= upto) pix.P(c, p[0], p[1], k > upto - 3 ? T('--m-ob-c3') : k > upto - 7 ? T('--m-ob-c2') : T('--m-ob-c1')); });
        });
        // angular sigil: nested diamond and a triangle that burn violet, then to ember
        var s2 = Math.floor(5 + t * 9), y2;
        for (y2 = -s2; y2 <= s2; y2++) { var xx = s2 - Math.abs(y2); pix.P(c, 32 + xx, 32 + y2, T('--m-ob-c4')); pix.P(c, 32 - xx, 32 + y2, T('--m-ob-c4')); }
        if (t > 0.3) { pix.line(c, 32, 14, 20, 40, T('--m-ob-4')); pix.line(c, 32, 14, 44, 40, T('--m-ob-4')); pix.line(c, 20, 40, 44, 40, T('--m-ob-4')); }
        // embers rise from the lower shard
        embers.forEach(function (m) {
          if (t < 0.4) return;
          var u = (t - 0.4) * 1.7;
          pix.P(c, m[0] + Math.sin(m[3] + u * 5) * 3, m[1] - u * 34 * m[2], u < 0.4 ? T('--m-ob-c4') : u < 0.7 ? T('--m-ob-c3') : T('--m-ob-c2'));
        });
      }), n: N, dur: '1.5s' };
    }
    return { base: base, fx: fx, n: n, dur: '1.8s', promotion: promotion() };
  }

  var RUNES = [
    ['..#..', '#.#.#', '.###.', '..#..', '..#..'], ['#.#.#', '.###.', '..#..', '.###.', '#.#.#'],
    ['#####', '#...#', '..#..', '#...#', '#####'], ['..#..', '.#.#.', '#...#', '.#.#.', '..#..'],
    ['#.#..', '#.##.', '#..#.', '#.##.', '#.#..'], ['.###.', '#...#', '#.#.#', '#...#', '.###.']
  ];

  function crystal() {
    var base = pix.canvas(S, S), ctx = base.getContext('2d');
    // bx, base y, width, shoulder y, tip y, tip x
    [[12, 54, 9, 40, 32, 10], [52, 54, 9, 38, 29, 54], [21, 55, 11, 34, 22, 19], [43, 55, 11, 32, 19, 45], [32, 56, 14, 24, 7, 32]]
      .forEach(function (q) {
        var bx = q[0], w = q[2], l = bx - w / 2, r = bx + w / 2, sy = q[3], ty = q[4], tx = q[5];
        function col(x, y) {
          var u = (x - l) / w;
          if (y < sy) return x < tx ? T('--m-am-5') : T('--m-am-3');
          return u < 0.18 ? T('--m-am-5') : u < 0.5 ? T('--m-am-4') : u < 0.85 ? T('--m-am-3') : T('--m-am-2');
        }
        pix.poly(ctx, [[l, q[1]], [l, sy], [tx, ty], [r, sy], [r, q[1]]], col);
        pix.line(ctx, tx, ty + 1, tx, sy, T('--m-am-6'));
      });
    pix.poly(ctx, [[3, 52], [14, 48], [26, 52], [38, 50], [50, 52], [61, 49], [59, 58], [5, 58]], function (x, y) {
      return (x * 7 + y * 3) % 11 < 2 ? T('--m-am-2') : T('--m-am-1');
    });
    pix.outline(base, T('--k-ink'));
    var has = pix.alpha(base), near = [], x, y, dx, dy;
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
      var best = 9;
      if (!has(x, y)) for (dy = -3; dy <= 3; dy++) for (dx = -3; dx <= 3; dx++) if (has(x + dx, y + dy)) best = Math.min(best, Math.max(Math.abs(dx), Math.abs(dy)));
      near.push(best);
    }
    var n = 12, lvl = [0, 1, 2, 2, 1, 0, 0, 1, 2, 2, 1, 0], sz = [0, 1, 2, 3, 2, 1, 0, 0, 0, 0, 0, 0];
    var fx = pix.strip(n, S, S, function (c, f) {
      var k;
      for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
        var d = near[y * S + x];
        if (d === 1 && (x + y + f) % 2 === 0) pix.P(c, x, y, T('--m-am-5'));
        else if (d === 2 && lvl[f] >= 1 && (x + y) % 2 === 0) pix.P(c, x, y, T('--m-am-4'));
        else if (d === 3 && lvl[f] >= 2 && (x % 2 === 0 && y % 2 === 0)) pix.P(c, x, y, T('--m-am-3'));
      }
      if (f < 9) {
        var pos = 34 + f * 9;
        for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
          var dd = Math.abs(x + y * 0.6 - pos * 0.8);
          if (has(x, y) && dd < 2) pix.P(c, x, y, dd < 1 ? T('--m-am-6') : T('--m-am-5'));
        }
      }
      for (k = 0; k < 6; k++) {
        var th = k * Math.PI / 3 + f * (Math.PI / 3) / n, rx = Math.round(32 + 29 * Math.cos(th)), ry = Math.round(34 + 10 * Math.sin(th));
        var front = Math.sin(th) > 0;
        RUNES[k].forEach(function (row, yy) { row.split('').forEach(function (ch, xx) {
          var px = rx - 2 + xx, py = ry - 2 + yy;
          if (ch === '#' && (front || !has(px, py))) pix.P(c, px, py, front ? T('--m-am-6') : T('--m-am-4'));
        }); });
      }
      [[32, 5, 0], [19, 20, 4], [45, 17, 8]].forEach(function (t) { pix.star(c, t[0], t[1], sz[(f + t[2]) % 12], T('--m-am-5'), T('--k-white')); });
    });
    function promotion() {
      var N = 18, rnd = pix.rng(57), spikes = [], k;
      for (k = 0; k < 11; k++) spikes.push([-Math.PI / 2 + (k - 5) * 0.5 + (rnd() - 0.5) * 0.15, 12 + rnd() * 16, k % 3]);
      return { strip: pix.promo(N, S, function (c, f, t) {
        // crystals grow outward from the core in three tints
        var g = Math.min(1, t * 1.7);
        spikes.forEach(function (sp) {
          var r = 6 + sp[1] * g, cols = [T('--m-am-3'), T('--m-am-4'), T('--m-am-5')], ax = Math.cos(sp[0]), ay = Math.sin(sp[0]);
          pix.poly(c, [[32 - ay * 2.5, 36 + ax * 2.5], [32 + ax * r, 36 + ay * r], [32 + ay * 2.5, 36 - ax * 2.5]], cols[sp[2]]);
          pix.P(c, 32 + ax * r, 36 + ay * r, T('--m-am-6'));
        });
        // two orbits of runes turning opposite ways
        var layer, i, R = [17, 27];
        for (layer = 0; layer < 2; layer++) for (i = 0; i < (layer ? 7 : 5); i++) {
          var dir = layer ? -1 : 1, th = i * 6.2832 / (layer ? 7 : 5) + dir * t * 2.4 * (1 + layer * 0.3);
          var conv = t > 0.72 ? (t - 0.72) / 0.28 : 0, rr = R[layer] * (1 - conv * 0.9);
          var rx = Math.round(32 + Math.cos(th) * rr), ry = Math.round(33 + Math.sin(th) * rr * 0.8);
          RUNES[(i + layer * 2) % 6].forEach(function (row, yy) { row.split('').forEach(function (ch, xx) {
            if (ch === '#') pix.P(c, rx - 2 + xx, ry - 2 + yy, layer ? T('--m-am-4') : T('--m-am-6'));
          }); });
        }
        // everything converges into a flash
        if (t > 0.8) pix.star(c, 32, 34, Math.floor((t - 0.8) * 55), T('--m-am-5'), T('--k-white'));
      }), n: N, dur: '1.8s' };
    }
    return { base: base, fx: fx, n: n, dur: '1.8s', promotion: promotion() };
  }
  art.mat.obsidian = obsidian; art.mat.crystal = crystal;
})();
