/* Pixel helpers: token colors, primitives, sprite strips. Everything is drawn once at load; animation is CSS only. */
/* global window, document, getComputedStyle */
(function () {
  'use strict';
  var PQ = window.PQ = window.PQ || {}, cache = {};
  var pr = PQ.pix = {};

  pr.T = function (name) {
    if (!cache[name]) cache[name] = getComputedStyle(document.documentElement).getPropertyValue(name).trim() || '#ff00ff';
    return cache[name];
  };
  pr.canvas = function (w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').imageSmoothingEnabled = false;
    return c;
  };
  pr.P = function (ctx, x, y, c, w, h) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w || 1, h || 1); };
  pr.line = function (ctx, x0, y0, x1, y1, c) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = dx + dy, e2;
    for (;;) {
      pr.P(ctx, x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      e2 = 2 * e;
      if (e2 >= dy) { e += dy; x0 += sx; }
      if (e2 <= dx) { e += dx; y0 += sy; }
    }
  };
  pr.inPoly = function (pts, x, y) {
    var inside = false, i, j = pts.length - 1;
    for (i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
      j = i;
    }
    return inside;
  };
  pr.poly = function (ctx, pts, c, test) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, x, y;
    pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    for (y = Math.floor(y0); y <= y1; y++) for (x = Math.floor(x0); x <= x1; x++) {
      if (pr.inPoly(pts, x + 0.5, y + 0.5) && (!test || test(x, y))) {
        var col = typeof c === 'function' ? c(x, y) : c;
        if (col) pr.P(ctx, x, y, col);
      }
    }
  };
  pr.disc = function (ctx, cx, cy, r, c) {
    var x, y;
    for (y = -r; y <= r; y++) for (x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) {
      var col = typeof c === 'function' ? c(x, y) : c;
      if (col) pr.P(ctx, cx + x, cy + y, col);
    }
  };
  // Octagon norm: gives a stepped, geometric ring.
  pr.octN = function (dx, dy) { return Math.max(Math.abs(dx), Math.abs(dy), (Math.abs(dx) + Math.abs(dy)) * 0.7071); };
  pr.octRing = function (ctx, cx, cy, r, th, fn) {
    var x, y, n, col;
    for (y = -r; y <= r; y++) for (x = -r; x <= r; x++) {
      n = pr.octN(x, y);
      if (n <= r && n > r - th) { col = fn(cx + x, cy + y, x, y); if (col) pr.P(ctx, cx + x, cy + y, col); }
    }
  };
  pr.star = function (ctx, x, y, s, arm, core) {
    if (s <= 0) return;
    var k;
    for (k = 1; k <= s; k++) {
      pr.P(ctx, x - k, y, arm); pr.P(ctx, x + k, y, arm); pr.P(ctx, x, y - k, arm); pr.P(ctx, x, y + k, arm);
    }
    pr.P(ctx, x, y, core);
  };
  pr.outline = function (canvas, color) {
    var w = canvas.width, h = canvas.height, ctx = canvas.getContext('2d'), src = ctx.getImageData(0, 0, w, h), a = src.data, out = [], x, y;
    function on(px, py) { return px >= 0 && py >= 0 && px < w && py < h && a[(py * w + px) * 4 + 3] > 0; }
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) out.push([x, y]);
    }
    out.forEach(function (p) { pr.P(ctx, p[0], p[1], color); });
  };
  pr.alpha = function (canvas) {
    var w = canvas.width, h = canvas.height, d = canvas.getContext('2d').getImageData(0, 0, w, h).data;
    return function (x, y) { return x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0; };
  };
  pr.strip = function (n, w, h, draw) {
    var c = pr.canvas(n * w, h), ctx = c.getContext('2d'), f;
    for (f = 0; f < n; f++) { ctx.save(); ctx.translate(f * w, 0); draw(ctx, f); ctx.restore(); }
    return c;
  };
  // One-shot ceremony burst: octagon ring that expands, with diagonal shards. Last frame is blank.
  pr.burst = function (size, c1, c2) {
    var n = 10, mid = size / 2;
    return { n: n, canvas: pr.strip(n, size, size, function (ctx, f) {
      if (f === n - 1) return;
      var r = 5 + Math.round(f * (mid - 6) / (n - 2)), col = f < 4 ? c1 : c2, k;
      pr.octRing(ctx, mid, mid, r, f < 6 ? 3 : 2, function () { return col; });
      for (k = 0; k < 8; k++) {
        var a = k * Math.PI / 4 + Math.PI / 8, rr = r * 0.62;
        pr.P(ctx, mid + Math.cos(a) * rr, mid + Math.sin(a) * rr, c1, 2, 2);
      }
    }) };
  };
  // ---- material promotion helpers: seeded, finite, last frame blank ----
  pr.rng = function (seed) {
    var s = seed >>> 0;
    return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  };
  // Strip of n frames of size S; draw(ctx, f, t) gets t in 0..1 over the visible frames. The final frame stays empty.
  pr.promo = function (n, S, draw) {
    return pr.strip(n, S, S, function (ctx, f) {
      if (f === n - 1) return;
      ctx.beginPath(); ctx.rect(0, 0, S, S); ctx.clip(); // frames never bleed into their neighbours
      draw(ctx, f, f / (n - 2));
    });
  };
  pr.ray = function (ctx, cx, cy, a, r0, r1, c) {
    pr.line(ctx, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, c);
  };
  // Build one layer div from a strip canvas.
  pr.layer = function (cls, canvas, n, dur) {
    var d = document.createElement('div');
    d.className = cls; d.setAttribute('aria-hidden', 'true');
    d.style.backgroundImage = 'url(' + canvas.toDataURL() + ')';
    d.style.setProperty('--n', String(n)); d.style.setProperty('--dur', dur);
    return d;
  };
  pr.restart = function (el) {
    el.classList.remove('play'); void el.offsetWidth; el.classList.add('play');
  };
})();
