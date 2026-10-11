/* Pure character and decor-credit demo model. No DOM, no clock. Face art comes from face-data.js (generated from the real hero sprites). */
/* global module, window */
(function (g) {
  'use strict';
  var FACE_NAMES = { soft: '柔和', bright: '明亮', calm: '平静', focused: '专注', playful: '俏皮', masked: '蒙面' };
  var HAIR_NAMES = { side: '侧分', short: '短发', curly: '卷发', tied: '束发' };
  var SKIN_NAMES = { warm: '暖调', light: '浅调', deep: '深调' };
  // Display copy only. Ids and costs are read from face-data.js (which mirrors src/shared/cosmetics.ts).
  var ACC = {
    none: { name: '无挂件', side: '', look: '胸前不佩戴任何物件，作为基准对照。' },
    'cloth-knot': { name: '布结', side: '左胸', look: '一枚红布小结，最朴素的起点。' },
    'leaf-pin': { name: '叶针', side: '右胸', look: '绿色叶片别针，带一点亮绿高光。' },
    'bell-tassel': { name: '铃铛流苏', side: '左胸', look: '黄铜小铃，下垂一缕红色流苏。' },
    'sky-tassel': { name: '天青流苏', side: '右胸', look: '银线垂下天蓝色长流苏，比红流苏更长。' },
    'silver-moon': { name: '银月', side: '左胸', look: '银色新月吊坠，挂在细链上。' },
    'crystal-star': { name: '水晶星', side: '右胸', look: '四角水晶星吊坠，青白色切面。' },
    'amethyst-orbit': { name: '紫晶环', side: '左胸', look: '紫晶宝石外圈环绕一圈小石，目录里最华丽的一件。' }
  };
  var MAX_CREDITS = 9999;

  function clampCredits(v) {
    var n = Math.floor(Number(v));
    if (!isFinite(n) || n < 0) return 0;
    return n > MAX_CREDITS ? MAX_CREDITS : n;
  }
  function isUnlocked(cost, id, credits) { return cost[id] <= clampCredits(credits); }
  // The accessory that is actually drawn: a stored choice that is still locked draws nothing, and is not rewritten.
  function effective(cost, requested, credits) {
    return cost[requested] !== undefined && isUnlocked(cost, requested, credits) ? requested : 'none';
  }
  function nextLocked(ids, cost, credits) {
    var c = clampCredits(credits), i;
    for (i = 0; i < ids.length; i++) if (cost[ids[i]] > c) return { id: ids[i], remaining: cost[ids[i]] - c };
    return null;
  }
  function simDate(baseIso, n) {
    var p = baseIso.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n));
    return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2);
  }

  var HEADWEAR_NAMES = { rank: '装束头饰', none: '不佩戴头饰' };
  // 'rank' (the default for an omitted or unknown value) keeps the plain key; 'none' is the bare head.
  function headwearOf(v) { return v === 'none' ? 'none' : 'rank'; }
  // Full 48 x 72 rows of one hero. Closed eyes replace only the listed head rows.
  function rowsOf(data, rank, face, hair, eyes, headwear) {
    var r = data.ranks[rank], key = face + '|' + hair + (headwearOf(headwear) === 'none' ? '|none' : ''), head = r.heads[key].slice();
    if (eyes === 'closed') r.shut[key].forEach(function (p) { head[p[0]] = p[1]; });
    return head.concat(r.body);
  }
  // Letter to colour for one look. Only face, hair and iris roles change; gold and cloth stay as the kit has them.
  function paletteOf(data, look) {
    var p = {}, k, s = data.skins[look.skin], h = data.hairTones[look.hair];
    for (k in data.sprite) p[k] = data.sprite[k];
    for (k in data.cosmetic) p[k] = data.cosmetic[k];
    for (k in data.ramp) p[k] = data.ramp[k]; // tier 3 outfit and regalia use the T4 ramp letters h l b s
    for (k in s) p[k] = s[k];
    for (k in h) p[k] = h[k];
    p.T = data.iris[look.face];
    return p;
  }
  var api = { HEADWEAR_NAMES: HEADWEAR_NAMES, headwearOf: headwearOf, FACE_NAMES: FACE_NAMES, HAIR_NAMES: HAIR_NAMES, SKIN_NAMES: SKIN_NAMES, ACC: ACC, MAX_CREDITS: MAX_CREDITS,
    clampCredits: clampCredits, isUnlocked: isUnlocked, effective: effective, nextLocked: nextLocked, simDate: simDate,
    rowsOf: rowsOf, paletteOf: paletteOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  g.PQ = g.PQ || {};
  g.PQ.char = api;
})(typeof window !== 'undefined' ? window : globalThis);
