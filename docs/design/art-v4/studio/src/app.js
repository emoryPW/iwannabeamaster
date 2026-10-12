/* global window, document, FileReader, URL, Blob, Image, setTimeout, clearTimeout, navigator */
// Art Studio page logic. All user data reaches the DOM through textContent, value or canvas, never innerHTML.
;(function () {
  'use strict'
  var C = window.StudioCore
  var data = JSON.parse(document.getElementById('studio-data').textContent)
  var REG = data
  // The hosted page runs where the viewer blocks downloads: export copies text and shows a preview instead. Everything
  // else (drawing, notes, validation, the feedback format) is the same code as the offline page.
  var HOSTED = data.hosted === true
  var DRAFT_KEY = 'iwbam-art-studio-draft-v1'
  var BASE_COLORS = ['#e8341c', '#1b4bd1', '#101b36', '#ffffff', '#f2b705', '#1f9d55']
  var TOOL_LIST = [
    ['pen', '画笔'],
    ['line', '直线'],
    ['rect', '方框'],
    ['arrow', '箭头'],
    ['text', '文字'],
    ['frame', '布局框'],
    ['eraser', '橡皮'],
    ['note', '编号']
  ]
  var PAGE_LABEL = {}

  function $(id) {
    return document.getElementById(id)
  }
  function el(tag, props, kids) {
    var n = document.createElement(tag)
    if (props) {
      Object.keys(props).forEach(function (k) {
        if (k === 'text') n.textContent = props[k]
        else if (k === 'class') n.className = props[k]
        else if (k === 'on') Object.keys(props.on).forEach(function (ev) { n.addEventListener(ev, props.on[ev]) })
        else if (props[k] !== undefined && props[k] !== null) n.setAttribute(k, String(props[k]))
      })
    }
    ;(kids || []).forEach(function (c) {
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c)
    })
    return n
  }
  // Blob contents as an ArrayBuffer or text. The hosted page always goes through FileReader, which its viewer allows.
  function readBlob(blob, as) {
    if (!HOSTED && typeof blob[as] === 'function') return blob[as]()
    return new Promise(function (resolve, reject) {
      var fr = new FileReader()
      fr.onload = function () { resolve(fr.result) }
      fr.onerror = function () { reject(fr.error || new Error('read failed')) }
      if (as === 'text') fr.readAsText(blob)
      else fr.readAsArrayBuffer(blob)
    })
  }
  // A URL an <img> can decode for these bytes. The hosted page uses a data: URL, so it never creates a blob: URL.
  function imageSource(bytes, type) {
    if (HOSTED) return { url: 'data:' + type + ';base64,' + C.bytesToBase64(bytes), release: function () {} }
    var url = URL.createObjectURL(new Blob([bytes], { type: type }))
    return { url: url, release: function () { URL.revokeObjectURL(url) } }
  }
  function store(fn) {
    try {
      return fn(window.localStorage)
    } catch {
      return null
    }
  }

  var state = {
    shotId: null,
    tool: 'pen',
    color: BASE_COLORS[0],
    size: 6,
    view: 'draw',
    shots: {},
    palettes: {},
    refs: [],
    author: '',
    license: 'unspecified',
    message: '',
    dirty: false,
    exportedAt: null,
    draftWarned: false,
    uid: 1,
    fid: 1,
    selNote: null
  }
  var shotMeta = {}
  var skinMeta = {}
  data.shots.forEach(function (s) {
    shotMeta[s.id] = s
    PAGE_LABEL[s.page] = s.pageLabel
    state.shots[s.id] = { strokes: [], notes: [], frames: [], hist: C.createHistory(100) }
  })
  data.skins.forEach(function (s) {
    skinMeta[s.id] = s
  })

  var imgCache = {}
  function getImage(id) {
    if (!imgCache[id]) {
      imgCache[id] = shotMeta[id].blank ? Promise.resolve(null) : new Promise(function (resolve, reject) {
        var img = new Image()
        img.onload = function () { resolve(img) }
        img.onerror = function () { reject(new Error('screenshot failed to decode')) }
        img.src = shotMeta[id].dataUri
      })
    }
    return imgCache[id]
  }

  var baseCv = $('baseCv')
  var ann = $('annCv')
  var sheet = $('sheet')
  var pinLayer = $('pinLayer')
  var annCtx = ann.getContext('2d')
  var W = 1280
  var H = 800

  function cur() {
    return state.shots[state.shotId]
  }

  // ---- status -----------------------------------------------------------------------------------------------
  function say(msg, kind, problems) {
    var s = $('status')
    s.textContent = msg
    s.className = 'status' + (kind ? ' ' + kind : '')
    var ul = $('problems')
    ul.textContent = ''
    ul.hidden = !(problems && problems.length)
    ;(problems || []).forEach(function (p) {
      ul.appendChild(el('li', { text: p }))
    })
  }
  function ask(text, yesLabel, onYes, onNo) {
    $('bannerText').textContent = text
    $('bannerYes').textContent = yesLabel
    $('banner').hidden = false
    $('bannerYes').onclick = function () {
      $('banner').hidden = true
      onYes()
    }
    $('bannerNo').onclick = function () {
      $('banner').hidden = true
      if (onNo) onNo()
    }
  }

  // ---- drafts (optional convenience, never the handoff) ------------------------------------------------------
  // A draft is { draft: 1, savedAt, exportedAt, refNames, feedback }. Reference images are not stored in it (they are
  // large), so it names them and the restore banner says they have to be added again.
  var DRAFT_MAX_CHARS = 2 * 1024 * 1024
  var draftTimer = null
  var draftHintText = $('draftHint').textContent
  function markDirty() {
    state.dirty = true
    state.exportedAt = null
    clearTimeout(draftTimer)
    draftTimer = setTimeout(saveDraft, 800)
  }
  function snapshotForExport(withRefs) {
    return C.buildFeedback(
      { author: state.author, license: state.license, message: state.message, shots: state.shots, palettes: state.palettes, refs: withRefs ? state.refs : [] },
      REG
    )
  }
  function draftWarning(on) {
    var h = $('draftHint')
    h.textContent = on ? '这份草稿没有自动保存(浏览器不允许保存,或者内容太大)。关掉页面会丢失它,请尽快' + (HOSTED ? '复制摘要和反馈 JSON' : '导出反馈文件') + '。' : draftHintText
    h.classList.toggle('warn', on)
    if (on && !state.draftWarned) say(h.textContent, 'bad')
    state.draftWarned = on
  }
  function saveDraft() {
    var text = JSON.stringify({ draft: 1, savedAt: new Date().toISOString(), exportedAt: state.exportedAt, refNames: state.refs.map(function (r) { return r.name }), feedback: snapshotForExport(false) })
    var saved = text.length <= DRAFT_MAX_CHARS && store(function (ls) {
      ls.setItem(DRAFT_KEY, text)
      return true
    }) === true
    // A draft that could not be written must not leave the older one behind: restoring that later would quietly drop
    // the newest work.
    if (!saved) store(function (ls) { ls.removeItem(DRAFT_KEY) })
    draftWarning(!saved)
  }
  function dropDraft() {
    store(function (ls) { ls.removeItem(DRAFT_KEY) })
  }
  function offerDraft() {
    var text = store(function (ls) {
      return ls.getItem(DRAFT_KEY)
    })
    if (!text) return
    var res = null
    var meta = { exportedAt: null, refNames: [] }
    var errors = []
    if (text.length > C.LIMITS.jsonBytes) errors.push('file larger than ' + Math.round(C.LIMITS.jsonBytes / 1048576) + ' MB')
    else {
      try {
        var obj = JSON.parse(text)
        var fb = obj && obj.draft === 1 ? obj.feedback : obj
        if (obj && obj.draft === 1) {
          meta.exportedAt = typeof obj.exportedAt === 'string' ? obj.exportedAt : null
          meta.refNames = Array.isArray(obj.refNames) ? obj.refNames.filter(function (n) { return typeof n === 'string' }).map(function (n) { return n.slice(0, 40) }).slice(0, C.LIMITS.refs) : []
        }
        res = C.validateFeedback(fb, REG)
        if (!res.ok) errors = res.errors
      } catch {
        errors.push('file is not valid JSON')
      }
    }
    if (errors.length) {
      // Never throw away or skip a draft without telling anyone: say what is wrong and let the person decide.
      say('这个浏览器里有上次留下的草稿,但它没有通过检查,恢复不了。', 'bad', C.explainErrors(errors, REG, res && res.context))
      ask('这份草稿恢复不了(原因见上面的列表)。要把它删除吗?删除后找不回来。', '删除草稿', function () {
        dropDraft()
        say('已删除这份草稿。')
      })
      return
    }
    var count = res.value.shots.length
    if (count === 0 && res.value.palettes && Object.keys(res.value.palettes).length === 0 && !res.value.message) return
    var what = HOSTED ? '复制' : '导出'
    var refs = meta.refNames.length ? '草稿里没有参考图(' + meta.refNames.join('、') + '),恢复后要重新添加。' : ''
    ask(
      '找到这个浏览器里上次' + (meta.exportedAt ? '已经' + what + '过、之后没有再改的' : HOSTED ? '没复制出去的' : '没导出的') + '草稿(' + count + ' 页批注)。' + refs + '要恢复吗?选“取消”会删除这份草稿。草稿不等于已发送。',
      '恢复草稿',
      function () {
        applyFeedback(res.value)
        state.dirty = !meta.exportedAt
        state.exportedAt = meta.exportedAt
        say((HOSTED ? '草稿已恢复。记得复制摘要或保存合成图,再亲手发给游戏主人。' : '草稿已恢复。记得导出后再发给游戏主人。') + (meta.refNames.length ? ' 参考图要重新添加。' : ''), 'ok')
      },
      dropDraft
    )
  }

  // ---- drawing ----------------------------------------------------------------------------------------------
  function paintStroke(ctx, s) {
    ctx.save()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    ctx.lineWidth = s.size
    var erase = s.tool === 'eraser'
    if (erase) ctx.globalCompositeOperation = 'destination-out'
    ctx.strokeStyle = erase ? '#000000' : s.color
    ctx.fillStyle = erase ? '#000000' : s.color
    var p = s.points
    ctx.beginPath()
    if (s.tool === 'rect') {
      if (p.length > 1) {
        ctx.lineJoin = 'miter'
        ctx.rect(p[0][0], p[0][1], p[1][0] - p[0][0], p[1][1] - p[0][1])
        ctx.stroke()
      }
    } else if (s.tool === 'text') {
      ctx.font = '700 ' + Math.round(s.size * 3 + 10) + 'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'
      ctx.textBaseline = 'top'
      ctx.lineWidth = Math.max(2, s.size * 0.5)
      ctx.strokeStyle = '#ffffff'
      ctx.lineJoin = 'round'
      ctx.strokeText(s.text, p[0][0], p[0][1])
      ctx.fillText(s.text, p[0][0], p[0][1])
    } else if (s.tool === 'arrow') {
      if (p.length > 1) {
        var ang = Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0])
        var head = Math.max(12, s.size * 3.5)
        ctx.moveTo(p[0][0], p[0][1])
        ctx.lineTo(p[1][0], p[1][1])
        ctx.moveTo(p[1][0] - head * Math.cos(ang - 0.45), p[1][1] - head * Math.sin(ang - 0.45))
        ctx.lineTo(p[1][0], p[1][1])
        ctx.lineTo(p[1][0] - head * Math.cos(ang + 0.45), p[1][1] - head * Math.sin(ang + 0.45))
        ctx.stroke()
      }
    } else if (s.tool === 'line') {
      if (p.length > 1) {
        ctx.moveTo(p[0][0], p[0][1])
        ctx.lineTo(p[1][0], p[1][1])
        ctx.stroke()
      }
    } else if (p.length === 1) {
      ctx.arc(p[0][0], p[0][1], s.size / 2, 0, Math.PI * 2)
      ctx.fill()
    } else {
      ctx.moveTo(p[0][0], p[0][1])
      for (var i = 1; i < p.length - 1; i++) {
        var mx = (p[i][0] + p[i + 1][0]) / 2
        var my = (p[i][1] + p[i + 1][1]) / 2
        ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my)
      }
      ctx.lineTo(p[p.length - 1][0], p[p.length - 1][1])
      ctx.stroke()
    }
    ctx.restore()
  }
  function repaint(extra) {
    annCtx.clearRect(0, 0, W, H)
    cur().strokes.forEach(function (s) { paintStroke(annCtx, s) })
    if (extra) paintStroke(annCtx, extra)
  }
  function pointer(e) {
    return C.toImagePoint(e.clientX, e.clientY, ann.getBoundingClientRect(), W, H)
  }
  function snap() {
    var c = cur()
    return { frames: c.frames.map(function (f) { return { uid: f.uid, x: f.x, y: f.y, w: f.w, h: f.h, label: f.label } }), strokes: c.strokes.slice(), notes: c.notes.map(function (n) { return { uid: n.uid, x: n.x, y: n.y, text: n.text } }) }
  }
  function restore(s) {
    var c = cur()
    var texts = {}
    var labels = {}
    c.notes.forEach(function (n) { texts[n.uid] = n.text })
    c.frames.forEach(function (f) { labels[f.uid] = f.label })
    c.strokes = s.strokes
    // Text edits are not part of the history; a surviving note or layout frame keeps what was typed last.
    c.frames = s.frames.map(function (f) {
      return { uid: f.uid, x: f.x, y: f.y, w: f.w, h: f.h, label: Object.prototype.hasOwnProperty.call(labels, f.uid) ? labels[f.uid] : f.label }
    })
    c.notes = s.notes.map(function (n) {
      return { uid: n.uid, x: n.x, y: n.y, text: Object.prototype.hasOwnProperty.call(texts, n.uid) ? texts[n.uid] : n.text }
    })
    repaint()
    renderNotes()
    renderFrames()
    syncButtons()
    markDirty()
  }
  function undo() {
    var s = cur().hist.undo(snap())
    if (s) restore(s)
  }
  function redo() {
    var s = cur().hist.redo(snap())
    if (s) restore(s)
  }
  function syncButtons() {
    var h = cur().hist
    $('undoBtn').disabled = !h.canUndo()
    $('redoBtn').disabled = !h.canRedo()
  }

  var drawing = null
  ann.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    if (e.pointerType === 'touch' && $('fingerScroll').checked) return
    // The handlers below stop the browser's own focus change, so move focus to the canvas here. Keyboard undo then works
    // right after drawing, whichever control was focused before.
    try { ann.focus({ preventScroll: true }) } catch { /* optional */ }
    var p = pointer(e)
    var c = cur()
    if (state.tool === 'note') {
      e.preventDefault()
      addNote(p.x, p.y)
      return
    }
    if (state.tool === 'text') {
      var txt = C.clip(C.cleanText($('textInput').value, true).trim(), C.LIMITS.textChars)
      e.preventDefault()
      if (!txt) {
        say('先在工具栏的“文字内容”里写好要放的字,再点画面。', 'bad')
        $('textInput').focus()
        return
      }
      c.hist.push(snap())
      c.strokes.push({ tool: 'text', color: state.color, size: state.size, text: txt, points: [[p.x, p.y]] })
      repaint()
      syncButtons()
      markDirty()
      return
    }
    if (state.tool === 'frame') {
      if (c.frames.length >= C.LIMITS.framesPerShot) return void say('布局框太多了。', 'bad')
      e.preventDefault()
      try { ann.setPointerCapture(e.pointerId) } catch { /* optional */ }
      drawing = { id: e.pointerId, before: snap(), frame: { x0: p.x, y0: p.y, x: p.x, y: p.y, w: 1, h: 1 } }
      return
    }
    if (c.strokes.length >= C.LIMITS.strokesPerShot || C.totalPoints(state.shots) >= C.LIMITS.totalPoints) {
      say('这一页的笔画已经很多了。请先导出,再清空或换一页继续。', 'bad')
      return
    }
    e.preventDefault()
    try {
      ann.setPointerCapture(e.pointerId)
    } catch {
      /* capture is a convenience */
    }
    drawing = {
      id: e.pointerId,
      before: snap(),
      stroke: { tool: state.tool, color: state.tool === 'eraser' ? '#000000' : state.color, size: state.size, points: [[p.x, p.y]] }
    }
    repaint(drawing.stroke)
  })
  ann.addEventListener('pointermove', function (e) {
    var p = pointer(e)
    $('readout').textContent = '位置 x ' + Math.round(p.x) + ', y ' + Math.round(p.y) + ' (原图 ' + W + '×' + H + ')'
    if (!drawing || e.pointerId !== drawing.id) return
    if (drawing.frame) {
      var fr = drawing.frame
      fr.x = Math.min(fr.x0, p.x)
      fr.y = Math.min(fr.y0, p.y)
      fr.w = Math.max(1, Math.abs(p.x - fr.x0))
      fr.h = Math.max(1, Math.abs(p.y - fr.y0))
      renderFrames(fr)
      return
    }
    var st = drawing.stroke
    var evs = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : null
    if (!evs || evs.length === 0) evs = [e]
    if (st.tool === 'line' || st.tool === 'rect' || st.tool === 'arrow') {
      var q = pointer(evs[evs.length - 1])
      st.points[1] = [q.x, q.y]
      repaint(st)
      return
    }
    var prevLen = st.points.length
    evs.forEach(function (ev) {
      var pp = pointer(ev)
      C.addPoint(st.points, [pp.x, pp.y], 0.8, C.LIMITS.pointsPerStroke)
    })
    if (st.points.length > prevLen) {
      var from = st.points[Math.max(0, prevLen - 1)]
      annCtx.save()
      annCtx.lineCap = 'round'
      annCtx.lineJoin = 'round'
      annCtx.lineWidth = st.size
      if (st.tool === 'eraser') annCtx.globalCompositeOperation = 'destination-out'
      annCtx.strokeStyle = st.tool === 'eraser' ? '#000000' : st.color
      annCtx.beginPath()
      annCtx.moveTo(from[0], from[1])
      for (var i = prevLen; i < st.points.length; i++) annCtx.lineTo(st.points[i][0], st.points[i][1])
      annCtx.stroke()
      annCtx.restore()
    }
  })
  ann.addEventListener('pointerleave', function () {
    if (!drawing) $('readout').textContent = '位置 --'
  })
  function endStroke(e) {
    if (!drawing || e.pointerId !== drawing.id) return
    var d = drawing
    drawing = null
    if (d.frame) {
      if (d.frame.w < 8 || d.frame.h < 8) return void renderFrames()
      var fc = cur()
      fc.hist.push(d.before)
      fc.frames.push({ uid: state.fid++, x: d.frame.x, y: d.frame.y, w: d.frame.w, h: d.frame.h, label: '框 ' + (fc.frames.length + 1) })
      renderFrames()
      syncButtons()
      markDirty()
      return
    }
    var st = d.stroke
    var shape = st.tool === 'line' || st.tool === 'rect' || st.tool === 'arrow'
    if (shape && st.points.length < 2) {
      repaint()
      return
    }
    var c = cur()
    c.hist.push(d.before)
    c.strokes.push(st)
    repaint()
    syncButtons()
    markDirty()
  }
  ann.addEventListener('pointerup', endStroke)
  ann.addEventListener('pointercancel', endStroke)
  ann.addEventListener('lostpointercapture', endStroke)

  // ---- layout frames: labelled boxes whose tab can be dragged; arrow keys move the focused tab -------------------
  function renderFrames(preview) {
    var layer = $('frameLayer')
    layer.textContent = ''
    var list = cur().frames.slice()
    if (preview) list.push({ x: preview.x, y: preview.y, w: preview.w, h: preview.h, label: '', preview: true })
    list.forEach(function (f, i) {
      var box = el('div', { class: 'framebox' })
      box.style.left = (f.x / W) * 100 + '%'
      box.style.top = (f.y / H) * 100 + '%'
      box.style.width = (f.w / W) * 100 + '%'
      box.style.height = (f.h / H) * 100 + '%'
      if (!f.preview) {
        var tab = el('button', { type: 'button', class: 'frametab', text: f.label || '框', 'aria-label': '布局框 ' + (i + 1) + ' ' + f.label + '。拖动或用方向键移动,按 Delete 删除。' })
        bindFrame(tab, f)
        box.appendChild(tab)
      }
      layer.appendChild(box)
    })
    renderFrameList()
  }
  function renderFrameList() {
    var ul = $('frameList')
    ul.textContent = ''
    cur().frames.forEach(function (f, i) {
      var input = el('input', { type: 'text', maxlength: 40, 'aria-label': '布局框 ' + (i + 1) + ' 的名称' })
      input.value = f.label
      input.addEventListener('input', function () {
        var clean = C.cleanText(input.value, true)
        if (clean !== input.value) input.value = clean
        f.label = input.value
        var tabs = $('frameLayer').querySelectorAll('.frametab')
        if (tabs[i]) tabs[i].textContent = f.label || '框'
        markDirty()
      })
      ul.appendChild(el('li', { class: 'frameitem' }, [input, el('button', { type: 'button', class: 'btn small danger', text: '删除', 'aria-label': '删除布局框 ' + (i + 1), on: { click: function () { removeFrame(f) } } })]))
    })
    $('framesEmpty').hidden = cur().frames.length > 0
  }
  function removeFrame(f) {
    var c = cur()
    var i = c.frames.indexOf(f)
    if (i < 0) return
    c.hist.push(snap())
    c.frames.splice(i, 1)
    renderFrames()
    syncButtons()
    markDirty()
  }
  function bindFrame(tab, f) {
    var drag = null
    tab.addEventListener('pointerdown', function (e) {
      e.preventDefault()
      e.stopPropagation()
      try { tab.setPointerCapture(e.pointerId) } catch { /* optional */ }
      var p = pointer(e)
      drag = { id: e.pointerId, before: snap(), dx: p.x - f.x, dy: p.y - f.y, moved: false }
    })
    tab.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return
      var p = pointer(e)
      f.x = C.clamp(p.x - drag.dx, 0, W - f.w)
      f.y = C.clamp(p.y - drag.dy, 0, H - f.h)
      drag.moved = true
      var box = tab.parentNode
      box.style.left = (f.x / W) * 100 + '%'
      box.style.top = (f.y / H) * 100 + '%'
    })
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return
      var d = drag
      drag = null
      if (d.moved) {
        cur().hist.push(d.before)
        syncButtons()
        markDirty()
      }
    }
    tab.addEventListener('pointerup', end)
    tab.addEventListener('pointercancel', end)
    tab.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 1
      var dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0
      var dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0
      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault()
        removeFrame(f)
      } else if (dx || dy) {
        e.preventDefault()
        cur().hist.push(snap())
        f.x = C.clamp(f.x + dx, 0, W - f.w)
        f.y = C.clamp(f.y + dy, 0, H - f.h)
        var box = tab.parentNode
        box.style.left = (f.x / W) * 100 + '%'
        box.style.top = (f.y / H) * 100 + '%'
        syncButtons()
        markDirty()
      }
    })
  }

  // ---- notes ------------------------------------------------------------------------------------------------
  function addNote(x, y) {
    var c = cur()
    if (c.notes.length >= C.LIMITS.notesPerShot) {
      say('这一页的备注已经够多了(最多 ' + C.LIMITS.notesPerShot + ' 条)。', 'bad')
      return
    }
    c.hist.push(snap())
    var n = { uid: state.uid++, x: x, y: y, text: '' }
    c.notes.push(n)
    state.selNote = n.uid
    renderNotes()
    syncButtons()
    markDirty()
    var ta = document.querySelector('[data-note-text="' + n.uid + '"]')
    if (ta) ta.focus()
  }
  function noteIndex(uid) {
    var c = cur()
    for (var i = 0; i < c.notes.length; i++) if (c.notes[i].uid === uid) return i
    return -1
  }
  function removeNote(uid) {
    var i = noteIndex(uid)
    if (i < 0) return
    var c = cur()
    c.hist.push(snap())
    c.notes.splice(i, 1)
    renderNotes()
    syncButtons()
    markDirty()
  }
  function placePin(btn, n) {
    var pc = C.toPercent(n.x, n.y, W, H)
    btn.style.left = pc.left + '%'
    btn.style.top = pc.top + '%'
  }
  function renderNotes() {
    var c = cur()
    var list = $('notesList')
    list.textContent = ''
    pinLayer.textContent = ''
    $('notesEmpty').hidden = c.notes.length > 0
    c.notes.forEach(function (n, i) {
      var num = i + 1
      var pin = el('button', { type: 'button', class: 'pinmark' + (state.selNote === n.uid ? ' sel' : ''), text: String(num), 'aria-label': '备注 ' + num + ',位置 x ' + Math.round(n.x) + ', y ' + Math.round(n.y) + '。方向键微调,回车编辑文字。', 'data-pin': n.uid })
      placePin(pin, n)
      bindPin(pin, n)
      pinLayer.appendChild(pin)

      var ta = el('textarea', { id: 'noteText' + n.uid, maxlength: C.LIMITS.noteChars, 'aria-label': '备注 ' + num + ' 的文字', 'data-note-text': n.uid })
      ta.value = n.text
      ta.addEventListener('input', function () {
        var clean = C.cleanText(ta.value)
        if (clean !== ta.value) ta.value = clean
        n.text = ta.value
        markDirty()
      })
      ta.addEventListener('focus', function () { selectNote(n.uid) })
      var xi = coordInput('x', n, W, num, pin)
      var yi = coordInput('y', n, H, num, pin)
      var del = el('button', { type: 'button', class: 'btn small danger', text: '删除', 'aria-label': '删除备注 ' + num, on: { click: function () { removeNote(n.uid) } } })
      list.appendChild(
        el('li', { class: 'note' + (state.selNote === n.uid ? ' sel' : ''), 'data-note': n.uid }, [
          el('span', { class: 'pin', text: String(num), 'aria-hidden': 'true' }),
          el('div', { class: 'xy' }, [xi.label, yi.label, del]),
          ta
        ])
      )
    })
  }
  function selectNote(uid) {
    state.selNote = uid
    Array.prototype.forEach.call(document.querySelectorAll('[data-note]'), function (li) {
      li.classList.toggle('sel', li.getAttribute('data-note') === String(uid))
    })
    Array.prototype.forEach.call(pinLayer.children, function (p) {
      p.classList.toggle('sel', p.getAttribute('data-pin') === String(uid))
    })
  }
  function coordInput(axis, n, max, num, pin) {
    var input = el('input', { type: 'number', min: 0, max: max, step: 1, id: 'note' + axis.toUpperCase() + n.uid, 'aria-label': '备注 ' + num + ' 的 ' + axis + ' 坐标(原图像素,0 到 ' + max + ')' })
    input.value = String(Math.round(n[axis]))
    input.addEventListener('change', function () {
      var v = Number(input.value)
      if (!isFinite(v)) v = n[axis]
      var before = snap()
      n[axis] = C.clamp(Math.round(v), 0, max)
      input.value = String(n[axis])
      cur().hist.push(before)
      placePin(pin, n)
      syncButtons()
      markDirty()
    })
    return { label: el('label', null, [axis.toUpperCase() + ' 坐标', input]) }
  }
  function bindPin(pin, n) {
    var drag = null
    pin.addEventListener('pointerdown', function (e) {
      e.preventDefault()
      e.stopPropagation()
      selectNote(n.uid)
      try {
        pin.setPointerCapture(e.pointerId)
      } catch {
        /* optional */
      }
      drag = { id: e.pointerId, before: snap(), moved: false }
    })
    pin.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return
      var p = pointer(e)
      n.x = p.x
      n.y = p.y
      drag.moved = true
      placePin(pin, n)
    })
    function end(e) {
      if (!drag || e.pointerId !== drag.id) return
      var d = drag
      drag = null
      if (d.moved) {
        cur().hist.push(d.before)
        renderNotes()
        syncButtons()
        markDirty()
      } else {
        var ta = document.querySelector('[data-note-text="' + n.uid + '"]')
        if (ta) ta.focus()
      }
    }
    pin.addEventListener('pointerup', end)
    pin.addEventListener('pointercancel', end)
    pin.addEventListener('keydown', function (e) {
      var step = e.shiftKey ? 10 : 1
      var dx = e.key === 'ArrowRight' ? step : e.key === 'ArrowLeft' ? -step : 0
      var dy = e.key === 'ArrowDown' ? step : e.key === 'ArrowUp' ? -step : 0
      if (dx || dy) {
        e.preventDefault()
        cur().hist.push(snap())
        n.x = C.clamp(n.x + dx, 0, W)
        n.y = C.clamp(n.y + dy, 0, H)
        placePin(pin, n)
        var xi = $('noteX' + n.uid)
        var yi = $('noteY' + n.uid)
        if (xi) xi.value = String(Math.round(n.x))
        if (yi) yi.value = String(Math.round(n.y))
        syncButtons()
        markDirty()
      } else if (e.key === 'Enter') {
        e.preventDefault()
        var ta = document.querySelector('[data-note-text="' + n.uid + '"]')
        if (ta) ta.focus()
      }
    })
  }

  // ---- pickers ----------------------------------------------------------------------------------------------
  function chip(name, value, label, checked, tag, onChange) {
    var input = el('input', { type: 'radio', name: name, value: value })
    input.checked = checked
    input.addEventListener('change', function () { if (input.checked) onChange(value) })
    var kids = [document.createTextNode(label)]
    if (tag) kids.push(el('span', { class: 'tag', text: tag }))
    var inner = el('span', null, kids)
    return el('label', { class: 'chip' }, [input, inner])
  }
  function renderPickers() {
    var sk = $('skinChips')
    sk.textContent = ''
    data.skins.forEach(function (s) {
      sk.appendChild(chip('skin', s.id, s.keep ? '像素' : s.label, shotMeta[state.shotId].skin === s.id, s.keep ? '保留版' : '', function (id) {
        var page = shotMeta[state.shotId].page
        var target = data.shots.filter(function (x) { return x.skin === id && x.page === page })[0] || data.shots.filter(function (x) { return x.skin === id })[0]
        selectShot(target.id)
      }))
    })
    var pg = $('pageChips')
    pg.textContent = ''
    var skin = shotMeta[state.shotId].skin
    data.shots.filter(function (s) { return s.skin === skin }).forEach(function (s) {
      pg.appendChild(chip('page', s.id, s.pageLabel, s.id === state.shotId, '', selectShot))
    })
  }
  var selectToken = 0
  function selectShot(id) {
    var token = ++selectToken
    return getImage(id).then(function (img) {
      if (token !== selectToken) return
      state.shotId = id
      state.selNote = null
      var m = shotMeta[id]
      W = m.width
      H = m.height
      baseCv.width = W
      baseCv.height = H
      ann.width = W
      ann.height = H
      var bctx = baseCv.getContext('2d')
      bctx.clearRect(0, 0, W, H)
      if (img) bctx.drawImage(img, 0, 0, W, H)
      sheet.classList.toggle('blank', !img)
      sheet.style.aspectRatio = W + ' / ' + H
      sheet.style.setProperty('--w', W + 'px')
      ann.setAttribute('aria-label', '绘图区,' + skinMeta[m.skin].label + ' ' + m.pageLabel + '。用鼠标、手指或触控笔直接画。只用键盘时,请用右侧的“在画面中央添加编号备注”。')
      repaint()
      renderNotes()
      renderFrames()
      renderPickers()
      renderPalette()
      renderSwatches()
      syncButtons()
      var keep = skinMeta[m.skin].keep
      $('keepNote').hidden = !keep
      $('palCard').hidden = keep || !!skinMeta[m.skin].noPalette
    }, function () {
      say('这张截图无法显示。请重新打开文件。', 'bad')
    })
  }

  // ---- toolbar ----------------------------------------------------------------------------------------------
  function renderTools() {
    var box = $('toolChips')
    TOOL_LIST.forEach(function (t) {
      box.appendChild(chip('tool', t[0], t[1], state.tool === t[0], '', function (v) {
        state.tool = v
        ann.classList.toggle('note-mode', v === 'note')
      }))
    })
  }
  function renderSwatches() {
    var box = $('swatches')
    box.textContent = ''
    var colors = BASE_COLORS.slice()
    var sk = shotMeta[state.shotId] && skinMeta[shotMeta[state.shotId].skin]
    if (sk && !sk.keep && !sk.noPalette) {
      var pal = currentPalette(sk.id)
      ;['accent', 'paper', 'ink'].forEach(function (k) { if (colors.indexOf(pal[k]) < 0) colors.push(pal[k]) })
    }
    colors.forEach(function (col) {
      var b = el('button', { type: 'button', class: 'sw', 'aria-label': '画笔颜色 ' + col, 'aria-pressed': String(col === state.color), title: col })
      b.style.background = col
      b.addEventListener('click', function () {
        state.color = col
        Array.prototype.forEach.call(box.children, function (c) { c.setAttribute('aria-pressed', String(c === b)) })
      })
      box.appendChild(b)
    })
  }
  $('brushSize').addEventListener('input', function (e) {
    state.size = Number(e.target.value)
    $('brushVal').textContent = String(state.size)
  })
  $('undoBtn').addEventListener('click', undo)
  $('redoBtn').addEventListener('click', redo)
  $('clearBtn').addEventListener('click', function () {
    var c = cur()
    if (c.strokes.length === 0 && c.notes.length === 0 && c.frames.length === 0) {
      say('这一页本来就是空的。')
      return
    }
    c.hist.push(snap())
    c.strokes = []
    c.notes = []
    c.frames = []
    repaint()
    renderNotes()
    renderFrames()
    syncButtons()
    markDirty()
    say('已清空这一页。点“撤销”可以找回。')
  })
  $('addNoteBtn').addEventListener('click', function () {
    addNote(Math.round(W / 2), Math.round(H / 2))
  })
  $('actualSize').addEventListener('change', function (e) {
    sheet.classList.toggle('actual', e.target.checked)
  })
  $('fingerScroll').addEventListener('change', function (e) {
    ann.classList.toggle('finger-scroll', e.target.checked)
  })
  // Inputs where Ctrl+Z means "undo my typing". Radio buttons, checkboxes, sliders and the like are not in this list, so
  // the drawing history still answers while one of them has focus (a tool chip keeps focus after it is clicked).
  var TEXT_INPUTS = ['text', 'search', 'url', 'tel', 'email', 'password', 'number', 'date', 'datetime-local', 'month', 'time', 'week']
  document.addEventListener('keydown', function (e) {
    var t = e.target
    if (t && (t.isContentEditable || t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && TEXT_INPUTS.indexOf((t.getAttribute('type') || 'text').toLowerCase()) >= 0))) return
    if (!(e.ctrlKey || e.metaKey) || state.view !== 'draw') return
    var k = e.key.toLowerCase()
    if (k === 'z' && !e.shiftKey) {
      e.preventDefault()
      undo()
    } else if ((k === 'z' && e.shiftKey) || k === 'y') {
      e.preventDefault()
      redo()
    }
  })

  // ---- palette ----------------------------------------------------------------------------------------------
  function currentPalette(skin) {
    return state.palettes[skin] || skinMeta[skin].defaultPalette
  }
  function renderPalette() {
    var m = shotMeta[state.shotId]
    var sk = skinMeta[m.skin]
    var rows = $('palRows')
    rows.textContent = ''
    if (sk.keep || sk.noPalette) return
    var pal = currentPalette(sk.id)
    data.paletteKeys.forEach(function (k) {
      var input = el('input', { type: 'color', id: 'pal-' + k.key, 'aria-label': k.label })
      input.value = pal[k.key]
      var hex = el('span', { class: 'hex', text: pal[k.key] })
      input.addEventListener('input', function () {
        var next = Object.assign({}, currentPalette(sk.id))
        next[k.key] = input.value.toLowerCase()
        state.palettes[sk.id] = next
        hex.textContent = next[k.key]
        updatePreview(next)
        renderSwatches()
        markDirty()
      })
      rows.appendChild(el('div', { class: 'row' }, [input, el('label', { for: 'pal-' + k.key, text: k.label }), hex]))
    })
    updatePreview(pal)
  }
  function updatePreview(p) {
    var pv = $('pv')
    pv.style.setProperty('--pv-paper', p.paper)
    pv.style.setProperty('--pv-raised', p.raised)
    pv.style.setProperty('--pv-ink', p.ink)
    pv.style.setProperty('--pv-soft', p.inkSoft)
    pv.style.setProperty('--pv-accent', p.accent)
    pv.style.setProperty('--pv-accent-ink', p.accentInk)
    var list = $('ratios')
    list.textContent = ''
    ;[
      ['正文在纸面上', p.ink, p.paper],
      ['正文在卡片上', p.ink, p.raised],
      ['次要文字在纸面上', p.inkSoft, p.paper],
      ['按钮上的字', p.accentInk, p.accent]
    ].forEach(function (r) {
      var ratio = C.contrastRatio(r[1], r[2])
      var ok = ratio >= 4.5
      list.appendChild(el('li', { class: ok ? 'pass' : 'low', text: r[0] + ' ' + ratio.toFixed(2) + ':1 ' + (ok ? '清楚' : '偏低,建议至少 4.5') }))
    })
  }
  $('resetPal').addEventListener('click', function () {
    var sk = shotMeta[state.shotId].skin
    if (state.palettes[sk]) {
      delete state.palettes[sk]
      markDirty()
    }
    renderPalette()
    renderSwatches()
  })

  // ---- references -------------------------------------------------------------------------------------------
  var refId = 1
  function addRefFile(file) {
    var name = file.name
    if (state.refs.length >= C.LIMITS.refs) return Promise.reject(new Error('最多放 ' + C.LIMITS.refs + ' 张参考图。'))
    var bad = C.hostileFileName(name)
    if (bad) return Promise.reject(new Error('文件名不安全,已拒绝(' + C.fileNameProblem(bad) + ')。请改个简单的名字再试。'))
    if (['png', 'jpg', 'jpeg', 'webp'].indexOf(C.extensionOf(name)) < 0) return Promise.reject(new Error('只接受 PNG、JPEG、WebP 图片。SVG 和网页文件不能用。'))
    if (file.size > C.LIMITS.refBytes) return Promise.reject(new Error('图片超过 10 MB,请压缩后再传。'))
    return readBlob(file, 'arrayBuffer').then(function (buf) {
      var bytes = new Uint8Array(buf)
      var info = C.sniffImage(bytes)
      var reason = C.checkImage(info, file.size, name)
      if (reason) throw new Error('这张图不能用:' + reasonText(reason))
      var src = imageSource(bytes, info.type)
      return new Promise(function (resolve, reject) {
        var img = new Image()
        img.onload = function () {
          src.release()
          // A phone photo can carry a rotate-me flag, so the decoded size may be the header size turned on its side.
          if (!C.sameDecodedSize(info, img.naturalWidth, img.naturalHeight)) return reject(new Error('图片尺寸信息不一致,已拒绝。'))
          resolve({ img: img, w: img.naturalWidth, h: img.naturalHeight })
        }
        img.onerror = function () {
          src.release()
          reject(new Error('图片无法解码,可能已损坏。'))
        }
        img.src = src.url
      }).then(function (r) {
        var scale = Math.min(1, C.LIMITS.displaySide / Math.max(r.w, r.h))
        var cv = document.createElement('canvas')
        cv.width = Math.max(1, Math.round(r.w * scale))
        cv.height = Math.max(1, Math.round(r.h * scale))
        cv.getContext('2d').drawImage(r.img, 0, 0, cv.width, cv.height)
        return storeRef(cv, name)
      })
    })
  }
  // Re-encodes a decoded canvas (sRGB, no metadata) to PNG, or WebP when PNG is too big, and keeps it for export.
  function encodeRef(cv, tries) {
    return toBlob(cv, 'image/png').then(function (b) {
      if (b.size <= C.LIMITS.refEncodedBytes) return b
      return toBlob(cv, 'image/webp').then(function (w) {
        if (w.type === 'image/webp' && w.size <= C.LIMITS.refEncodedBytes) return w
        if (tries > 3) throw new Error('图片细节太多,缩小后仍超过 ' + Math.round(C.LIMITS.refEncodedBytes / 1024) + ' KB。请先压缩再传。')
        var small = document.createElement('canvas')
        small.width = Math.max(1, Math.round(cv.width * 0.75))
        small.height = Math.max(1, Math.round(cv.height * 0.75))
        small.getContext('2d').drawImage(cv, 0, 0, small.width, small.height)
        return encodeRef(small, (tries || 0) + 1)
      })
    })
  }
  function storeRef(cv, name) {
    return encodeRef(cv, 0).then(function (blob) {
      return readBlob(blob, 'arrayBuffer').then(function (buf) {
        var bytes = new Uint8Array(buf)
        var info = C.sniffImage(bytes)
        if (!info) throw new Error('图片重新编码失败。')
        state.refs.push({ id: refId++, name: name, type: info.type, width: info.width, height: info.height, bytes: bytes.length, hash: C.hashBytes(bytes), data: C.bytesToBase64(bytes), canvas: cv })
      })
    })
  }
  function reasonText(r) {
    var map = {
      'not a PNG, JPEG or WebP image': '内容不是 PNG、JPEG 或 WebP',
      'file larger than 10 MB': '超过 10 MB',
      'image side longer than 4096 px': '边长超过 4096 像素',
      'image has more than 12 million pixels': '像素超过 1200 万',
      'image has no size': '没有尺寸',
      'unsupported image type': '图片类型不支持'
    }
    return map[r] || C.fileNameProblem(r)
  }
  function addRefs(files) {
    var list = Array.prototype.slice.call(files)
    var chain = Promise.resolve()
    var added = 0
    var errors = []
    list.forEach(function (f) {
      chain = chain.then(function () {
        return addRefFile(f).then(function () { added++ }, function (err) { errors.push(f.name.slice(0, 40) + ':' + err.message) })
      })
    })
    return chain.then(function () {
      renderRefs()
      renderCompareOptions()
      if (added) markDirty()
      if (errors.length) say('有 ' + errors.length + ' 张图没有加入。', 'bad', errors)
      else if (added) say('已加入 ' + added + ' 张参考图。', 'ok')
    })
  }
  function renderRefs() {
    var ul = $('refList')
    ul.textContent = ''
    state.refs.forEach(function (r) {
      var cv = document.createElement('canvas')
      cv.width = r.canvas.width
      cv.height = r.canvas.height
      cv.getContext('2d').drawImage(r.canvas, 0, 0)
      cv.style.setProperty('--ar', String(r.width / r.height))
      cv.setAttribute('role', 'img')
      cv.setAttribute('aria-label', '参考图预览 ' + r.name)
      ul.appendChild(
        el('li', { class: 'ref' }, [
          cv,
          el('span', { class: 'name', text: r.name }),
          el('span', { class: 'meta', text: '导出尺寸 ' + r.width + '×' + r.height + ',' + (r.bytes / 1024 < 1024 ? Math.round(r.bytes / 1024) + ' KB' : (r.bytes / 1048576).toFixed(1) + ' MB') }),
          el('button', {
            type: 'button',
            class: 'btn small',
            text: '移除',
            'aria-label': '移除参考图 ' + r.name,
            on: {
              click: function () {
                state.refs = state.refs.filter(function (x) { return x.id !== r.id })
                renderRefs()
                renderCompareOptions()
                markDirty()
              }
            }
          })
        ])
      )
    })
  }
  $('refInput').addEventListener('change', function (e) {
    addRefs(e.target.files).then(function () { e.target.value = '' })
  })
  var drop = $('drop')
  ;['dragenter', 'dragover'].forEach(function (n) {
    drop.addEventListener(n, function (e) {
      e.preventDefault()
      drop.classList.add('over')
    })
  })
  ;['dragleave', 'drop'].forEach(function (n) {
    drop.addEventListener(n, function (e) {
      e.preventDefault()
      drop.classList.remove('over')
    })
  })
  drop.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files) addRefs(e.dataTransfer.files)
  })
  // A file dropped outside the box must not navigate the page away from unsaved work.
  window.addEventListener('dragover', function (e) { e.preventDefault() })
  window.addEventListener('drop', function (e) { e.preventDefault() })

  // ---- compare ----------------------------------------------------------------------------------------------
  function renderCompareOptions() {
    ;[$('cmpA'), $('cmpB')].forEach(function (sel, i) {
      var prev = sel.value
      sel.textContent = ''
      data.shots.forEach(function (s) {
        sel.appendChild(el('option', { value: 'shot:' + s.id, text: skinMeta[s.skin].label + ' ' + s.pageLabel + '(原截图)' }))
      })
      state.refs.forEach(function (r) {
        sel.appendChild(el('option', { value: 'ref:' + r.id, text: '参考图 ' + r.name }))
      })
      var want = prev || (i === 0 ? 'shot:pixel-home' : 'shot:ukiyoe-home')
      sel.value = want
      if (sel.value !== want) sel.selectedIndex = 0
    })
    if (state.view === 'cmp') renderCompare()
  }
  function sourceOf(v) {
    var parts = v.split(':')
    if (parts[0] === 'shot' && shotMeta[parts[1]]) {
      return getImage(parts[1]).then(function (img) {
        return { drawable: img, w: shotMeta[parts[1]].width, h: shotMeta[parts[1]].height, label: skinMeta[shotMeta[parts[1]].skin].label + ' ' + shotMeta[parts[1]].pageLabel }
      })
    }
    var r = state.refs.filter(function (x) { return String(x.id) === parts[1] })[0]
    if (r) return Promise.resolve({ drawable: r.canvas, w: r.width, h: r.height, label: '参考图 ' + r.name })
    return Promise.reject(new Error('missing source'))
  }
  var cmpToken = 0
  function renderCompare() {
    var token = ++cmpToken
    Promise.all([sourceOf($('cmpA').value), sourceOf($('cmpB').value)]).then(function (r) {
      if (token !== cmpToken) return
      var a = r[0]
      var b = r[1]
      var cw = 1280
      var ch = Math.max(1, Math.round((cw * a.h) / a.w))
      var ca = $('cmpCvA')
      var cb = $('cmpCvB')
      ;[ca, cb].forEach(function (cv) {
        cv.width = cw
        cv.height = ch
        cv.getContext('2d').clearRect(0, 0, cw, ch)
      })
      ca.getContext('2d').drawImage(a.drawable, 0, 0, cw, ch)
      var cx = cb.getContext('2d')
      cx.fillStyle = '#ffffff'
      cx.fillRect(0, 0, cw, ch)
      var f = C.fitContain(b.w, b.h, cw, ch)
      cx.drawImage(b.drawable, f.x, f.y, f.w, f.h)
      $('cmpPair').style.setProperty('--ar', String(cw / ch))
      $('cmp').style.setProperty('--ar', String(cw / ch))
      $('legA').textContent = '左:' + a.label
      $('legB').textContent = '右:' + b.label
    }, function () {
      say('对比用的图片无法显示。', 'bad')
    })
  }
  $('cmpA').addEventListener('change', renderCompare)
  $('cmpB').addEventListener('change', renderCompare)
  $('cmpCut').addEventListener('input', function (e) {
    $('cmpPair').style.setProperty('--cut', e.target.value + '%')
  })
  $('cmpSide').addEventListener('change', function (e) {
    $('cmp').classList.toggle('side', e.target.checked)
  })
  Array.prototype.forEach.call(document.querySelectorAll('input[name=view]'), function (r) {
    r.addEventListener('change', function () {
      if (!r.checked) return
      state.view = r.value
      $('drawView').hidden = r.value !== 'draw'
      $('cmpView').hidden = r.value !== 'cmp'
      if (r.value === 'cmp') renderCompare()
    })
  })

  // ---- export -----------------------------------------------------------------------------------------------
  function toBlob(cv, type) {
    return new Promise(function (resolve, reject) {
      cv.toBlob(function (b) {
        if (b) resolve(b)
        else reject(new Error('图片生成失败'))
      }, type)
    })
  }
  function download(blob, name) {
    if (HOSTED) throw new Error('the hosted page never downloads')
    var url = URL.createObjectURL(blob)
    var a = document.createElement('a')
    a.href = url
    a.download = name
    a.rel = 'noopener'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(function () { URL.revokeObjectURL(url) }, 60000)
  }
  function drawPin(ctx, n, num) {
    var r = C.pinRadius(W)
    ctx.save()
    ctx.beginPath()
    ctx.arc(n.x, n.y, r, 0, Math.PI * 2)
    ctx.fillStyle = '#e8341c'
    ctx.fill()
    ctx.lineWidth = Math.max(2, r / 7)
    ctx.strokeStyle = '#ffffff'
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = '700 ' + Math.round(r * 1.1) + 'px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(String(num), n.x, n.y + r * 0.05)
    ctx.restore()
  }
  function drawFrames(ctx, frames) {
    ctx.save()
    ctx.lineWidth = Math.max(2, W / 400)
    ctx.setLineDash([W / 100, W / 200])
    ctx.strokeStyle = '#1b4bd1'
    ctx.font = '700 ' + Math.round(W / 70) + 'px system-ui, "PingFang SC", "Microsoft YaHei", sans-serif'
    ctx.textBaseline = 'top'
    frames.forEach(function (f) {
      ctx.setLineDash([W / 100, W / 200])
      ctx.strokeRect(f.x, f.y, f.w, f.h)
      ctx.setLineDash([])
      ctx.fillStyle = '#1b4bd1'
      var tw = ctx.measureText(f.label || '框').width + 12
      ctx.fillRect(f.x, f.y, tw, W / 70 + 8)
      ctx.fillStyle = '#ffffff'
      ctx.fillText(f.label || '框', f.x + 6, f.y + 4)
    })
    ctx.restore()
  }
  function exportName(kind, withShot) {
    return C.exportName(state.author, withShot ? state.shotId : '', kind, new Date())
  }
  var DONE = '这个页面不会自动发送。请把下载的文件发给游戏主人。'
  function composite() {
    return getImage(state.shotId).then(function (img) {
      var cv = document.createElement('canvas')
      cv.width = W
      cv.height = H
      var ctx = cv.getContext('2d')
      if (img) ctx.drawImage(img, 0, 0, W, H)
      else {
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, W, H)
      }
      ctx.drawImage(ann, 0, 0)
      drawFrames(ctx, cur().frames)
      cur().notes.forEach(function (n, i) { drawPin(ctx, n, i + 1) })
      return cv
    })
  }
  function overlayCanvas() {
    var oc = document.createElement('canvas')
    oc.width = W
    oc.height = H
    var octx = oc.getContext('2d')
    octx.drawImage(ann, 0, 0)
    drawFrames(octx, cur().frames)
    return oc
  }
  // The feedback file as text, checked by the very code an import runs (file name, exact UTF-8 size, schema), so a file
  // this page writes is always one it can read back. Returns null (after saying why) when it fails.
  function feedbackText(withRefs, name) {
    var out = snapshotForExport(withRefs)
    var text = JSON.stringify(out)
    var bytes = C.utf8Length(text)
    var limit = C.LIMITS.jsonBytes
    if (bytes > limit) {
      var mb = function (n) { return (n / 1048576).toFixed(1) }
      say('反馈文件有 ' + mb(bytes) + ' MB,超过 ' + mb(limit) + ' MB 的上限,' + (HOSTED ? '没有复制' : '没有下载') + '(这样的文件导入不了)。' +
        (withRefs && out.references.length ? '请先在“参考图”里移除几张图,' : '') + '或者先' + (HOSTED ? '复制' : '导出') + '一部分页面,再点“清空本页”清掉已交出的页面后继续。', 'bad')
      return null
    }
    var check = C.parseFeedbackFile(name, bytes, text, REG)
    if (!check.ok) {
      say('反馈文件没有通过自检,' + (HOSTED ? '没有复制' : '没有下载') + '。', 'bad', C.explainErrors(check.errors, REG, check.context))
      return null
    }
    return { out: out, text: text, bytes: bytes }
  }
  // An export went out (a file downloaded, or text copied): the stored draft is now the same as what was exported.
  function markExported() {
    state.exportedAt = new Date().toISOString()
    clearTimeout(draftTimer)
    saveDraft()
  }
  if (!HOSTED) {
    $('exportPng').addEventListener('click', function () {
      composite().then(function (cv) {
        return toBlob(cv, 'image/png')
      }).then(function (b) {
        var name = exportName('paintover.png', true)
        download(b, name)
        say('已下载 ' + name + '(' + W + '×' + H + ')。' + DONE, 'ok')
      }, function (err) {
        say('合成图导出失败:' + err.message, 'bad')
      })
    })
    $('exportOverlay').addEventListener('click', function () {
      toBlob(overlayCanvas(), 'image/png').then(function (b) {
        var name = exportName('overlay.png', true)
        download(b, name)
        say('已下载 ' + name + '(透明背景,' + W + '×' + H + ',只有笔画和布局框,没有截图和编号)。' + DONE, 'ok')
      }, function (err) {
        say('透明覆盖层导出失败:' + err.message, 'bad')
      })
    })
    $('exportJson').addEventListener('click', function () {
      var name = exportName('feedback.json', false)
      var fb = feedbackText(true, name)
      if (!fb) return
      download(new Blob([fb.text], { type: 'application/json' }), name)
      state.dirty = false
      markExported()
      var n = fb.out.shots.length
      say('已下载 ' + name + '(' + n + ' 页批注,' + fb.out.references.length + ' 张参考图已打包在里面)。' + DONE + (state.author ? '' : ' 提示:还没有填署名。'), 'ok')
    })
  }

  // ---- hosted export: copy text, show a preview. Nothing here downloads, uploads or claims to have sent anything. ----
  var HOSTED_SEND = '这个页面不会自动发送,请亲手把它发给游戏主人。'
  var outCopy = null // what "再复制一次" copies: { text, label }
  // Result of the last hosted export, shown next to the preview or text (the top status may be scrolled out of view).
  function report(msg, kind) {
    var o = $('outStatus')
    o.textContent = msg
    o.className = 'status' + (kind ? ' ' + kind : '')
    say(msg, kind)
  }
  function showOut(title, help) {
    $('hOut').textContent = title
    $('outHelp').textContent = help
    $('outStatus').textContent = ''
    $('outStatus').className = 'status'
    $('out').hidden = false
    $('out').scrollIntoView({ block: 'start' })
    $('out').focus({ preventScroll: true })
  }
  function showText(text, select) {
    var ta = $('outText')
    ta.value = text
    $('outTextLabel').hidden = false
    if (!select) return
    ta.focus({ preventScroll: true })
    ta.select()
    try { ta.setSelectionRange(0, text.length) } catch { /* select() above is enough */ }
  }
  // Calls clipboard.writeText inside the click that asked for it. A refusal leaves the text selected for a manual copy.
  function copyOut(text, label, onCopied) {
    var failed = function () {
      showText(text, true)
      report('这里不能自动复制' + label + '。上面的文字已全部选中,请手动复制(电脑按 Ctrl+C 或 Cmd+C,手机长按后选“拷贝”)。' + HOSTED_SEND, 'bad')
    }
    var done = function () {
      report('已复制' + label + '到剪贴板。请粘贴到发给游戏主人的消息里。' + HOSTED_SEND, 'ok')
      if (onCopied) onCopied()
    }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') navigator.clipboard.writeText(text).then(done, failed)
      else failed()
    } catch {
      failed()
    }
  }
  function showImage(cv, name, title, what) {
    // A data: URL, not a blob: URL, so nothing needs revoking and the preview can be saved like any normal image.
    var img = $('outImg')
    img.src = cv.toDataURL('image/png')
    img.alt = title + ',' + cv.width + '×' + cv.height + ' 像素'
    $('outImgWrap').hidden = false
    $('outActualLabel').hidden = false
    $('outTextLabel').hidden = true
    $('outCopy').hidden = true
    outCopy = null
    showOut(title, '这个网页不能下载文件。' + what + '请在图片上长按(手机、平板)或点右键(电脑)选“存储图片”,没有这个选项就直接截图,再把图片亲手发给游戏主人。建议文件名:' + name + '。')
    report('已在这里显示' + title + ',还没有保存,也没有发给任何人。' + HOSTED_SEND)
  }
  // keepVisible: show the text in the box even when copying worked (short texts). Long ones appear only if copying fails.
  function showCopy(title, help, text, label, keepVisible, onCopied) {
    $('outImgWrap').hidden = true
    $('outActualLabel').hidden = true
    $('outTextLabel').hidden = true
    $('outCopy').hidden = false
    outCopy = { text: text, label: label, onCopied: onCopied }
    showOut(title, help)
    if (keepVisible) showText(text, false)
    copyOut(text, label, onCopied)
  }
  if (HOSTED) {
    $('outActual').addEventListener('change', function (e) {
      $('outImgWrap').classList.toggle('actual', e.target.checked)
    })
    $('outClose').addEventListener('click', function () {
      $('out').hidden = true
      $('outImg').removeAttribute('src')
      $('outText').value = ''
      outCopy = null
    })
    $('outCopy').addEventListener('click', function () {
      if (outCopy) copyOut(outCopy.text, outCopy.label, outCopy.onCopied)
    })
    $('exportPng').addEventListener('click', function () {
      composite().then(function (cv) {
        showImage(cv, exportName('paintover.png', true), '合成图(截图加批注)', '这是当前页面的截图加上你的批注和编号。')
      }, function (err) {
        say('合成图生成失败:' + err.message, 'bad')
      })
    })
    $('exportOverlay').addEventListener('click', function () {
      try {
        showImage(overlayCanvas(), exportName('overlay.png', true), '透明覆盖层', '这是只有笔画和布局框的透明图,没有截图和编号。')
      } catch (err) {
        say('透明覆盖层生成失败:' + err.message, 'bad')
      }
    })
    $('exportSummary').addEventListener('click', function () {
      // Same snapshot the JSON uses (with the reference names, so the summary can tell the owner to expect those files).
      var text = C.summarizeFeedback(snapshotForExport(true), REG)
      showCopy('批注摘要', '这是给游戏主人读的短文字,和反馈 JSON 是同一份批注。' + HOSTED_SEND, text, '批注摘要', true)
    })
    $('exportJson').addEventListener('click', function () {
      var fb = feedbackText(false, exportName('feedback.json', false))
      if (!fb) return
      var kb = Math.max(1, Math.round(fb.bytes / 1024))
      showCopy('反馈 JSON', '约 ' + kb + ' KB,包含全部页面的笔画、备注、布局框和配色,不含参考图。参考图请把原文件另外发给游戏主人。' + HOSTED_SEND, fb.text, '反馈 JSON(约 ' + kb + ' KB)', false, markExported)
    })
  }

  // ---- import -----------------------------------------------------------------------------------------------
  // Decodes stored reference images; a bad one rejects the whole import before anything changes.
  function decodeRefs(list) {
    return Promise.all(list.map(function (r) {
      var bytes = C.base64ToBytes(r.data)
      var src = imageSource(bytes, r.type)
      return new Promise(function (resolve, reject) {
        var img = new Image()
        img.onload = function () {
          src.release()
          if (img.naturalWidth !== r.width || img.naturalHeight !== r.height) return reject(new Error('参考图 ' + r.name + ' 尺寸不一致'))
          var cv = document.createElement('canvas')
          cv.width = r.width
          cv.height = r.height
          cv.getContext('2d').drawImage(img, 0, 0)
          resolve({ id: refId++, name: r.name, type: r.type, width: r.width, height: r.height, bytes: r.bytes, hash: r.hash, data: r.data, canvas: cv })
        }
        img.onerror = function () {
          src.release()
          reject(new Error('参考图 ' + r.name + ' 无法解码'))
        }
        img.src = src.url
      })
    }))
  }
  function applyFeedback(v, refs) {
    data.shots.forEach(function (s) { state.shots[s.id] = { strokes: [], notes: [], frames: [], hist: C.createHistory(100) } })
    if (refs) {
      state.refs = refs
      renderRefs()
      renderCompareOptions()
    }
    v.shots.forEach(function (s) {
      var t = state.shots[s.id]
      t.frames = s.frames.map(function (f) { return { uid: state.fid++, x: f.x, y: f.y, w: f.w, h: f.h, label: f.label } })
      t.strokes = s.strokes
      t.notes = s.notes.map(function (n) { return { uid: state.uid++, x: n.x, y: n.y, text: n.text } })
    })
    state.palettes = {}
    Object.keys(v.palettes).forEach(function (k) { state.palettes[k] = v.palettes[k] })
    state.author = v.author.name
    state.license = v.author.license
    state.message = v.message
    $('authorName').value = state.author
    $('license').value = state.license
    $('message').value = state.message
    repaint()
    renderNotes()
    renderFrames()
    renderPalette()
    renderSwatches()
    syncButtons()
    state.dirty = false
  }
  $('importInput').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0]
    e.target.value = ''
    if (!f) return
    var bad = C.hostileFileName(f.name)
    if (bad) return say('文件名不安全,已拒绝(' + C.fileNameProblem(bad) + ')。', 'bad')
    if (f.size > C.LIMITS.jsonBytes) return say('文件超过 ' + Math.round(C.LIMITS.jsonBytes / 1048576) + ' MB,已拒绝。', 'bad')
    readBlob(f, 'text').then(function (text) {
      var res = C.parseFeedbackFile(f.name, f.size, text, REG)
      if (!res.ok) return say('这个文件不能导入,当前页面没有改动。', 'bad', C.explainErrors(res.errors, REG, res.context))
      var v = res.value
      return decodeRefs(v.references).then(function (refs) {
        say('文件检查通过,等你确认。')
        ask('文件含 ' + v.shots.length + ' 页批注、' + refs.length + ' 张参考图,署名“' + v.author.name + '”。导入会替换当前页面里的全部批注和参考图。', '导入并替换', function () {
          applyFeedback(v, refs)
          say('已导入,参考图已一起恢复。', 'ok')
        })
      }, function (err) {
        say('这个文件不能导入,当前页面没有改动。', 'bad', [err.message])
      })
    }, function () {
      say('文件读取失败。', 'bad')
    })
  })

  // ---- inputs -----------------------------------------------------------------------------------------------
  $('textInput').addEventListener('input', function (e) {
    var clean = C.cleanText(e.target.value, true)
    if (clean !== e.target.value) e.target.value = clean
  })
  $('authorName').addEventListener('input', function (e) { e.target.value = C.cleanText(e.target.value, true); state.author = e.target.value; markDirty() })
  $('license').addEventListener('change', function (e) { state.license = e.target.value; markDirty() })
  $('message').addEventListener('input', function (e) { e.target.value = C.cleanText(e.target.value); state.message = e.target.value; markDirty() })
  window.addEventListener('beforeunload', function (e) {
    if (state.dirty) {
      e.preventDefault()
      e.returnValue = ''
    }
  })

  // ---- boot -------------------------------------------------------------------------------------------------
  renderTools()
  renderCompareOptions()
  $('license').value = state.license
  selectShot('ukiyoe-home').then(function () {
    document.documentElement.setAttribute('data-ready', '1')
    offerDraft()
  })
})()
