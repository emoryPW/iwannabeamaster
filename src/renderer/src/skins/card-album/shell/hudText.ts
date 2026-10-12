// HUD text and numbers for the card-album frame: pure helpers plus one hook that binds the language.
// A deliberate copy of the pixel skin's helpers (a skin may not import another skin); the words are the shared hud namespace.
import { useTranslation } from 'react-i18next'
import {
  formatDuration,
  formatHoursCeil,
  formatHoursFloor,
  formatMinutes,
  formatNumber,
  type DurationUnits
} from '@shared/i18n/format'
import type { HeroView, HudView } from '@shared/questViews'
import type { Lang } from '@shared/types'
import { pipLayout } from '@core/progress/levels'

type T = (key: string, opts?: Record<string, unknown>) => string
export type HudOther = HudView['others'][number]

/** Pips that fit the hero window: 36 at Full, 24 at Medium. */
export const MAX_PIPS = { full: 36, medium: 24 } as const
/** Practice-day key shape of the shell (`YYYY-MM-DD`). */
export type DayKey = string

export interface HudFmt {
  lang: Lang
  t: T
  units: DurationUnits
  num: (n: number) => string
  level: (n: number) => string
  /** Spoken form: `Level 16` / `等级 16`. */
  levelSpoken: (n: number) => string
  /** Punctuation of joined accessible names, per language. */
  sep: { comma: string; stop: string; colon: string }
  /** Hours rounded down, one decimal. */
  hoursFloor: (sec: number) => string
  /** Hours rounded up, one decimal. */
  hoursCeil1: (sec: number) => string
  duration: (sec: number) => string
  /** Whole minutes, rounded up (remaining) or down (done). */
  minutesCeil: (sec: number) => string
  minutesFloor: (sec: number) => string
}

/** The HUD's formatter: texts from `hud`, `common`, `home` and `masteries`, numbers from the R1i helpers. */
export function useHudFmt(): HudFmt {
  const { t, i18n } = useTranslation(['hud', 'common', 'home', 'masteries'])
  const lang: Lang = i18n.language === 'zh-CN' ? 'zh-CN' : 'en'
  const units: DurationUnits = { h: t('common:unit.hours'), min: t('common:unit.minutes') }
  const tt: T = (key, opts) => t(key, opts as never) as unknown as string
  return {
    lang,
    t: tt,
    units,
    num: (n) => formatNumber(lang, n),
    level: (n) => tt('common:level.short', { level: n }),
    levelSpoken: (n) => tt('common:level.long', { level: n }),
    sep:
      lang === 'zh-CN'
        ? { comma: '，', stop: '。', colon: '：' }
        : { comma: ', ', stop: '. ', colon: ': ' },
    hoursFloor: (sec) => formatHoursFloor(lang, sec, units),
    hoursCeil1: (sec) => formatHoursCeil(lang, sec, units, 1),
    duration: (sec) => formatDuration(lang, Math.round(sec / 60), units),
    minutesCeil: (sec) => formatMinutes(lang, Math.ceil(sec / 60), units),
    minutesFloor: (sec) => formatMinutes(lang, Math.floor(sec / 60), units)
  }
}

export interface HeroTexts {
  levelText: string
  /** `Level 16`, for accessible names. */
  levelSpoken: string
  rank: string
  /** `17/33 h to Lv 17: 16 h` */
  line: string
  /** `(1,022 / 1,980 XP)` */
  xp: string
  bar: string
  pips: number
  hoursPerPip: number
  /** `1 pip = 2 h` when one pip is more than an hour, else null. */
  caption: string | null
  /** The full sentence of the group label and the `title`. */
  full: string
}

