// copy:review-extra - same checked pipeline as copy-review.mjs for hard-coded zh text in TS sources and the zh store page.
// Only quoted Chinese literals (or store-page lines) change; ids, numbers and mechanics are never touched.
// Usage: node scripts/copy-review-extra.mjs [--phase extract|audit|add|translate|report] [--key id,..] [--dry]
//   --phase add --key <item id> --reason "..." [--context "..."] queues ONE post-review correction of an existing item;
//   `--phase translate --key <id>` runs it. Interrupted applies are reconciled from the live text first (scripts/lib/copy-txn.mjs).
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  DRY,
  GUIDE,
  chat,
  parseJson,
  queueCorrection,
  sameTokens,
  sha,
  tokens
} from './copy-review.mjs'
import { commit, reconcile, sweepTmp, writeAtomic } from './lib/copy-txn.mjs'

// COPY_REVIEW_ROOT / COPY_REVIEW_EXTRA_FILE let tests point the script at a temp tree; unset in normal use.
const root = process.env.COPY_REVIEW_ROOT ?? resolve(dirname(fileURLToPath(import.meta.url)), '..')
const FILE =
  process.env.COPY_REVIEW_EXTRA_FILE ?? join(root, 'docs/design/art-v4/copy-review-extra.json')
const TRANSLATOR = 'gemini-3.8-flash-high'
const CHECKER = 'claude-opus-5-5'
const SOURCES = [
  'src/shared/achievementData.ts',
  'src/shared/achievements.ts',
  'src/shared/ranks.ts',
  'src/shared/regions.ts',
  'src/shared/templates/ai.ts',
  'src/shared/templates/blank.ts',
  'src/shared/templates/drawing.ts',
  'src/shared/templates/language.ts',
  'src/shared/templates/music.ts',
  'src/shared/templates/software.ts',
  'src/core/demo/titles.ts',
  'src/renderer/src/features/onboarding/templates.ts',
  'src/renderer/src/features/benchmarks/dates.ts',
  'src/renderer/src/visuals/graphModel.ts'
]
const DOCS = ['docs/release/store-page.zh-CN.md']
const HAN = /[一-鿿]/
const load = () =>
  existsSync(FILE)
    ? JSON.parse(readFileSync(FILE, 'utf8'))
    : {
        models: {
          translator: TRANSLATOR,
          translatorEffort: 'xhigh',
          checker: CHECKER,
          checkerEffort: 'medium'
        },
        items: {}
      }
const save = (s) => writeAtomic(FILE, JSON.stringify(s, null, 2) + '\n', { dry: DRY })
const read = (f) => readFileSync(join(root, f), 'utf8')

/** Quoted Chinese literals in a TS line; en = the literal just before it on the line (or the line itself). */
function extract(state) {
  for (const f of SOURCES) {
    read(f)
      .split('\n')
      .forEach((line, i) => {
        if (/^\s*(\/\/|\*|\/\*)/.test(line)) return
        for (const m of line.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) {
          const zh = m[2]
          if (!HAN.test(zh)) continue
          const before = line.slice(0, m.index)
          const prev = [...before.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)]
            .map((x) => x[2])
            .filter((t) => !HAN.test(t) && /[A-Za-z]/.test(t))
            .at(-1)
          const id = `${f}:${i + 1}:${m.index}`
          if (!state.items[id])
            state.items[id] = {
              file: f,
              line: i + 1,
              quote: m[1],
              en: prev ?? '',
              context: line.trim(),
              old: zh,
              status: 'pending',
              attempts: []
            }
        }
      })
  }
  for (const f of DOCS) {
    read(f)
      .split('\n')
      .forEach((line, i) => {
        if (!HAN.test(line) || /^\s*$/.test(line)) return
        state.items[`${f}:${i + 1}`] = state.items[`${f}:${i + 1}`] ?? {
          file: f,
          line: i + 1,
          doc: true,
          en: '',
          context: '',
          old: line,
          status: 'pending',
          attempts: []
        }
      })
  }
  save(state)
  console.log(`extracted ${Object.keys(state.items).length} items`)
}

