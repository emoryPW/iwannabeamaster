// Bilingual name tables and fixed texts of the achievements (PLAN 7.4). Texts built from RULES live in achievements.ts.
import type { MetricName, StatName } from './types'

export type Bi = { en: string; 'zh-CN': string }
export type Tier = 1 | 2 | 3 | 4
export type Glyph =
  'clock' | 'hourglass' | 'flame' | 'sun' | 'calendar' | 'tree' | 'flag' | 'star' | 'key'

const B = (en: string, zh: string): Bi => ({ en, 'zh-CN': zh })

/** HOURS_<N> rungs with the HOURS names, TOTAL_HOURS_<N> with the water names, and the HOURS tiers. */
export const HOUR_RUNGS: readonly { n: number; hours: Bi; total: Bi; tier: Tier }[] = [
  {
    n: 1,
    hours: B('The First Hour', '第一小时'),
    total: B('A Drop in the Ocean', '沧海一粟'),
    tier: 1
  },
  { n: 10, hours: B('Warming Up', '热身完毕'), total: B('Drop by Drop', '点点滴滴'), tier: 2 },
  {
    n: 50,
    hours: B('Getting Serious', '动真格了'),
    total: B('Little by Little', '积少成多'),
    tier: 2
  },
  {
    n: 100,
    hours: B('The First Percent', '百分之一'),
    total: B('A Small Stream', '汇成小溪'),
    tier: 3
  },
  { n: 200, hours: B('Rain or Shine', '风雨无阻'), total: B('Steady Flow', '细水长流'), tier: 3 },
  {
    n: 300,
    hours: B('Three Hundred Strong', '三百壮士'),
    total: B('Rising Water', '水涨船高'),
    tier: 3
  },
  {
    n: 500,
    hours: B('Half a Thousand', '五百小时'),
    total: B('A Strong Current', '江河奔流'),
    tier: 3
  },
  { n: 1000, hours: B('Four Digits', '四位数'), total: B('Deep Water', '积水成渊'), tier: 3 },
  {
    n: 2500,
    hours: B('Quarter-Master', '走完四分之一'),
    total: B('Open Water', '海阔天空'),
    tier: 3
  },
  {
    n: 5000,
    hours: B('Halfway Up the Mountain', '半山腰'),
    total: B('All Rivers, One Sea', '百川归海'),
    tier: 3
  },
  {
    n: 7500,
    hours: B('The Last Stretch', '登顶在望'),
    total: B('Riding the Tide', '乘风破浪'),
    tier: 3
  },
  {
    n: 10000,
    hours: B('I Wanna Be A Master', '我想成为大师'),
    total: B('The Whole Ocean', '汪洋大海'),
    tier: 4
  }
]

/** The streak rungs: 1..10, 15..100 step 5, 150..1000 step 50, 365, 1500..10000 step 500 (LAD-01), ascending. */
export const STREAK_RUNGS: readonly number[] = (() => {
  const out: number[] = []
  for (let n = 1; n <= 10; n++) out.push(n)
  for (let n = 15; n <= 100; n += 5) out.push(n)
  for (let n = 150; n <= 1000; n += 50) out.push(n)
  out.push(365)
  for (let n = 1500; n <= 10000; n += 500) out.push(n)
  return out.sort((a, b) => a - b)
})()

/** The 19 streak rungs with their own names and tiers. */
export const STREAK_NAMED: ReadonlyMap<number, { name: Bi; tier: Tier }> = new Map([
  [1, { name: B('First Spark', '第一簇火苗'), tier: 1 }],
  [2, { name: B('Back to Back', '连着两天'), tier: 1 }],
  [3, { name: B('Three in a Row', '连续三天'), tier: 1 }],
  [5, { name: B('High Five', '练满五天'), tier: 1 }],
  [7, { name: B('One Full Week', '整整一周'), tier: 2 }],
  [10, { name: B('Double Digits', '迈入两位数'), tier: 2 }],
  [30, { name: B('Thirty Days Strong', '坚持三十天'), tier: 2 }],
  [50, { name: B('Halfway to a Hundred', '百日过半'), tier: 2 }],
  [60, { name: B("It's Becoming a Habit", '渐成习惯'), tier: 2 }],
  [90, { name: B('A Full Season', '整整一季'), tier: 2 }],
  [100, { name: B('Hundred-Day Flame', '百日不熄'), tier: 3 }],
  [200, { name: B('Two-Hundred-Day Flame', '两百日不熄'), tier: 3 }],
  [300, { name: B('Three-Hundred-Day Flame', '三百日不熄'), tier: 3 }],
  [365, { name: B('Once Around the Sun', '绕日一周'), tier: 3 }],
  [500, { name: B('Five Hundred Sunrises', '五百个日出'), tier: 3 }],
  [1000, { name: B('Thousand-Day Flame', '千日不熄'), tier: 4 }],
  [2000, { name: B('The Long Haul', '长路漫漫'), tier: 3 }],
  [5000, { name: B('Deep Roots', '根深叶茂'), tier: 3 }],
  [10000, { name: B('Ten-Thousand-Day Flame', '万日不熄'), tier: 4 }]
])

