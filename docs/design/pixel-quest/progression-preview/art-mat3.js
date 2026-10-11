/* Material specimens, part 3: starlight constellation disc, master crimson-gold shield, grand master winged shield with halo. */
/* global window */
(function () {
  'use strict';
  var PQ = window.PQ = window.PQ || {}, pix = PQ.pix, T = pix.T, S = 64;
  var art = PQ.art = PQ.art || { mat: {} };

  function tk(p, n) { return T('--m-' + p + '-' + n); }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function angDiff(a, b) { var d = Math.abs(a - b) % (Math.PI * 2); return d > Math.PI ? Math.PI * 2 - d : d; }
  function pt(c, x, y, col, w, h) { pix.P(c, x, y, col, w, h); }
  // Dotted or solid pixel line as a list of points.
  function linePts(x0, y0, x1, y1) {
    var out = [], rec = { fillStyle: '', fillRect: function (x, y) { out.push([x, y]); } };
    pix.line(rec, x0, y0, x1, y1, '#000');
    return out;
  }

  // ---------------------------------------------------------------- starlight
  function starlight() {
    var cx = 32, cy = 32, R = 26, RING = 19;
    var NODES = [[11, 25], [17, 48], [42, 52], [53, 30], [40, 8]];
    var STAR = [[0, -15], [4.2, -4.2], [15, 0], [4.2, 4.2], [0, 15], [-4.2, 4.2], [-15, 0], [-4.2, -4.2]];
    function nodeMark(c, x, y, arm, core) {
      pt(c, x - 1, y, arm, 3, 1); pt(c, x, y - 1, arm, 1, 3); pt(c, x, y, core);
    }
    var base = pix.canvas(S, S), ctx = base.getContext('2d'), rnd = pix.rng(606), i, k;
    pix.disc(ctx, cx, cy, R, function (x, y) {
      var d = Math.sqrt(x * x + y * y), s = x + y;
      if (d > R - 1.6) return s < 0 ? tk('st', 3) : tk('st', 2);
      if (d > R - 3.2) return s < 4 ? tk('st', 2) : tk('st', 1);
      return s < -16 ? tk('st', 2) : tk('st', 1);
    });
    // faint dust, deliberate sparkles on the night sky
    for (i = 0; i < 16; i++) {
      var a = rnd() * 6.2832, r = 4 + rnd() * 20, dx = Math.round(Math.cos(a) * r), dy = Math.round(Math.sin(a) * r);
      if (Math.abs(dx) + Math.abs(dy) < 12 || Math.abs(Math.sqrt(dx * dx + dy * dy) - RING) < 1.6) continue;
      pt(ctx, cx + dx, cy + dy, i % 3 === 0 ? tk('st', 4) : tk('st', 3));
    }
    // dotted constellation lines
    for (i = 0; i + 1 < NODES.length; i++) {
      linePts(NODES[i][0], NODES[i][1], NODES[i + 1][0], NODES[i + 1][1]).forEach(function (p, j) {
        if (j % 3 === 0) pt(ctx, p[0], p[1], tk('st', 4));
      });
    }
    // orbit ring and its bead
    for (var y = -RING - 1; y <= RING + 1; y++) for (var x = -RING - 1; x <= RING + 1; x++) {
      var dd = Math.sqrt(x * x + y * y);
      if (Math.abs(dd - RING) < 0.62) pt(ctx, cx + x, cy + y, x + y < 0 ? tk('st', 4) : tk('st', 3));
    }
    pix.disc(ctx, cx + 14, cy - 13, 1, function (x, y) { return x + y < 0 ? tk('st', 6) : tk('st', 4); });
    NODES.forEach(function (n) { nodeMark(ctx, n[0], n[1], tk('st', 4), tk('st', 6)); });
    // large faceted four point star: lit half toward the top left
    pix.poly(ctx, STAR.map(function (p) { return [cx + p[0], cy + p[1]]; }), function (px, py) {
      var x = px + 0.5 - cx, y = py + 0.5 - cy, ax = Math.abs(x), ay = Math.abs(y);
      if (ax < 0.8 || ay < 0.8) return tk('st', 6);
      var lit = ay > ax ? x < 0 : y < 0;
      return lit ? (ax + ay < 8 ? tk('st', 6) : tk('st', 5)) : tk('st', 4);
    });
    pt(ctx, cx - 1, cy - 1, tk('st', 6), 2, 2);
    pix.outline(base, T('--k-ink'));
    var has = pix.alpha(base);

    var n = 16, fx = pix.strip(n, S, S, function (c, f) {
      var m, u, sz = [1, 2, 3, 2, 1];
      for (m = 0; m < NODES.length; m++) {
        u = f - m * 3;
        if (u >= 0 && u < 5) pix.star(c, NODES[m][0], NODES[m][1], sz[u], tk('st', 5), tk('st', 6));
      }
      // shooting star crosses the top of the disc once per loop
      var h = f - 9;
      if (h >= 0 && h < 7) {
        var hx = 10 + h * 7, hy = 11 + h * 1.6;
        linePts(hx - 9, hy - 2.2, hx, hy).forEach(function (p, j, all) {
          if (has(p[0], p[1])) pt(c, p[0], p[1], j > all.length - 4 ? tk('st', 5) : tk('st', 4));
        });
        if (has(hx, hy)) pt(c, hx, hy, tk('st', 6), 2, 2);
      }
    });

    function promotion() {
      var N = 22, rnd2 = pix.rng(61), ring = [], j;
      for (j = 0; j < 14; j++) ring.push([j * 6.2832 / 14 + 0.2, rnd2() * 0.15]);
      return { strip: pix.promo(N, S, function (c, f, t) {
        var m, segs = NODES.length - 1, prog = clamp01(t / 0.4) * segs, fade = clamp01((0.85 - t) / 0.15);
        // constellation lines draw node to node, with a soft glow under them
        if (fade > 0) for (m = 0; m < segs; m++) {
          var p0 = NODES[m], p1 = NODES[m + 1], all = linePts(p0[0], p0[1], p1[0], p1[1]), upto = Math.floor(all.length * clamp01(prog - m));
          all.forEach(function (p, q) {
            if (q > upto) return;
            if (fade > 0.5) { pt(c, p[0], p[1] + 1, tk('st', 3)); pt(c, p[0] + 1, p[1], tk('st', 3)); }
            pt(c, p[0], p[1], q > upto - 3 && prog - m < 1 ? tk('st', 6) : tk('st', 5));
          });
        }
        for (m = 0; m < NODES.length; m++) if (prog >= m && fade > 0) pix.star(c, NODES[m][0], NODES[m][1], t < 0.4 ? 2 : 1, tk('st', 5), tk('st', 6));
        // lens flare: long thin cross arms
        var g = t < 0.34 ? 0 : t < 0.56 ? (t - 0.34) / 0.22 : clamp01(1 - (t - 0.56) / 0.22);
        if (g > 0) {
          var L = Math.round(32 * g), k2, th;
          for (k2 = 1; k2 <= L; k2++) {
            th = k2 < L * 0.35 ? 1 : 0;
            var col = k2 < L * 0.5 ? tk('st', 6) : tk('st', 5);
            pt(c, cx - k2, cy, col); pt(c, cx + k2, cy, col);
            pt(c, cx, cy - k2 * 0.85, col); pt(c, cx, cy + k2 * 0.85, col);
            if (th) {
              pt(c, cx - k2, cy - 1, tk('st', 5)); pt(c, cx - k2, cy + 1, tk('st', 4)); pt(c, cx + k2, cy - 1, tk('st', 5)); pt(c, cx + k2, cy + 1, tk('st', 4));
              pt(c, cx - 1, cy - k2 * 0.85, tk('st', 5)); pt(c, cx + 1, cy - k2 * 0.85, tk('st', 4)); pt(c, cx - 1, cy + k2 * 0.85, tk('st', 5)); pt(c, cx + 1, cy + k2 * 0.85, tk('st', 4));
            }
            if (k2 < L * 0.4) {
              pt(c, cx - k2 * 0.7, cy - k2 * 0.7, tk('st', 5)); pt(c, cx + k2 * 0.7, cy - k2 * 0.7, tk('st', 5));
              pt(c, cx - k2 * 0.7, cy + k2 * 0.7, tk('st', 4)); pt(c, cx + k2 * 0.7, cy + k2 * 0.7, tk('st', 4));
            }
          }
          pix.disc(c, cx, cy, Math.round(3 + g * 6), function (x, y) {
            var d = Math.sqrt(x * x + y * y);
            return d < 3 ? tk('st', 6) : d < 6 ? ((x + y) % 2 === 0 ? tk('st', 5) : tk('st', 4)) : (x + y) % 2 === 0 ? tk('st', 3) : null;
          });
          // soft glow wash over the whole disc at the flare peak
          if (g > 0.6) pix.disc(c, cx, cy, R, function (x, y) { return (x + y) % 2 === 0 && x * x + y * y > 100 ? tk('st', 2) : null; });
        }
        // ring of small stars spreads outward and fades
        if (t > 0.5) {
          var w = (t - 0.5) / 0.5;
          ring.forEach(function (s) {
            var rr = 10 + w * 26, x = cx + Math.cos(s[0] + w * 0.3) * rr, y = cy + Math.sin(s[0] + w * 0.3) * rr;
            if (w < 0.45) pix.star(c, x, y, 1, tk('st', 5), tk('st', 6));
            else if (w < 0.75) { pt(c, x, y, tk('st', 5)); pt(c, x - 1, y, tk('st', 4)); pt(c, x + 1, y, tk('st', 4)); }
            else pt(c, x, y, tk('st', 4));
          });
        }
      }), n: N, dur: '1.9s' };
    }
    return { base: base, fx: fx, n: n, dur: '2.4s', promotion: promotion() };
  }

  // ---------------------------------------------------------------- shared shield bits
  var SHIELD = [[14, 10], [50, 10], [51, 30], [46, 43], [38, 53], [32, 57], [26, 53], [18, 43], [13, 30]];
  function shieldPts(sc, cy, k) {
    return SHIELD.map(function (p) { return [32 + (p[0] - 32) * sc * k, cy + (p[1] - 33) * sc * k]; });
  }
  // Heater shield; returns the rim pixels so effects can ride along the gold edge.
  function drawShield(ctx, p, sc, cy) {
    var outer = shieldPts(sc, cy, 1), inner = shieldPts(sc, cy, 0.81), rim = [];
    pix.poly(ctx, outer, function (x, y) {
      var s = (x - 32) + (y - cy), inside = pix.inPoly(inner, x + 0.5, y + 0.5);
      if (!inside) {
        rim.push([x, y]);
        return s < -26 ? tk(p, 6) : s < 8 ? tk(p, 5) : tk(p, 4);
      }
      if (x < 32) return s > 10 ? tk(p, 2) : tk(p, 3);
      return s > 14 ? tk(p, 1) : tk(p, 2);
    });
    return rim;
  }
  function drawStar5(ctx, p, cx, cy, R, r) {
    var pts = [], i;
    for (i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
      pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
    }
    pix.poly(ctx, pts.map(function (q) { return [q[0] + 1, q[1] + 1]; }), tk(p, 1));
    for (i = 0; i < 10; i += 2) {
      var o = pts[i], pr = pts[(i + 9) % 10], nx = pts[(i + 1) % 10];
      pix.poly(ctx, [[cx, cy], o, pr], (o[0] + pr[0] + cx) / 3 + (o[1] + pr[1] + cy) / 3 < cx + cy + 1 ? tk(p, 5) : tk(p, 4));
      pix.poly(ctx, [[cx, cy], o, nx], (o[0] + nx[0] + cx) / 3 + (o[1] + nx[1] + cy) / 3 < cx + cy + 1 ? tk(p, 5) : tk(p, 4));
    }
    pt(ctx, pts[0][0], pts[0][1] + 1, tk(p, 6)); pt(ctx, pts[8][0] + 1, pts[8][1] + 1, tk(p, 6));
    pt(ctx, cx - 1, cy - 1, tk(p, 6), 2, 1);
    return pts;
  }

  // Distance (px, 1..max) of every empty pixel to the nearest opaque pixel of a canvas; 0 on the silhouette, 99 beyond max.
  function distField(cv, max) {
    var has = pix.alpha(cv), df = [], pts = [], x, y, i, k, best, e;
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) if (has(x, y)) pts.push([x, y]);
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
      best = 99;
      if (!has(x, y)) {
        for (i = 0; i < pts.length; i++) {
          k = pts[i][0] - x; e = pts[i][1] - y; k = k * k + e * e;
          if (k < best) best = k;
        }
        best = Math.sqrt(best);
        best = best > max ? 99 : Math.max(1, Math.round(best));
      } else best = 0;
      df.push(best);
    }
    return df;
  }
  // Light hugging the silhouette: pixels of distance 1..reach, density by distance (dens[d]) times fade, drawn
  // as if the whole aura were lifted `shift` px; never further than `lim` px from the true silhouette.
  function aura(c, df, tbl, reach, shift, fade, dens, cols, lim) {
    var x, y, d, ds;
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
      d = df[y * S + x];
      if (d < 1 || d > lim) continue;
      ds = y + shift < S ? df[(y + shift) * S + x] : 0;
      if (ds < 1 || ds > reach || ds > lim) continue;
      if (tbl[y * S + x] < dens[ds] * fade) pt(c, x, y, cols[ds]);
    }
  }

  // ---------------------------------------------------------------- master
  var LAUREL = [[27, 59], [20, 54], [14, 47], [10, 39], [8, 31], [9, 25]];
  function leaf(c, bx, by, ang, len, w, c1, c2, mir) {
    var dx = Math.cos(ang) * (mir ? -1 : 1), dy = Math.sin(ang), px = -dy, py = dx, x, y, u, v, hw;
    var r = Math.ceil(len) + 2;
    for (y = Math.floor(by) - r; y <= by + r; y++) for (x = Math.floor(bx) - r; x <= bx + r; x++) {
      u = (x + 0.5 - bx) * dx + (y + 0.5 - by) * dy; v = (x + 0.5 - bx) * px + (y + 0.5 - by) * py;
      hw = w * Math.sin(Math.PI * Math.min(1, Math.max(0, u / len)) * 0.9 + 0.2) * 0.5 + 0.2;
      if (u >= 0 && u <= len && Math.abs(v) <= hw) pt(c, (mir ? 63 - x : x), y, v > 0 ? c2 : c1);
    }
  }
  // g: leaf pairs grown (0..7, fractional last)
  function drawLaurel(c, g) {
    var segs = [], tot = 0, i, side, pair;
    for (i = 0; i + 1 < LAUREL.length; i++) {
      var l = Math.sqrt(Math.pow(LAUREL[i + 1][0] - LAUREL[i][0], 2) + Math.pow(LAUREL[i + 1][1] - LAUREL[i][1], 2));
      segs.push([i, l]); tot += l;
    }
    function at(s) {
      var d = s * tot, q;
      for (q = 0; q < segs.length; q++) {
        if (d <= segs[q][1] || q === segs.length - 1) {
          var a = LAUREL[segs[q][0]], b = LAUREL[segs[q][0] + 1], u = Math.min(1, d / segs[q][1]);
          return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.atan2(b[1] - a[1], b[0] - a[0])];
        }
        d -= segs[q][1];
      }
    }
    for (side = 0; side < 2; side++) {
      var mir = side === 1;
      // stem
      for (i = 0; i + 1 < LAUREL.length; i++) {
        linePts(LAUREL[i][0], LAUREL[i][1], LAUREL[i + 1][0], LAUREL[i + 1][1]).forEach(function (p) { pt(c, mir ? 63 - p[0] : p[0], p[1], tk('ms', 4)); });
      }
      for (pair = 0; pair < 7; pair++) {
        var gr = clamp01(g - pair);
        if (gr <= 0) continue;
        var p = at(0.06 + pair * 0.15), len = (6 - pair * 0.3) * gr;
        leaf(c, p[0], p[1], p[2] - 0.75, len, 3.0, tk('ms', 5), tk('ms', 4), mir);
        leaf(c, p[0], p[1], p[2] + 0.75, len * 0.85, 2.8, tk('ms', 4), tk('ms', 5), mir);
      }
    }
  }

  function master() {
    var base = pix.canvas(S, S), ctx = base.getContext('2d'), cy = 33;
    drawLaurel(ctx, 7);
    var rim = drawShield(ctx, 'ms', 1, cy);
    drawStar5(ctx, 'ms', 32, 31, 9, 3.9);
    pix.outline(base, T('--k-ink'));

    var n = 16, fx = pix.strip(n, S, S, function (c, f) {
      var sa = -2.4 + f / n * Math.PI * 2;
      rim.forEach(function (p) {
        var d = angDiff(Math.atan2(p[1] - cy, p[0] - 32), sa);
        if (d < 0.18) pt(c, p[0], p[1], tk('ms', 6)); else if (d < 0.4) pt(c, p[0], p[1], tk('ms', 5));
      });
      [[5, 0], [58, 8]].forEach(function (e) {
        var age = (f + e[1]) % 16, y = 54 - age * 3.2, x = e[0] + Math.sin(age * 0.8 + e[1]) * 1.6;
        pt(c, x, y, age < 9 ? tk('ms', 5) : tk('ms', 4), age < 7 ? 2 : 1, age < 7 ? 2 : 1);
      });
    });

    function promotion() {
      var N = 24, rnd = pix.rng(72), specks = [], j, df = distField(base, 4), tbl = [];
      for (j = 0; j < S * S; j++) tbl.push(rnd());
      for (j = 0; j < 26; j++) specks.push([6 + rnd() * 52, -4 - rnd() * 14, 0.7 + rnd() * 0.8, j % 3]);
      var acols = [0, tk('ms', 3), tk('ms', 3), tk('ms', 2), tk('ms', 2)], adens = [0, 1, 0.55, 0.28, 0.16];
      return { strip: pix.promo(N, S, function (c, f, t) {
        var j2;
        // crimson aura hugs the shield, grows outward in steps, drifts up and fades
        var g = clamp01((t - 0.12) / 0.4), fd = t < 0.7 ? 1 : clamp01(1 - (t - 0.7) / 0.22);
        var reach = Math.min(Math.floor(g * 4 + 0.5), Math.ceil(fd * 4));
        if (reach > 0 && fd > 0) aura(c, df, tbl, reach, Math.min(3, Math.floor(Math.max(0, f - 3) / 2)), fd, adens, acols, 4);
        // laurel leaves grow in pairs, bottom to top
        drawLaurel(c, t / 0.45 * 7.5);
        // eight gold rays from behind the shield
        if (t > 0.45) {
          var w = clamp01((t - 0.45) / 0.35), fade = clamp01((1 - t) / 0.2);
          for (j2 = 0; j2 < 8; j2++) {
            var a = j2 * Math.PI / 4 + Math.PI / 8, r0 = 22 + w * 6, r1 = 24 + w * 22;
            if (fade < 1 && (j2 + f) % 2) r1 *= 0.7;
            pix.ray(c, 32, 33, a, r0, r1, tk('ms', 5));
            pix.ray(c, 32 + Math.sin(a), 33 - Math.cos(a), a, r0, r1 - 3, tk('ms', 4));
            pix.ray(c, 32 - Math.sin(a), 33 + Math.cos(a), a, r0 + 1, r1 - 6, tk('ms', 4));
            pix.ray(c, 32, 33, a, r0 + 1, r1 - 4, tk('ms', 6));
            pix.ray(c, 32 + 2 * Math.sin(a), 33 - 2 * Math.cos(a), a, r0 + 2, r1 - 8, tk('ms', 4));
            pix.ray(c, 32 - 2 * Math.sin(a), 33 + 2 * Math.cos(a), a, r0 + 2, r1 - 8, tk('ms', 4));
          }
        }
        // gold specks fall
        if (t > 0.55) specks.forEach(function (s) {
          var u = (t - 0.55) / 0.45, y = s[1] + u * 78 * s[2];
          pt(c, s[0], y, s[3] === 0 ? tk('ms', 6) : s[3] === 1 ? tk('ms', 5) : tk('ms', 4), 2, y % 4 < 2 ? 2 : 1);
        });
      }), n: N, dur: '2.0s' };
    }
    return { base: base, fx: fx, n: n, dur: '2.4s', promotion: promotion() };
  }

  // ---------------------------------------------------------------- grand master
  // Left wing feathers: [angle degrees, length, half width]. Origin sits at the shoulder.
  var FEATH = [[148, 16, 3.6], [168, 22, 4.2], [190, 27, 4.4], [212, 26, 4.2], [236, 20, 3.6]];
  var WO = [24, 36];
  function featherAt(k, open) {
    var f = FEATH[k], fold = 185 + (k - 2) * 12, a = lerp(fold, f[0], open) * Math.PI / 180;
    return { a: a, len: f[1] * (0.45 + 0.55 * open), hw: f[2] };
  }
  function feather(c, ox, oy, a, len, hw, cols) {
    var dx = Math.cos(a), dy = Math.sin(a), px = -dy, py = dx, x, y, u, v, w, r = Math.ceil(len) + 3;
    for (y = Math.floor(oy) - r; y <= oy + r; y++) for (x = Math.floor(ox) - r; x <= ox + r; x++) {
      u = (x + 0.5 - ox) * dx + (y + 0.5 - oy) * dy; v = (x + 0.5 - ox) * px + (y + 0.5 - oy) * py;
      if (u < 0 || u > len) continue;
      var q = u / len;
      w = hw * Math.min(1, 0.45 + q * 1.6) * (1 - Math.pow(q, 3) * 0.85);
      if (Math.abs(v) > w) continue;
      // v > 0 is the under edge (gold); the tip is warmer
      if (q > 0.12 && (Math.abs(v) > w - 0.9 || q > 0.93)) { pt(c, x, y, T('--k-ink')); continue; }
      pt(c, x, y, q > 0.8 ? cols[1] : v > w - 2.2 ? cols[2] : v > w * 0.2 ? cols[1] : cols[0]);
    }
  }
  // Both wings; open 0..1, scale lengthens feathers for the unfurl flash, cols [ivory, light gold, gold].
  function drawWings(c, open, scale, cols) {
    var left = pix.canvas(S, S), lc = left.getContext('2d'), k;
    for (k = 0; k < FEATH.length; k++) {
      var o = featherAt(k, open);
      feather(lc, WO[0], WO[1], o.a, o.len * scale, o.hw, cols);
    }
    c.drawImage(left, 0, 0);
    c.save(); c.translate(S, 0); c.scale(-1, 1); c.drawImage(left, 0, 0); c.restore();
  }
  function featherTip(k) {
    var o = featherAt(k, 1);
    return [WO[0] + Math.cos(o.a) * o.len, WO[1] + Math.sin(o.a) * o.len];
  }
  var HALO = { x: 32, y: 8, rx: 13, ry: 4.4 };
  function haloPixels() {
    var out = [], x, y, e;
    for (y = 0; y < 18; y++) for (x = 14; x < 51; x++) {
      e = Math.pow((x + 0.5 - HALO.x) / HALO.rx, 2) + Math.pow((y + 0.5 - HALO.y) / HALO.ry, 2);
      if (e <= 1.05 && e >= 0.5) out.push([x, y, Math.atan2(y - HALO.y, (x - HALO.x) * 0.34)]);
    }
    return out;
  }

  function haloRing(halo) {
    var inH = {}, out = [], x, y, k, d = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    halo.forEach(function (p) { inH[p[0] + ',' + p[1]] = 1; });
    for (y = 0; y < 18; y++) for (x = 12; x < 53; x++) {
      if (inH[x + ',' + y]) continue;
      for (k = 0; k < 4; k++) if (inH[(x + d[k][0]) + ',' + (y + d[k][1])]) { out.push([x, y, Math.atan2(y - HALO.y, (x - HALO.x) * 0.34)]); break; }
    }
    return out;
  }

  function grandmaster() {
    var base = pix.canvas(S, S), ctx = base.getContext('2d'), cy = 36, halo = haloPixels();
    drawWings(ctx, 1, 1, [tk('gm', 6), tk('gm', 5), tk('gm', 4)]);
    var rim = drawShield(ctx, 'gm', 0.82, cy);
    drawStar5(ctx, 'gm', 32, 34, 10.5, 4.4);
    halo.forEach(function (p) { pt(ctx, p[0], p[1], p[1] < HALO.y ? (p[0] < 32 ? tk('gm', 5) : tk('gm', 4)) : tk('gm', 4)); });
    halo.forEach(function (p) { if (p[1] < HALO.y - 2 && p[0] < 28) pt(ctx, p[0], p[1], tk('gm', 6)); });
    pix.outline(base, T('--k-ink'));
    // aura silhouette: shield + wings only (no halo), so light never fills the gap between halo and shoulders
    var sil = pix.canvas(S, S), sctx = sil.getContext('2d');
    drawWings(sctx, 1, 1, [tk('gm', 6), tk('gm', 5), tk('gm', 4)]);
    drawShield(sctx, 'gm', 0.82, cy);
    pix.outline(sil, T('--k-ink'));
    var hring = haloRing(halo);
    var wsil = pix.canvas(S, S), ssil = pix.canvas(S, S);
    drawWings(wsil.getContext('2d'), 1, 1, [tk('gm', 6), tk('gm', 5), tk('gm', 4)]);
    drawShield(ssil.getContext('2d'), 'gm', 0.82, cy);

    var n = 16, fx = pix.strip(n, S, S, function (c, f) {
      var k, u, sz = [1, 2, 1];
      for (k = 0; k < FEATH.length; k++) {
        u = f - k * 3;
        if (u >= 0 && u < 3) {
          var tp = featherTip(k);
          pix.star(c, tp[0], tp[1], sz[u], tk('gm', 5), tk('gm', 6));
          pix.star(c, 63 - tp[0], tp[1], sz[u], tk('gm', 5), tk('gm', 6));
        }
      }
      var step = Math.floor(f / 4), ca = -2.2 + step * Math.PI / 2;
      halo.forEach(function (p) {
        var d = angDiff(p[2], ca);
        if (d < 0.5) pt(c, p[0], p[1], tk('gm', 6)); else if (d < 0.95) pt(c, p[0], p[1], tk('gm', 5));
      });
      if (f % 4 === 1) pix.star(c, 32 + [-12, 6, 12, -5][step], 8 + [0, -4, 1, 4][step], 1, tk('gm', 5), tk('gm', 6));
    });

    function promotion() {
      var N = 26, rnd = pix.rng(83), embers = [], j, df = distField(sil, 2), dfW = distField(wsil, 2), dfS = distField(ssil, 2), dfE = distField(base, 6), tbl = [], ex, ey;
      for (j = 0; j < S * S; j++) tbl.push(rnd());
      // embers sit on a loose lattice that rises and sways together, so no two ever touch or cluster
      for (ey = 0; ey < 11; ey++) for (ex = 0; ex < 9; ex++) {
        embers.push([3 + ex * 7 + Math.floor(rnd() * 3) - 1 + (ey % 2) * 3, 8 + ey * 7 + Math.floor(rnd() * 3) - 1, j = rnd() < 0.5 ? 2 : 1]);
      }
      function nearRay(cv, x, y) {
        var d = cv.getContext('2d').getImageData(Math.max(0, x - 2), Math.max(0, y - 2), 6, 5).data, i;
        for (i = 3; i < d.length; i += 4) if (d[i]) return true;
        return false;
      }
      var acols = [0, tk('gm', 3), tk('gm', 3), tk('gm', 4), tk('gm', 5)], adens = [0, 1, 0.7, 0.4, 0.28];
      return { strip: pix.promo(N, S, function (c, f, t) {
        var k, step = t < 0.12 ? 0 : t < 0.24 ? 1 : 2;
        // aura: light hugging shield and wings, 1..2 px only; gold beside wings, crimson beside the shield, sparse outer glow
        var ag = clamp01((t - 0.25) / 0.4), af = t < 0.88 ? 1 : clamp01(1 - (t - 0.88) / 0.12);
        if (ag > 0 && af > 0) {
          var ax, ay, ad, ai;
          for (ay = 0; ay < S; ay++) for (ax = 0; ax < S; ax++) {
            ai = ay * S + ax; ad = df[ai];
            if (ad < 1 || ad > 2) continue;
            if (ad === 1) {
              if (tbl[ai] < 0.92 * af * Math.min(1, ag * 1.5)) pt(c, ax, ay, dfW[ai] === 1 ? tk('gm', 4) : tk('gm', 3));
            } else if (ag > 0.3 && tbl[ai] < 0.35 * af && ((ax * 7 + ay * 3) % 5 !== 0 || tbl[ai] < 0.1)) pt(c, ax, ay, tk('gm', 5));
          }
        }
        // wings unfurl in three steps, longer than rest while flaring, glints on every feather tip
        if (t < 0.93) {
          var open = [0.35, 0.7, 1][step], sc = [0.8, 1, 1.18][step] * (t < 0.4 ? 1 : 1 - (t - 0.4) * 1.2);
          if (t >= 0.4) sc = Math.max(1, sc);
          drawWings(c, open, sc, [tk('gm', 6), tk('gm', 5), tk('gm', 4)]);
          if (t < 0.4 && f % 2 === 0) for (k = 0; k < FEATH.length; k++) {
            var o = featherAt(k, open), tx = WO[0] + Math.cos(o.a) * o.len * sc, ty = WO[1] + Math.sin(o.a) * o.len * sc;
            pix.star(c, tx, ty, 1 + (step > 0 ? 1 : 0), tk('gm', 5), tk('gm', 6));
            pix.star(c, 63 - tx, ty, 1 + (step > 0 ? 1 : 0), tk('gm', 5), tk('gm', 6));
          }
        }
        // halo snaps on and flashes
        if (t > 0.3) {
          var hq = Math.floor((t - 0.3) / 0.7 * N), sa = -2.2 + Math.max(0, hq - 3) * 0.55;
          if (hq < 3) hring.forEach(function (p) { pt(c, p[0], p[1], tk('gm', 5)); });
          else hring.forEach(function (p) { if (angDiff(p[2], sa) < 0.55 && t < 0.95) pt(c, p[0], p[1], tk('gm', 4)); });
          var hf = t < 0.4 ? 1 : t < 0.6 ? 0.5 : t < 0.9 ? 0.25 : 0;
          halo.forEach(function (p) { pt(c, p[0], p[1], hf === 1 ? tk('gm', 6) : hf ? tk('gm', 5) : tk('gm', 4)); });
        }
        // twelve gold and ivory rays fan out behind and stay lit, fading gradually
        var rmask = null;
        if (t > 0.42) {
          rmask = pix.canvas(S, S);
          var rc = rmask.getContext('2d');
          var w = clamp01((t - 0.42) / 0.38), fade = t > 0.7 ? 1 - (t - 0.7) / 0.3 * 0.45 : 1, pulse = f % 2;
          for (j = 0; j < 12; j++) {
            if (j === 8 || j === 9) continue; // the two near-vertical rays would cross the halo as cage bars
            var a = j * Math.PI / 6 + Math.PI / 12, r0 = 20 + w * 5, r1 = (28 + w * 24) * fade - (pulse && j % 3 === 0 ? 3 : 0);
            var col = j % 2 ? tk('gm', 6) : tk('gm', 5), dk = j % 2 ? tk('gm', 5) : tk('gm', 4);
            pix.ray(c, 32, 36, a, r0, r1, col);
            pix.ray(c, 32 + Math.sin(a) * 1.2, 36 - Math.cos(a) * 1.2, a, r0 + 1, r1 - 5, dk);
            pt(c, 32 + Math.cos(a) * r1, 36 + Math.sin(a) * r1, T('--k-white'));
            pix.ray(rc, 32, 36, a, r0, r1, col);
            pt(rc, 32 + Math.cos(a) * r1, 36 + Math.sin(a) * r1, T('--k-white'));
          }
          // wing glints keep twinkling through the fan
          if (t < 0.9) for (k = 0; k < FEATH.length; k++) if ((k + f) % 4 === 0) {
            var tp = featherTip(k);
            pix.star(c, tp[0], tp[1], 1 + (f % 3 === 0 ? 1 : 0), tk('gm', 5), tk('gm', 6));
            pix.star(c, 63 - tp[0], tp[1], 1 + (f % 3 === 0 ? 1 : 0), tk('gm', 5), tk('gm', 6));
          }
          if (t > 0.4 && t < 0.88 && f % 2 === 0) pix.star(c, 46, 7, 2, tk('gm', 5), tk('gm', 6));
        }
        // crimson embers: discrete 1x1 / 2x1 sparks rising together, kept well clear of the glow and the shield
        if (t > 0.4) {
          var u = clamp01((t - 0.4) / 0.6), sh = Math.round(u * 30), sx = Math.round(Math.sin(u * 6) * 2);
          embers.forEach(function (m) {
            var x = m[0] + sx, y = m[1] - sh;
            if (x < 1 || x > 61 || y < 1 || y > 62 || dfE[y * S + x] < 6 || dfE[y * S + x + 1] < 6) return;
            if (rmask && nearRay(rmask, x, y)) return;
            pt(c, x, y, u < 0.5 ? tk('gm', 3) : tk('gm', 2), m[2], 1);
          });
        }
      }), n: N, dur: '2.2s' };
    }
    return { base: base, fx: fx, n: n, dur: '2.6s', promotion: promotion() };
  }

  art.mat.starlight = starlight; art.mat.master = master; art.mat.grandmaster = grandmaster;
})();
