// Every named number of PLAN 2.x-7.x (PLAN 5.1, 5.9). `RULES` holds the ones the user's answers (14) or Valve change.
import type { Edition } from './types'

export interface Rules {
  restTokens: { enabled: boolean; every: number; cap: number }
  credit: { manualWindowH: number | null; manualMaxH: number }
  practiceDaySec: number
  dayCapSec: number
  steamStreakMaxDays: number
  steamAchievementCap: number
}

// Rules that depend on the user's answers (14) or on Valve's limits: change these literals only; texts, tests, stats and the Honest Page follow
export const RULES: Rules = {
  restTokens: { enabled: true, every: 6, cap: 3 }, // enabled:false = strict consecutive days; REST_WELL dropped (110 definitions, 92 on Steam)
  credit: { manualWindowH: 72, manualMaxH: 12 }, // manual entries ended <= 72 h ago count; 0 = timer only; null = all manual
  practiceDaySec: 900,
  dayCapSec: 57_600, // import, baseline, overlap, future, clock-skewed: never counted
  steamStreakMaxDays: 1000, // STREAK rungs above this are in-game only (7.8); 10000 once Valve lifts its cap
  steamAchievementCap: 100 // Valve's limit for a new app: `steam:export` and a T01b test refuse more `onSteam` definitions (7.8)
}

// Derived from RULES (never edit these; edit RULES)
export const REST_TOKENS_ENABLED = RULES.restTokens.enabled
export const REST_TOKEN_EVERY = RULES.restTokens.every
export const REST_TOKEN_CAP = RULES.restTokens.cap
export const STEAM_STREAK_MAX_DAYS = RULES.steamStreakMaxDays
export const STEAM_ACHIEVEMENT_CAP = RULES.steamAchievementCap
export const MANUAL_CREDIT_WINDOW_H = RULES.credit.manualWindowH
export const MANUAL_MAX_H = RULES.credit.manualMaxH
export const PRACTICE_DAY_SEC = RULES.practiceDaySec
export const DAY_CAP_SEC = RULES.dayCapSec

// Defaults and time
export const DEFAULT_DAY_START_HOUR = 4
export const DEFAULT_DAILY_TARGET_MIN = 30
export const DEFAULT_PROMPT_AFTER_HOURS = 3
export const PROMPT_AFTER_HOURS_MIN = 1
export const PROMPT_AFTER_HOURS_MAX = 8
export const UI_SCALE_MIN = 0.8
export const UI_SCALE_MAX = 2
export const MASTERY_TITLE_MIN = 2
export const ROOT_TARGET_MIN = 600_000
export const MASTERY_HOURS = 10_000
export const MIN_TIMER_SEGMENT_SEC = 5
export const MAX_SEGMENT_SEC = 43_200 // 12 h hard cap for a timer segment and any non-baseline session
export const MAX_BASELINE_SEC = 36_000_000
export const HEARTBEAT_SEC = 15
export const SAVE_DEBOUNCE_MS = 300
export const UNDO_MS = 6000
export const MIN_STARTED_AT = Date.UTC(2000, 0, 1)
export const MAX_STARTED_AT = Date.UTC(2100, 0, 1)
export const MIN_DAY = '2000-01-01'
export const MAX_DAY = '2100-12-31'
export const NEW_NODE_DEFAULT_MAX_MIN = 6000

// String caps
export const TITLE_MAX = 80
export const LABEL_MAX = 80
export const NOTE_MAX = 2000
export const WHY_MAX = 200

// Goal tree and benchmark limits (research-3 T2, PLAN 2.6)
export const MAX_CHILDREN = 100
export const MAX_NODES_PER_MASTERY = 1000
export const MAX_BENCHMARKS_PER_NODE = 20

// Time rules (PLAN 2.3-2.7, 4.6, 5.3, 5.4, 5.8, 7.2)
export const MANUAL_MIN_SEC = 60
export const MANUAL_FUTURE_TOLERANCE_SEC = 60
export const TICK_GAP_SEC = 120
export const TICK_AGREE_MS = 2000
export const PROMPT_GRACE_MIN = 10
export const PROMPT_REPEAT_MIN = 60
export const ZONE_JUMP_MAX_H = 22
export const CREDIT_FUTURE_TOLERANCE_MS = 300_000
export const BENCHMARK_BEAT_MARGIN_MIN = 60
export const PROJECTION_MIN_DAYS = 7
export const PROJECTION_WINDOW_DAYS = 30
export const PROJECTION_MAX_YEARS = 50
export const IMPORT_MAX_BYTES = 50 * 1024 * 1024
export const STEAM_INIT_RETRY_MS = 60_000
export const STEAM_INIT_FAST_WINDOW_MS = 600_000

// Plan blocks (PLAN 2.8, 5.1, 5.10)
export const PLAN_MAX_MIN = 720
export const PLAN_NOTE_MAX = 200
export const PLAN_PAST_DAYS = 1
export const PLAN_MAX_PER_DAY = 24
export const PLAN_MAX_LIVE = 3000
export const PLAN_MAX_REPEAT = 100
export const PLAN_MAX_WEEKS = 26
export const PLAN_KEPT_MIN_BLOCKS = 2
export const PLAN_KEPT_MIN_PLANNED_MIN = 30

// Steam cadence (PLAN 7.3)
export const STEAM_DRAIN_MS = 1500 // one unlock per 1.5 s
export const STEAM_DRAIN_SLOW_MS = 10_000 // while more than STEAM_SLOW_QUEUE_OVER are queued
export const STEAM_SLOW_QUEUE_OVER = 3
export const STEAM_RETRY_MS = [30_000, 300_000, 1_800_000] as const // 30 s, 5 min, 30 min
export const STEAM_MAX_FAILURES = 5 // then only the 5-minute tick retries
export const STEAM_TICK_MS = 300_000
export const STEAM_STORE_STATS_MS = 300_000 // storeStats at most every 5 minutes (and at quit)
export const CLOCK_CHECK_MS = 1_800_000 // at launch and every 30 minutes
export const CLOCK_SKEW_MS = 300_000 // 5 minutes from utils.getServerRealTime()

export interface EditionLimits {
  masteries: number
  depth: number // root = 0
  creditedHours: number | null // null = unlimited
}

export const LIMITS: Record<Edition, EditionLimits> = {
  full: { masteries: 20, depth: 8, creditedHours: null },
  demo: { masteries: 1, depth: 3, creditedHours: 25 }
}
