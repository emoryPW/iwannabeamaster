// copy:recheck - fresh, item-wise Opus (medium) semantic check of every zh text that copy-review applied.
// Each record binds the exact EN text, key/context and the CURRENT zh text through a hash computed at check time,
// so the verdict cannot silently apply to different text. The original Gemini attempt records are never edited;
// the only change to them is an explicit `hashProvenance` label on legacy hashes that were backfilled after the fact.
// Usage: node scripts/copy-recheck.mjs [--label-legacy] [--force] [--dry]
// Never rewrites zh text. A rejected item is reported; fixing one is a separate, explicit step (Gemini proposes ONE
// correction, Opus checks it) done by hand, not by this script.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { DRY, GUIDE, chat, parseJson, sameTokens, sha } from './copy-review.mjs'
import { commit, finalize, writeAtomic } from './lib/copy-txn.mjs'

const root = process.env.COPY_REVIEW_ROOT ?? resolve(dirname(fileURLToPath(import.meta.url)), '..')
const D = join(root, 'docs/design/art-v4')
const MAIN = process.env.COPY_REVIEW_FILE ?? join(D, 'copy-review.json')
const EXTRA = process.env.COPY_REVIEW_EXTRA_FILE ?? join(D, 'copy-review-extra.json')
export const RECHECK_FILE = process.env.COPY_RECHECK_FILE ?? join(D, 'copy-recheck.json')
const CHECKER = 'claude-opus-5-5'
const LEGACY_LABEL =
  'backfilled-after-the-fact-from-recorded-old-text; not contemporaneous evidence'
const read = (f) => readFileSync(f, 'utf8')
const json = (f) => JSON.parse(read(f))
const flat = (v, p = '', o = []) => {
  if (typeof v === 'string') o.push([p, v])
  else for (const [k, x] of Object.entries(v)) flat(x, p ? `${p}.${k}` : k, o)
  return o
}
const locales = () => process.env.COPY_REVIEW_LOCALES ?? join(root, 'src/shared/locales')
// atomic (temp file + rename): a kill between the two leaves the previous record intact; 'mid-record' is the test seam
const write = (f, o) =>
  writeAtomic(f, JSON.stringify(o, null, 2) + '\n', { dry: DRY, point: 'mid-record' })

/** Entries that are live: [id, kind, record, en, current, context]. Throws on an orphan (live text != approved candidate). */
export function liveEntries(main, extra) {
  const out = []
  const orphans = []
  const approved = (it) =>
    it.attempts?.some((a) => a.candidate === it.final && a.verdict === 'approved')
  for (const it of Object.values(main.items)) {
    if (it.apply || it.status === 'approved')
      orphans.push(`${it.ns}:${it.key} (interrupted apply; run copy-review translate)`)
    if (it.status !== 'changed') continue
    const en = new Map(flat(json(join(locales(), 'en', `${it.ns}.json`)))).get(it.key)
    const cur = new Map(flat(json(join(locales(), 'zh-CN', `${it.ns}.json`)))).get(it.key)
    if (cur !== it.final || !approved(it)) orphans.push(`${it.ns}:${it.key}`)
    out.push({
      id: `${it.ns}:${it.key}`,
      kind: 'locale',
      rec: it,
      en,
      current: cur,
      context: `namespace ${it.ns}, key ${it.key}`,
      old: it.old
    })
  }
  for (const [id, it] of Object.entries(extra.items)) {
    if (it.apply || it.status === 'approved')
      orphans.push(`${id} (interrupted apply; run copy-review-extra translate)`)
    if (it.status !== 'changed') continue
    const line = read(join(root, it.file)).split('\n')[it.line - 1] ?? ''
    if (!line.includes(it.final) || !approved(it)) orphans.push(id)
    out.push({
      id,
      kind: it.doc ? 'doc' : 'source',
      rec: it,
      en: it.en,
      current: it.final,
      context: `${it.file} line ${it.line}: ${line.trim()}`,
      old: it.old
    })
  }
  return { out, orphans }
}

export function bindHash(e) {
  return sha(e.id, e.en, e.context, e.current)
}