/** Tier of the unnamed (pattern) streak rungs that are T2; every other pattern rung is T1. */
export const STREAK_PATTERN_T2: ReadonlySet<number> = new Set([
  150, 400, 600, 700, 800, 900, 1500, 2500, 3000, 3500, 4000, 4500, 5500, 6000, 6500, 7000, 7500,
  8000, 8500, 9000, 9500
])

export const DAYS_RUNGS: readonly { n: number; name: Bi; tier: Tier }[] = [
  { n: 30, name: B('A Month of Practice', '练满一个月'), tier: 2 },
  { n: 100, name: B('A Hundred Practice Days', '百日之功'), tier: 3 },
  { n: 365, name: B('A Year of Practice', '一年之功'), tier: 3 }
]

export interface FixedAchievement {
  key: string
  name: Bi
  description: Bi
  tier: Tier
  glyph: Glyph
  metric: MetricName
  threshold: number
  stat?: StatName
  hidden?: boolean
  enabledWhen?: 'restTokens'
}

const F = (
  key: string,
  en: string,
  zh: string,
  d: Bi,
  tier: Tier,
  glyph: Glyph,
  metric: MetricName,
  threshold: number,
  extra: Partial<Pick<FixedAchievement, 'stat' | 'hidden' | 'enabledWhen'>> = {}
): FixedAchievement => ({
  key,
  name: B(en, zh),
  description: d,
  tier,
  glyph,
  metric,
  threshold,
  ...extra
})

/** PLAN_FIRST and PLAN_DAY_KEPT; the second description is built from the PLAN_KEPT_* constants in achievements.ts. */
export const PLAN_FIRST: FixedAchievement = F(
  'PLAN_FIRST',
  'Penciled In',
  '排上日程',
  B('Schedule your first plan block.', '安排你的第一个计划块。'),
  1,
  'calendar',
  'planBlocksCreated',
  1
)
export const PLAN_DAY_KEPT_BASE = {
  key: 'PLAN_DAY_KEPT',
  name: B('Just as Planned', '照计划行事'),
  tier: 2 as Tier,
  glyph: 'calendar' as Glyph,
  metric: 'planDaysKept' as MetricName,
  threshold: 1
}