async function audit(state) {
  const byFile = {}
  for (const [id, it] of Object.entries(state.items)) (byFile[it.file] ??= []).push([id, it])
  for (const [f, list] of Object.entries(byFile)) {
    if (list.every(([, it]) => it.audited)) continue
    const rows = list.map(([id, it]) => ({ id, en: it.en, zh: it.old, context: it.context }))
    const out = []
    for (let i = 0; i < rows.length; i += 80) {
      const user = `File ${f}. Audit EVERY row. Select only Chinese that needs improvement for novices (mistranslation, stiff or idiomatic overreach, unclear, wrong glossary term, promises expertise, wrong tone). Rows with empty "en" are standalone Chinese: judge them on their own. Reply JSON only: {"improve":[{"id":"...","reason":"..."}]}\n${JSON.stringify(rows.slice(i, i + 80))}`
      out.push(
        ...(parseJson(
          await chat(
            CHECKER,
            'medium',
            `You are an independent zh-CN copy auditor.\n${GUIDE}`,
            user
          )
        ).improve ?? [])
      )
    }
    const pick = new Map(out.map((x) => [x.id, x.reason]))
    for (const [id, it] of list) {
      it.audited = true
      if (pick.has(id)) it.reason = pick.get(id)
      else it.status = 'not-selected'
    }
    save(state)
    console.log(
      `audit ${f}: ${list.length} audited, ${list.filter(([, it]) => it.status === 'pending').length} selected`
    )
  }
}

const needleOf = (it, text) => (it.doc ? text : it.quote + text + it.quote)

/** The zh text a source line currently holds, picked from the texts this record knows about (undefined = none). */
function liveText(it) {
  const line = read(it.file).split('\n')[it.line - 1] ?? ''
  const known = [
    it.apply?.to,
    it.apply?.from,
    it.final,
    it.old,
    ...(it.attempts ?? []).filter((a) => a.verdict === 'approved').map((a) => a.candidate)
  ]
  return [...new Set(known)].filter(Boolean).find((t) => line.includes(needleOf(it, t)))
}
/** Source-line I/O for one item; write() swaps whichever known text is live for `to`, atomically. */
const lineIo = (state, it) => ({
  read: () => liveText(it),
  write: (to) => {
    const from = liveText(it)
    const lines = read(it.file).split('\n')
    lines[it.line - 1] = lines[it.line - 1].replace(needleOf(it, from), needleOf(it, to))
    writeAtomic(join(root, it.file), lines.join('\n'), { dry: DRY, point: 'mid-write' })
  },
  save: () => save(state)
})

/** Repair every interrupted apply from the live source; no model calls. */
export function reconcileAll(state) {
  const out = []
  for (const [id, it] of Object.entries(state.items)) {
    if (!(it.apply || ['pending', 'changed', 'approved'].includes(it.status))) continue
    const r = reconcile(it, lineIo(state, it))
    if (r !== 'none') out.push(`${id} ${r}`)
  }
  return out
}

