/* Material specimens, part 4: legend phoenix rising from a flame bed, myth jade dragon with pearl, eternal armillary of prismatic rings. */
/* global window */
(function () {
  'use strict';
  var PQ = window.PQ = window.PQ || {}, pix = PQ.pix, T = pix.T, S = 64;
  var art = PQ.art = PQ.art || { mat: {} };
  var TAU = Math.PI * 2;

  function hz(x, y) { return ((Math.imul(x + 11, 73856093) ^ Math.imul(y + 7, 19349663)) >>> 0) % 97 / 97; }
  function cl(v, a, b) { return Math.max(a, Math.min(b, v)); }
  // chebyshev distance (<= max) from outside pixels to the nearest lit pixel of a canvas; 0 inside
  function nearMap(cv, max) {
    var has = pix.alpha(cv), out = [], x, y, dx, dy;
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
      var best = 99;
      if (has(x, y)) best = 0;
      else for (dy = -max; dy <= max; dy++) for (dx = -max; dx <= max; dx++) if (has(x + dx, y + dy)) best = Math.min(best, Math.max(Math.abs(dx), Math.abs(dy)));
      out.push(best);
    }
    return out;
  }

  // ---------------------------------------------------------------- legend: phoenix
  // Heraldic phoenix rising from a flame bed (art-directed base), no fire ring.
  function legend() {
    var shift = 0, INK = T('--k-ink'), WHITE = T('--k-white');
    // ramp colour i, lifted by the flare shift; the top of a lifted ramp spills into white so feather bands stay apart
    function C(i, adj) {
      var k = i + shift + (adj || 0);
      if (shift > 0 && i === 6) return WHITE;
      // second lift: the lowest step only rises one, so the darker band under each feather stays visible
      if (shift > 1 && i <= 3) k = i + 1;
      return T('--m-lg-' + cl(k, 1, 6));
    }
    // body, neck, head and crest: lift at most one step and keep the bands apart (the top step spills into white)
    function B(i) {
      if (shift < 1) return T('--m-lg-' + i);
      return i === 6 ? WHITE : T('--m-lg-' + (i + 1));
    }
    function leaf(p0, th, L, w) {
      // a feather blade from p0 along angle th (radians from straight up, positive = left), half width w
      var dx = -Math.sin(th), dy = -Math.cos(th), nx = -dy, ny = dx;
      return [
        [p0[0] + nx * w * 0.45, p0[1] + ny * w * 0.45],
        [p0[0] + dx * L * 0.5 + nx * w, p0[1] + dy * L * 0.5 + ny * w],
        [p0[0] + dx * L, p0[1] + dy * L],
        [p0[0] + dx * L * 0.5 - nx * w, p0[1] + dy * L * 0.5 - ny * w],
        [p0[0] - nx * w * 0.45, p0[1] - ny * w * 0.45]
      ];
    }
    function mirror(pts) { return pts.map(function (p) { return [63 - p[0], p[1]]; }); }
    function flame(cx, base, h, w, sway) {
      return [[cx - w, base], [cx - w * 0.8, base - h * 0.45], [cx + sway, base - h], [cx + w * 0.8, base - h * 0.45], [cx + w, base]];
    }
    // [cx, base, height, half width, sway]
    var BED = [[20, 62, 13, 6, -2], [32, 63, 14, 8, 1], [44, 62, 13, 6, 2], [12, 62, 9, 4, -2], [52, 62, 9, 4, 2]];
    var FRONT = [[24, 63, 8, 4, -1], [32, 63, 9, 4, 1], [40, 63, 8, 4, 1]];
    var FE = [[1.50, 20, 5], [1.18, 25, 5.5], [0.88, 27, 5.5], [0.58, 25, 5]];
    var CREST = [[33, 6, 37, 0], [34, 7, 41, 2], [35, 8, 43, 6]];
    function backFlame(c, f, up) {
      pix.poly(c, flame(f[0], f[1], f[2] + (up || 0), f[3], f[4]), function (x, y) { return y > f[1] - 3 ? C(2) : C(3); });
    }
    function frontFlame(c, f, up) {
      var h = f[2] + (up || 0);
      pix.poly(c, flame(f[0], f[1], h, f[3], f[4]), function (x, y) { return y > f[1] - h * 0.4 ? C(5) : C(4); });
    }
    // o: { up: function (list, j) -> extra tongue height or undefined, beat: wing offset px, noFlames, noOutline }
    function phoenix(c, o) {
      var i, ox, oy;
      o = o || {};
      if (!o.noFlames) BED.forEach(function (f, j) { backFlame(c, f, o.up ? o.up(0, j) : 0); });
      // wings: four blades each, back to front, alternating shades; lower edge darker
      [false, true].forEach(function (right) {
        FE.forEach(function (f, i) {
          var beat = o.beat && i < 2 ? o.beat : 0, adj = shift > 1 && i % 2 === 0 ? -1 : 0; // alternate feathers lift one step less
          ox = right ? beat : -beat; oy = -beat;
          var pts = leaf([25, 31], f[0], f[1], f[2]);
          if (right) pts = mirror(pts);
          pts = pts.map(function (p) { return [p[0] + ox, p[1] + oy]; });
          pix.poly(c, pts, function (x, y) {
            var xx = x - ox, yy = y - oy;
            var lead = right ? (xx - 32) - (28 - yy) * 0.2 : (32 - xx) - (28 - yy) * 0.2;
            return i % 2 ? (lead > 14 ? C(5, adj) : C(4, adj)) : (lead > 16 ? C(4, adj) : C(3, adj));
          });
        });
        // covert mass at the shoulder
        pix.disc(c, right ? 39 : 24, 31, 5, function (x, y) { return y < -1 ? C(5) : C(4); });
      });
      // tail: a three-lobed flame fan from the body, merging into the flame bed
      [[-0.68, 15, 4.5, 3], [0.68, 15, 4.5, 3], [0, 19, 5, 4]].forEach(function (t) {
        pix.poly(c, leaf([32, 38], Math.PI + t[0], t[1], t[2]), function (x, y) {
          return t[3] === 4 && Math.abs(x - 32 - (y - 38) * Math.tan(t[0]) * -1) < 1.2 ? C(5) : C(t[3]);
        });
      });
      // body
      pix.poly(c, [[28, 19], [36, 19], [39, 25], [39, 32], [36, 39], [32, 43], [28, 39], [25, 32], [25, 25]], function (x, y) {
        var s = (x - 32) + (y - 28) * 0.6; return s < -6 ? B(5) : s > 5 ? B(3) : B(4);
      });
      pix.disc(c, 31, 29, 3, function (x, y) { return x * x + y * y <= 2 ? B(6) : B(5); });
      // neck and head (profile facing left)
      pix.poly(c, [[29, 13], [35, 13], [35, 21], [29, 21]], B(4));
      pix.disc(c, 31, 10, 6, INK);
      pix.disc(c, 31, 10, 5, function (x, y) { return x + y < -5 ? B(6) : x + y < 2 ? B(5) : B(4); });
      pix.poly(c, [[26, 8], [21, 11], [26, 13]], B(5));
      pix.P(c, 29, 9, T('--m-lg-1')); pix.P(c, 28, 8, B(6));
      // crest: three flame plumes sweeping up and back
      CREST.forEach(function (l) {
        pix.line(c, l[0], l[1], l[2], l[3], B(5)); pix.line(c, l[0] + 1, l[1], l[2] + 1, l[3] + 1, B(4)); pix.P(c, l[2], l[3], B(6));
      });
      // flame bed, front tongues over the tail ends
      if (!o.noFlames) FRONT.forEach(function (f, j) { frontFlame(c, f, o.up ? o.up(1, j) : 0); });
    }

    var base = pix.canvas(S, S), bctx = base.getContext('2d');
    phoenix(bctx);
    pix.outline(base, INK);
    var baseData = bctx.getImageData(0, 0, S, S).data;

    // ramp index (1..6) of a base pixel, 0 for ink / empty
    var rampOf = {};
    (function () {
      var k, t = pix.canvas(1, 1), g = t.getContext('2d');
      for (k = 1; k <= 6; k++) { g.clearRect(0, 0, 1, 1); g.fillStyle = T('--m-lg-' + k); g.fillRect(0, 0, 1, 1); var d = g.getImageData(0, 0, 1, 1).data; rampOf[d[0] + ',' + d[1] + ',' + d[2]] = k; }
    })();
    function baseIdx(x, y) {
      var i = (y * S + x) * 4;
      return baseData[i + 3] ? rampOf[baseData[i] + ',' + baseData[i + 1] + ',' + baseData[i + 2]] || 0 : 0;
    }
    // flicker: one lg step brighter on the base pixels within r of a tip
    function glint(c, tx, ty, r) {
      var x, y, k;
      for (y = Math.floor(ty - r); y <= ty + r; y++) for (x = Math.floor(tx - r); x <= tx + r; x++) {
        if (x < 0 || y < 0 || x >= S || y >= S || (x - tx) * (x - tx) + (y - ty) * (y - ty) > r * r) continue;
        k = baseIdx(x, y);
        if (k > 0 && k < 6) pix.P(c, x, y, T('--m-lg-' + (k + 1)));
      }
    }
    // tips that flicker in turn: three crest plumes, then the outermost two feathers of each wing
    var TIPS = CREST.map(function (l) { return [l[2], l[3], 2]; });
    [false, true].forEach(function (right) {
      FE.slice(0, 2).forEach(function (f) {
        var th = f[0], tx = 25 - Math.sin(th) * f[1], ty = 31 - Math.cos(th) * f[1];
        TIPS.push([right ? 63 - tx : tx, ty, 3.2]);
      });
    });

    var n = 12;
    // embers: x, phase offset; rise from the flame bed, fade, never over the bird
    var EMB = [[11, 0], [19, 7], [46, 3], [53, 9], [28, 5]];
    var fx = pix.strip(n, S, S, function (c, f) {
      var tmp = pix.canvas(S, S), tc = tmp.getContext('2d'), SW = [0, 1, -1], UP = [0, 2, 1];
      // flame bed tongues cycle three shapes (taller, with a slight sway)
      BED.concat(FRONT).forEach(function (fl, j) {
        var q = (f + j) % 3, isFront = j >= BED.length;
        if (q === 0) return;
        var g = [fl[0], fl[1], fl[2], fl[3], fl[4] + SW[q]];
        if (isFront) frontFlame(tc, g, UP[q]); else backFlame(tc, g, UP[q]);
      });
      // keep only what is new: base colour pixels stay, base ink under a taller tongue is replaced
      var td = tc.getImageData(0, 0, S, S), before = [], i;
      for (i = 0; i < S * S; i++) if (baseIdx(i % S, Math.floor(i / S))) td.data[i * 4 + 3] = 0;
      tc.putImageData(td, 0, 0);
      for (i = 0; i < S * S; i++) before.push(td.data[i * 4 + 3]);
      pix.outline(tmp, INK);
      td = tc.getImageData(0, 0, S, S);
      for (i = 0; i < S * S; i++) if (!before[i] && baseData[i * 4 + 3]) td.data[i * 4 + 3] = 0; // no new ink on top of the base
      tc.putImageData(td, 0, 0);
      c.drawImage(tmp, 0, 0);
      // plume tips and outer wing-feather tips flicker one step brighter in turn
      TIPS.forEach(function (tp, j) { if ((f + j * 5) % 6 < 2) glint(c, tp[0], tp[1], tp[2]); });
      // embers rise from the flame bed and fade; they stay off the bird
      EMB.forEach(function (e) {
        var age = (f + e[1]) % 12, ey = 55 - age * 2.6, ex = e[0] + (age % 4 < 2 ? 0 : 1), col, sz;
        if (age > 9) return;
        col = age < 2 ? C(6) : age < 5 ? C(5) : age < 8 ? C(4) : C(3);
        sz = age < 6 ? 2 : 1;
        if (baseIdx(Math.round(ex), Math.round(ey)) || baseIdx(Math.round(ex) + 1, Math.round(ey))) return;
        pix.P(c, ex, ey, col, sz, 1);
      });
    });

    function promotion() {
      var N = 26, rnd = pix.rng(901), sparks = [], k;
      var KEEP = [0.8, 0.64, 0.5, 0.38, 0.28, 0.2]; // frames 19..24, nested dissolve; frame 25 is blank
      for (k = 0; k < 330; k++) sparks.push({
        s: 9 + Math.floor(k / 22), life: 9 + Math.floor(rnd() * 4), th: (k % 2 ? 1 : -1) * (0.25 + rnd() * 1.2),
        v: 8 + rnd() * 10, rise: 0.12 + rnd() * 0.15, ph: rnd() * TAU, off: rnd() * 5, wide: k % 3 === 0
      });
      // distance (euclidean, <= max) of every pixel from a canvas's lit pixels
      function field(cv, max) {
        var a = pix.alpha(cv), out = [], x, y, dx, dy, b;
        for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
          b = 99;
          if (a(x, y)) b = 0;
          else for (dy = -max; dy <= max; dy++) for (dx = -max; dx <= max; dx++) if (a(x + dx, y + dy)) b = Math.min(b, Math.sqrt(dx * dx + dy * dy));
          out.push(b);
        }
        return out;
      }
      function flareShift(f) { return f < 5 ? 0 : f < 8 ? 1 : f < 12 ? 2 : f < 15 ? 1 : 0; }
      function auraWidth(f) { return f < 5 ? 0 : [1, 2, 2, 3, 3, 3, 2, 2, 1, 1][f - 5] || 0; }
      function bedGrow(f, j) { // flame bed ignites from the centre outward, grows to +6, then settles
        var cx = (BED.concat(FRONT))[j][0], ig = Math.round(Math.abs(cx - 32) / 20 * 3), g;
        g = Math.min(6, Math.max(0, f - ig + 1) * 2);
        if (f > 9) g = Math.max(2, g - (f - 9) * 1.2);
        if (f > 18) g = Math.max(0, g - (f - 18) * 1.2);
        return Math.round(g);
      }
      function frame(c, f, ec) {
        var tmp = pix.canvas(S, S), tc = tmp.getContext('2d'), sil, x, y, d, id, i, aw = auraWidth(f);
        var beat = f === 14 || f === 15 || f === 16 ? 2 : 0;
        shift = flareShift(f);
        var grow = function (layer, j) { return f > 22 ? 0 : bedGrow(f, j + (layer ? BED.length : 0)); };
        // bird alone, for the aura's distance field
        sil = pix.canvas(S, S);
        phoenix(sil.getContext('2d'), { noFlames: true, beat: beat });
        if (aw > 0) {
          var fd = field(sil, 3);
          for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
            d = fd[y * S + x];
            // ink outline sits at d = 1; the aura is the glow outside it (d 2..3), thinner at its edges
            if (d >= 2 && d <= aw + 1 && (aw > 1 ? (x + y) % 3 !== 0 : (x + y) % 2 === 0) && (d < 2.9 || (x + 2 * y) % 8 === 0)) pix.P(c, x, y, d < 2.9 && aw > 1 ? T('--m-lg-5') : T('--m-lg-4'));
          }
        }
        phoenix(tc, { up: grow, beat: beat });
        pix.outline(tmp, INK);
        c.drawImage(tmp, 0, 0);
        shift = 0;
        // ember burst from the chest core, outward and upward; each ember keeps one empty pixel around it
        id = c.getImageData(0, 0, S, S).data;
        var taken = [];
        function free(ex, ey, w) {
          var xx, yy, q;
          for (yy = ey - 1; yy <= ey + 1; yy++) for (xx = ex - 1; xx <= ex + w; xx++) {
            if (xx < 0 || yy < 0 || xx >= S || yy >= S) return false;
            if (id[(yy * S + xx) * 4 + 3]) return false;
            for (q = 0; q < taken.length; q++) if (taken[q][0] === xx && taken[q][1] === yy) return false;
          }
          return true;
        }
        sparks.forEach(function (s) {
          var a = f - s.s, u, ex, ey, w, col, xx, yy, dist, dx, dy, r0 = 0;
          if (a < 0 || a >= s.life) return;
          u = a / (s.life - 1);
          dx = Math.sin(s.th); dy = -Math.cos(s.th);
          w = s.wide && u < 0.6 ? 2 : 1;
          // start just outside the silhouette edge: the last lit pixel along the ray from the chest, then drift outward
          for (r0 = 0, dist = 0; r0 < 48; r0++) {
            xx = Math.round(31 + dx * r0); yy = Math.round(29 + dy * r0);
            if (xx >= 0 && yy >= 0 && xx < S && yy < S && id[(yy * S + xx) * 4 + 3]) dist = r0;
          }
          dist += 3 + s.off * Math.min(1, a / 3) + s.v * (1 - Math.exp(-0.3 * (a + 1))) / 0.3 * 0.35;
          ex = Math.round(31 + dx * dist + Math.sin(a * 1.3 + s.ph) * 0.9);
          ey = Math.round(29 + dy * dist - s.rise * a * a);
          if (!free(ex, ey, w)) return;
          col = u < 0.25 ? WHITE : u < 0.5 ? T('--m-lg-6') : u < 0.8 ? T('--m-lg-5') : T('--m-lg-4');
          pix.P(ec, ex, ey, col, w, 1);
          for (yy = ey - 1; yy <= ey + 1; yy++) for (xx = ex - 1; xx <= ex + w; xx++) taken.push([xx, yy]);
        });
      }
      return { strip: pix.promo(N, S, function (c, f) {
        var tc = pix.canvas(S, S), tx = tc.getContext('2d'), i, ek = pix.canvas(S, S);
        frame(tx, f, ek.getContext('2d'));
        if (f >= 19) { // gradual dissolve over the last six frames
          var img = tx.getImageData(0, 0, S, S);
          for (i = 0; i < S * S; i++) if (hz(i % S, Math.floor(i / S)) >= KEEP[f - 19]) img.data[i * 4 + 3] = 0;
          tx.putImageData(img, 0, 0);
        }
        c.drawImage(tc, 0, 0);
        c.drawImage(ek, 0, 0); // embers fade by their own life, not by the dissolve
      }), n: N, dur: '2.4s' };
    }
    return { base: base, fx: fx, n: n, dur: '1.6s', promotion: promotion() };
  }

  function myth() {
    function M(i) { return T('--m-my-' + cl(i, 1, 6)); }
    var CX = 32, CY = 29, R0 = 19, TH0 = -80 * Math.PI / 180, SWEEP = 300 * Math.PI / 180, LEN = SWEEP * R0;
    function body(x, y) {
      var dx = x + 0.5 - CX, dy = y + 0.5 - CY, r = Math.sqrt(dx * dx + dy * dy), th = Math.atan2(dy, dx), s = (th - TH0) % TAU;
      if (s < 0) s += TAU;
      s = s / SWEEP;
      if (s > 1) return null;
      var w = 1.7 + 4 * Math.pow(s, 0.85), R = R0 + 1.6 * Math.sin(s * TAU * 2.4), u = (r - R) / w;
      if (Math.abs(u) > 1) return null;
      return { s: s, u: u, w: w, th: th };
    }
    function bodyCol(b, x, y) {
      var L = -b.u * (Math.cos(b.th) + Math.sin(b.th)) * 0.707, a = b.s * LEN / 3.4, bb = (b.u + 1) * b.w / 1.8;
      var aa = a + (Math.floor(bb) % 2) * 0.5, f = aa - Math.floor(aa), edge = f < 0.22, odd = Math.floor(aa) % 2 === 1;
      if (b.u > 0.82) return M(2);
      if (b.u < -0.52) return f < 0.22 ? M(4) : M(5);
      if (L > 0.3) return edge ? M(3) : (odd && f > 0.45 && f < 0.7 ? M(5) : M(4));
      if (L < -0.3) return edge ? M(1) : M(2);
      return edge ? M(2) : odd ? M(3) : M(4);
    }
    // stylised scroll cloud: three overlapping round lobes, a scalloped underside, a rolled spiral curl at each end
    var LOBES = [[-9, 0, 5], [9, 0, 5], [0, -2, 6]];
    function cloud(ctx, cx, cy) {
      var x, y, i, o, best, bd, d, L, dx, dy;
      function disc(px, py) {
        var q;
        for (q = 0; q < LOBES.length; q++) { dx = px + 0.5 - cx - LOBES[q][0]; dy = py + 0.5 - cy - LOBES[q][1]; if (dx * dx + dy * dy <= LOBES[q][2] * LOBES[q][2] + 1) return q; }
        // scalloped underside: small bumps hanging under the lobe joins
        for (q = 0; q < 4; q++) { dx = px + 0.5 - cx - [-13.5, -4.5, 4.5, 13.5][q]; dy = py + 0.5 - cy - 4.5; if (dx * dx + dy * dy <= 7.5) return 3; }
        for (q = 0; q < 2; q++) { dx = px + 0.5 - cx - (q ? 16 : -16); dy = py + 0.5 - cy - 3; if (dx * dx + dy * dy <= 12.5) return 4; }
        return -1;
      }
      function own(px, py) { return disc(px, py); }
      var ink = T('--k-ink');
      for (y = cy - 8; y <= cy + 9; y++) for (x = cx - 22; x <= cx + 22; x++) {
        o = own(x, y); if (o < 0) continue;
        L = o < 3 ? LOBES[o] : o === 3 ? [Math.round((x - cx + 13.5) / 9) * 9 - 13.5, 4.5, 2.7] : [x < cx ? -16 : 16, 3, 3.5];
        dx = (x + 0.5 - cx - L[0]) / L[2]; dy = (y + 0.5 - cy - L[1]) / L[2];
        d = -dx * 0.45 - dy * 0.85;
        var col = d > 0.55 ? M(5) : d > -0.2 ? M(4) : M(3);
        if (own(x, y - 1) < 0 || (own(x, y - 1) !== o && o !== 2 && own(x, y - 1) < 3 && d > -0.2)) col = M(5);
        // seam where a side lobe meets the middle one
        if (o !== 2 && o < 3 && own(x + (x < cx ? 1 : -1), y) === 2) col = M(3);
        if (o === 3 || (own(x, y + 1) < 0 && o < 3)) col = M(3);
        if (o === 3 && own(x, y - 1) === 3) col = M(2);
        pix.P(ctx, x, y, col);
      }
      // a rolled curl at each outer lobe end: 1 px ink spiral on a bright core
      [-1, 1].forEach(function (sd) {
        var ccx = cx + sd * 16, ccy = cy + 3, k, ang, rr;
        pix.disc(ctx, ccx, ccy, 3, function (px, py) { return px * px + py * py <= 5 ? M(5) : M(4); });
        for (k = 0; k <= 16; k++) {
          ang = k / 16 * 6.3 + (sd < 0 ? 3.1 : 0); rr = 3.4 - k / 16 * 2.6;
          pix.P(ctx, ccx + Math.cos(ang) * rr * -sd, ccy + Math.sin(ang) * rr, ink);
        }
        pix.P(ctx, ccx, ccy, M(5));
      });
    }
    function dragon(ctx, bodyOnly) {
      var x, y, b;
      for (y = 0; y < S; y++) for (x = 0; x < S; x++) { b = body(x, y); if (b) pix.P(ctx, x, y, bodyCol(b, x, y)); }
      if (bodyOnly) return;
      // head facing the tail
      pix.poly(ctx, [[19, 9], [26, 6], [33, 8], [37, 11], [38, 14], [33, 16], [26, 17], [20, 15]], function (x, y) {
        return y > 14 ? M(5) : y < 9 || x < 24 ? M(4) : M(3);
      });
      pix.poly(ctx, [[34, 15], [38, 15], [36, 18], [31, 18]], M(5));
      pix.P(ctx, 28, 10, M(6), 2, 2); pix.P(ctx, 29, 11, M(1));
      pix.P(ctx, 36, 12, M(1)); pix.P(ctx, 35, 12, M(2));
      pix.P(ctx, 22, 11, M(2)); pix.P(ctx, 23, 12, M(2));
      // horns, whiskers
      pix.poly(ctx, [[21, 8], [12, 2], [13, 6], [19, 11]], M(6));
      pix.poly(ctx, [[25, 6], [20, 1], [22, 6]], M(6));
      pix.line(ctx, 38, 13, 45, 15, M(6)); pix.line(ctx, 45, 15, 50, 13, M(6));
      pix.line(ctx, 37, 16, 43, 21, M(6)); pix.line(ctx, 43, 21, 49, 21, M(6));
      pix.poly(ctx, [[19, 12], [14, 12], [16, 17], [20, 15]], M(4));
    }
    var sil = pix.canvas(S, S);
    dragon(sil.getContext('2d'), true);
    var near = nearMap(sil, 3);

    var base = pix.canvas(S, S), ctx = base.getContext('2d');
    // faint glow behind the pearl
    pix.disc(ctx, 32, 30, 11, function (dx, dy) { return (dx + dy) % 2 === 0 && dx * dx + dy * dy > 81 ? M(2) : null; });
    dragon(ctx, false);
    pix.disc(ctx, 32, 30, 7, function (dx, dy) { return dx * dx + dy * dy > 40 ? M(3) : dx + dy < -2 ? M(5) : dx + dy > 5 ? M(4) : M(5); });
    pix.disc(ctx, 32, 30, 8, function (dx, dy) { return dx * dx + dy * dy > 56 && dx + dy > 3 ? M(2) : null; });
    pix.P(ctx, 29, 27, M(6), 3, 2); pix.P(ctx, 28, 29, M(6));
    cloud(ctx, 32, 55);
    pix.outline(base, T('--k-ink'));

    var cl2 = pix.canvas(S, S), cloudHas;
    cloud(cl2.getContext('2d'), 32, 55);
    cloudHas = pix.alpha(cl2);
    var n = 16;
    var fx = pix.strip(n, S, S, function (c, f) {
      var x, y, b, seg;
      for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
        b = body(x, y);
        if (!b || b.u > 0.82) continue;
        seg = Math.floor(b.s * n) - f;
        var edge = bodyCol(b, x, y);
        if (seg === 0 && (edge === M(4) || edge === M(3) || edge === M(5))) pix.P(c, x, y, hz(x, y) < 0.3 ? M(6) : M(5));
        else if (seg === -1 && edge === M(4)) pix.P(c, x, y, M(5));
      }
      // pearl breathes
      var p = Math.round(Math.sin(f / n * TAU) * 1.2 + 1.2), q;
      for (q = 0; q < 24; q++) {
        var an = q / 24 * TAU + f * 0.13, rr = 9 + p;
        pix.P(c, 32 + Math.cos(an) * rr, 30 + Math.sin(an) * rr, p > 1 ? M(5) : M(4));
      }
      pix.disc(c, 32, 30, p > 1 ? 5 : p > 0 ? 4 : 3, function (dx, dy) { return dx + dy < -1 ? M(5) : M(5); });
      pix.P(c, 29, 27, M(6), 3, 2);
      if (f % 8 < 3) pix.star(c, 30 + (f % 8), 27, 1 + (f % 8 === 1 ? 1 : 0), M(6), M(6));
      // cloud sheen: a short highlight slides along the cloud top
      var wx = 14 + f * 2.2, xx, yy;
      for (xx = Math.round(wx); xx < wx + 4; xx++) {
        for (yy = 44; yy < 62; yy++) if (cloudHas(xx, yy)) { pix.P(c, xx, yy + 1, M(5), 1, 2); pix.P(c, xx, yy, xx === Math.round(wx) + 1 ? M(6) : M(5)); break; }
      }
    });

    function promotion() {
      var N = 28, rnd = pix.rng(4242), sparks = [], k;
      for (k = 0; k < 32; k++) sparks.push([rnd() * TAU, 0.4 + rnd() * 0.6, rnd()]);
      return { strip: pix.promo(N, S, function (c, f, t) {
        var lit = Math.min(1, t / 0.5) * 1.06, x, y, b, d;
        var fade = t > 0.75 ? (t - 0.75) / 0.2 : 0;
        // body lights from tail to head
        for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
          var dx = x + 0.5 - CX, dy = y + 0.5 - CY, th = Math.atan2(dy, dx), sp = (th - TH0) % TAU;
          if (sp < 0) sp += TAU;
          sp /= SWEEP;
          b = body(x, y);
          if (b && b.s < lit && hz(x, y) >= fade) {
            var front = lit - b.s < 0.08;
            var col = bodyCol(b, x, y), i = 4;
            if (col === M(5)) i = 5; else if (col === M(1) || col === M(2)) i = 3;
            pix.P(c, x, y, front ? (hz(x, y) < 0.22 && (x + y) % 2 === 0 ? M(6) : M(5)) : (b.u > 0.82 ? M(3) : M(i)));
          } else if (!b && sp < lit && sp <= 1) {
            d = near[y * S + x];
            if (d === 1 && hz(x, y) >= fade) pix.P(c, x, y, M(4));
            else if (d === 2 && (x + y) % 2 === 0 && hz(x, y) >= fade) pix.P(c, x, y, M(3));
            else if (d === 3 && (x % 2 === 0 && y % 2 === 0) && t < 0.7) pix.P(c, x, y, M(3));
          }
        }
        // the pearl swells and bursts into circular jade ripples
        var pr = t < 0.4 ? 4 + t * 10 : 8 - (t - 0.4) * 6;
        if (t > 0.1 && t < 0.8) pix.disc(c, 32, 30, Math.max(3, Math.round(pr)), function (dx, dy) { return dx * dx + dy * dy < 12 ? M(6) : M(5); });
        if (t > 0.4) {
          var u = (t - 0.4) / 0.5, i2, rr, th2;
          for (i2 = 0; i2 < 3; i2++) {
            rr = u * 31 - i2 * 7;
            if (rr < 2 || rr > 33) continue;
            var cc = [M(5), M(4), M(3)][i2];
            for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
              var q = Math.sqrt((x + 0.5 - 32) * (x + 0.5 - 32) + (y + 0.5 - 30) * (y + 0.5 - 30));
              if (Math.abs(q - rr) < (i2 === 0 ? 1.1 : 0.8)) pix.P(c, x, y, cc);
            }
          }
          // curling cloud swirls
          var arm, ph;
          for (arm = 0; arm < 4; arm++) for (ph = 0; ph < 4.2; ph += 0.12) {
            var g = Math.min(1, u * 1.4), rs = 3 + ph * 4.6 * g;
            if (rs > 28 || ph > 4.2 * g + 0.2) continue;
            th2 = arm * Math.PI / 2 + ph - u * 2.2;
            pix.P(c, 32 + Math.cos(th2) * rs, 30 + Math.sin(th2) * rs, ph > 3.6 * g ? M(5) : arm % 2 ? M(4) : M(5));
          }
        }
        // gold sparks scatter
        if (t > 0.55) {
          var v = (t - 0.55) / 0.45;
          sparks.forEach(function (s) {
            var r3 = 8 + v * 24 * s[1] + s[2] * 3;
            var gx = 32 + Math.cos(s[0]) * r3, gy = 30 + Math.sin(s[0]) * r3 + v * v * 6, gc = v < 0.7 ? M(6) : M(4), gk = Math.floor(s[2] * 3);
            if (gk === 2 && v < 0.6) { pix.P(c, gx, gy, gc); pix.P(c, gx - 1, gy, gc); pix.P(c, gx + 1, gy, gc); pix.P(c, gx, gy - 1, gc); pix.P(c, gx, gy + 1, gc); }
            else pix.P(c, gx, gy, gc, gk === 1 ? 2 : 1, 1);
          });
        }
      }), n: N, dur: '2.6s' };
    }
    return { base: base, fx: fx, n: n, dur: '2.8s', promotion: promotion() };
  }

  // ---------------------------------------------------------------- eternal: armillary
  function eternal() {
    function E(i) { return T('--m-et-' + cl(i, 1, 7)); }
    var CX = 32, CY = 32, A = 29, B = 12, RA = 38 * Math.PI / 180, RB = -38 * Math.PI / 180;
    var BAND = [3, 4, 5, 6];
    function ell(x, y, rot, a, b) {
      var dx = x + 0.5 - CX, dy = y + 0.5 - CY, cs = Math.cos(rot), sn = Math.sin(rot);
      var u = dx * cs + dy * sn, v = -dx * sn + dy * cs, e = Math.sqrt(u * u / (a * a) + v * v / (b * b));
      var g = Math.sqrt(u * u / (a * a * a * a) + v * v / (b * b * b * b));
      return { d: g > 0 ? (e - 1) / g : 9, ph: Math.atan2(v / b, u / a), u: u, v: v };
    }
    // draws one orbit ring; keep(x,y) decides the over/under split, shift moves the prismatic band
    function ring(ctx, rot, shift, keep) {
      var x, y, q, idx;
      for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
        if (keep && !keep(x, y)) continue;
        q = ell(x, y, rot, A, B);
        if (Math.abs(q.d) > 2.9) continue;
        if (Math.abs(q.d) <= 1.7) {
          idx = Math.floor(((q.ph + Math.PI) / TAU * 8 + shift) % 4 + 4) % 4;
          pix.P(ctx, x, y, E(BAND[idx]));
        } else pix.P(ctx, x, y, q.d > 0 ? E(1) : E(2));
      }
    }
    function rings(ctx, sh) {
      function aTop(x, y) { return Math.abs(x + 0.5 - CX) > Math.abs(y + 0.5 - CY); }
      function bTop(x, y) { return !aTop(x, y); }
      ring(ctx, RB, -sh, null);
      ring(ctx, RA, sh, null);
      ring(ctx, RB, -sh, bTop);
    }
    function core(ctx, pulse) {
      pix.disc(ctx, CX, CY, 5 + pulse, function (dx, dy) { return dx * dx + dy * dy < 9 ? E(7) : E(6); });
    }
    var STAR = [[7, 8], [56, 7], [4, 34], [59, 33], [13, 56], [51, 57], [32, 3], [31, 60]];
    function stars(ctx) {
      STAR.forEach(function (p, i) {
        pix.P(ctx, p[0], p[1], i % 2 ? E(7) : E(3));
        if (i % 3 === 0) { pix.P(ctx, p[0] - 1, p[1], E(2)); pix.P(ctx, p[0] + 1, p[1], E(2)); pix.P(ctx, p[0], p[1] - 1, E(2)); pix.P(ctx, p[0], p[1] + 1, E(2)); }
      });
    }
    function rays(ctx, count, len, longs) {
      var k, a, L;
      for (k = 0; k < count; k++) {
        a = k * TAU / count - Math.PI / 2;
        L = (k % 2 === 0) ? len : len * 0.72;
        pix.ray(ctx, CX, CY, a, 6, L * 0.4, E(7));
        pix.ray(ctx, CX, CY, a, L * 0.4, L * 0.75, E(6));
        pix.ray(ctx, CX, CY, a, L * 0.75, L, E(5));
      }
    }
    var base = pix.canvas(S, S), ctx = base.getContext('2d');
    rings(ctx, 0);
    core(ctx, 0);
    pix.outline(base, T('--k-ink'));
    var bctx = base.getContext('2d');
    rays(bctx, 8, 30);
    pix.disc(bctx, CX, CY, 5, function (dx, dy) { return dx * dx + dy * dy < 9 ? E(7) : E(6); });
    stars(bctx);

    var n = 20;
    var fx = pix.strip(n, S, S, function (c, f) {
      var sh = f / n * 4, sph = Math.sin(f / n * TAU), k;
      rings(c, sh);
      // corona pulse
      pix.disc(c, CX, CY, 6 + (sph > 0.3 ? 1 : 0), function (dx, dy) { return dx * dx + dy * dy < 9 + (sph > 0.3 ? 3 : 0) ? E(7) : E(6); });
      if (sph > 0.6) pix.star(c, CX, CY, 9, E(7), E(7));
      // orbiting stars on two paths
      for (k = 0; k < 4; k++) {
        var ph = k * TAU / 4 + f / n * TAU, rot = k % 2 ? RA : RB, a2 = 29.5, b2 = 12.5;
        var u = Math.cos(ph) * a2, v = Math.sin(ph) * b2, px = CX + u * Math.cos(rot) - v * Math.sin(rot), py = CY + u * Math.sin(rot) + v * Math.cos(rot);
        pix.star(c, px, py, 1, E(3 + k), E(7));
        pix.P(c, px - Math.cos(ph) * 3, py - Math.sin(ph) * 2, E(4));
      }
      STAR.forEach(function (p, i) { if ((f + i * 3) % 7 === 0) pix.star(c, p[0], p[1], 2, E(5), E(7)); });
    });

    function promotion() {
      var N = 30;
      return { strip: pix.promo(N, S, function (c, f, t) {
        var i, x, y, q;
        // four light rings expand along the orbit ellipses
        var cols = [3, 4, 5, 6], rots = [RA, RB, RA, RB];
        for (i = 0; i < 4; i++) {
          var t0 = 0.03 + i * 0.13, k = (t - t0) / 0.4;
          if (k < 0 || k > 1) continue;
          var sc = 0.12 + k * 0.95, th = k < 0.6 ? 3.4 : 2;
          for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
            q = ell(x, y, rots[i], A * sc, B * sc * (1 + 0.6 * (1 - k)));
            if (Math.abs(q.d) < th / 2 + 0.2) pix.P(c, x, y, E(cols[i]));
          }
        }
        // 16 rays shoot out of the core
        if (t > 0.2 && t < 0.8) {
          var u = (t - 0.2) / 0.6, hd = 8 + Math.sin(Math.min(1, u * 1.2) * Math.PI / 2) * 24, tl = Math.max(6, hd - 16), r;
          for (i = 0; i < 16; i++) {
            var a = i * TAU / 16 - Math.PI / 2 + 0.05, cc = E([3, 4, 5, 6][i % 4]);
            pix.ray(c, CX, CY, a, tl, hd, cc);
            pix.ray(c, CX + 1, CY, a, tl + 2, hd - 1, cc);
            if (i % 2 === 0) pix.ray(c, CX, CY + 1, a, tl + 2, hd, E(7));
            pix.ray(c, CX, CY, a, hd - 3, hd, E(7));
            if (i % 4 === 0) pix.ray(c, CX + Math.cos(a + 1.57) * 0.9, CY + Math.sin(a + 1.57) * 0.9, a, tl, hd - 2, cc);
          }
        }
        // stars sweep along both orbits
        if (t > 0.3 && t < 0.85) {
          var v = (t - 0.3) / 0.55, m, j;
          for (m = 0; m < 6; m++) {
            var rot = m % 2 ? RA : RB, dir = m % 2 ? 1 : -1;
            for (j = 0; j < 7; j++) {
              var ph = m * TAU / 6 + dir * (v * TAU * 1.2 - j * 0.14), uu = Math.cos(ph) * 28.5, vv = Math.sin(ph) * 11.5;
              var px = CX + uu * Math.cos(rot) - vv * Math.sin(rot), py = CY + uu * Math.sin(rot) + vv * Math.cos(rot);
              if (j === 0) pix.star(c, px, py, 2, E(6), E(7));
              else pix.P(c, px, py, j < 3 ? E(5) : E(4));
            }
          }
        }
        // white flash, then everything settles back
        if (t >= 0.74) {
          var w = (t - 0.74) / 0.26, rf = w < 0.25 ? 6 + w * 4 * 19 : 25 - (w - 0.25) * 30;
          if (rf > 2) pix.disc(c, CX, CY, Math.round(rf), function (dx, dy) { var dd = dx * dx + dy * dy; return dd > rf * rf * 0.55 ? ((dx + dy) % 2 === 0 ? E(6) : E(7)) : E(7); });
          if (w > 0.35) {
            var keepP = Math.min(1, (w - 0.35) / 0.4);
            var tmp = pix.canvas(S, S), tc = tmp.getContext('2d');
            rings(tc, 0);
            core(tc, 0);
            var d = tc.getImageData(0, 0, S, S).data, pidx;
            for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
              pidx = (y * S + x) * 4;
              if (d[pidx + 3] > 0 && hz(x, y) < keepP) pix.P(c, x, y, 'rgb(' + d[pidx] + ',' + d[pidx + 1] + ',' + d[pidx + 2] + ')');
            }
          }
        }
        // the core stays hot throughout
        pix.disc(c, CX, CY, 4 + (t < 0.7 ? 1 : 0), function (dx, dy) { return dx * dx + dy * dy < 7 ? E(7) : E(6); });
      }), n: N, dur: '3.0s' };
    }
    return { base: base, fx: fx, n: n, dur: '3.0s', promotion: promotion() };
  }

  art.mat.legend = legend; art.mat.myth = myth; art.mat.eternal = eternal;
})();