export function heroTexts(hero: HeroView, f: HudFmt, maxPips: number): HeroTexts {
  const lv = hero.level
  const { pips, hoursPerPip } = pipLayout(lv.level, maxPips)
  const levelText = f.level(lv.level)
  const rank = hero.rankName[f.lang]
  const line = f.t('hud:hero.line', {
    into: f.num(lv.litPips),
    span: f.num(lv.spanHours),
    unit: f.units.h,
    next: lv.level + 1,
    left: f.num(Math.ceil(lv.remainingSec / 3600))
  })
  const xp = f.t('hud:hero.xp', {
    done: f.num(lv.xpInto),
    total: f.num(lv.xpSpan),
    xp: f.t('common:xp.unit')
  })
  const caption =
    hoursPerPip > 1 ? f.t('hud:hero.pip', { count: hoursPerPip, unit: f.units.h }) : null
  const base = f.t('hud:hero.label', {
    title: hero.title,
    level: f.levelSpoken(lv.level),
    rank,
    line: `${line} ${xp}`
  })
  return {
    levelText,
    levelSpoken: f.levelSpoken(lv.level),
    rank,
    line,
    xp,
    bar: f.t('hud:hero.xpBar', {
      level: lv.level,
      done: f.num(lv.xpInto),
      total: f.num(lv.xpSpan)
    }),
    pips,
    hoursPerPip,
    caption,
    full: caption ? `${base}${f.sep.stop}${caption}` : base
  }
}

/** Second and third line of a mastery slot, and the group label. */
export function slotTexts(
  o: HudOther,
  f: HudFmt
): { lv: string; rank: string; hours: string; goal: string; label: string } {
  const rank = o.rankName[f.lang]
  const hours = f.hoursFloor(o.rolledSec)
  const lv = f.level(o.level)
  const goal = o.archived
    ? f.t('masteries:card.archived')
    : o.nextRankName && o.toNextRankSec !== null
      ? f.t('hud:others.toRank', {
          time: f.hoursCeil1(o.toNextRankSec),
          rank: o.nextRankName[f.lang]
        })
      : f.t('home:home.masteries.top')
  return {
    lv,
    rank,
    hours,
    goal,
    label: `${o.title}${f.sep.comma}${f.levelSpoken(o.level)}${f.sep.comma}${hours} ${rank}${f.sep.stop}${goal}`
  }
}

export function practiceTexts(
  p: HudView['practice'],
  f: HudFmt
): { title: string; time: string; compact: string; allTime: string; help: string; label: string } {
  const title = f.t('hud:practice.title', { level: p.level.level })
  const time = f.duration(p.allSec)
  // Readable mode shows this one-decimal hours form: the exact `time` does not fit the window.
  const compact = f.hoursFloor(p.allSec)
  const allTime = f.t('hud:practice.allTime')
  const help = f.t('hud:practice.help')
  return {
    title,
    time,
    compact,
    allTime,
    help,
    label: `${title}${f.sep.comma}${time} ${allTime}${f.sep.stop}${help}`
  }
}

// A deliberate copy of the plan model's `dayLabel`: skins must not import features.
export function todayTexts(
  today: HudView['today'],
  day: DayKey,
  f: HudFmt
): {
  title: string
  date: string
  amount: string
  status: string
  bonus: string | null
  label: string
} {
  const [y, mo, d] = day.split('-').map(Number)
  const date = new Intl.DateTimeFormat(f.lang, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC'
  }).format(Date.UTC(y ?? 1970, (mo ?? 1) - 1, d ?? 1))
  const targetMin = Math.round(today.targetSec / 60)
  const doneMin = Math.floor(today.sec / 60)
  const amount = f.t('hud:today.of', {
    done: f.num(doneMin),
    target: `${f.num(targetMin)} ${f.units.min}`
  })
  const status = today.met
    ? f.t('hud:today.met')
    : f.t('hud:today.left', { left: f.minutesCeil(Math.max(0, today.targetSec - today.sec)) })
  const bonus =
    today.bonusSec > 0 ? f.t('hud:today.bonus', { bonus: f.minutesFloor(today.bonusSec) }) : null
  const title = f.t('hud:today.title')
  return {
    title,
    date,
    amount,
    status,
    bonus,
    label: [`${title}${f.sep.comma}${date}`, amount, status, bonus].filter(Boolean).join(f.sep.stop)
  }
}
