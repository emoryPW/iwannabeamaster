/* Material specimens, part 1: silver medallion, gold crown, diamond gem. Each build() returns {base, fx, n, dur}. */
/* global window */
(function () {
  'use strict';
  var PQ = window.PQ = window.PQ || {}, pix = PQ.pix, T = pix.T, S = 64;
  var art = PQ.art = PQ.art || { mat: {} };

  function silver() {
    var base = pix.canvas(S, S), ctx = base.getContext('2d'), cx = 32, cy = 33, R = 21;
    pix.disc(ctx, cx, cy, R, function (x, y) {
      var d = Math.sqrt(x * x + y * y), s = x + y, g = d >= 12 && d <= 13.3;
      if (d > R - 2.2) return s < 0 ? T('--m-ag-3') : T('--m-ag-1');
      if (d > R - 4) return s < 0 ? T('--m-ag-1') : T('--m-ag-3');
      if (g) return T('--m-ag-1');
      if (d > 13.3 && d <= 14.5 && s > 0) return T('--m-ag-4');
      return s < -10 ? T('--m-ag-3') : s > 12 ? T('--m-ag-1') : T('--m-ag-2');
    });
    var star = [[0, -10], [2.5, -2.5], [10, 0], [2.5, 2.5], [0, 10], [-2.5, 2.5], [-10, 0], [-2.5, -2.5]];
    function at(dx, dy) { return star.map(function (p) { return [cx + p[0] + dx, cy + p[1] + dy]; }); }
    pix.poly(ctx, at(1, 1), T('--m-ag-4'));
    pix.poly(ctx, at(0, 0), T('--m-ag-1'));
    pix.disc(ctx, cx, cy, 2, T('--m-ag-3'));
    var k;
    for (k = 0; k < 8; k++) {
      var a = k * Math.PI / 4 + Math.PI / 8, rx = cx + Math.cos(a) * 17.5, ry = cy + Math.sin(a) * 17.5;
      pix.P(ctx, rx - 1, ry - 1, T('--m-ag-1'), 2, 2); pix.P(ctx, rx - 1, ry - 1, T('--m-ag-4'));
    }
    pix.outline(base, T('--k-ink'));
    var n = 16, fx = pix.strip(n, S, S, function (c, f) {
      if (f < 3 || f > 9) return;
      var pos = 38 + (f - 3) * 9;
      pix.disc(c, cx, cy, R - 1, function (x, y) {
        var dd = Math.abs((cx + x) + (cy + y) - pos);
        return dd <= 1 ? T('--m-ag-4') : dd === 2 ? T('--m-ag-3') : null;
      });
    });
    function promotion() {
      var N = 12, rnd = pix.rng(11), chips = [], k;
      for (k = 0; k < 6; k++) chips.push([cx + (rnd() - 0.5) * 20, cy + (rnd() - 0.5) * 20, (rnd() - 0.5) * 2.4, -1.2 - rnd() * 1.4, k % 2]);
      return { strip: pix.promo(N, S, function (c, f, t) {
        // engraved arcs draw in around the rim, then a diagonal sheen crosses the coin
        var seg, a0;
        for (seg = 0; seg < 4; seg++) {
          if (t < seg * 0.12) continue;
          for (a0 = 0; a0 < 0.9; a0 += 0.05) pix.P(c, cx + Math.cos(seg * Math.PI / 2 + 0.3 + a0) * (R + 3), cy + Math.sin(seg * Math.PI / 2 + 0.3 + a0) * (R + 3), a0 < 0.15 || a0 > 0.75 ? T('--m-ag-3') : T('--m-ag-2'));
        }
        var pos = 20 + t * 56;
        pix.disc(c, cx, cy, R, function (x, y) {
          var dd = Math.abs((cx + x) + (cy + y) - pos);
          return dd <= 1 ? T('--m-ag-4') : dd <= 3 ? T('--m-ag-3') : null;
        });
        if (t > 0.35) chips.forEach(function (p) {
          var u = (t - 0.35) * 8;
          pix.P(c, p[0] + p[2] * u * 3, p[1] + p[3] * u * 3 + u * u * 1.6, p[4] ? T('--m-ag-4') : T('--m-ag-3'), 2, 1);
        });
      }), n: N, dur: '0.9s' };
    }
    return { base: base, fx: fx, n: n, dur: '3.2s', promotion: promotion() };
  }

  function gold() {
    var base = pix.canvas(S, S), ctx = base.getContext('2d');
    var sil = [[10, 22], [21, 34], [32, 12], [43, 34], [54, 22], [53, 46], [11, 46]];
    pix.poly(ctx, sil, function (x, y) {
      if (y >= 44) return T('--m-au-1');
      if (y === 38) return T('--m-au-4');
      if (y >= 39) return x % 12 < 2 ? T('--m-au-4') : y > 42 ? T('--m-au-2') : T('--m-au-3');
      return ((x - 10) % 22) < 11 ? T('--m-au-3') : T('--m-au-2');
    });
    [[10, 20], [32, 10], [54, 20]].forEach(function (p) {
      pix.disc(ctx, p[0], p[1], 2, T('--m-au-3')); pix.P(ctx, p[0] - 1, p[1] - 1, T('--m-au-4'));
    });
    [[20, '--k-red'], [32, '--k-cyan'], [44, '--k-red']].forEach(function (g) {
      pix.P(ctx, g[0] - 3, 39, T('--m-au-1'), 6, 6);
      pix.P(ctx, g[0] - 2, 40, T(g[1]), 4, 4); pix.P(ctx, g[0] - 2, 40, T('--k-white'), 1, 1);
    });
    pix.outline(base, T('--k-ink'));
    var has = pix.alpha(base), tips = [[10, 20, 0], [32, 10, 3], [54, 20, 6]], sz = [0, 0, 1, 2, 1, 0, 0, 0], n = 16;
    var fx = pix.strip(n, S, S, function (c, f) {
      var x, y;
      if (f >= 2 && f <= 9) {
        var pos = 28 + (f - 2) * 10;
        for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
          var dd = Math.abs(x + y - pos);
          if (has(x, y) && dd <= 2) pix.P(c, x, y, dd === 0 ? T('--k-white') : dd === 1 ? T('--m-au-4') : T('--m-au-3'));
        }
      }
      tips.forEach(function (t) { pix.star(c, t[0], t[1], sz[(f + t[2]) % 8], T('--m-au-4'), T('--k-white')); });
    });
    function promotion() {
      var N = 14, tipsA = [[10, 20, -2.3], [32, 10, -1.57], [54, 20, -0.84]];
      return { strip: pix.promo(N, S, function (c, f, t) {
        // amber rays fan out of the three crown tips
        tipsA.forEach(function (p) {
          var g = Math.min(1, t * 1.6), k;
          for (k = -1; k <= 1; k++) pix.ray(c, p[0], p[1], p[2] + k * 0.42, 4, 4 + g * (k === 0 ? 17 : 11), k === 0 ? T('--m-au-4') : T('--m-au-3'));
          pix.P(c, p[0] - 1, p[1] - 1, T('--k-white'), 2, 2);
        });
        // laurel branches climb both sides of the crown
        var side, j;
        for (side = -1; side <= 1; side += 2) for (j = 0; j < 9; j++) {
          if (j / 9 > t * 1.5) continue;
          var a = Math.PI / 2 + side * (0.35 + j * 0.2), lx = 32 + Math.cos(a) * 27, ly = 36 + Math.sin(a) * 23;
          pix.P(c, lx, ly, T('--m-au-2')); pix.P(c, lx + side * 2, ly - 2, T('--m-au-3'), 2, 1); pix.P(c, lx - side, ly + 1, T('--m-au-1'));
        }
        // two short spirals of sparks
        var sp, q;
        for (sp = 0; sp < 2; sp++) for (q = 0; q < 6; q++) {
          if (t < 0.25) break;
          var ang = sp * Math.PI + (t * 3 + q * 0.5), rr = 6 + q * 3 * Math.min(1, (t - 0.25) * 2);
          pix.P(c, 32 + Math.cos(ang) * rr, 30 + Math.sin(ang) * rr * 0.8, q > 3 ? T('--m-au-4') : T('--m-au-3'));
        }
      }), n: N, dur: '1.1s' };
    }
    return { base: base, fx: fx, n: n, dur: '2.4s', promotion: promotion() };
  }

  function diamond() {
    var base = pix.canvas(S, S), ctx = base.getContext('2d');
    var F = [
      [[[20, 12], [28, 12], [20, 26], [8, 26]], '--m-di-2'], [[[28, 12], [32, 26], [20, 26]], '--m-di-3'],
      [[[28, 12], [36, 12], [44, 26], [32, 26]], '--m-di-4'], [[[36, 12], [44, 12], [44, 26]], '--m-di-3'],
      [[[44, 12], [56, 26], [44, 26]], '--m-di-1'], [[[8, 26], [20, 26], [32, 56]], '--m-di-1'],
      [[[20, 26], [32, 26], [32, 56]], '--m-di-3'], [[[32, 26], [44, 26], [32, 56]], '--m-di-4'],
      [[[44, 26], [56, 26], [32, 56]], '--m-di-2']
    ];
    F.forEach(function (f) { pix.poly(ctx, f[0], T(f[1])); });
    pix.line(ctx, 8, 26, 56, 26, T('--m-di-5')); pix.line(ctx, 20, 12, 44, 12, T('--m-di-5'));
    pix.line(ctx, 28, 12, 32, 26, T('--m-di-5')); pix.line(ctx, 32, 26, 32, 56, T('--m-di-4'));
    pix.outline(base, T('--k-ink'));
    var has = pix.alpha(base), n = 8, order = [1, 2, 6, 7, 3, 8, 0, 5], ss = [0, 1, 2, 3, 2, 1, 0, 0];
    var fx = pix.strip(n, S, S, function (c, f) {
      var k, t, rot = (2 * Math.PI / 5) * f / n;
      for (k = 0; k < 10; k++) {
        var a = k * Math.PI / 5 + rot, len = k % 2 === 0 ? 32 : 22;
        for (t = 9; t <= len; t++) {
          var x = Math.round(32 + Math.cos(a) * t), y = Math.round(30 + Math.sin(a) * t);
          if (x < 0 || y < 0 || x >= S || y >= S || has(x, y)) continue;
          if (t > 18 && (x + y) % 2) continue;
          pix.P(c, x, y, t > 24 ? T('--m-di-3') : T('--m-di-4'));
        }
      }
      var fc = F[order[f]];
      pix.poly(c, fc[0], T('--m-di-5'), function (x, y) { return (x + y + f) % 3 !== 0; });
      pix.star(c, 24, 17, ss[f], T('--m-di-4'), T('--k-white'));
    });
    function promotion() {
      var N = 16, seq = [0, 1, 2, 3, 4, 5, 6, 7, 8], tipsD = [[8, 26], [20, 12], [44, 12], [56, 26], [32, 56]];
      return { strip: pix.promo(N, S, function (c, f) {
        // facets flash one after another in blue then white
        seq.forEach(function (fi, i) {
          var d = f - i;
          if (d < 0 || d > 2) return;
          pix.poly(c, F[fi][0], d === 0 ? T('--m-di-5') : d === 1 ? T('--m-di-4') : T('--m-di-3'), function (x, y) { return d === 0 || (x + y) % 2 === 0; });
        });
        // prism rays leave late, longer rays carry the pale tint
        if (f >= 7) {
          var k, g = Math.min(1, (f - 7) / 6);
          for (k = 0; k < 8; k++) {
            var a = -Math.PI / 2 + (k - 3.5) * 0.4, r1 = 14 + g * (k % 2 ? 14 : 20);
            pix.ray(c, 32, 30, a, 15, r1, k % 2 ? T('--m-di-3') : T('--m-di-4'));
          }
        }
        // refraction sparks at the corners
        tipsD.forEach(function (p, i) { var s = (f + i * 3) % 8; if (f >= 4 && s < 4) pix.star(c, p[0], p[1], s < 3 ? s : 1, T('--m-di-4'), T('--k-white')); });
      }), n: N, dur: '1.2s' };
    }
    return { base: base, fx: fx, n: n, dur: '1.2s', promotion: promotion() };
  }

  art.mat.silver = silver; art.mat.gold = gold; art.mat.diamond = diamond;
})();