async function translate(state, onlyKeys) {
  for (const d of new Set(Object.values(state.items).map((i) => dirname(join(root, i.file)))))
    sweepTmp(d, { dry: DRY })
  sweepTmp(dirname(FILE), { dry: DRY })
  for (const r of reconcileAll(state)) console.log(`reconciled: ${r}`)
  for (const [id, it] of Object.entries(state.items)) {
    if (it.status !== 'pending') continue
    if (onlyKeys && !onlyKeys.includes(id)) continue
    const lines = read(it.file).split('\n')
    const lineNow = lines[it.line - 1] ?? ''
    const now = liveText(it)
    if (now === undefined || !lineNow.includes(needleOf(it, now))) {
      it.status = 'stale'
      save(state)
      continue
    }
    // a correction runs against the live text, which may already be an earlier approved candidate
    const current = now
    const h = sha(it.file, it.line, it.en, it.old, it.context)
    if (it.hash && it.hash !== h) {
      it.status = 'stale'
      save(state)
      continue
    }
    if (!it.hash) {
      it.hash = h
      it.hashProvenance = 'live'
    }
    save(state)
    let feedback = ''
    for (let n = 0; n < 3 && it.status === 'pending'; n++) {
      const tuser = `File: ${it.file}\nSource line: ${it.context || it.old}\nEnglish: ${it.en || '(none; Chinese is standalone)'}\nCurrent Chinese: ${current}\nAudit note: ${it.reason}\n${it.extraContext ? `Extra context (whole ladder / sibling labels that must stay coherent): ${it.extraContext}\n` : ''}${feedback ? `Reviewer feedback on your previous candidate: ${feedback}\n` : ''}Return ONLY the replacement Chinese for the Chinese text itself (keep any \${...} or markdown markup untouched, no surrounding quotes). JSON only: {"zh":"..."}`
      const cand = String(
        parseJson(
          await chat(
            TRANSLATOR,
            'xhigh',
            `You are a professional en->zh-CN UI copywriter.\n${GUIDE}`,
            tuser
          )
        ).zh ?? ''
      ).trim()
      const att = { candidate: cand, models: { translator: TRANSLATOR, checker: CHECKER } }
      if (it.corrections) {
        att.origin = 'post-review-correction'
        att.sourceHash = sha(it.file, it.line, it.en, current, it.context)
        att.sourceHashProvenance = 'live'
      }
      it.attempts.push(att)
      const bad = !cand || cand.includes(it.quote ?? '\u0000') || !sameTokens(it.old, cand)
      if (bad) {
        att.verdict = 'rejected'
        att.feedback =
          'empty, contains the source quote character, or placeholder tokens differ (checked mechanically)'
        feedback = `${att.feedback}; required tokens ${JSON.stringify(tokens(it.old))}`
        continue
      }
      if (cand === current) {
        att.verdict = 'unchanged'
        it.status = it.prior?.status ?? 'unchanged'
        break
      }
      const cuser = `File: ${it.file}\nSource line: ${it.context || it.old}\nEnglish: ${it.en || '(none)'}\nOld Chinese: ${current}\nCandidate: ${cand}\n${it.extraContext ? `Extra context (whole ladder / sibling labels that must stay coherent): ${it.extraContext}\n` : ''}Check fidelity, tokens, natural mainland Chinese, novice clarity, glossary, concision, no new promises. Reply JSON only: {"verdict":"approve"|"reject","feedback":"..."}`
      const v = parseJson(
        await chat(
          CHECKER,
          'medium',
          `You are a strict, independent zh-CN reviewer of UI copy.\n${GUIDE}`,
          cuser
        )
      )
      att.verdict = v.verdict === 'approve' ? 'approved' : 'rejected'
      att.feedback = v.feedback ?? ''
      feedback = att.feedback
      if (att.verdict === 'approved') commit(it, att, current, cand, lineIo(state, it))
    }
    if (it.status === 'pending') it.status = it.prior ? it.prior.status : 'rejected-kept-old'
    delete it.prior
    save(state)
    console.log(`${it.status}: ${relative('', id)}`)
  }
}

export function report(state) {
  const all = Object.values(state.items)
  const c = (list, s) => list.filter((i) => i.status === s).length
  // The audit saw every item. What it PICKED is fixed by auditSelected (set when a correction is queued on a row the
  // audit had not picked) or, for rows never corrected, by status 'not-selected'. A not-selected row that was corrected
  // afterwards stays in notSelected and is counted separately (changedFromNotSelected); it never inflates the audit picks.
  const picked = (i) =>
    (i.auditSelected ?? i.status !== 'not-selected') && i.origin !== 'post-review-correction'
  const audit = all.filter((i) => i.origin !== 'post-review-correction')
  const selected = audit.filter(picked)
  state.summary = {
    audited: audit.length,
    selected: selected.length,
    changed: c(selected, 'changed'),
    unchangedAfterAudit: c(selected, 'unchanged'),
    rejectedKeptOld: c(selected, 'rejected-kept-old'),
    stale: c(all, 'stale'),
    pending: c(all, 'pending') + c(all, 'approved'),
    notSelected: audit.length - selected.length,
    changedFromNotSelected: c(
      audit.filter((i) => !picked(i)),
      'changed'
    ),
    correctionsOutsideAudit: all.length - audit.length,
    appliedLive: c(all, 'changed')
  }
  save(state)
  console.log(JSON.stringify(state.summary))
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const phase = process.argv.includes('--phase')
    ? process.argv[process.argv.indexOf('--phase') + 1]
    : 'all'
  const state = load()
  if (phase === 'extract' || phase === 'all') extract(state)
  if (phase === 'audit' || phase === 'all') await audit(state)
  const keys = process.argv.includes('--key')
    ? process.argv[process.argv.indexOf('--key') + 1].split(',')
    : undefined
  const opt = (n) =>
    process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : undefined
  if (phase === 'add') {
    for (const k of keys ?? []) {
      if (!state.items[k]) throw new Error(`no such item: ${k}`)
      queueCorrection(state, k, opt('--reason') ?? 'correction', opt('--context'))
    }
    save(state)
  }
  if (phase === 'translate' || phase === 'all') await translate(state, keys)
  report(state)
}
