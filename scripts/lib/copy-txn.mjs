// Crash-safe apply of an approved zh candidate, shared by copy-review.mjs, copy-review-extra.mjs and copy-correct.mjs.
//
// Order of writes (each step is durable before the next one starts):
//   1. record  : status 'approved' + apply:{from,to}   (the intent, saved together with the approved attempt)
//   2. source  : locale JSON / source line is changed from `from` to `to`   (atomic: temp file + rename)
//   3. record  : status 'changed', final = to, apply removed
// A crash between any two steps is repaired by reconcile(), which looks only at the live source text:
//   source == from -> apply `to` now (no model call)      source == to -> just finish the record
//   neither        -> status 'stale', nothing is written (someone else changed the text; a human decides)
// Nothing here calls a model, so resuming never costs an extra call and never loses an approved correction.
import { existsSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

/** Test seam: COPY_CRASH_AT=<point> makes the process die at that point exactly like a kill -9 would. */
export const POINTS = ['before-record', 'after-record', 'mid-write', 'after-write']
export function crashPoint(name) {
  if (process.env.COPY_CRASH_AT === name) process.exit(97)
}

/** Atomic text write: a crash leaves either the old file or the new one, never a half-written file. */
export function writeAtomic(file, text, { dry = false, point } = {}) {
  if (dry) return
  const tmp = `${file}.tmp-${process.pid}`
  writeFileSync(tmp, text)
  if (point) crashPoint(point)
  renameSync(tmp, file)
}

/** Remove temp files a crash between the temp write and the rename left behind (never touches real files). */
export function sweepTmp(dir, { dry = false } = {}) {
  if (dry || !existsSync(dir)) return
  for (const f of readdirSync(dir)) if (/\.tmp-\d+$/.test(f)) rmSync(join(dir, f), { force: true })
}

export function finalize(item, to) {
  item.status = 'changed'
  item.final = to
  delete item.apply
}

/**
 * Approve + apply one candidate. `att` is the approved attempt (already pushed to item.attempts).
 * io = { read(): string, write(text): void, save(): void }
 */
export function commit(item, att, from, to, io) {
  crashPoint('before-record')
  att.checkedAt ??= new Date().toISOString()
  item.status = 'approved'
  item.apply = { from, to }
  io.save()
  crashPoint('after-record')
  io.write(to)
  crashPoint('after-write')
  finalize(item, to)
  io.save()
}

/**
 * Repair an interrupted apply. Returns 'none' | 'applied' | 'recorded' | 'stale' | 'orphan'.
 * Covers the current protocol (item.apply) and the two shapes older runs could leave behind:
 *   - status 'pending' with an approved attempt whose candidate is already live (locale written, record not updated)
 *   - status 'changed' whose final is not live yet while the live text still equals item.old (record saved first)
 */
export function reconcile(item, io) {
  const cur = io.read()
  if (item.apply) {
    const { from, to } = item.apply
    if (cur === to) {
      finalize(item, to)
      io.save()
      return 'recorded'
    }
    if (cur === from) {
      io.write(to)
      finalize(item, to)
      io.save()
      return 'applied'
    }
    item.status = 'stale'
    item.staleReason = 'live text equals neither the approved candidate nor the text it replaced'
    io.save()
    return 'stale'
  }
  if (item.status === 'pending' && !item.prior) {
    const ok = [...(item.attempts ?? [])].reverse().find((a) => a.verdict === 'approved')
    if (ok && cur === ok.candidate && item.old !== undefined && item.old !== cur) {
      finalize(item, cur)
      io.save()
      return 'recorded'
    }
    return 'none'
  }
  if (item.status === 'changed' && item.final !== undefined && cur !== item.final) {
    const ok = item.attempts?.some((a) => a.candidate === item.final && a.verdict === 'approved')
    if (ok && item.old !== undefined && cur === item.old) {
      io.write(item.final)
      io.save()
      return 'applied'
    }
    return 'orphan'
  }
  return 'none'
}