// Fixed context every check gets (does not enter bindHash: it explains the project's pinned terms, not the checked text).
export const PINNED_TERMS = `Pinned terms: the owner's feature name is exactly 炫彩模式 (Flashy mode); keep it even though the English key says "Flashy outlines" (the hint text explains the outlines). Steam terms: "Counts for Steam" = 计入 Steam, "not for Steam" = 不计入 Steam, "Steam achievement" = Steam 成就; English "credited time/practice" in the honest-page Steam sentences = 计入 Steam 的时间/练习 (honest.glance.counts defines credited time as exactly what counts for Steam); "Progress only" = 仅计进度.`
/** Whole live rank ladder for rank rows, so one title is judged against its neighbours, not alone. */
function ladderNote(e) {
  if (!e.id.startsWith('src/shared/ranks.ts:')) return ''
  const rows = [
    ...read(join(root, 'src/shared/ranks.ts')).matchAll(/R\((\d+), (\d+), '([^']+)', '([^']+)'\)/g)
  ]
  return `\nWhole live rank ladder (index, hours, English, zh): ${rows.map((m) => `${m[1]} ${m[2]}h ${m[3]} ${m[4]}`).join('; ')}. Ranks are in-game titles for hour thresholds, not certifications; judge this title for fidelity and its place in the ascending order. A reasonable standard rendering is acceptable; do not demand a re-choice on pure register preference.`
}

async function checkOne(e) {
  const sys = `You are a strict, independent zh-CN reviewer of UI copy. Judge ONLY the current Chinese against the English.\n${GUIDE}\nNote: rank titles (Newcomer ... Master) are in-game labels for hour thresholds, not a claim about real competence; translate them faithfully.\n${PINNED_TERMS}${ladderNote(e)}`
  const user = `Id: ${e.id}\nContext: ${e.context}\nEnglish: ${e.en || '(none; Chinese is standalone)'}\nCurrent Chinese: ${e.current}\nPrevious Chinese (before review): ${e.old}\nCheck semantic fidelity to the English, intact placeholders/markup, natural mainland Chinese, novice clarity, glossary, no new promises or mechanics. Reply JSON only: {"verdict":"approve"|"reject","feedback":"..."}`
  const v = parseJson(await chat(CHECKER, 'medium', sys, user))
  return {
    verdict: v.verdict === 'approve' ? 'approve' : 'reject',
    feedback: String(v.feedback ?? '')
  }
}

/** Correct ONE locale item: Gemini (xhigh) proposes from the recheck feedback, Opus (medium) checks that one, then apply. */
export async function fixOne(id) {
  const main = json(MAIN)
  const it =
    main.items[id.replace(':', ':')] ??
    Object.values(main.items).find((x) => `${x.ns}:${x.key}` === id)
  const rc = json(RECHECK_FILE).items[id]
  if (!it || it.status !== 'changed' || !rc || rc.verdict !== 'reject')
    throw new Error(`not a rejected applied locale item: ${id}`)
  const file = join(locales(), 'zh-CN', `${it.ns}.json`)
  const liveText = () => new Map(flat(json(file))).get(it.key)
  const tsys = `You are a professional en->zh-CN UI copywriter.\n${GUIDE}`
  const tuser = `Namespace: ${it.ns}\nKey: ${it.key}\nEnglish: ${rc.en}\nCurrent Chinese: ${rc.current}\nReviewer feedback on the current Chinese: ${rc.feedback}\nPropose ONE corrected Chinese string that fixes only what is really wrong (keep what is fine, keep tokens). If the feedback is overcautious, return the current Chinese unchanged. Reply with JSON only: {"zh":"..."}`
  const cand = String(
    parseJson(await chat('gemini-3.8-flash-high', 'xhigh', tsys, tuser)).zh ?? ''
  ).trim()
  const att = {
    candidate: cand,
    origin: 'recheck-correction',
    models: { translator: 'gemini-3.8-flash-high', translatorEffort: 'xhigh', checker: CHECKER },
    basedOnFeedbackOf: rc.bindHash
  }
  if (!cand || cand === rc.current || !sameTokens(rc.en, cand)) {
    att.verdict = cand === rc.current ? 'unchanged' : 'rejected'
    it.attempts.push(att)
    write(MAIN, main)
    return att.verdict
  }
  const e = { id, en: rc.en, context: rc.context, current: cand, old: rc.current }
  const v = await checkOne(e)
  att.verdict = v.verdict === 'approve' ? 'approved' : 'rejected'
  att.feedback = v.feedback
  att.checkedAt = new Date().toISOString()
  it.attempts.push(att)
  if (att.verdict === 'approved') {
    // same reconcile rule as scripts/lib/copy-txn.mjs: live == old -> apply; live == candidate -> finish the record;
    // live == neither -> someone else changed it: mark stale, never overwrite
    const live = liveText()
    if (live === cand) {
      finalize(it, cand)
      write(MAIN, main)
      return att.verdict
    }
    if (live !== rc.current) {
      it.status = 'stale'
      it.staleReason = 'live text equals neither the approved candidate nor the text it replaced'
      write(MAIN, main)
      return 'stale'
    }
    // record intent -> locale file (atomic) -> record done; interrupted runs are repaired by copy-review.mjs reconcile
    commit(it, att, rc.current, cand, {
      read: liveText,
      write: (text) => {
        const obj = json(file)
        let o = obj
        const ks = it.key.split('.')
        for (const k of ks.slice(0, -1)) o = o[k]
        o[ks.at(-1)] = text
        writeAtomic(file, JSON.stringify(obj, null, 2) + '\n', { dry: DRY, point: 'mid-write' })
      },
      save: () => write(MAIN, main)
    })
    return att.verdict
  }
  write(MAIN, main)
  return att.verdict
}

