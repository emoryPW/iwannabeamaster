// CelebrationHost (PLAN 8.2): turns the domain events of every change into beats, plays them (T1 toast to T4 grand),
// and opens the Results screen or a compact toast as `prefs.resultsMode` says. Mounted once in the Shell header.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MAX_HEAVY, planCelebration, type Beat } from '@core/celebration'
import { levelProgress } from '@core/progress/levels'
import { levelUpsOf } from '@core/views/questResults'
import type { ChangeSummary, DomainEvent } from '@shared/contract'
import { formatDuration } from '@shared/i18n/format'
import type { Lang } from '@shared/types'
import { useDoc, useDomainEvents, usePrefs, useTimerView, useToday } from '@renderer/data'
import { useReducedMotion } from '@renderer/feel'
import { navigate, parseHash } from '@renderer/app/router'
import { ErrorBoundary } from '@renderer/ui/ErrorBoundary'
import { useAnnounce } from '@renderer/ui/LiveAnnouncer'
import { useToast } from '@renderer/ui/Toast'
import { playCue } from './audio'
import { beatText } from './beatText'
import { Ceremony, LightBeat, type ShownBeat } from './BeatViews'
import { decideResults, setResultsSession } from './session'

const RECENT_MS = 10_000
/** How long the timer must stay idle before held changes are celebrated (a node switch is stop then start). */
const IDLE_SETTLE_MS = 500

interface Pending {
  events: DomainEvent[]
  summary: ChangeSummary
}

/** True when b continues a: the same node and mastery, back to back on the same practice day. */
function continues(a: ChangeSummary, b: ChangeSummary): boolean {
  return (
    a.masteryId === b.masteryId &&
    a.nodeId === b.nodeId &&
    (a.plan?.day ?? null) === (b.plan?.day ?? null) &&
    a.day.afterSec === b.day.beforeSec
  )
}

/** Folds the pauses of one run on one node into one summary. */
function mergeSummary(a: ChangeSummary, b: ChangeSummary): ChangeSummary {
  return {
    ...b,
    addedSec: a.addedSec + b.addedSec,
    creditedSec: a.creditedSec + b.creditedSec,
    path: b.path.map((p) => {
      const first = a.path.find((x) => x.nodeId === p.nodeId)
      return first ? { ...p, beforeSec: first.beforeSec } : p
    }),
    day: { ...b.day, beforeSec: a.day.beforeSec },
    chain: { ...b.chain, before: a.chain.before },
    rank: { ...b.rank, before: a.rank.before },
    plan:
      b.plan && a.plan && a.plan.day === b.plan.day
        ? { ...b.plan, metBefore: a.plan.metBefore, doneBeforeSec: a.plan.doneBeforeSec }
        : b.plan
  }
}

declare const __RELEASE__: boolean

