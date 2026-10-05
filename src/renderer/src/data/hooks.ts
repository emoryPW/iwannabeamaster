// Hooks over the mirror (PLAN 4.4). Everything reads through the CoreProvider's core.
import { useCallback, useEffect, useMemo, useRef, type DependencyList } from 'react'
import { useTranslation } from 'react-i18next'
import { useStore } from 'zustand'
import type {
  AppNotice,
  ChangeSummary,
  Command,
  DispatchReply,
  DomainEvent,
  TimerView
} from '@shared/contract'
import type { SteamStatus } from '@shared/steam'
import type { Ctx, DayKey, DevicePrefs, DocState } from '@shared/types'
import type { LiveSegment } from '@shared/views'
import { useToast } from '@renderer/ui/Toast'
import { useCore } from './context'
import type { MirrorState } from './mirror'

/** Select from the mirror; `select` must return a stable value (a field, not a fresh object). */
export function useMirror<T>(select: (s: MirrorState) => T): T {
  return useStore(useCore().mirror, select)
}

export interface DispatchOptions {
  /** Skip the error toast (the caller shows its own message). */
  silent?: boolean
  /** The Undo toast's message (default: "Done"). */
  undoMessage?: string
  /** No Undo toast, even when the change can be undone. */
  noUndo?: boolean
}

export type Dispatch = (cmd: Command, opts?: DispatchOptions) => Promise<DispatchReply>

/** Dispatch a command; failures toast `errors:errors.<CODE>`, undoable changes toast Undo (`Applied.undo`). */
export function useDispatch(): Dispatch {
  const core = useCore()
  const toast = useToast()
  const { t } = useTranslation(['errors', 'common'])
  const toastRef = useRef(toast)
  const tRef = useRef(t)
  useEffect(() => {
    toastRef.current = toast
    tRef.current = t
  })
  return useCallback<Dispatch>(
    async (cmd, opts = {}) => {
      const reply = await core.dispatch(cmd)
      if (!reply.ok) {
        if (!opts.silent) {
          toastRef.current.show({
            tone: 'error',
            message: tRef.current(`errors:errors.${reply.code}`, {
              ...reply.detail,
              defaultValue: reply.code
            })
          })
        }
        return reply
      }
      const undo = reply.value.applied?.undo
      if (undo && !opts.noUndo) {
        toastRef.current.show({
          tone: 'success',
          message: opts.undoMessage ?? tRef.current('common:action.done'),
          undoLabel: tRef.current('common:action.undo'),
          onUndo: () => {
            void core.dispatch(undo).then((r) => {
              if (!r.ok && !opts.silent) {
                toastRef.current.show({
                  tone: 'error',
                  message: tRef.current(`errors:errors.${r.code}`, {
                    ...r.detail,
                    defaultValue: r.code
                  })
                })
              }
            })
          }
        })
      }
      return reply
    },
    [core]
  )
}

export interface DerivedInput {
  state: DocState
  ctx: Ctx
  prefs: DevicePrefs
  today: DayKey
  /** The open segment of a running timer; null unless `live` was asked for (it changes every second). */
  live: LiveSegment | null
}

export interface DerivedOptions {
  /** Recompute on every timer view (each second) and hand the open segment to `build`. */
  live?: boolean
  /** Extra inputs of `build` (a mastery id, a query ...). */
  deps?: DependencyList
}

interface CacheEntry {
  doc: DocState
  prefs: DevicePrefs
  today: DayKey
  live: string
  deps: readonly unknown[]
  value: unknown
}

export function liveSegmentOf(timer: TimerView): LiveSegment | null {
  return timer.kind === 'running'
    ? { nodeId: timer.nodeId, startedAt: timer.startedAt, elapsedSec: timer.elapsedSec }
    : null
}

const sameDeps = (a: readonly unknown[], b: readonly unknown[]): boolean =>
  a.length === b.length && a.every((v, i) => Object.is(v, b[i]))

/**
 * A value computed from the document, memoized per document version (and per day, prefs, deps and, with `live`,
 * the timer). `name` identifies the computation: `name` is a label only; each hook instance keeps its own memo.
 */
export function useDerived<T>(
  name: string,
  build: (input: DerivedInput) => T,
  opts: DerivedOptions = {}
): T {
  const core = useCore()
  // One memo per hook instance: instances sharing a name with different deps must not evict each other.
  const memo = useRef<CacheEntry | null>(null)
  const deps = opts.deps ?? []
  const live = opts.live === true
  const select = (s: MirrorState): T => {
    const liveSeg = live ? liveSegmentOf(s.timer) : null
    const liveKey = liveSeg ? `${liveSeg.nodeId}:${liveSeg.startedAt}:${liveSeg.elapsedSec}` : ''
    const hit = memo.current
    if (
      hit &&
      hit.doc === s.doc &&
      hit.prefs === s.prefs &&
      hit.today === s.today &&
      hit.live === liveKey &&
      sameDeps(hit.deps, deps)
    ) {
      return hit.value as T
    }
    const value = build({
      state: s.doc,
      ctx: core.ctx,
      prefs: s.prefs,
      today: s.today,
      live: liveSeg
    })
    memo.current = { doc: s.doc, prefs: s.prefs, today: s.today, live: liveKey, deps, value }
    return value
  }
  return useStore(core.mirror, select)
}

export const useTimerView = (): TimerView => useMirror((s) => s.timer)
export const useSteamStatus = (): SteamStatus => useMirror((s) => s.steam)
export const useToday = (): DayKey => useMirror((s) => s.today)
export const useDoc = (): DocState => useMirror((s) => s.doc)
export const useReadonly = (): boolean => useMirror((s) => s.readonly)
export const useEdition = (): 'full' | 'demo' => useMirror((s) => s.edition)

/** Device preferences and a function that changes them (`prefs.update`). */
export function usePrefs(): [DevicePrefs, (patch: Partial<DevicePrefs>) => Promise<DispatchReply>] {
  const prefs = useMirror((s) => s.prefs)
  const dispatch = useDispatch()
  const update = useCallback(
    (patch: Partial<DevicePrefs>) => dispatch({ t: 'prefs.update', patch }, { noUndo: true }),
    [dispatch]
  )
  return [prefs, update]
}

/** The main process's notices (recovered, slept, imported ...) and a way to dismiss one. */
export function useNotices(): { notices: AppNotice[]; dismiss: (id: string) => void } {
  const core = useCore()
  const notices = useMirror((s) => s.notices)
  const dismiss = useCallback((id: string) => core.dismissNotice(id), [core])
  return useMemo(() => ({ notices, dismiss }), [notices, dismiss])
}

/** Calls `cb` with the domain events (and summary) of every change that arrives while mounted. */
export function useDomainEvents(
  cb: (events: DomainEvent[], summary: ChangeSummary | undefined) => void
): void {
  const core = useCore()
  const ref = useRef(cb)
  useEffect(() => {
    ref.current = cb
  })
  useEffect(() => core.onChange((b) => ref.current(b.events, b.summary)), [core])
}