/** The other 17, in PLAN 7.4 order. */
export const OTHER_ACHIEVEMENTS: readonly FixedAchievement[] = [
  F(
    'FIRST_WISH',
    'I Wanna Be...',
    '我想成为……',
    B('Create your first mastery.', '创建你的第一个目标。'),
    1,
    'tree',
    'masteriesCreated',
    1
  ),
  F(
    'DAY_ONE',
    'Day One',
    '第一天',
    B('Finish a 15-minute timed session.', '用计时器完成一次 15 分钟的练习。'),
    1,
    'clock',
    'longestTimerSegmentSec',
    900
  ),
  F(
    'DIVIDE_CONQUER',
    'Divide and Conquer',
    '分而治之',
    B('Add 3 sub-goals of your own.', '亲手添加 3 个子目标。'),
    1,
    'tree',
    'userSubGoals',
    3
  ),
  F(
    'TO_THE_MINUTE',
    'Down to the Minute',
    '精确到分钟',
    B('Fill a sub-goal you planned in under an hour.', '练满一个计划时长不到一小时的子目标。'),
    1,
    'tree',
    'minuteNodesCleared',
    1
  ),
  F(
    'NODE_CLEARED',
    'Sub-goal Cleared',
    '关卡通过',
    B(
      'Fill the hour budget of a sub-goal (10+ hours).',
      '练满一个子目标的小时预算（10 小时以上）。'
    ),
    2,
    'tree',
    'clearedNodes',
    1
  ),
  F(
    'ALL_ACCOUNTED',
    'Every Hour Accounted For',
    '每一小时都有去处',
    B(
      'Give all 10,000 hours to 4+ sub-goals of your own, 100+ hours each.',
      '把全部 10,000 小时分给你自己建的 4 个以上子目标，每个不少于 100 小时。'
    ),
    2,
    'tree',
    'fullyAllocatedMasteries',
    1
  ),
  F(
    'OWN_YARDSTICK',
    'Your Own Yardstick',
    '自定标尺',
    B('Set a custom benchmark.', '设定你的第一个里程碑。'),
    1,
    'flag',
    'benchmarksCreated',
    1
  ),
  F(
    'BENCHMARK_BEATEN',
    'Benchmark Beaten',
    '说到做到',
    B(
      'Reach a benchmark you set at least 1 hour beyond your hours at the time.',
      '达成一个你自己设定的里程碑（设定时须比当时的进度至少多 1 小时）。'
    ),
    1,
    'flag',
    'benchmarksBeaten',
    1
  ),
  F(
    'MILESTONE_MAKER',
    'Milestone Maker',
    '里程碑收藏家',
    B(
      'Reach 5 of your own benchmarks (set the same way).',
      '达成 5 个你自设的里程碑（条件同上）。'
    ),
    2,
    'flag',
    'benchmarksBeaten',
    5,
    { stat: 'STAT_BENCH_HIT' }
  ),
  F(
    'DAILY_HOUR',
    'A Solid Hour',
    '扎实一小时',
    B('Practice 60 minutes in one day.', '单日练习满 60 分钟。'),
    1,
    'clock',
    'bestDaySec',
    3600
  ),
  F(
    'DEEP_DIVE',
    'Deep Dive',
    '深潜',
    B('Run the timer for 90 minutes without pausing.', '连续计时 90 分钟，中途不暂停。'),
    1,
    'clock',
    'longestTimerSegmentSec',
    5400
  ),
  F(
    'REST_WELL',
    'Rest Is Part of the Plan',
    '休息也是计划',
    B('A Rest Token saved your chain.', '休息券守住了你的连续练习。'),
    1,
    'star',
    'restTokensUsed',
    1,
    { enabledWhen: 'restTokens' }
  ),
  F(
    'SECRET_FINE_PRINT',
    'Read the Fine Print',
    '细读小字',
    B('Open the Honest Page.', '打开“实话实说”页面。'),
    1,
    'key',
    'honestPageOpened',
    1,
    { hidden: true }
  ),
  F(
    'SECRET_ROOSTER',
    "Rooster's Call",
    '闻鸡起舞',
    B(
      'Practice 30 minutes in a session that starts 05:00-07:00.',
      '05:00 到 07:00 之间开始并练满 30 分钟。'
    ),
    1,
    'key',
    'roosterSessions',
    1,
    { hidden: true }
  ),
  F(
    'SECRET_COMEBACK',
    'Back in the Saddle',
    '重整旗鼓',
    B('Practice again after 30+ days away.', '离开 30 天以上后重新开始练习。'),
    1,
    'key',
    'comebacks',
    1,
    { hidden: true }
  ),
  F(
    'SECRET_PIVOT',
    'A Wise Pivot',
    '及时转向',
    B(
      'Archive a mastery with 10+ hours and start another. That is not quitting.',
      '归档已练 10 小时以上的目标并新建一个目标。这不算放弃。'
    ),
    1,
    'key',
    'pivots',
    1,
    { hidden: true }
  ),
  F(
    'SECRET_WRONG_UNITS',
    'Wrong Unit, Still Counts',
    '单位错了，也算数',
    B('Reach 10,000 minutes on one mastery.', '在一个目标上累计 10,000 分钟。'),
    1,
    'key',
    'peakMasterySec',
    600000,
    { hidden: true }
  )
]