export function CelebrationHost(): React.JSX.Element {
  const { t, i18n } = useTranslation(['celebrations', 'common'])
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const [prefs] = usePrefs()
  const doc = useDoc()
  const toast = useToast()
  const announce = useAnnounce()
  const system = useReducedMotion(prefs.reduceMotion === 'on')
  const reduceMotion = prefs.reduceMotion === 'off' ? false : system
  const [light, setLight] = useState<ShownBeat[]>([])
  const [heavy, setHeavy] = useState<ShownBeat[]>([])
  const uid = useRef(1)
  const recent = useRef<number[]>([])
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>())
  /** Expiry of every light beat on screen, so hover or focus can pause it and resume with the time left. */
  const clocks = useRef(
    new Map<number, { id: ReturnType<typeof setTimeout> | null; left: number; due: number }>()
  )
  const timerView = useTimerView()
  const timerKind = timerView.kind
  const timerNodeId = timerView.kind === 'idle' ? null : timerView.nodeId
  const today = useToday()
  const pending = useRef<Pending[]>([])
  const latest = useRef({ prefs, doc, reduceMotion, lang, t, toast, announce, timerNodeId, today })
  useEffect(() => {
    latest.current = { prefs, doc, reduceMotion, lang, t, toast, announce, timerNodeId, today }
  })
  useEffect(() => {
    const live = timers.current
    return () => {
      for (const id of live) clearTimeout(id)
      live.clear()
    }
  }, [])

  const dropLight = useCallback((id: number) => {
    const c = clocks.current.get(id)
    if (c?.id) {
      clearTimeout(c.id)
      timers.current.delete(c.id)
    }
    clocks.current.delete(id)
    setLight((all) => all.filter((s) => s.uid !== id))
  }, [])
  const arm = useCallback(
    (uidOf: number, ms: number) => {
      const id = setTimeout(() => {
        timers.current.delete(id)
        dropLight(uidOf)
      }, ms)
      timers.current.add(id)
      clocks.current.set(uidOf, { id, left: ms, due: Date.now() + ms })
    },
    [dropLight]
  )
  const hold = useCallback(
    (uidOf: number, held: boolean) => {
      const c = clocks.current.get(uidOf)
      if (!c) return
      if (held && c.id) {
        clearTimeout(c.id)
        timers.current.delete(c.id)
        clocks.current.set(uidOf, { id: null, left: Math.max(0, c.due - Date.now()), due: 0 })
      } else if (!held && !c.id) {
        arm(uidOf, c.left)
      }
    },
    [arm]
  )
  const skipHeavy = useCallback(() => setHeavy((all) => all.slice(1)), [])

  // The first heavy beat plays for its duration, then the next one starts (one T3/T4 at a time).
  const heavyRef = useRef<ShownBeat[]>([])
  useEffect(() => {
    heavyRef.current = heavy
  })
  const headUid = heavy[0]?.uid
  const headMs = heavy[0]?.beat.durationMs
  useEffect(() => {
    if (headUid === undefined || headMs === undefined) return undefined
    const { prefs: p, t: tr, lang: l, announce: say, today: day } = latest.current
    const head = heavyRef.current[0]
    if (head?.uid === headUid) {
      if (head.beat.cue) playCue(head.beat.cue, p.sound, p.volume)
      say(beatText(head.beat, tr, l, day, head.levelLeftSec).title)
    }
    const id = setTimeout(
      () => setHeavy((all) => (all[0]?.uid === headUid ? all.slice(1) : all)),
      headMs
    )
    return () => clearTimeout(id)
  }, [headUid, headMs])

  const play = useCallback(
    (beats: Beat[], summary: ChangeSummary | undefined) => {
      const { doc: d, prefs: p, lang: l, t: tr, announce: say, today: day } = latest.current
      const now = Date.now()
      const shown: ShownBeat[] = beats.map((beat) => {
        const masteryId = beat.masteryId ?? summary?.masteryId ?? null
        const root = masteryId ? d.nodes.get(masteryId) : undefined
        const why = root?.note.trim() ? root.note.trim() : null
        const end = summary?.path.at(-1)
        const endProgress = end ? levelProgress(end.afterSec) : null
        return {
          uid: uid.current++,
          beat,
          levelLeftSec:
            beat.kind === 'levelUp' && endProgress && beat.level === endProgress.level
              ? endProgress.remainingSec
              : null,
          masteryId,
          why: beat.tier >= 3 ? why : null,
          masteryTitle: beat.tier >= 3 ? (root?.title ?? null) : null
        }
      })
      const lights = shown.filter((s) => s.beat.tier < 3)
      recent.current = [
        ...recent.current.filter((x) => now - x < RECENT_MS),
        ...lights.map(() => now)
      ]
      setLight((all) => [...all, ...lights])
      // One T3/T4 at a time with a queue of MAX_HEAVY, the one on screen included; the overflow is dropped.
      setHeavy((all) => [...all, ...shown.filter((s) => s.beat.tier >= 3)].slice(0, MAX_HEAVY))
      for (const s of lights) arm(s.uid, s.beat.durationMs)
      for (const s of lights) {
        if (s.beat.cue) playCue(s.beat.cue, p.sound, p.volume)
        say(beatText(s.beat, tr, l, day, s.levelLeftSec).title)
      }
    },
    [arm]
  )

  const present = useCallback(
    (events: DomainEvent[], summary: ChangeSummary | undefined) => {
      const { prefs: p, reduceMotion: rm, toast: tst, t: tr, lang: l } = latest.current
      const now = Date.now()
      const recentLight = recent.current.filter((x) => now - x < RECENT_MS).length
      const levelUps = summary ? levelUpsOf(summary) : []
      const beats = planCelebration(
        events,
        { reduceMotion: rm, quiet: p.quiet, recentLight },
        { levelUps }
      )
      if (beats.length > 0) play(beats, summary)
      if (!summary) return
      const decision = decideResults(
        p.resultsMode,
        events,
        beats.some((b) => b.kind === 'levelUp')
      )
      if (decision === 'screen') {
        setResultsSession({ summary, beats })
        navigate('results')
      } else if (decision === 'toast') {
        const units = { h: tr('common:unit.hours'), min: tr('common:unit.minutes') }
        const duration = formatDuration(l, summary.addedSec / 60, units)
        const plan = summary.plan
        tst.show({
          tone: 'success',
          message: plan
            ? tr('celebrations:compact.addedPlan', {
                duration,
                done: plan.metAfter,
                total: plan.blocks
              })
            : tr('celebrations:compact.added', { duration })
        })
      }
    },
    [play]
  )

  // A timer commit (pause, sleep, node switch, stop) of the running node carries a summary while the timer is not idle:
  // hold it and celebrate once the timer has stayed idle ("celebrate at the end, never during practice", PLAN 8.2).
  // Manual entries (another node, or an idle timer) show at once.
  const onEvents = useCallback(
    (events: DomainEvent[], summary: ChangeSummary | undefined) => {
      const { timerNodeId: running } = latest.current
      if (summary && running !== null && summary.nodeId === running) {
        const held = pending.current
        const last = held[held.length - 1]
        if (last && continues(last.summary, summary)) {
          held[held.length - 1] = {
            events: [...last.events, ...events],
            summary: mergeSummary(last.summary, summary)
          }
        } else {
          held.push({ events, summary })
        }
        return
      }
      present(events, summary)
    },
    [present]
  )
  useDomainEvents(onEvents)
  // Dev and demo only: `light=daily,bench,node,rest,level,ach:<KEY>` in the hash plays those beats once (capture aid).
  useEffect(() => {
    if (__RELEASE__) return undefined
    const spec = parseHash(window.location.hash).query.light
    if (!spec) return undefined
    const events: DomainEvent[] = []
    for (const k of spec.split(',')) {
      if (k === 'daily') events.push({ t: 'DailyTargetMet', day: '2026-10-05' })
      else if (k === 'bench') events.push({ t: 'BenchmarkReached', benchmarkIds: ['demo'] })
      else if (k === 'node') events.push({ t: 'NodeCompleted', nodeId: 'demo' })
      else if (k === 'rest') events.push({ t: 'RestToken', kind: 'earned', tokens: 1 })
      else if (k.startsWith('ach:')) events.push({ t: 'AchievementUnlocked', key: k.slice(4) })
    }
    const id = window.setTimeout(() => present(events, undefined), 800)
    return () => window.clearTimeout(id)
  }, [present])
  useEffect(() => {
    if (timerKind !== 'idle' || pending.current.length === 0) return undefined
    const id = setTimeout(() => {
      const held = pending.current
      pending.current = []
      for (const h of held) present(h.events, h.summary)
    }, IDLE_SETTLE_MS)
    return () => clearTimeout(id)
  }, [timerKind, present])

  const head = heavy[0]
  return (
    <>
      <div
        role="region"
        aria-label={t('celebrations:region')}
        data-testid="celebration-host"
        className="pq-cel-region pointer-events-none fixed right-[calc(var(--frame-right,0rem)+1rem)] top-[calc(var(--frame-top,3.5rem)+0.5rem)] z-[55] flex max-w-sm flex-col gap-2 [&>*]:pointer-events-auto"
      >
        {light.map((s) => (
          <ErrorBoundary key={s.uid} fallback={() => null}>
            <LightBeat
              shown={s}
              onDismiss={() => dropLight(s.uid)}
              onHold={(held) => hold(s.uid, held)}
            />
          </ErrorBoundary>
        ))}
      </div>
      {head ? (
        <ErrorBoundary key={head.uid} fallback={() => null}>
          <Ceremony shown={head} onSkip={skipHeavy} />
        </ErrorBoundary>
      ) : null}
    </>
  )
}
