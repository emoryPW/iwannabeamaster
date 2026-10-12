// copy:review - audit, translate and review shared zh-CN copy through the local model gateway.
// Pipeline per item: Opus audit (per namespace, picks items needing work) -> Gemini Flash (xhigh) candidate
// -> Opus (medium) independent check -> apply only approved results. Max 2 retries with feedback, else keep old text.
// Usage: node scripts/copy-review.mjs [--phase audit|add|translate|report] [--ns a,b] [--key ns:key,..] [--dry]
//   --phase add --key ns:key --reason "..." [--context "..."]  queues ONE post-review correction (origin 'post-review-correction');
//   it is then run by `--phase translate --key ns:key` (Gemini candidate -> Opus check -> crash-safe apply, see scripts/lib/copy-txn.mjs).
// Resume: every translate run first reconciles interrupted applies from the live text alone (no model calls).
// Secrets: the gateway token is read from ANTHROPIC_AUTH_TOKEN and is never printed, logged or written.
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { commit, reconcile, sweepTmp, writeAtomic } from './lib/copy-txn.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// COPY_REVIEW_LOCALES / COPY_REVIEW_FILE let tests point the script at temp fixtures; unset in normal use.
const LOCALES = process.env.COPY_REVIEW_LOCALES ?? join(root, 'src/shared/locales')
export const REVIEW_FILE =
  process.env.COPY_REVIEW_FILE ?? join(root, 'docs/design/art-v4/copy-review.json')
const BASE = process.env.COPY_REVIEW_GATEWAY ?? 'http://127.0.0.1:8317'
const TRANSLATOR = 'gemini-3.8-flash-high'
const CHECKER = 'claude-opus-5-5'
const SKIP = /^$/ // skin namespaces are included: the coordinator assigned all zh text to this worker
export const DRY = process.argv.includes('--dry') // --dry: no file writes at all, no gateway-side effects
export const sha = (...p) =>
  createHash('sha256').update(p.join('\u0001')).digest('hex').slice(0, 16)

export const GUIDE = `Product: a desktop app that tracks deliberate practice hours toward a goal ("I want to be a master of X"). It records practice; it never promises expertise, never sells anything, no random rarity.
Audience: first-time users with no jargon. Tone (zh-CN): relaxed, plain, informal 你, mainland usage, quotes are “ ”, short labels, no 鸡汤, no pressure.
Glossary: Level=等级, XP=点经验, Region=区域, Outfit=装备, Camp=营地, Overworld=大地图, Skills=技能, Items=物品, Quest board=任务板.
Terms: "mastery"/goal = 目标 (or 修习目标 when naming the concept); creating a goal is 新建/创建, starting a timer is 开始计时; "level" (等级, account progress) is not "rank" and not "material grade" (材质/徽章档位). Forbidden words: 自订 基准线 盆栽 诚实页 时间块 「 」.
Hard rules: keep every {{placeholder}}, <tag> markup, ICU/number formats and punctuation intent identical; do not add or remove mechanics.`

function token() {
  const t = process.env.ANTHROPIC_AUTH_TOKEN ?? process.env.CPA_API_KEY
  if (!t) throw new Error('BLOCKER: no gateway token in env (ANTHROPIC_AUTH_TOKEN)')
  return t
}

export async function chat(model, effort, system, user, tries = 4) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`${BASE}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token()}` },
        body: JSON.stringify({
          model,
          reasoning_effort: effort,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user }
          ]
        }),
        signal: AbortSignal.timeout(240000)
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const j = await res.json()
      const text = j.choices?.[0]?.message?.content
      if (!text) throw new Error('empty response')
      return text
    } catch (e) {
      if (i === tries - 1)
        throw new Error(`gateway call failed (${model}): ${e.message}`, { cause: e })
      await new Promise((r) => setTimeout(r, 2000 * (i + 1)))
    }
  }
}

