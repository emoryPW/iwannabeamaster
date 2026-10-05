// npm run steam:export [-- --cap <n>] [-- --streak-max <days>]
// Writes the Steamworks entry sheets (PLAN 7.8) to dist-steam/: achievements.csv/.json (one row per `onSteam`
// definition of getDefinitions(RULES)) and stats.csv/.json (statsFor(RULES)).
// More rows than the cap: writes nothing, exits 1. `--cap <n>` overrides RULES.steamAchievementCap (how the refusal
// is tested). `--streak-max <days>` overrides RULES.steamStreakMaxDays and makes the run a rehearsal of the cap lift:
// output goes only to dist-steam/rehearsal/ and the exit code is 0.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { root } from './lib/aliases.mjs'
import { loadTs } from './lib/load-ts.mjs'

function option(name) {
  const argv = process.argv.slice(2).filter((a) => a !== '--')
  const i = argv.indexOf(name)
  if (i < 0) return undefined
  const value = Number(argv[i + 1])
  if (!Number.isInteger(value) || value < 1) {
    console.error(`${name} needs a positive integer`)
    process.exit(2)
  }
  return value
}

const csvCell = (v) => {
  const s = String(v)
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
}
const toCsv = (columns, rows) =>
  [columns.join(','), ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(','))].join('\n') +
  '\n'

const capOverride = option('--cap')
const streakMax = option('--streak-max')
const rehearsal = streakMax !== undefined

const { RULES } = await loadTs('src/shared/constants.ts')
const { getDefinitions } = await loadTs('src/shared/achievements.ts')
const { statsFor, statUnlockValue } = await loadTs('src/shared/stats.ts')

const rules = rehearsal ? { ...RULES, steamStreakMaxDays: streakMax } : RULES
const cap = capOverride ?? rules.steamAchievementCap
const defs = getDefinitions(rules)
const steamDefs = defs.filter((d) => d.onSteam)
const inGameOnly = defs.length - steamDefs.length

const achievements = steamDefs.map((d) => ({
  api_name: d.key,
  name_en: d.name.en,
  description_en: d.description.en,
  name_schinese: d.name['zh-CN'],
  description_schinese: d.description['zh-CN'],
  hidden: d.hidden ? 1 : 0,
  stat: d.stat ?? '',
  stat_value: d.stat ? statUnlockValue(d) : '',
  icon: `${d.key}.png`,
  icon_locked: `${d.key}_locked.png`
}))
const stats = statsFor(rules).map((s) => ({
  name: s.name,
  type: 'INT',
  increment_only: 1,
  max_change: '',
  default: 0,
  bound_achievements: s.keys.length,
  max_unlock_value: s.maxUnlock
}))

const over = achievements.length > cap
const summary = `${achievements.length} achievements, ${inGameOnly} in-game only, cap ${cap}; ${stats.length} stats`
if (over && !rehearsal) {
  console.error(
    `REFUSED: ${achievements.length} rows exceed cap ${cap} (Valve limit, PLAN 7.8). Nothing written.`
  )
  process.exit(1)
}

const outDir = join(root, 'dist-steam', ...(rehearsal ? ['rehearsal'] : []))
mkdirSync(outDir, { recursive: true })
const aCols = Object.keys(achievements[0])
const sCols = Object.keys(stats[0])
writeFileSync(join(outDir, 'achievements.csv'), toCsv(aCols, achievements))
writeFileSync(join(outDir, 'achievements.json'), JSON.stringify(achievements, null, 2) + '\n')
writeFileSync(join(outDir, 'stats.csv'), toCsv(sCols, stats))
writeFileSync(join(outDir, 'stats.json'), JSON.stringify(stats, null, 2) + '\n')

if (rehearsal) {
  console.log(
    over
      ? `REHEARSAL: ${achievements.length} rows exceed cap ${cap}`
      : `REHEARSAL: ${achievements.length} rows within cap ${cap}`
  )
}
console.log(summary)
console.log(`wrote ${outDir}`)
