// Art Studio core: pure helpers shared by the self-contained page (inlined by scripts/build-art-studio.mjs) and
// the unit tests. No DOM access here. Everything the friend imports or uploads is validated here.
/* global Buffer, atob, btoa, TextEncoder */
;(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory()
  else root.StudioCore = factory()
})(this, function () {
  'use strict'

  var FORMAT = 'iwbam-art-studio-feedback'
  var VERSION = 1
  var LIMITS = {
    jsonBytes: 24 * 1024 * 1024,
    // Six stored references of this size, plus every note and stroke the page allows, still fit in jsonBytes (see tests).
    refEncodedBytes: 1800 * 1024,
    framesPerShot: 40,
    textChars: 80,
    shots: 24,
    strokesPerShot: 1500,
    pointsPerStroke: 4000,
    totalPoints: 150000,
    notesPerShot: 100,
    noteChars: 500,
    messageChars: 1000,
    nameChars: 60,
    fileNameChars: 120,
    brushMin: 1,
    brushMax: 80,
    refs: 6,
    refBytes: 10 * 1024 * 1024,
    refSide: 4096,
    refPixels: 12 * 1024 * 1024,
    displaySide: 1600
  }
  var LICENSES = ['unspecified', 'project-only', 'CC0-1.0', 'CC-BY-4.0', 'CC-BY-SA-4.0']
  var TOOLS = ['pen', 'line', 'rect', 'arrow', 'text', 'eraser']
  var REF_TYPES = ['image/png', 'image/jpeg', 'image/webp']

  // Control, bidi-override and zero-width characters. Tab and newline are allowed only where stated.
  // U+200D (zero width joiner) is allowed only inside an emoji or script sequence, see joinersOk. The other zero-width
  // marks, bidi controls and the byte order mark are never allowed in text.
  // Patterns are built from #XXXX placeholders so the control ranges stay readable without literal control escapes.
  function uRx(src) {
    return new RegExp(src.replace(/#([0-9A-F]{4})/g, '\\u$1'))
  }
  var BAD_CHARS = uRx('[#0000-#001F#007F-#009F#200B#200C#200E#200F#202A-#202E#2066-#2069#FEFF]')
  var BAD_CHARS_TEXT = uRx('[#0000-#0008#000B-#001F#007F-#009F#200B#200C#200E#200F#202A-#202E#2066-#2069#FEFF]')
  var BAD_CHARS_G = new RegExp(BAD_CHARS.source, 'g')
  var BAD_CHARS_TEXT_G = new RegExp(BAD_CHARS_TEXT.source, 'g')
  var BAD_NAME = uRx('[#0000-#001F#007F-#009F#200B-#200F#202A-#202E#2066-#2069#FEFF<>:"/\\\\|?*]')
  var MARKUP = /<\s*\/?\s*[a-z!?]|javascript\s*:|data\s*:\s*text\/html/i
  var COLOR = /^#[0-9a-fA-F]{6}$/

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v
  }
  function round1(v) {
    return Math.round(v * 10) / 10
  }

  // ---- coordinates --------------------------------------------------------------------------------------------
  // The canvas is W x H image pixels shown at any CSS size. Every pointer position is mapped through the live
  // bounding rect, so drawing lands on the same image pixel at any screen width.
  function toImagePoint(clientX, clientY, rect, w, h) {
    if (!rect || !(rect.width > 0) || !(rect.height > 0)) return { x: 0, y: 0 }
    return {
      x: round1(clamp(((clientX - rect.left) / rect.width) * w, 0, w)),
      y: round1(clamp(((clientY - rect.top) / rect.height) * h, 0, h))
    }
  }
  function toPercent(x, y, w, h) {
    return { left: (x / w) * 100, top: (y / h) * 100 }
  }
  function toClientPoint(x, y, rect, w, h) {
    return { x: rect.left + (x / w) * rect.width, y: rect.top + (y / h) * rect.height }
  }
  // Pixel size of a brush stroke on screen, for cursor previews.
  function displayScale(rect, w) {
    return rect && rect.width > 0 ? rect.width / w : 1
  }
  function fitContain(srcW, srcH, dstW, dstH) {
    if (!(srcW > 0 && srcH > 0 && dstW > 0 && dstH > 0)) return { x: 0, y: 0, w: 0, h: 0 }
    var s = Math.min(dstW / srcW, dstH / srcH)
    var w = srcW * s
    var h = srcH * s
    return { x: (dstW - w) / 2, y: (dstH - h) / 2, w: w, h: h }
  }
  // Drops points closer than minDist to the previous kept point; caps the length.
  function addPoint(points, p, minDist, maxPoints) {
    if (points.length >= maxPoints) return false
    var last = points[points.length - 1]
    if (last) {
      var dx = p[0] - last[0]
      var dy = p[1] - last[1]
      if (dx * dx + dy * dy < minDist * minDist) return false
    }
    points.push(p)
    return true
  }

  // ---- colour -------------------------------------------------------------------------------------------------
  function hexToRgb(hex) {
    if (!COLOR.test(hex)) return null
    return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]
  }
  function luminance(hex) {
    var rgb = hexToRgb(hex)
    if (!rgb) return 0
    var c = rgb.map(function (v) {
      var s = v / 255
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
    })
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
  }
  function contrastRatio(a, b) {
    var la = luminance(a)
    var lb = luminance(b)
    var hi = Math.max(la, lb)
    var lo = Math.min(la, lb)
    return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100
  }

  // ---- file names ---------------------------------------------------------------------------------------------
  // Returns a reason string when the name is unsafe, otherwise ''.
  function hostileFileName(name) {
    if (typeof name !== 'string' || name.length === 0) return 'empty file name'
    if (name.length > LIMITS.fileNameChars) return 'file name too long'
    if (BAD_NAME.test(name)) return 'file name has forbidden characters'
    if (name === '.' || name === '..' || name.indexOf('..') !== -1) return 'file name has ".."'
    if (/^\s|\s$|\.$/.test(name)) return 'file name starts or ends with a space or dot'
    if (/^(con|prn|aux|nul|com\d|lpt\d)(\..*)?$/i.test(name)) return 'reserved file name'
    return ''
  }
  function extensionOf(name) {
    var i = name.lastIndexOf('.')
    return i < 0 ? '' : name.slice(i + 1).toLowerCase()
  }
  // Slug for the file names this page writes. ASCII only so every OS accepts it.
  function slug(text, fallback) {
    var s = String(text == null ? '' : text)
      .normalize('NFKD')
      .replace(/[^A-Za-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .toLowerCase()
      .slice(0, 24)
    return s || fallback
  }
  function dateStamp(d) {
    var p = function (n) {
      return (n < 10 ? '0' : '') + n
    }
    return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate())
  }
  // kind: paintover.png | overlay.png | feedback.json
  function exportName(author, shotId, kind, date) {
    var who = slug(author, 'designer')
    var day = dateStamp(date || new Date())
    var base = shotId ? who + '_' + slug(shotId, 'shot') : who
    return 'iwbam-art_' + base + '_' + kind.split('.')[0] + '_' + day + '.' + kind.split('.')[1]
  }

  // ---- image sniffing -----------------------------------------------------------------------------------------
  // Reads the real type and size from the file header. The extension and the declared MIME type are never trusted.
  function sniffImage(b) {
    if (!b || b.length < 24) return null
    // PNG
    if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a) {
      if (!(b[12] === 0x49 && b[13] === 0x48 && b[14] === 0x44 && b[15] === 0x52)) return null
      return { type: 'image/png', width: u32be(b, 16), height: u32be(b, 20) }
    }
    // JPEG: walk segments to a start-of-frame marker
    if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
      var i = 2
      var orientation = 1
      while (i + 9 < b.length) {
        if (b[i] !== 0xff) {
          i++
          continue
        }
        var m = b[i + 1]
        if (m === 0xff) {
          i++
          continue
        }
        if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) {
          i += 2
          continue
        }
        var len = (b[i + 2] << 8) | b[i + 3]
        if (m === 0xe1) orientation = exifOrientation(b, i + 4, Math.min(b.length, i + 2 + len)) || orientation
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
          return { type: 'image/jpeg', height: (b[i + 5] << 8) | b[i + 6], width: (b[i + 7] << 8) | b[i + 8], orientation: orientation }
        }
        if (len < 2) return null
        i += 2 + len
      }
      return null
    }
    // WebP
    if (
      b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 &&
      b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50
    ) {
      var tag = String.fromCharCode(b[12], b[13], b[14], b[15])
      if (tag === 'VP8X') {
        return { type: 'image/webp', width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) }
      }
      if (tag === 'VP8 ') {
        if (b.length < 30 || b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return null
        return { type: 'image/webp', width: (b[26] | (b[27] << 8)) & 0x3fff, height: (b[28] | (b[29] << 8)) & 0x3fff }
      }
      if (tag === 'VP8L') {
        if (b[20] !== 0x2f) return null
        var bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] * 16777216)
        return { type: 'image/webp', width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 }
      }
    }
    return null
  }
  // EXIF Orientation (1 to 8) from an APP1 segment whose payload spans [start, end), or 0 when there is none.
  function exifOrientation(b, start, end) {
    if (end - start < 22 || b[start] !== 0x45 || b[start + 1] !== 0x78 || b[start + 2] !== 0x69 || b[start + 3] !== 0x66 || b[start + 4] !== 0 || b[start + 5] !== 0) return 0
    var t = start + 6
    var le = b[t] === 0x49 && b[t + 1] === 0x49
    if (!le && !(b[t] === 0x4d && b[t + 1] === 0x4d)) return 0
    var u16 = function (o) { return le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1] }
    var u32 = function (o) { return le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16)) + b[o + 3] * 16777216 : b[o] * 16777216 + ((b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) }
    if (u16(t + 2) !== 42) return 0
    var ifd = t + u32(t + 4)
    if (ifd + 2 > end) return 0
    var n = Math.min(u16(ifd), 64)
    for (var k = 0; k < n; k++) {
      var e = ifd + 2 + k * 12
      if (e + 12 > end) return 0
      if (u16(e) === 0x0112) {
        var v = u16(e + 8)
        return u16(e + 2) === 3 && u32(e + 4) === 1 && v >= 1 && v <= 8 ? v : 0
      }
    }
    return 0
  }
  // Browsers show a JPEG upright, so its decoded size is the header size with width and height swapped for the four
  // EXIF orientations that turn the picture on its side (5 to 8). Everything else must match the header exactly.
  function sameDecodedSize(info, width, height) {
    if (!info) return false
    if (width === info.width && height === info.height) return true
    return info.type === 'image/jpeg' && info.orientation >= 5 && info.orientation <= 8 && width === info.height && height === info.width
  }
  function u32be(b, o) {
    return b[o] * 16777216 + ((b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3])
  }
  // Returns '' when the image may be decoded, otherwise the reason.
  function checkImage(info, bytes, name) {
    var bad = hostileFileName(name)
    if (bad) return bad
    if (!info) return 'not a PNG, JPEG or WebP image'
    if (REF_TYPES.indexOf(info.type) < 0) return 'unsupported image type'
    if (bytes > LIMITS.refBytes) return 'file larger than 10 MB'
    if (!(info.width > 0 && info.height > 0)) return 'image has no size'
    if (info.width > LIMITS.refSide || info.height > LIMITS.refSide) return 'image side longer than 4096 px'
    if (info.width * info.height > LIMITS.refPixels) return 'image has more than 12 million pixels'
    return ''
  }

  function base64ToBytes(b64) {
    if (typeof Buffer !== 'undefined') return new Uint8Array(Buffer.from(b64, 'base64'))
    var bin = atob(b64)
    var out = new Uint8Array(bin.length)
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
    return out
  }
  function bytesToBase64(bytes) {
    if (typeof Buffer !== 'undefined') return Buffer.from(bytes).toString('base64')
    var s = ''
    for (var i = 0; i < bytes.length; i += 8192) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192))
    return btoa(s)
  }
  // Two 32-bit FNV-1a passes (different seeds) -> 16 hex digits. An integrity tag, not a security hash.
  function hashBytes(bytes) {
    var a = 0x811c9dc5
    var b = 0x01000193 ^ 0xa5a5a5a5
    for (var i = 0; i < bytes.length; i++) {
      a = Math.imul(a ^ bytes[i], 0x01000193) >>> 0
      b = Math.imul(b ^ bytes[i], 0x85ebca6b) >>> 0
    }
    var h = function (n) { return ('00000000' + n.toString(16)).slice(-8) }
    return h(a) + h(b)
  }

  // ---- feedback schema ----------------------------------------------------------------------------------------
  function isPlain(v) {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) return false
    var p = Object.getPrototypeOf(v)
    return p === Object.prototype || p === null
  }
  function exactKeys(obj, required, optional, path, errs) {
    var keys = Object.keys(obj)
    for (var i = 0; i < keys.length; i++) {
      if (required.indexOf(keys[i]) < 0 && optional.indexOf(keys[i]) < 0) errs.push(path + ': unknown key "' + safeKey(keys[i]) + '"')
    }
    for (var j = 0; j < required.length; j++) {
      if (!Object.prototype.hasOwnProperty.call(obj, required[j])) errs.push(path + ': missing "' + required[j] + '"')
    }
  }
  function safeKey(k) {
    return String(k).replace(/[^\w.-]/g, '?').slice(0, 30)
  }
  // A joiner must sit between two visible non-ASCII characters (emoji, or letters of a joining script). A joiner at the
  // start or end, doubled, or next to a space or an ASCII letter is only a way to hide or split text.
  function joinable(cp) {
    if (cp < 0x80 || cp === 0x200d) return false
    if (cp <= 0x9f || cp === 0xa0 || cp === 0x1680 || (cp >= 0x2000 && cp <= 0x200f)) return false
    if (cp === 0x2028 || cp === 0x2029 || cp === 0x202f || cp === 0x205f || cp === 0x3000) return false
    if ((cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069) || cp === 0xfeff) return false
    return true
  }
  function joinersOk(v) {
    if (v.indexOf('\u200d') < 0) return true
    var cps = Array.from(v).map(function (c) { return c.codePointAt(0) })
    for (var i = 0; i < cps.length; i++) {
      if (cps[i] === 0x200d && !(i > 0 && i < cps.length - 1 && joinable(cps[i - 1]) && joinable(cps[i + 1]))) return false
    }
    return true
  }
  function badText(v, allowNewline) {
    return (allowNewline ? BAD_CHARS_TEXT : BAD_CHARS).test(v) || !joinersOk(v)
  }
  function str(v, max, path, errs, allowNewline) {
    if (typeof v !== 'string') {
      errs.push(path + ': must be text')
      return ''
    }
    if (v.length > max) errs.push(path + ': longer than ' + max + ' characters')
    if (badText(v, allowNewline)) errs.push(path + ': contains control characters')
    if (MARKUP.test(v)) errs.push(path + ': contains HTML markup or a script link')
    return v
  }
  function num(v, lo, hi, path, errs) {
    if (typeof v !== 'number' || !isFinite(v) || v < lo || v > hi) {
      errs.push(path + ': must be a number from ' + lo + ' to ' + hi)
      return lo
    }
    return v
  }
  function int(v, lo, hi, path, errs) {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < lo || v > hi) {
      errs.push(path + ': must be a whole number from ' + lo + ' to ' + hi)
      return lo
    }
    return v
  }
  function color(v, path, errs) {
    if (typeof v !== 'string' || !COLOR.test(v)) {
      errs.push(path + ': must look like #rrggbb')
      return '#000000'
    }
    return v.toLowerCase()
  }

  // registry: { datasetId, paletteKeys:[key], skins:[{id,keep}], shots:[{id,skin,width,height,hash}] }
  // Returns { ok, errors, value }. `value` is a rebuilt copy that only holds validated fields.
  function validateFeedback(raw, registry) {
    var errs = []
    var out = { shots: [], palettes: {}, references: [] }
    if (!isPlain(raw)) return { ok: false, errors: ['file is not a feedback object'], value: null }
    exactKeys(raw, ['format', 'version', 'datasetId', 'createdAt', 'author', 'shots'], ['palettes', 'references', 'message'], 'file', errs)
    if (raw.format !== FORMAT) errs.push('format: not an Art Studio feedback file')
    if (raw.version !== VERSION) errs.push('version: only version ' + VERSION + ' is supported')
    if (raw.datasetId !== registry.datasetId) errs.push('datasetId: file was made on a different screenshot set')
    out.datasetId = registry.datasetId
    var created = str(raw.createdAt, 40, 'createdAt', errs)
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(created) || isNaN(Date.parse(created))) errs.push('createdAt: must be an ISO UTC time')
    out.createdAt = created
    out.message = raw.message === undefined ? '' : str(raw.message, LIMITS.messageChars, 'message', errs, true)

    if (!isPlain(raw.author)) errs.push('author: must be an object')
    else {
      exactKeys(raw.author, ['name', 'license'], [], 'author', errs)
      out.author = { name: str(raw.author.name, LIMITS.nameChars, 'author.name', errs), license: raw.author.license }
      if (LICENSES.indexOf(raw.author.license) < 0) errs.push('author.license: not an allowed licence')
    }

    var palKeys = registry.paletteKeys.map(function (k) {
      return typeof k === 'string' ? k : k.key
    })
    var skinById = {}
    registry.skins.forEach(function (s) {
      skinById[s.id] = s
    })
    var shotById = {}
    registry.shots.forEach(function (s) {
      shotById[s.id] = s
    })

    if (raw.palettes !== undefined) {
      if (!isPlain(raw.palettes)) errs.push('palettes: must be an object')
      else {
        Object.keys(raw.palettes).forEach(function (skin) {
          var p = raw.palettes[skin]
          var path = 'palettes.' + safeKey(skin)
          if (!Object.prototype.hasOwnProperty.call(skinById, skin)) return void errs.push(path + ': unknown skin')
          if (skinById[skin].keep || skinById[skin].noPalette) return void errs.push(path + ': this skin is kept as is and cannot take palette edits')
          if (!isPlain(p)) return void errs.push(path + ': must be an object')
          exactKeys(p, palKeys, [], path, errs)
          var clean = {}
          palKeys.forEach(function (k) {
            clean[k] = color(p[k], path + '.' + k, errs)
          })
          out.palettes[skin] = clean
        })
      }
    }

    if (!Array.isArray(raw.shots)) errs.push('shots: must be a list')
    else {
      if (raw.shots.length > LIMITS.shots) errs.push('shots: too many')
      var seen = {}
      var total = 0
      raw.shots.slice(0, LIMITS.shots).forEach(function (s, si) {
        var path = 'shots[' + si + ']'
        if (!isPlain(s)) return void errs.push(path + ': must be an object')
        exactKeys(s, ['id', 'imageHash', 'width', 'height', 'strokes', 'notes'], ['frames'], path, errs)
        var known = typeof s.id === 'string' && Object.prototype.hasOwnProperty.call(shotById, s.id) ? shotById[s.id] : null
        if (!known) return void errs.push(path + ': unknown screenshot')
        if (seen[s.id]) errs.push(path + ': screenshot listed twice')
        seen[s.id] = true
        if (s.imageHash !== known.hash) errs.push(path + ': screenshot image changed since this file was made')
        if (s.width !== known.width || s.height !== known.height) errs.push(path + ': size does not match the screenshot')
        var shot = { id: known.id, imageHash: known.hash, width: known.width, height: known.height, strokes: [], notes: [], frames: [] }
        if (s.frames !== undefined) {
          if (!Array.isArray(s.frames) || s.frames.length > LIMITS.framesPerShot) errs.push(path + '.frames: must be a list of at most ' + LIMITS.framesPerShot)
          else s.frames.forEach(function (f, fi) {
            var fp = path + '.frames[' + fi + ']'
            if (!isPlain(f)) return void errs.push(fp + ': must be an object')
            exactKeys(f, ['x', 'y', 'w', 'h', 'label'], [], fp, errs)
            var fx = num(f.x, 0, known.width, fp + '.x', errs)
            var fy = num(f.y, 0, known.height, fp + '.y', errs)
            shot.frames.push({ x: fx, y: fy, w: num(f.w, 1, known.width, fp + '.w', errs), h: num(f.h, 1, known.height, fp + '.h', errs), label: str(f.label, 40, fp + '.label', errs) })
          })
        }
        if (!Array.isArray(s.strokes)) errs.push(path + '.strokes: must be a list')
        else {
          if (s.strokes.length > LIMITS.strokesPerShot) errs.push(path + '.strokes: too many')
          s.strokes.slice(0, LIMITS.strokesPerShot).forEach(function (st, ki) {
            var sp = path + '.strokes[' + ki + ']'
            if (!isPlain(st)) return void errs.push(sp + ': must be an object')
            exactKeys(st, ['tool', 'color', 'size', 'points'], ['text'], sp, errs)
            if (TOOLS.indexOf(st.tool) < 0) errs.push(sp + '.tool: unknown tool')
            var clean = {
              tool: st.tool,
              color: color(st.color, sp + '.color', errs),
              size: num(st.size, LIMITS.brushMin, LIMITS.brushMax, sp + '.size', errs),
              points: []
            }
            if (st.tool === 'text') clean.text = str(st.text, LIMITS.textChars, sp + '.text', errs)
            else if (st.text !== undefined) errs.push(sp + ': only text strokes carry text')
            if (!Array.isArray(st.points) || st.points.length < 1) errs.push(sp + '.points: needs at least one point')
            else {
              var shape = st.tool === 'line' || st.tool === 'rect' || st.tool === 'arrow'
              if ((shape && st.points.length !== 2) || (st.tool === 'text' && st.points.length !== 1)) errs.push(sp + '.points: a ' + st.tool + ' has the wrong number of points')
              if (st.points.length > LIMITS.pointsPerStroke) errs.push(sp + '.points: too many')
              total += st.points.length
              st.points.slice(0, LIMITS.pointsPerStroke).forEach(function (pt, pi) {
                if (!Array.isArray(pt) || pt.length !== 2) return void errs.push(sp + '.points[' + pi + ']: must be [x, y]')
                clean.points.push([num(pt[0], 0, known.width, sp + '.points[' + pi + '][0]', errs), num(pt[1], 0, known.height, sp + '.points[' + pi + '][1]', errs)])
              })
              if (errs.length > 40) return
            }
            shot.strokes.push(clean)
          })
        }
        if (!Array.isArray(s.notes)) errs.push(path + '.notes: must be a list')
        else {
          if (s.notes.length > LIMITS.notesPerShot) errs.push(path + '.notes: too many')
          s.notes.slice(0, LIMITS.notesPerShot).forEach(function (n, ni) {
            var np = path + '.notes[' + ni + ']'
            if (!isPlain(n)) return void errs.push(np + ': must be an object')
            exactKeys(n, ['n', 'x', 'y', 'text'], [], np, errs)
            var num_ = int(n.n, 1, LIMITS.notesPerShot, np + '.n', errs)
            if (num_ !== ni + 1) errs.push(np + '.n: notes must be numbered 1, 2, 3 in order')
            shot.notes.push({
              n: ni + 1,
              x: num(n.x, 0, known.width, np + '.x', errs),
              y: num(n.y, 0, known.height, np + '.y', errs),
              text: str(n.text, LIMITS.noteChars, np + '.text', errs, true)
            })
          })
        }
        out.shots.push(shot)
      })
      if (total > LIMITS.totalPoints) errs.push('shots: more than ' + LIMITS.totalPoints + ' drawing points in total')
    }

    if (raw.references !== undefined) {
      if (!Array.isArray(raw.references)) errs.push('references: must be a list')
      else {
        if (raw.references.length > LIMITS.refs) errs.push('references: too many')
        raw.references.slice(0, LIMITS.refs).forEach(function (r, ri) {
          var rp = 'references[' + ri + ']'
          if (!isPlain(r)) return void errs.push(rp + ': must be an object')
          exactKeys(r, ['name', 'type', 'width', 'height', 'bytes', 'hash', 'data'], [], rp, errs)
          var name = str(r.name, LIMITS.fileNameChars, rp + '.name', errs)
          var bad = hostileFileName(name)
          if (bad) errs.push(rp + '.name: ' + bad)
          if (r.type !== 'image/png' && r.type !== 'image/webp') errs.push(rp + '.type: stored references are PNG or WebP')
          var dataOk = typeof r.data === 'string' && r.data.length <= Math.ceil(LIMITS.refEncodedBytes * 4 / 3) + 8 && /^[A-Za-z0-9+/]+={0,2}$/.test(r.data)
          if (!dataOk) errs.push(rp + '.data: must be base64 image data up to ' + Math.round(LIMITS.refEncodedBytes / 1024) + ' KB')
          var info = dataOk ? sniffImage(base64ToBytes(r.data)) : null
          if (dataOk && (!info || info.type !== r.type || info.width !== r.width || info.height !== r.height)) errs.push(rp + '.data: image does not match its declared type and size')
          if (typeof r.hash !== 'string' || !/^[0-9a-f]{16}$/.test(r.hash)) errs.push(rp + '.hash: must be 16 hex digits')
          else if (dataOk && info && hashBytes(base64ToBytes(r.data)) !== r.hash) errs.push(rp + '.hash: does not match the image data')
          // Stored references are always shrunk to displaySide by this page, so a larger one is not one of ours. The
          // pixel cap guards the decoder against a small file that expands to a huge bitmap. Both are checked on the size
          // read from the data itself (the declared size must match it), before anything is decoded.
          var real = info && typeof info.width === 'number' ? info : r
          if (typeof real.width === 'number' && typeof real.height === 'number') {
            if (real.width > LIMITS.displaySide || real.height > LIMITS.displaySide) errs.push(rp + ': image side longer than ' + LIMITS.displaySide + ' px')
            if (real.width * real.height > LIMITS.refPixels) errs.push(rp + ': image has more than 12 million pixels')
          }
          out.references.push({
            hash: r.hash,
            data: dataOk ? r.data : '',
            name: name,
            type: r.type,
            width: int(r.width, 1, LIMITS.displaySide, rp + '.width', errs),
            height: int(r.height, 1, LIMITS.displaySide, rp + '.height', errs),
            bytes: int(r.bytes, 1, LIMITS.refBytes, rp + '.bytes', errs)
          })
        })
      }
    }
    if (errs.length > 12) {
      var more = errs.length - 12
      errs.length = 12
      errs.push('... and ' + more + ' more problems')
    }
    var shotIds = Array.isArray(raw.shots) ? raw.shots.map(function (s) { return isPlain(s) && typeof s.id === 'string' ? s.id : '' }) : []
    return { ok: errs.length === 0, errors: errs, value: errs.length === 0 ? out : null, context: { shotIds: shotIds } }
  }

  // Exact size of a string once written as UTF-8 (a file's size is bytes, not characters).
  function utf8Length(text) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(text).length
    var n = 0
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i)
      if (c < 0x80) n += 1
      else if (c < 0x800) n += 2
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length && (text.charCodeAt(i + 1) & 0xfc00) === 0xdc00) {
        n += 4
        i++
      } else n += 3
    }
    return n
  }

  // ---- plain-language problems ----------------------------------------------------------------------------------
  // The validator writes short English errors with a path in front ("shots[0].notes[1].text: ..."). People read these
  // as a list on the page, so each is turned into Chinese that names the page and the note, with the original kept in
  // brackets for whoever has to debug it.
  var FILE_NAME_PROBLEM = {
    'empty file name': '文件名是空的',
    'file name too long': '文件名太长',
    'file name has forbidden characters': '文件名里有不能用的字符',
    'file name has ".."': '文件名里有“..”',
    'file name starts or ends with a space or dot': '文件名开头或结尾有空格或点',
    'reserved file name': '这是系统保留的文件名'
  }
  var FIELD_NAME = { text: '文字', label: '名称', x: '横向位置', y: '纵向位置', w: '宽度', h: '高度', color: '颜色', size: '粗细', tool: '工具', n: '编号', name: '文件名', data: '图片数据', hash: '校验码', type: '类型', width: '宽', height: '高', bytes: '大小', points: '点' }
  var PROBLEM_TEXT = [
    [/contains control characters/, '含有看不见的控制字符,请删掉再重新输入'],
    [/contains HTML markup or a script link/, '含有网页标签或脚本链接(尖括号和“javascript:”不能用)'],
    [/longer than (\d+) characters/, '太长了,最多 $1 个字'],
    [/must be a number from (\S+) to (\S+)/, '数值超出范围,应在 $1 到 $2 之间'],
    [/must be a whole number from (\S+) to (\S+)/, '必须是整数,应在 $1 到 $2 之间'],
    [/must look like #rrggbb/, '颜色要写成 #rrggbb 这种样子'],
    [/unknown screenshot/, '文件里有这个批注台不认识的截图'],
    [/screenshot image changed since this file was made/, '这一页的截图在文件做好之后换过了,批注的位置可能对不上'],
    [/size does not match the screenshot/, '截图尺寸和文件里记的不一样'],
    [/screenshot listed twice/, '同一页出现了两次'],
    [/different screenshot set/, '这个文件是用另一批截图做的,不能导入这里'],
    [/not an Art Studio feedback file/, '这不是美术批注台导出的反馈文件'],
    [/only version/, '文件版本不支持'],
    [/unknown key "([^"]*)"/, '多出一个不认识的项目“$1”,文件可能被改过'],
    [/missing "([^"]*)"/, '缺少“$1”,文件可能不完整'],
    [/this skin is kept as is/, '这个皮肤是保留版,不能提配色'],
    [/unknown skin/, '不认识这个皮肤'],
    [/not an allowed licence/, '授权选项不在可选范围内'],
    [/notes must be numbered/, '备注编号必须按 1、2、3 的顺序'],
    [/unknown tool/, '不认识的画笔类型'],
    [/wrong number of points/, '点的数量不对'],
    [/needs at least one point/, '至少要有一个点'],
    [/must be \[x, y\]/, '每个点要写成 [x, y]'],
    [/only text strokes carry text/, '只有文字笔画才能带文字'],
    [/stored references are PNG or WebP/, '保存的参考图只能是 PNG 或 WebP'],
    [/must be base64 image data up to (\d+) KB/, '图片数据不对,或者超过 $1 KB'],
    [/image does not match its declared type and size/, '图片内容和文件里写的类型、尺寸对不上,已拒绝'],
    [/must be 16 hex digits|does not match the image data/, '图片校验码对不上,文件可能被改过'],
    [/image side longer than (\d+) px/, '图片边长超过 $1 像素'],
    [/image has more than 12 million pixels/, '图片像素超过 1200 万'],
    [/more than (\d+) drawing points in total/, '全部页面的笔画太多了(超过 $1 个点)'],
    [/too many/, '数量太多了'],
    [/must be (an object|a list|text)/, '格式不对'],
    [/must be an ISO UTC time/, '时间格式不对']
  ]
  function describeProblem(rest) {
    for (var i = 0; i < PROBLEM_TEXT.length; i++) {
      var m = PROBLEM_TEXT[i][0].exec(rest)
      if (m) return rest.replace(PROBLEM_TEXT[i][0], PROBLEM_TEXT[i][1]).replace(/\$(\d)/g, function (_x, d) { return m[Number(d)] })
    }
    return ''
  }
  // Where in the file the problem is, in words.
  function describePlace(path, registry, context) {
    var parts = []
    var shot = /^shots\[(\d+)\]/.exec(path)
    if (shot) {
      var idx = Number(shot[1])
      var id = context && context.shotIds ? context.shotIds[idx] : ''
      var meta = null
      registry.shots.forEach(function (x) { if (x.id === id) meta = x })
      var skin = null
      if (meta) registry.skins.forEach(function (x) { if (x.id === meta.skin) skin = x })
      parts.push('第 ' + (idx + 1) + ' 项批注' + (meta ? '(' + (skin ? skin.label + ' ' : '') + meta.pageLabel + ')' : ''))
    }
    var m
    if ((m = /\.notes\[(\d+)\]/.exec(path))) parts.push('第 ' + (Number(m[1]) + 1) + ' 条备注')
    else if ((m = /\.frames\[(\d+)\]/.exec(path))) parts.push('第 ' + (Number(m[1]) + 1) + ' 个布局框')
    else if ((m = /\.strokes\[(\d+)\]/.exec(path))) parts.push('第 ' + (Number(m[1]) + 1) + ' 笔')
    else if (/\.notes$/.test(path)) parts.push('备注列表')
    else if (/\.frames$/.test(path)) parts.push('布局框列表')
    else if (/\.strokes$/.test(path)) parts.push('笔画列表')
    if ((m = /^references\[(\d+)\]/.exec(path))) parts.push('第 ' + (Number(m[1]) + 1) + ' 张参考图')
    if ((m = /^palettes\.(.+?)(\.|$)/.exec(path))) {
      var ps = null
      registry.skins.forEach(function (x) { if (x.id === m[1]) ps = x })
      parts.push('配色(' + (ps ? ps.label : m[1]) + ')')
    }
    if (path === 'author.name') parts.push('署名')
    else if (path === 'author.license' || path === 'author') parts.push('署名和授权')
    else if (path === 'message') parts.push('想对主人说的话')
    else if (path === 'createdAt') parts.push('文件时间')
    else if (path === 'datasetId') parts.push('截图组')
    else if (path === 'format' || path === 'version') parts.push('文件头')
    else {
      var field = /\.([A-Za-z]+)(\[\d+\])*$/.exec(path)
      if (field && FIELD_NAME[field[1]] && parts.length) parts.push(FIELD_NAME[field[1]])
    }
    return parts.join('的')
  }
  // errors: the list from validateFeedback or parseFeedbackFile; context: the `context` of that result.
  function explainErrors(errors, registry, context) {
    return errors.map(function (raw) {
      var msg = String(raw)
      var tech = '(技术信息:' + msg + ')'
      var more = /^\.\.\. and (\d+) more problems$/.exec(msg)
      if (more) return '另外还有 ' + more[1] + ' 处问题没有列出。'
      if (msg === 'file is not valid JSON') return '这不是有效的 JSON 文件,可能不完整或被改过' + tech
      var big = /^file larger than (\d+) MB$/.exec(msg)
      if (big) return '文件超过 ' + big[1] + ' MB,不能导入' + tech
      if (msg === 'file must end in .json') return '只能导入 .json 文件' + tech
      if (msg === 'file is not a feedback object') return '这个文件不是美术批注台的反馈文件' + tech
      if (FILE_NAME_PROBLEM[msg]) return '文件名不安全:' + FILE_NAME_PROBLEM[msg] + tech
      var split = /^([^:]+): ([\s\S]*)$/.exec(msg)
      var path = split ? split[1] : ''
      var text = describeProblem(split ? split[2] : msg)
      if (!text) return '文件里有一处格式不对' + (path ? '(位置 ' + path + ')' : '') + tech
      var place = describePlace(path, registry, context)
      return (place ? place + ':' : '') + text + tech
    })
  }
  function fileNameProblem(reason) {
    return FILE_NAME_PROBLEM[reason] || reason
  }

  // Parses untrusted text into a validated feedback value. File name, size, JSON and schema are all checked.
  function parseFeedbackFile(name, size, text, registry) {
    var bad = hostileFileName(name)
    if (bad) return { ok: false, errors: [bad], value: null }
    if (extensionOf(name) !== 'json') return { ok: false, errors: ['file must end in .json'], value: null }
    if (size > LIMITS.jsonBytes || text.length > LIMITS.jsonBytes || utf8Length(text) > LIMITS.jsonBytes) return { ok: false, errors: ['file larger than ' + Math.round(LIMITS.jsonBytes / 1048576) + ' MB'], value: null }
    var raw
    try {
      raw = JSON.parse(text)
    } catch {
      return { ok: false, errors: ['file is not valid JSON'], value: null }
    }
    return validateFeedback(raw, registry)
  }

  // state: { author, license, message, shots:{id:{strokes,notes}}, palettes:{skin:{...}}, refs:[{name,type,width,height,bytes}] }
  // Only screenshots that have drawings or notes are written. Palettes only for skins the friend touched.
  function buildFeedback(state, registry, now) {
    var shots = []
    registry.shots.forEach(function (s) {
      var d = state.shots[s.id]
      if (!d || (d.strokes.length === 0 && d.notes.length === 0 && !(d.frames && d.frames.length))) return
      shots.push({
        id: s.id,
        imageHash: s.hash,
        width: s.width,
        height: s.height,
        strokes: d.strokes.map(function (k) {
          var o = { tool: k.tool, color: k.color, size: k.size, points: k.points.map(function (p) { return [p[0], p[1]] }) }
          if (k.tool === 'text') o.text = clip(cleanText(k.text, true), LIMITS.textChars)
          return o
        }),
        frames: (d.frames || []).map(function (f) {
          return { x: f.x, y: f.y, w: f.w, h: f.h, label: clip(cleanText(f.label, true), 40) }
        }),
        notes: d.notes.map(function (n, i) {
          return { n: i + 1, x: n.x, y: n.y, text: clip(cleanText(n.text), LIMITS.noteChars) }
        })
      })
    })
    var palettes = {}
    Object.keys(state.palettes || {}).forEach(function (skin) {
      var sk = registry.skins.filter(function (k) { return k.id === skin })[0]
      if (sk && !sk.keep) palettes[skin] = Object.assign({}, state.palettes[skin])
    })
    var out = {
      format: FORMAT,
      version: VERSION,
      datasetId: registry.datasetId,
      createdAt: (now || new Date()).toISOString(),
      author: { name: clip(cleanText(state.author || '', true), LIMITS.nameChars), license: LICENSES.indexOf(state.license) >= 0 ? state.license : 'unspecified' },
      message: clip(cleanText(state.message || ''), LIMITS.messageChars),
      palettes: palettes,
      shots: shots,
      references: (state.refs || []).map(function (r) {
        return { name: r.name, type: r.type, width: r.width, height: r.height, bytes: r.bytes, hash: r.hash, data: r.data }
      })
    }
    return out
  }

  var LICENSE_LABEL = {
    unspecified: '还没确定',
    'project-only': '我保留版权,只授权这个游戏使用',
    'CC0-1.0': 'CC0 公共领域',
    'CC-BY-4.0': 'CC BY 4.0(署名)',
    'CC-BY-SA-4.0': 'CC BY-SA 4.0(署名,相同方式共享)'
  }
  var TOOL_LABEL = { pen: '画笔', line: '直线', rect: '方框', arrow: '箭头', text: '文字', eraser: '橡皮' }

  // A short plain-text digest of a feedback object, for chat or email. It lists notes, layout frames, typed text and
  // palette changes with coordinates in original-image pixels. Strokes are only counted: their points stay in the
  // JSON. opts.notes: extra lines printed under the header. Pure text, never markup.
  function summarizeFeedback(fb, registry, opts) {
    opts = opts || {}
    var skins = {}
    registry.skins.forEach(function (s) { skins[s.id] = s })
    var metas = {}
    registry.shots.forEach(function (s) { metas[s.id] = s })
    var L = []
    var px = function (v) { return String(Math.round(v)) }
    var indent = function (t, pad) { return String(t).replace(/\r?\n/g, '\n' + (pad || '      ')) }
    // Rough place on the picture, so a reader can find a coordinate without opening the image.
    var where = function (x, y, w, h) {
      var c = x < w / 3 ? 0 : x < (2 * w) / 3 ? 1 : 2
      var r = y < h / 3 ? 0 : y < (2 * h) / 3 ? 1 : 2
      if (c === 1 && r === 1) return '画面正中'
      if (c === 1) return r === 0 ? '画面上方' : '画面下方'
      if (r === 1) return c === 0 ? '画面左侧' : '画面右侧'
      return '画面' + (c === 0 ? '左' : '右') + (r === 0 ? '上' : '下')
    }
    L.push('美术批注摘要(美术批注台生成的画面建议,不是游戏改动)')
    L.push('署名:' + (fb.author.name || '(没填)'))
    L.push('授权:' + (LICENSE_LABEL[fb.author.license] || fb.author.license))
    L.push('生成时间:' + String(fb.createdAt).slice(0, 16).replace('T', ' ') + ' UTC')
    L.push('截图组:' + fb.datasetId)
    ;(opts.notes || []).forEach(function (t) { L.push(t) })
    if (fb.message) L.push('', '想对主人说的话:', '  ' + indent(fb.message, '  '))
    if (fb.shots.length === 0) L.push('', '还没有任何批注。')
    fb.shots.forEach(function (s) {
      var m = metas[s.id] || {}
      var skin = skins[m.skin]
      L.push('', '【' + (skin ? skin.label : String(m.skin || s.id)) + ' · ' + (m.pageLabel || s.id) + '】原图 ' + s.width + '×' + s.height + ',坐标都按原图像素')
      var byTool = {}
      s.strokes.forEach(function (k) { byTool[k.tool] = (byTool[k.tool] || 0) + 1 })
      var parts = []
      if (s.strokes.length) {
        parts.push('笔画 ' + s.strokes.length + ' 条(' + Object.keys(byTool).map(function (t) { return (TOOL_LABEL[t] || t) + ' ' + byTool[t] }).join('、') + ')')
      }
      if (s.frames.length) parts.push('布局框 ' + s.frames.length + ' 个')
      if (s.notes.length) parts.push('编号备注 ' + s.notes.length + ' 条')
      if (parts.length) L.push('  标注:' + parts.join(','))
      s.notes.forEach(function (n) {
        L.push('  备注 ' + n.n + '(' + where(n.x, n.y, s.width, s.height) + ',x ' + px(n.x) + ', y ' + px(n.y) + '):' + (n.text ? indent(n.text) : '(没写字)'))
      })
      s.frames.forEach(function (f) {
        L.push('  布局框「' + (f.label || '框') + '」:位于' + where(f.x + f.w / 2, f.y + f.h / 2, s.width, s.height).slice(2) + ',起点 (' + px(f.x) + ', ' + px(f.y) + '),宽 ' + px(f.w) + ',高 ' + px(f.h))
      })
      var texts = s.strokes.filter(function (k) { return k.tool === 'text' })
      texts.slice(0, 20).forEach(function (k) {
        L.push('  图上文字“' + k.text + '”(' + where(k.points[0][0], k.points[0][1], s.width, s.height) + ',x ' + px(k.points[0][0]) + ', y ' + px(k.points[0][1]) + ')')
      })
      if (texts.length > 20) L.push('  还有 ' + (texts.length - 20) + ' 条图上文字,见反馈 JSON')
    })
    var pal = []
    Object.keys(fb.palettes).forEach(function (id) {
      var skin = skins[id]
      var base = (skin && skin.defaultPalette) || {}
      var diff = []
      registry.paletteKeys.forEach(function (k) {
        var v = fb.palettes[id][k.key]
        if (v && String(v).toLowerCase() !== String(base[k.key] || '').toLowerCase()) diff.push(k.label + ' ' + v + '(原 ' + (base[k.key] || '?') + ')')
      })
      if (diff.length) pal.push('  ' + (skin ? skin.label : id) + ':' + diff.join('、'))
    })
    if (pal.length) L.push('', '配色建议(只是建议,游戏本身不会变):')
    pal.forEach(function (t) { L.push(t) })
    if (fb.references.length) {
      L.push('', '参考图 ' + fb.references.length + ' 张:' + fb.references.map(function (r) { return r.name + '(' + r.width + '×' + r.height + ')' }).join('、'))
      L.push('  图片本身不在这份摘要里,请把原图文件另外发给游戏主人。')
    }
    return L.join('\n')
  }

  // Typed text is cleaned as the person types, so what they export always passes the same checks as an import.
  // Unwanted invisible, control and bidi characters are removed (a joiner inside an emoji stays), angle brackets become
  // full-width ones and script-like prefixes lose their colon, so a label such as <Start> is kept as harmless plain text.
  // singleLine also drops tabs and line breaks.
  function cleanText(text, singleLine) {
    var t = String(text == null ? '' : text).replace(singleLine ? BAD_CHARS_G : BAD_CHARS_TEXT_G, '')
    if (!joinersOk(t)) {
      var cps = Array.from(t).map(function (c) { return c.codePointAt(0) })
      t = cps.filter(function (cp, i) {
        return cp !== 0x200d || (i > 0 && i < cps.length - 1 && joinable(cps[i - 1]) && joinable(cps[i + 1]))
      }).map(function (cp) { return String.fromCodePoint(cp) }).join('')
      // Dropping one joiner can leave its neighbour exposed (a doubled joiner), so repeat until stable.
      if (!joinersOk(t)) return cleanText(t, singleLine)
    }
    return t
      .replace(/</g, String.fromCharCode(0xff1c))
      .replace(/>/g, String.fromCharCode(0xff1e))
      .replace(/(javascript|data)(\s*):/gi, '$1$2' + String.fromCharCode(0xff1a))
  }
  // Cuts to at most n UTF-16 units without splitting a surrogate pair.
  function clip(text, n) {
    var t = String(text)
    if (t.length <= n) return t
    var c = t.charCodeAt(n - 1)
    return t.slice(0, c >= 0xd800 && c <= 0xdbff ? n - 1 : n)
  }

  function totalPoints(shots) {
    var t = 0
    Object.keys(shots).forEach(function (id) {
      shots[id].strokes.forEach(function (s) {
        t += s.points.length
      })
    })
    return t
  }

  // Undo/redo over immutable snapshots. push() is called with the state BEFORE a change.
  function createHistory(limit) {
    var past = []
    var future = []
    var cap = limit || 100
    return {
      push: function (snap) {
        past.push(snap)
        if (past.length > cap) past.shift()
        future.length = 0
      },
      undo: function (current) {
        if (past.length === 0) return null
        future.push(current)
        return past.pop()
      },
      redo: function (current) {
        if (future.length === 0) return null
        past.push(current)
        return future.pop()
      },
      canUndo: function () {
        return past.length > 0
      },
      canRedo: function () {
        return future.length > 0
      },
      size: function () {
        return past.length
      }
    }
  }

  // Radius of a numbered pin in image pixels, so exported pins read the same on any screenshot size.
  function pinRadius(w) {
    return Math.max(14, Math.round(w / 80))
  }
  // Topmost frame under the point, or -1.
  function hitFrame(frames, x, y) {
    for (var i = frames.length - 1; i >= 0; i--) {
      var f = frames[i]
      if (x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h) return i
    }
    return -1
  }
  function hitPin(notes, x, y, w) {
    var r = pinRadius(w) * 1.3
    for (var i = notes.length - 1; i >= 0; i--) {
      var dx = notes[i].x - x
      var dy = notes[i].y - y
      if (dx * dx + dy * dy <= r * r) return i
    }
    return -1
  }

  return {
    createHistory: createHistory,
    base64ToBytes: base64ToBytes,
    bytesToBase64: bytesToBase64,
    hashBytes: hashBytes,
    hitFrame: hitFrame,
    pinRadius: pinRadius,
    hitPin: hitPin,
    FORMAT: FORMAT,
    VERSION: VERSION,
    LIMITS: LIMITS,
    LICENSES: LICENSES,
    TOOLS: TOOLS,
    REF_TYPES: REF_TYPES,
    clamp: clamp,
    toImagePoint: toImagePoint,
    toPercent: toPercent,
    toClientPoint: toClientPoint,
    displayScale: displayScale,
    fitContain: fitContain,
    addPoint: addPoint,
    hexToRgb: hexToRgb,
    contrastRatio: contrastRatio,
    hostileFileName: hostileFileName,
    extensionOf: extensionOf,
    slug: slug,
    exportName: exportName,
    sniffImage: sniffImage,
    checkImage: checkImage,
    validateFeedback: validateFeedback,
    parseFeedbackFile: parseFeedbackFile,
    buildFeedback: buildFeedback,
    explainErrors: explainErrors,
    fileNameProblem: fileNameProblem,
    utf8Length: utf8Length,
    sameDecodedSize: sameDecodedSize,
    clip: clip,
    summarizeFeedback: summarizeFeedback,
    cleanText: cleanText,
    totalPoints: totalPoints
  }
})