export function parseJson(text) {
  const m = text.match(/```(?:json)?\s*([\s\S]*?)```/)
  const body = m
    ? m[1]
    : text.slice(Math.min(...['{', '['].map((c) => (text.indexOf(c) < 0 ? 1e9 : text.indexOf(c)))))
  return JSON.parse(body.trim())
}

export function tokens(s) {
  const out = []
  for (const m of s.matchAll(
    /\{\{[^}]*\}\}|\$\{[^}]*\}|<\/?[0-9a-zA-Z]+\s*\/?>|%[sd]|\{[a-zA-Z0-9_]+\}/g
  ))
    out.push(m[0].replace(/\s+/g, ''))
  return out.sort()
}
export function sameTokens(a, b) {
  return JSON.stringify(tokens(a)) === JSON.stringify(tokens(b))
}

function flat(value, prefix = '', out = []) {
  if (typeof value === 'string') out.push([prefix, value])
  else for (const [k, v] of Object.entries(value)) flat(v, prefix ? `${prefix}.${k}` : k, out)
  return out
}
function setPath(obj, path, val) {
  const ks = path.split('.')
  let o = obj
  for (const k of ks.slice(0, -1)) o = o[k]
  o[ks.at(-1)] = val
}
const nsList = () =>
  readdirSync(join(LOCALES, 'en'))
    .filter((f) => f.endsWith('.json') && !SKIP.test(f))
    .map((f) => f.slice(0, -5))
    .sort()
const readNs = (lng, ns) => JSON.parse(readFileSync(join(LOCALES, lng, `${ns}.json`), 'utf8'))

function loadState() {
  return existsSync(REVIEW_FILE)
    ? JSON.parse(readFileSync(REVIEW_FILE, 'utf8'))
    : {
        models: {
          translator: TRANSLATOR,
          translatorEffort: 'xhigh',
          checker: CHECKER,
          checkerEffort: 'medium'
        },
        audit: {},
        items: {}
      }
}
const save = (s) => writeAtomic(REVIEW_FILE, JSON.stringify(s, null, 2) + '\n', { dry: DRY })

async function audit(state, only) {
  for (const ns of nsList()) {
    if (only && !only.includes(ns)) continue
    if (state.audit[ns]) continue
    const en = new Map(flat(readNs('en', ns)))
    const zh = new Map(flat(readNs('zh-CN', ns)))
    const rows = [...en].map(([k, v]) => ({ key: k, en: v, zh: zh.get(k) ?? '' }))
    const sys = `You are an independent zh-CN copy auditor.\n${GUIDE}`
    const user = `Namespace "${ns}". Audit EVERY row below. Select only rows whose Chinese actually needs improvement for a novice (mistranslation, unnatural wording, jargon, wrong term per guide, unclear action, stiff machine-translated feel, inconsistent with en meaning, promises expertise). Do NOT select rows that are already fine. Reply with JSON only: {"improve":[{"key":"...","reason":"..."}]}\n\n${JSON.stringify(rows)}`
    const res = parseJson(await chat(CHECKER, 'medium', sys, user))
    const valid = new Set(rows.map((r) => r.key))
    const improve = (res.improve ?? []).filter((x) => valid.has(x.key))
    state.audit[ns] = { audited: rows.length, selected: improve.length }
    for (const x of improve)
      state.items[`${ns}:${x.key}`] = {
        ns,
        key: x.key,
        reason: x.reason,
        origin: 'audit',
        status: 'pending',
        attempts: []
      }
    save(state)
    console.log(`audit ${ns}: ${rows.length} audited, ${improve.length} selected`)
  }
}

const zhFile = (item) => join(LOCALES, 'zh-CN', `${item.ns}.json`)
const liveZh = (item) => new Map(flat(readNs('zh-CN', item.ns))).get(item.key)
/** Locale-file I/O for one item (read the live string, atomically replace just that key). */
const localeIo = (state, item) => ({
  read: () => liveZh(item),
  write: (text) => {
    const obj = readNs('zh-CN', item.ns)
    setPath(obj, item.key, text)
    writeAtomic(zhFile(item), JSON.stringify(obj, null, 2) + '\n', {
      dry: DRY,
      point: 'mid-write'
    })
  },
  save: () => save(state)
})

