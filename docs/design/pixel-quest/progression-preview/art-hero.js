/* High-rank ceremony specimen: backdrop, geometric halo strip, sparkle strip, burst. The hero itself is the real sprite drawn by char-ui.js. Illustrative only. */
/* global window */
(function () {
  'use strict';
  var PQ = window.PQ = window.PQ || {}, pix = PQ.pix, T = pix.T, W = 120, CX = 60, CY = 58;
  var art = PQ.art = PQ.art || { mat: {} };

  // Per-rank costume and halo recipe. Values are token names, read through T().
  var STYLE = [
    { glow: '--k-cyan', dim: '--k-navy', rings: [46], rays: 0, orbit: 0, peak: 1, spark: '--k-cyan' },
    { glow: '--m-am-5', dim: '--m-am-2', rings: [48, 38], rays: 0, orbit: 4, peak: 0, spark: '--m-am-5' },
    { glow: '--k-gold', dim: '--k-gold-d', rings: [50, 40, 30], rays: 16, orbit: 0, peak: 0, spark: '--k-gold' }
  ];

  function backdrop(st) {
    var c = pix.canvas(W, W), x = c.getContext('2d'), s = 7, i;
    for (i = 0; i < 46; i++) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      pix.P(x, s % W, (s >> 8) % 96, i % 5 === 0 ? T('--k-steel') : T('--k-star'));
    }
    if (st.peak) {
      pix.poly(x, [[0, 104], [22, 70], [34, 84], [52, 52], [70, 80], [84, 66], [120, 104]], T('--k-navy'));
      pix.poly(x, [[52, 52], [44, 64], [52, 60], [58, 66], [62, 62]], T('--k-white'));
    }
    pix.octRing(x, CX, 108, 38, 8, function (px, py, dx, dy) {
      if (dy <= -4 || dy >= 5) return null;
      return (px + py) % 2 === 0 ? T('--k-steel-d') : T('--k-navy');
    });
    pix.octRing(x, CX, 106, 30, 3, function (px, py, dx, dy) { return dy > -3 && dy < 3 ? T('--k-steel') : null; });
    return c;
  }

  function halo(st) {
    var n = 8;
    function pt(th, r) { var cx = Math.cos(th), sy = Math.sin(th), nn = pix.octN(cx, sy); return [CX + cx * r / nn, CY + sy * r / nn]; }
    return { n: n, canvas: pix.strip(n, W, W, function (c, f) {
      var k, i, t;
      if (st.rays) for (k = 0; k < st.rays; k++) {
        var a = k * 2 * Math.PI / st.rays, m = (k + f) % 4, len = m === 0 ? 58 : m === 2 ? 48 : 42;
        for (t = 34; t <= len; t++) {
          var rx = Math.round(CX + Math.cos(a) * t), ry = Math.round(CY + Math.sin(a) * t);
          if (rx < 0 || ry < 0 || rx >= W - 1 || ry >= W) continue;
          pix.P(c, rx, ry, m === 0 ? T('--k-gold') : T('--k-gold-d'));
          if (m === 0 && t < len - 6) pix.P(c, rx + 1, ry, T('--m-au-4'));
        }
      }
      st.rings.forEach(function (r, ri) {
        var dir = ri % 2 ? -1 : 1;
        pix.octRing(c, CX, CY, r, 2, function (x, y, dx, dy) {
          var seg = Math.floor((Math.atan2(dy, dx) + Math.PI) / (2 * Math.PI) * 32) % 32;
          return (((seg + dir * f) % 4) + 4) % 4 < 2 ? T(st.glow) : T(st.dim);
        });
      });
      for (i = 0; i < st.orbit; i++) {
        var p = pt(i * Math.PI / 2 + f * (Math.PI / 2) / n, 55);
        pix.P(c, p[0] - 2, p[1] - 2, T(st.glow), 4, 4); pix.P(c, p[0] - 1, p[1] - 1, T('--k-white'), 2, 2);
      }
    }) };
  }

  function spark(st, rank) {
    var n = 8, ss = [0, 1, 2, 3, 2, 1, 0, 0], spots = [[24, 30, 0], [96, 36, 2], [30, 78, 4], [92, 82, 6], [60, 14, 3], [14, 56, 5]];
    if (rank === 0) spots = spots.slice(0, 4);
    return { n: n, canvas: pix.strip(n, W, W, function (c, f) {
      spots.forEach(function (s) { pix.star(c, s[0], s[1], ss[(f + s[2]) % 8] + (rank === 2 ? 1 : 0), T(st.spark), T('--k-white')); });
    }) };
  }

  var cache = {};
  art.hero = function (rank) {
    if (cache[rank]) return cache[rank];
    var st = STYLE[rank];
    return (cache[rank] = { bg: backdrop(st), halo: halo(st), spark: spark(st, rank), burst: pix.burst(W, T('--k-white'), T(st.glow)) });
  };
})();