export async function run(opts = {}) {
  const main = json(MAIN)
  const extra = json(EXTRA)
  // 1. label legacy hashes (data provenance only; Gemini candidates and verdict text are untouched)
  if (opts.labelLegacy) {
    let n = 0
    for (const set of [main.items, extra.items])
      for (const it of Object.values(set))
        if (it.hash && !it.hashProvenance) {
          it.hashProvenance = LEGACY_LABEL
          n++
        }
    write(MAIN, main)
    write(EXTRA, extra)
    console.log(`labelled ${n} legacy hashes`)
  }
  const { out, orphans } = liveEntries(main, extra)
  const prev = existsSync(RECHECK_FILE)
    ? json(RECHECK_FILE)
    : { checker: CHECKER, checkerEffort: 'medium', items: {} }
  const queue = out.filter(
    (e) => opts.force || opts.ids?.includes(e.id) || prev.items[e.id]?.bindHash !== bindHash(e)
  )
  let next = 0
  const worker = async () => {
    while (next < queue.length) {
      const e = queue[next++]
      try {
        const r = await checkOne(e)
        prev.items[e.id] = {
          id: e.id,
          kind: e.kind,
          en: e.en,
          context: e.context,
          current: e.current,
          old: e.old,
          bindHash: bindHash(e),
          checkedAt: new Date().toISOString(),
          checker: CHECKER,
          checkerEffort: 'medium',
          pinnedTerms: true,
          ...r
        }
      } catch (err) {
        prev.items[e.id] = {
          id: e.id,
          bindHash: bindHash(e),
          verdict: 'error',
          feedback: String(err.message)
        }
      }
      console.log(`${prev.items[e.id].verdict}: ${e.id}`)
      write(RECHECK_FILE, prev)
    }
  }
  await Promise.all(Array.from({ length: opts.concurrency ?? 6 }, worker))
  // mechanical token check, recomputed every run: locale items compare with EN, source/doc items with the replaced zh
  for (const e of out)
    if (prev.items[e.id])
      prev.items[e.id].tokensIntact = sameTokens(e.kind === 'locale' ? e.en : e.old, e.current)
  const items = out.map((e) => prev.items[e.id]).filter(Boolean)
  const count = (v) => items.filter((i) => i.verdict === v).length
  prev.summary = {
    applied: out.length,
    orphans: orphans.length,
    approve: count('approve'),
    reject: count('reject'),
    error: count('error'),
    unchecked: out.length - items.length
  }
  write(RECHECK_FILE, prev)
  console.log(JSON.stringify(prev.summary), orphans.length ? `ORPHANS: ${orphans.join(', ')}` : '')
  return prev
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const fix = process.argv.indexOf('--fix')
  if (fix > 0) {
    const verdict = await fixOne(process.argv[fix + 1])
    console.log(`${process.argv[fix + 1]}: ${verdict}`)
    if (verdict === 'stale') {
      console.error(
        `STALE: the live text of ${process.argv[fix + 1]} is neither the checked text nor the approved correction; it was NOT overwritten. A human decides.`
      )
      process.exit(1)
    }
    process.exit(0)
  }
  await run({
    labelLegacy: process.argv.includes('--label-legacy'),
    force: process.argv.includes('--force'),
    ids: process.argv.includes('--ids')
      ? process.argv[process.argv.indexOf('--ids') + 1].split(',')
      : undefined
  })
}