/** Repair every interrupted apply from the live files; no model calls. */
export function reconcileAll(state) {
  const out = []
  for (const item of Object.values(state.items)) {
    if (!item.ns || !(item.apply || ['pending', 'changed', 'approved'].includes(item.status)))
      continue
    if (liveZh(item) === undefined) continue
    const r = reconcile(item, localeIo(state, item))
    if (r !== 'none') out.push(`${item.ns}:${item.key} ${r}`)
  }
  return out
}

/** Queue one correction after review. An existing item keeps its history; `prior` lets a rejection restore it. */
export function queueCorrection(state, id, reason, context) {
  const [ns, ...rest] = id.split(':')
  const key = rest.join(':')
  const it = state.items[id]
  const note = { reason, context: context ?? '', queuedAt: new Date().toISOString() }
  if (it) {
    // remember how the AUDIT classified it, so a later correction never turns a not-selected row into an audit pick
    it.auditSelected ??= it.status !== 'not-selected'
    it.prior = { status: it.status, final: it.final }
    it.reason = reason
    it.extraContext = context ?? it.extraContext
    it.corrections = [...(it.corrections ?? []), note]
    it.status = 'pending'
  } else {
    state.items[id] = {
      ns,
      key,
      reason,
      extraContext: context ?? '',
      origin: 'post-review-correction',
      corrections: [note],
      status: 'pending',
      attempts: []
    }
  }
}

async function translate(state, only, onlyKeys) {
  sweepTmp(join(LOCALES, 'zh-CN'), { dry: DRY })
  sweepTmp(dirname(REVIEW_FILE), { dry: DRY })
  const repaired = reconcileAll(state)
  for (const r of repaired) console.log(`reconciled: ${r}`)
  for (const [id, item] of Object.entries(state.items)) {
    if (item.status !== 'pending' || (only && !only.includes(item.ns))) continue
    if (onlyKeys && !onlyKeys.includes(id)) continue
    const en = new Map(flat(readNs('en', item.ns))).get(item.key)
    const zhObj = readNs('zh-CN', item.ns)
    const current = new Map(flat(zhObj)).get(item.key)
    const siblings = flat(zhObj)
      .filter(([k]) => k !== item.key && k.split('.')[0] === item.key.split('.')[0])
      .slice(0, 12)
    item.old = item.old ?? current
    // sourceHash binds the source state (EN + the zh text being replaced) at the time of THIS run; it is only ever
    // set here, from live files, so hashProvenance 'live' is contemporaneous. Legacy entries keep their own label.
    const h = sha(item.ns, item.key, en, item.old)
    if (item.hash && item.hash !== h) {
      item.status = 'stale'
      save(state)
      continue
    }
    if (!item.hash) {
      item.hash = h
      item.hashProvenance = 'live'
    }
    save(state)
    let feedback = ''
    let approved = false
    for (let n = 0; n < 3 && !approved; n++) {
      const tsys = `You are a professional en->zh-CN UI copywriter.\n${GUIDE}`
      const tuser = `Namespace: ${item.ns}\nKey: ${item.key}\nEnglish: ${en}\nCurrent Chinese: ${current}\nAudit note: ${item.reason}\n${item.extraContext ? `Extra context (owner terms, sibling labels that must match): ${item.extraContext}\n` : ''}Neighbouring zh strings for context: ${JSON.stringify(siblings)}\n${feedback ? `Reviewer feedback on your previous candidate: ${feedback}\n` : ''}Reply with JSON only: {"zh":"..."}`
      const cand = String(parseJson(await chat(TRANSLATOR, 'xhigh', tsys, tuser)).zh ?? '').trim()
      const att = { candidate: cand }
      if (item.corrections) {
        att.origin = 'post-review-correction'
        // bound to the exact live text this candidate was written against (computed now, so contemporaneous)
        att.sourceHash = sha(item.ns, item.key, en, current)
        att.sourceHashProvenance = 'live'
      }
      item.attempts.push(att)
      if (!cand || !sameTokens(en, cand)) {
        att.verdict = 'rejected'
        att.feedback = 'placeholder/markup tokens differ from English (checked mechanically)'
        feedback = `${att.feedback}; required tokens: ${JSON.stringify(tokens(en))}`
        continue
      }
      if (cand === current) {
        att.verdict = 'unchanged'
        item.status = item.prior?.status ?? 'unchanged'
        approved = true
        break
      }
      const csys = `You are a strict, independent zh-CN reviewer of UI copy.\n${GUIDE}`
      const cuser = `Namespace: ${item.ns}\nKey: ${item.key}\nEnglish: ${en}\nOld Chinese: ${current}\nCandidate Chinese: ${cand}\n${item.extraContext ? `Extra context (owner terms, sibling labels that must match): ${item.extraContext}\n` : ''}Check: semantic fidelity to English, all placeholders/markup intact, natural mainland Chinese, novice clarity, glossary, concise, no new promises or mechanics. Approve only if the candidate is clearly better or equal-and-correct. Reply with JSON only: {"verdict":"approve"|"reject","feedback":"..."}`
      const v = parseJson(await chat(CHECKER, 'medium', csys, cuser))
      att.models = { translator: TRANSLATOR, checker: CHECKER }
      att.verdict = v.verdict === 'approve' ? 'approved' : 'rejected'
      att.feedback = v.feedback ?? ''
      feedback = att.feedback
      if (att.verdict === 'approved') {
        // record (intent) -> locale file -> record (done); a crash in between is repaired by reconcile()
        commit(item, att, current, cand, localeIo(state, item))
        approved = true
      }
    }
    if (!approved) item.status = item.prior ? item.prior.status : 'rejected-kept-old'
    delete item.prior
    save(state)
    console.log(`${item.status}: ${id}`)
  }
}

export function report(state) {
  const audited = Object.values(state.audit).reduce((a, b) => a + b.audited, 0)
  const all = Object.values(state.items)
  // Items first queued after the audit (origin 'post-review-correction') were NOT picked by the audit and are counted on
  // their own; an audit item that was corrected later still counts once, as the audit pick it was.
  const auditItems = all.filter((i) => i.origin !== 'post-review-correction')
  const by = (list, s) => list.filter((i) => i.status === s).length
  state.summary = {
    audited,
    selected: auditItems.length,
    changed: by(auditItems, 'changed'),
    unchangedAfterAudit: by(auditItems, 'unchanged'),
    rejectedKeptOld: by(auditItems, 'rejected-kept-old'),
    droppedUnusedPlural: by(auditItems, 'dropped-unused-plural'),
    stale: by(all, 'stale'),
    pending: by(all, 'pending') + by(all, 'approved'),
    notSelected: audited - auditItems.length,
    correctionsOutsideAudit: all.length - auditItems.length,
    correctionsOutsideAuditChanged: by(
      all.filter((i) => i.origin === 'post-review-correction'),
      'changed'
    ),
    appliedLive: by(all, 'changed')
  }
  save(state)
  console.log(JSON.stringify(state.summary))
}

const args = process.argv.slice(2)
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined)
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const phase = opt('--phase') ?? 'all'
  const only = opt('--ns')?.split(',')
  const state = loadState()
  if (phase === 'audit' || phase === 'all') await audit(state, only)
  const keys = opt('--key')?.split(',')
  if (phase === 'add') {
    for (const k of keys ?? [])
      queueCorrection(state, k, opt('--reason') ?? 'owner/glossary correction', opt('--context'))
    save(state)
  }
  if (phase === 'translate' || phase === 'all') await translate(state, only, keys)
  report(state)
}
