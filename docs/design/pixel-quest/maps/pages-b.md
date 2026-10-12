# Pixel Quest map: pages B

Features mapped: `achievements`, `stats`, `plan`, `benchmarks`, `log`, `settings`, `honest`, `about`, plus every
`features/*/header.tsx` (`home`, `settings`) and every `features/*/host.tsx` (`plan`, `benchmarks`, `log`, `onboarding`).

- Repo `/Users/qaxlaptop567423/Documents/iwannabeamaster`, branch `redesign/pixel-quest`, HEAD `2d95177`. Read-only pass:
  no file under `src/`, `tests/`, `e2e/` or `scripts/` was touched. The only output is this file.
- Paths are relative to `src/renderer/src/` unless they start with `src/`, `tests/`, `e2e/`, `scripts/` or `docs/`.
  `file:N` or `file:N-M` are line numbers in the current tree.
- "Probe" means a throw-away node script run from outside the repo (not kept; the commands are in Appendix A) that loaded the real `createDemoWorld`
  and the real view builders through `scripts/lib/load-ts.mjs` and printed numbers, plus a few `getDefinitions()` and locale-file length counts. Its results are in section 1.7 and
  where a number is marked "measured" or "probe"; they are not copied from the design docs.
- Pixel Quest inputs used for comparison: `docs/design/v2-proposals/specs/D-pixel-quest.md` (cited as "spec D"),
  `docs/design/v2-proposals/specs/TOOLKIT.md` ("toolkit"), `docs/design/v2-proposals/BRIEF.md` ("brief"), the three sample
  PNGs in `docs/design/v2-proposals/D-pixel-quest/` and its `notes.md`.
- Sections called "Redesign notes" are derived from the code and flagged as such; they are not decisions.

## 0. One-screen summary

| Feature | Route / mount | Source files (lines, non-test) | Tests (describe / it) | Data hooks | SVG or canvas |
| --- | --- | --- | --- | --- | --- |
| achievements | `#/achievements` (`app/routes.ts:11`) | `index.tsx` 90, `Medal.tsx` 102, `model.ts` 78 = 270 | `achievements.test.tsx` 151 lines (6 / 9) | `useDerived` | `Medal` SVG string (`visuals/medal.ts`) |
| stats | `#/stats` (`routes.ts:13`) | `index.tsx` 116, `Bars.tsx` 75, `Heatmap.tsx` 96, `Road.tsx` 83, `TableToggle.tsx` 43 = 413 | `stats.test.tsx` 147 lines (3 / 10) | `useDoc`, `useDerived` | inline SVG: bars, heatmap |
| plan | `#/plan` (`routes.ts:7`) | `index.tsx` 228, `BlockRow.tsx` 146, `editor.tsx` 295, `host.tsx` 20, `model.ts` 29 = 718 | `plan.test.tsx` 406 lines (8 / 21) | `useDerived` (live), `useDoc`, `useDispatch`, `useReadonly`, `usePrefs`, `useToday`, `emitIntent`, `useIntent` | none (lucide icons) |
| benchmarks | `#/benchmarks` (`routes.ts:10`) | `index.tsx` 54, `BenchmarkRow.tsx` 107, `editor.tsx` 151, `host.tsx` 21, `dates.ts` 19, `rung.ts` 12 = 364 | `benchmarks.test.tsx` 283 lines (3 / 14) | `useDerived`, `useDoc`, `useDispatch`, `useCore`, `emitIntent`, `useIntent` | none |
| log | `#/log` (`routes.ts:14`) | `index.tsx` 167, `ManualDialog.tsx` 174, `BaselineDialog.tsx` 107, `EntryFields.tsx` 52, `host.tsx` 27, `reason.ts` 30, `wall.ts` 10 = 567 | `log.test.tsx` 322 lines (5 / 14) + `reason.test.ts` 43 (1 / 1) | `useDerived`, `useDoc`, `useDispatch`, `useReadonly`, `useCore`, `emitIntent`, `useIntent` | none |
| settings | `#/settings` (`routes.ts:15`) | `index.tsx` 41, `General.tsx` 104, `Practice.tsx` 120, `Data.tsx` 195, `ImportBox.tsx` 96, `Steam.tsx` 68, `channel.ts` 27, `model.ts` 37, `header.tsx` 29 = 717 | `settings.test.tsx` 357 lines (7 / 19) | `useCore` (transport), `usePrefs`, `useDoc`, `useDispatch`, `useReadonly`, `useSteamStatus` | CSS dot, CSS switch |
| honest | `#/honest` (`routes.ts:16`) | `index.tsx` 85, `credit.ts` 49 = 134 | `honest.test.tsx` 115 lines (4 / 9) | `useDoc`, `useReadonly`, `useDispatch` (one mark) | none |
| about | `#/about` (`routes.ts:17`) | `index.tsx` 49, `credits.ts` 39 = 88 | `about.test.tsx` 36 lines (2 / 3) | `useCore` (transport) | none |
| home header slot | glob `features/home/header.tsx` | `header.tsx` 9, `ChainBadge.tsx` 55 | inside `home.test.tsx` | `useDerived` | `Flame` SVG, CSS pips |
| settings header slot | glob `features/settings/header.tsx` | `header.tsx` 29 | inside `settings.test.tsx` (SET-06) | `useSteamStatus` | CSS dot |
| dialog hosts | glob `features/{plan,benchmarks,log,onboarding}/host.tsx` | 20 + 21 + 27 + 31 | inside the feature tests | `useIntent` | none |

Everything above is plain React 19 + Tailwind 4 utility classes over CSS custom properties. No page hard-codes a colour
except `visuals/medal.ts:30-35` (four metal pairs) and the `Palette` objects in `visuals/palette.ts`.

Not covered here: `home/*` except the header slot, `masteries`, `mastery`, `onboarding/Wizard` and friends, `results`, `timer`, `celebrations`, `app/Shell`. They are referenced only where they touch a page
of this map. Sibling maps in this folder at the time of writing (`pages-a.md`, `shell-ui.md`, `data-visuals.md`, `tests-tooling.md`) were not read and nothing here depends on them.

## 1. Facts every page inherits

### 1.1 How a page is mounted

- Route table: `app/routes.ts:5-18`. Each page is `lazy(() => import('@renderer/features/<name>'))`, default export is the page
  component. `ROUTE_PATTERNS` in `app/router.tsx:24-38` has 13 patterns; `app/app.test.tsx:126` asserts the route table has a
  page for every pattern.
- Router: hash `#/<route>[?query]` (`parseHash` `router.tsx:56`, `buildHash` `:65`, `matchRoute` `:78`). The query carries `lang=en|zh-CN`, `theme=light|dark`, `demo=1`
  (`app/appearance.ts:14-20`, `main.tsx:24-35`). `Outlet` (`router.tsx:153`) wraps the page in `<Suspense fallback=PageLoading key=path>`
  (`router.tsx:162-165`), `PageLoading` is `<p role="status" data-testid="page-loading">` (`router.tsx:15-22`).
- Shell (`app/Shell.tsx`): `flex h-full bg-paper text-ink` root (`Shell.tsx:74`), sidebar `w-52` = 13 rem (`:36`), a
  `<header data-testid="app-header">` holding `TimerBar`, `CelebrationHost` and `HeaderSlots` (`:77-85`), then
  `<main className="min-h-0 flex-1 overflow-auto p-6">` (`:87`) wrapping `<Outlet/>` in an error boundary keyed by path
  (`:88-90`, `:100-103`). `DialogHosts` render after the page (`:94`). Every page therefore scrolls vertically inside `main`;
  none of the pages in this map sets its own height.
- Header slots and dialog hosts need no registry: `app/hosts.tsx:6-11` globs `../features/*/header.tsx` and
  `../features/*/host.tsx` (eager), `renderAll` sorts by path (`:13-25`). Header order today: `home/header.tsx`
  (flame + pips), then `settings/header.tsx` (Steam dot). Host order: benchmarks, log, onboarding, plan. Containers are
  `data-testid="header-slots"` (`:33`) and `data-testid="dialog-hosts"` (`:45`).
- `App.tsx` provides, outermost first: `I18nextProvider`, `ErrorBoundary`, `ToastProvider`, `LiveAnnouncer`, `Shell`
  (`App.tsx:42-50`); it sets `html[data-ready=1]` when the first route has rendered and `document.fonts.ready` resolved
  (`App.tsx:28-37`). `scripts/shot.mjs` and `tests/a11y/run-axe.mjs` wait for `html[data-ready]`, so any new font or sprite loader must
  keep that gate honest.

### 1.2 Data layer (what the pages may read and call)

Hooks (all in `data/hooks.ts`, re-exported by `data/index.ts`; every page reads through the `CoreProvider` mirror, never
through IPC directly except Settings and About):

| Hook | Defined | Behaviour that matters to a redesign |
| --- | --- | --- |
| `useDerived(name, build, {live, deps})` | `hooks.ts:127-162` | memo per hook instance keyed on `doc`, `prefs`, `today`, live-segment key and `deps` (`:141-148`). `live: true` recomputes every timer second while a timer runs (`liveSegmentOf`, `:114-118`). Only Plan (and Home's strip, not in scope) use `live`. |
| `useDoc` | `:167` | whole `DocState` (Maps). Used for lookups (`doc.nodes.get`, `doc.planBlocks`, `doc.marks`, `doc.settings`). |
| `useDispatch` | `:37-86` | sends a `Command`; on failure toasts `errors:errors.<CODE>` (unless `silent`); on success with `applied.undo` toasts an Undo (unless `noUndo`) with message `opts.undoMessage ?? common:action.done`. |
| `useReadonly` | `:168` | true when the save is newer than the app; every mutating button in Plan, Log, Honest (mark) checks it. |
| `usePrefs` | `:172-181` | `[prefs, update]`; `update(patch)` dispatches `prefs.update` with `noUndo`. |
| `useToday` | `:166` | the practice day (rollover aware). |
| `useSteamStatus` | `:165` | `SteamStatus` (`src/shared/steam.ts:19-28`). |
| `useCore` | `data/context.ts:7` | `core.ctx.tzOffsetMin(at)`, `core.ctx.now()`, `core.transport.invoke(channel, req)`. |
| `emitIntent` / `useIntent` | `data/intents.ts:24`, `:35` | tiny event bus so a page can ask a host to open a dialog. `emitIntent` returns how many hosts handled it. |

Intents and who produces and consumes them (grep of the whole renderer):

| Intent (payload) | Produced by | Consumed by |
| --- | --- | --- |
| `planEditor {blockId?, nodeId?, day?}` | `plan/index.tsx:67`, `:174`; `plan/BlockRow.tsx:122`; `home/TodayPlan.tsx:116`; `mastery/PanelPlan.tsx:70` | `plan/host.tsx:8` |
| `benchmarkEditor {nodeId?, benchmarkId?}` | `benchmarks/index.tsx:14`, `:41`; `mastery/NodePanel.tsx:220` | `benchmarks/host.tsx:10` |
| `manualEntry {nodeId?}` | `log/index.tsx:48`; `mastery/NodePanel.tsx:213`; `timer/Prompts.tsx:210` | `log/host.tsx:11` |
| `baselineEntry {nodeId?}` | `log/index.tsx:55` | `log/host.tsx:12` |
| `newMastery {}` | `masteries/index.tsx:41` | `onboarding/host.tsx:13` |

Commands dispatched by pages of this map (`src/shared/contract.ts`): `plan.create|update|delete|createRepeated|deleteBatch`
(Plan, editor), `benchmark.create|update|delete` (Benchmarks), `session.addManual|addBaseline|update|delete` (Log and its
dialogs), `settings.update` (Practice), `prefs.update` (General), `steam.retry` (Steam), `meta.mark` (Honest),
`timer.start` (Plan `BlockRow`), `mastery.create`, `settings.update`, `meta.mark` (onboarding host, through `Wizard`, route mode
only for the last two). IPC channels used directly (`src/shared/ipc.ts:37-50`): `data:export`, `data:import`,
`data:backups`, `data:restoreBackup`, `data:verify`, `system:openPath` (Settings Data, About), `system:setZoom` (Settings
General).

View models (`src/core/views`, types in `src/shared/views.ts`):

| Builder | File | Consumer in this map |
| --- | --- | --- |
| `achievementEntries(state, ctx)` (not re-exported by the barrel) | `src/core/views/achievements.ts:19-27` | `achievements/model.ts:7,45` |
| `achievementsView`, `nextAchievements` | `achievements.ts:70`, `:105` | not used by the Achievements page (the page builds its own model); `nextAchievements` feeds Home |
| `statsView(state, ctx, {masteryId?})` | `src/core/views/log.ts:69-131` | `stats/index.tsx:40-44` |
| `planView(state, ctx, {from, days, live})` | `src/core/views/plan.ts:88-113` | `plan/index.tsx:102` |
| `nodePickerView(state, query, recents, limit)` | `src/core/views/picker.ts:22-73` | `plan/editor.tsx:47`, `log/EntryFields.tsx:13` |
| `benchmarksView(state, ctx)` | `src/core/views/benchmarks.ts:15-49` | `benchmarks/index.tsx:10` |
| `logView(state, {limit, nodeId})` | `log.ts:31-63` | `log/index.tsx:30` |
| `headerView(state, ctx)` | `src/core/views/header.ts:11-42` | `home/header.tsx:7` |

Pure helpers that pages call besides views: `@shared/i18n/format` (`formatDuration`, `formatHours`, `formatNumber`,
`formatPercent`, `formatDate`, `formatTime`; all `Intl`, `src/shared/i18n/format.ts:13-69`), `@core/plan` (`addDays`,
`expandRepeat`, `findOverlaps`), `@core/time` (`blockDaySupply`, `wallToEpoch`, `hostTzOffsetMin`), `@shared/achievements`
(`getDefinitions`), `@shared/constants` (`RULES`, plan and projection limits), `@core/tree/nav` (`isEffectivelyArchived`).

### 1.3 Look and primitives every page inherits

- Tokens: `styles/tokens.css` defines `--paper`, `--paper-raised`, `--paper-sunken`, `--ink`, `--ink-soft`, `--line`,
  `--line-strong`, `--vermilion`, `--accent`, `--accent-ink`, `--jade`, `--jade-ink`, `--gold`, `--focus`, `--danger`,
  `--shadow`, `--scrim`, `--goal-1..8`, `--ui-scale`, `--motion-*`, in three blocks: `:root` (light, `:3-39`),
  `:root[data-theme='dark']` (`:41-61`) and `@media (prefers-color-scheme: dark) :root:not([data-theme='light'])`
  (`:63-85`). `styles/index.css:5-31` maps them to Tailwind colours (`bg-paper`, `text-ink-soft`, `border-line`, `bg-jade`,
  `text-accent-ink`, `text-danger`, ...). `styles/base.css:1-3` sets `html { font-size: calc(16px * var(--ui-scale)) }`,
  so every `rem` utility scales with the UI scale. Reduced motion: `tokens.css:87-105` zeroes animation and transition
  durations from `data-reduce-motion` or the OS query.
- Class tally of the pages in this map (grep): colour utilities used are only `text-ink-soft` (about 35 uses), `border-line`,
  `bg-paper-raised`, `bg-paper-sunken`, `bg-paper`, `text-ink`, `text-danger`, `text-accent-ink`, `bg-jade`, `bg-ink-soft`,
  `bg-danger`, plus `var(--jade)`, `var(--gold)`, `var(--line)`, `var(--paper-sunken)` inside inline `style`/SVG attributes
  (`stats/Bars.tsx:29,42`, `stats/Heatmap.tsx:16,17`, `plan/BlockRow.tsx:63`). So a re-theme through tokens reaches every page
  in this map except the medal SVG.
- Shared primitives (`ui/`), and which feature uses which:

| Primitive | File (lines) | Test ids it owns | Used by |
| --- | --- | --- | --- |
| `Button` (primary, secondary, ghost, danger; `sm`, `md`) | `ui/Button.tsx:1-32` | none | Plan, Benchmarks, Log, Settings, About, `TableToggle` |
| `ProgressBar` (`role=progressbar`, `aria-valuenow`, default colour `var(--jade)`, height 8) | `ui/ProgressBar.tsx:1-35` | `progress-fill` (`:29`) | Achievements `Medal.tsx:46`, Stats `Road.tsx:40`, `index.tsx:104`, Plan `BlockRow.tsx:59`, Benchmarks `BenchmarkRow.tsx:54` |
| `Select` (native `<select>` + label) | `ui/Select.tsx:1-47` | prop `testId` goes to the `<select>` | Stats scope, Settings General (5), ImportBox |
| `Switch` (`role=switch`, `border-line-strong`) | `ui/Switch.tsx:1-34` | prop `testId` on the button | Settings General (quiet, sound) |
| `Field` (input or textarea, label, hint, error) | `ui/Field.tsx:1-86` | prop `testId` on the control | Plan, Benchmarks, Log dialogs, Settings Practice |
| `DurationField` (text + unit select + live echo) | `ui/DurationField.tsx:1-154` | wrapper `testId`; inner `duration-input` (`:107`), `duration-unit` (`:121`), `duration-echo` (`:136`), `duration-hint` (`:143`) | Plan editor, Benchmarks editor, Log dialogs, Settings Practice |
| `ComboBox` (ARIA 1.2 combobox) | `ui/ComboBox.tsx:1-144` | prop `testId` on the input | Plan editor, Benchmarks editor, Log `GoalPicker` |
| `Dialog` (portal, focus trap, Esc, scrim `var(--scrim)`, `max-w-md`, close button `×`) | `ui/Dialog.tsx:1-116` | prop `testId` on `role=dialog` | Plan delete, all editors, onboarding host, `ConfirmDialog` |
| `ConfirmDialog` (typed word) | `ui/ConfirmDialog.tsx:1-95` | `confirm-dialog`, `confirm-cancel`, `confirm-ok`, `confirm-input` | Settings Backups, ImportBox |
| `EmptyState` (dashed card) | `ui/EmptyState.tsx:1-19` | prop `testId` | Benchmarks, Log |
| `Toast` / `useToast` (region bottom right, 5 s, 6 s with Undo) | `ui/Toast.tsx:1-105` | `toast-region`, `toast`, `toast-undo` | via `useDispatch`, Settings Data, ImportBox |
| `Tabs`, `Ring`, `HatchedBar`, `Tooltip` | `ui/Tabs.tsx`, `Ring.tsx`, `HatchedBar.tsx`, `Tooltip.tsx` | `ring-arc`, `bar-segment-<id>` | not used by any page in this map (Tabs: mastery Workspace; Ring: Home, Results; HatchedBar: mastery allocation) |

  Contract tests on the primitives: `ui/primitives.test.tsx`, `inputs.test.tsx`, `overlays.test.tsx`;
  `tests/a11y/switch.boundary.test.tsx:6-13` asserts the Switch class list contains `border-line-strong` and not plain
  `border-line`; `tests/a11y/control-boundary.contrast.test.ts:58-75` reads nine source files (Button, ComboBox, DurationField,
  ConfirmDialog, ErrorBoundary, Field, Select, Switch, mastery `DeleteNodeDialog`) and fails if any contains `border-line`
  not followed by `-` or a word character.
- Heading levels: Shell sidebar owns the only `h1` (`Shell.tsx:37`, text `common:app.title`; `e2e/typing.spec.ts:21` asserts
  `h1` has text "I Wanna Be A Master"). Pages use `h2` for the page title, `h3` for sections, `h4` for rows or subsections.
  `Dialog` title is an `h2` (`ui/Dialog.tsx:98`).
- Lucide icons in this map: `plan/index.tsx:3` (`ChevronLeft`, `ChevronRight`, `Plus`), `plan/BlockRow.tsx:2` (`Check`, `Pencil`,
  `Play`, `Trash2`). Settings, Stats, Benchmarks, Log, Achievements, Honest, About use no icon library.

### 1.4 i18n mechanics

- Resources: `src/shared/locales/{en,zh-CN}/<ns>.json`, 19 namespaces, globbed eagerly by `app/i18n-glob.ts:9-12`; instance per
  language `app/i18n.ts:9-22` (`fallbackLng: 'en'`, `escapeValue: false`). `npm run check:i18n` and
  `tests/i18n/i18n.test.ts` fail on key, placeholder or plural-category mismatch between languages (`scripts/check-i18n.mjs`).
- Namespaces read by this map and their leaf-key counts (en): `achievements` 24, `stats` 42, `plan` 77, `benchmarks` 36,
  `log` 58, `settings` 88, `honest` 27, `about` 12, plus `common` (units, actions, duration, dialog, combobox, toast, error),
  `errors` (`errors.<CODE>`, 27 codes), `home` (only `home.tokens.summary`, `home.chain.flame`, `home.chain.days` for the
  chain badge), `onboarding` (only `onboarding.title` for the host). A heuristic scan found one unreferenced key:
  `log.manual.noGoal`.
- Not in locale files: achievement names and descriptions (bilingual `Bi` data in `src/shared/achievementData.ts` and
  `src/shared/achievements.ts:38-87`), rank names (`src/shared/ranks.ts:15-26`), demo titles (`src/core/demo/titles.ts`).
- Copy lint (`tests/copy-lint.test.ts`, rules in `tests/i18n/copyLint.ts:6-31`): ban lists (`streak lost`, `don't break`, `hurry`,
  `last chance`, `falling behind`, `you failed`, `grind`; zh `断签 最后机会 限时 落后 失败了 内卷`) apply to the namespaces
  `home`, `results`, `celebrations`, `achievements`, `onboarding`, `plan`; the strict list (`missed`, `overdue`; zh `错过`, `逾期`)
  applies to `home`, `results`, `plan` only. The zh glossary-forbidden variants (`自订 基准线 盆栽 诚实页 时间块 「 」`) apply to every
  namespace. `stats`, `benchmarks`, `log`, `settings`, `honest`, `about` have no English ban list (brief 6.1 still applies to them).
- Number and date formatting, per page (matters for the "clearer numbers" request, because a pixel font must cover these
  outputs):

| Page | What is printed | Formatter |
| --- | --- | --- |
| Achievements | `234 of 300 credited hours` (floor / round of seconds over 3600), `best chain 41 of 50 days`, `N of M practice days`, `34 of 111 earned`, earned date | `Intl.NumberFormat(lang)` (`Medal.tsx:23,28-41`); counts are raw integers in the template; date is `new Date(unlockedAt).toLocaleDateString(lang)` (`Medal.tsx:59`), host time zone, en gives `10/5/2026`, zh-CN `2026/10/5` |
| Stats | totals and averages `1 h 5 min`; road `273 h of 10,000 h (2.7%)`; eta `about 18 months`; date `Apr 19, 2028`; what-ifs `1 h a day: Master in about 26.6 years`; bar and cell tooltips | `formatDuration` (`stats/index.tsx:46`), `formatHours(.., 0)`, `formatPercent(.., 1)` (`Road.tsx:33-37`), `etaText` (`Road.tsx:11-15`), `dayLabel` (medium `formatDate`, `benchmarks/dates.ts:6-13`), `formatNumber` |
| Plan | `08:00`, `30 min planned`, `15 min of 30 min`, `45 min logged of 1 h 30 min planned`, `Mon, Oct 5` | `hhmm` (`plan/model.ts:5-9`), `formatDuration` with `common:unit.*`, `dayLabel` (own copy with short weekday, `plan/model.ts:20-29`) |
| Benchmarks | `41.8 h of 51.8 h`, `About 20 min a day gets you there.`, `Target date: Nov 4, 2026.` | `formatHours` (1 decimal default, `BenchmarkRow.tsx:60-64`), `formatDuration`, `formatDate(lang, at, tz)` (`:68`), `dayLabel` |
| Log | `14:20`, `45 min`, heading `Monday, October 5, 2026`, `45 min that day` | `formatTime` (24 h), `formatDuration`, `formatDate(.., 'long')` (`log/index.tsx:72`) |
| Settings | `150%`, `480`, `3`, `Mar 9, 2026 14:20`, backup rows `name, saved <date>` | `settings.general.scaleOption`, `String()`, `formatDate` + `formatTime` (`Steam.tsx:15-16`, `Data.tsx:80-83`) |
| Honest | `16 h` cap, `15 minutes`, `100`, `111`, `18` | `formatDuration` (`honest/index.tsx:35`), raw ints from `RULES` and `getDefinitions` |

  Non-ASCII glyphs the English UI of this map uses (grep): `·` U+00B7 (`stats/index.tsx:102`, `log/index.tsx:100`,
  `about/index.tsx:39,41`), `›` U+203A (`plan/BlockRow.tsx:24`), `—` U+2014 (`log/index.tsx:91`), `×` U+00D7 (`ui/Dialog.tsx:107`,
  `ui/Toast.tsx:71`), `∞` U+221E (`ui/DurationField.tsx:95`). The English locale files of this map contain no other
  non-ASCII character (apostrophes and quotes are ASCII), except the language name `简体中文` in `settings.json`. zh-CN output adds
  `年 月 日 周一` (from `Intl`), `小时 分钟`, full-width `（ ）`, `……`, and `“ ”`.
  `tabular-nums` is used three times (`plan/BlockRow.tsx:38`, `log/index.tsx:104`, `home/ChainBadge.tsx:49`).

### 1.5 Tests and checks that bind any redesign of these pages

| Guard | What it enforces on these pages |
| --- | --- |
| Per-feature component tests (section per feature below) | exact test ids, roles, copy strings, DOM order, axe clean, zh-CN has no raw keys |
| `tests/a11y/screens.axe.test.ts:12-52` (list at `:12`, loop at `:26-52`) | axe (colour contrast off) on `home, plan, mastery/demo-m1, log, achievements, settings` x `en, zh-CN` inside the real `Shell` on the demo world; waits for `page-plan`, `page-log`, `page-achievements`, `page-settings` |
| `tests/integration/routes.test.ts:12-57` (route list `:12-26`, raw-key check `:53`) | all 13 routes render in both languages inside `Shell` on the demo world: `main` has children, no `page-loading`, no `error-boundary`, and `textContent` must not match `/\b[a-z]+\.[a-z]+\.[a-zA-Z]+\b/` (a raw i18n key detector) |
| `tests/a11y/run-axe.mjs:17-19,54,64-66` (real Chromium, rule sets wcag2a, wcag2aa, wcag21a, wcag21aa and best-practice, so colour contrast is on, `reducedMotion: reduce`) | `home, plan, mastery/demo-m1, log, achievements, settings` x `en, zh-CN` x `light, dark`, built through `scripts/lib/build-iso.mjs` |
| `tests/a11y/tokens.contrast.test.ts:1-83` | reads `styles/tokens.css`, parses the blocks `:root {`, `:root[data-theme='dark'] {`, `:root:not([data-theme='light']) {` for 6-digit hex values and asserts: `ink`, `ink-soft`, `accent`, `danger` >= 4.5 on `paper`, `paper-raised`, `paper-sunken`; `focus` >= 3; `accent-ink` on `accent` >= 4.5; `jade-ink` >= 4.5 and `jade`, `line-strong` >= 3 on the three surfaces; the media-query dark block mirrors the `data-theme` dark block |
| `tests/a11y/control-boundary.contrast.test.ts:1-80` | `line-strong`, `ink`, `accent`, `danger` >= 3 on the surfaces; `line` stays < 3 on `paper`; the nine control files may not use plain `border-line` |
| `tests/copy-lint.test.ts`, `tests/i18n/i18n.test.ts` | copy bans and glossary, key parity (section 1.4) |
| `e2e/*.spec.ts` | `h1` text (`typing.spec.ts:21`), `nav-<route>` (`locale.spec.ts:11-16`), `settings-language`, `html[lang]`, `plan-block-<id>`, `plan-start-<id>` from Home (`plan.spec.ts:26-27`), `manual-entry-open`, `manual-entry-dialog`, `manual-entry-save` on `#/log` (`hours100.spec.ts:13-17`), `export-json`, `import-file`, `toast` (`data.spec.ts:19-36`), `app-header`, `html[data-ready=1]` (`smoke.spec.ts`) |
| ESLint and size rules (`README.md` Conventions 4) | TypeScript strict, no `any`, files about 400 lines (ESLint max 450), `src/core` and `src/shared` pure, strings only through i18n keys |
| `tests/setup-renderer.ts:7-56` | jsdom stubs: `matchMedia` (always false), no-op `ResizeObserver` and `IntersectionObserver`, `scrollIntoView`, and a **2D canvas context that is a Proxy** (`getContext('2d')`): every method returns `undefined` except `measureText`, which returns `{width: 0}`, and every property write is accepted; code that reads `getImageData(...).data` (an icon pixelator, spec D 7.1) breaks in component tests unless it guards or the stub is extended |
| `index.html` CSP | `font-src 'self' data:`, `style-src 'self' 'unsafe-inline'`, `img-src 'self' data: blob:`, `script-src 'self'`, `connect-src 'self'`: Google Fonts links in the sample HTML cannot load in the app; fonts must be bundled (today `main.tsx:1-3` imports three `@fontsource-variable/*` packages) |

### 1.6 Cross-cutting couplings that are easy to miss

- **Home's Today strip copies Plan's row.** `home/TodayPlan.tsx:20-70` re-implements `plan/BlockRow.tsx` with `home.plan.*` keys and the
  same ids `plan-block-<id>`, `plan-status-<id>`, `plan-start-<id>`, `plan-done-<id>`, plus `plan-add` (`TodayPlan.tsx:115`, the
  same id as `plan/index.tsx:172`). The two never mount together, and `e2e/plan.spec.ts:24-27` relies on the Home copy.
- **Two `dayLabel` functions.** `plan/model.ts:20-29` (weekday short + month short + day) and `benchmarks/dates.ts:6-13` (medium
  `formatDate`); Stats imports the Benchmarks one (`stats/Bars.tsx:6`, `Heatmap.tsx:6`, `Road.tsx:6`). Moving or renaming
  `benchmarks/dates.ts` breaks Stats.
- **Medal builders feed the Steam art.** `scripts/gen-assets.mjs:7-16` loads `visuals/build.ts` (`buildMedal`, `GLYPHS`, `buildSigil`,
  `buildFlame`, `buildBonsai`) to render `steam/art/achievements/<API>.png` and `<API>_locked.png` for every definition and the
  app icon. `visuals/medal.test.ts` (MED-01, MED-02, "every achievement definition maps to a drawable medal") and
  `visuals/components.test.tsx` pin the same builders. Replacing the in-app medal must keep `buildMedal` working or fork it.
- **The Honest page has a side effect.** Mounting `HonestPage` dispatches `meta.mark seen:honest` once (`honest/index.tsx:79-83`);
  `src/core/progress/metrics.ts:217` turns the mark into the metric `honestPageOpened`, which unlocks the hidden achievement
  `SECRET_FINE_PRINT` ("Read the Fine Print", `achievementData.ts:308-318`). Anything that restyles or lazy-loads the page must
  keep the mark behaviour (HON-01).
- **Settings applies UI scale twice.** `settings/General.tsx:12-16` calls `update({uiScale})` and `system:setZoom`;
  `app/appearance.ts:28` writes `--ui-scale`, `styles/base.css:2` multiplies the root font size by it, and
  `src/main/app/window.ts:84-98` plus `src/main/index.ts:190` apply the same factor as Electron zoom. Rem-based sizes therefore
  scale by the factor squared and px-based sizes by the factor. `PLAN.en.md:457,465` only says "UI scale 80-200%". Verify in the
  running app before building an integer pixel grid on top of it.
- **Prefs are validated strictly.** `src/shared/schema.ts:196-212` (`prefsShape`, `DevicePrefsSchema` as `z.strictObject`, the patch schema), loaded by
  `src/main/persistence/prefs.ts:74-78`: a stored `device.json` that fails the schema is replaced by defaults ("device.json
  invalid; using defaults"). A new required pref (a skin id, a "Readable text" flag) would reset every existing player's language,
  theme, scale and motion unless the field is optional or defaulted. Defaults are repeated in `main/persistence/files.ts:67-81`,
  `data/mirror.ts:12-24` (`EMPTY_PREFS`), `dev/memoryTransport.ts:28-42`, and the type in `shared/types.ts:86-98`.

### 1.7 Demo-world probe (what `?demo=1` and the tests actually show) versus the Pixel Quest mock numbers

Probe date 2026-10-05 14:20 UTC, `createDemoWorld({lang:'en', now, scale:'normal', tzOffsetMin:0})`, default `RULES`.

| Item | Measured | Mock (brief 5, spec D) | Match |
| --- | --- | --- | --- |
| Achievements earned | 34 of 111; HOURS 5/12, TOTAL_HOURS 6/12, STREAK 12/65, others 11/22 | same | yes |
| Next HOURS rung | Three Hundred Strong, 844,140 s of 1,080,000 s (234.5 h of 300 h, 78.2%) | 234 / 300 h, 78% | yes |
| Next STREAK rung | "25-Day Chain", 24 of 25 (best chain 24) | next at 25, best 24 | yes |
| Earned "others" (11) | DAYS_30 A Month of Practice, DAYS_100 A Hundred Practice Days, PLAN_FIRST, FIRST_WISH, DAY_ONE, DIVIDE_CONQUER, OWN_YARDSTICK, DAILY_HOUR, DEEP_DIVE, REST_WELL, SECRET_WRONG_UNITS | Penciled In, Just as Planned, I Wanna Be..., Day One, Divide and Conquer, Down to the Minute, Sub-goal Cleared, Your Own Yardstick, Benchmark Beaten, A Solid Hour, Deep Dive | **no**: the counts match, the sets differ (demo has the two DAYS rungs, Rest Is Part of the Plan and one hidden earned; mock has Just as Planned, Down to the Minute, Sub-goal Cleared, Benchmark Beaten) |
| Hidden slots | 4 masked ("???"), 1 hidden earned ("Wrong Unit, Still Counts") | 5 masked | **no** |
| Unlock dates | all 34 are 2026-10-05 | 4 older mock dates, 2 on 10/5/2026 | **no**: a screenshot cannot show a date spread |
| Steam sync | 33 `sent`, 1 `waiting` (the last record, SECRET_WRONG_UNITS) | all sent | no |
| Stats totals | today 2,700 s (45 min), week 2,700 s, month 10,200 s (2 h 50 min), all time 1,772,220 s (492 h 17 min) | 45 min / 45 min / 2 h 50 min / 492 h 17 min | yes |
| Averages | 7 d 2,057 s (34 min), 30 d 3,188 s (53 min) | 34 min, 53 min | yes |
| Road (auto scope = AI) | 982,920 s = 273.0 h, 2.73%, rank 4 Practitioner (fraction 0.0921), next-rank eta 562 days, `masterHidden: true`, what-ifs 9,727 / 4,864 / 3,243 / 2,432 / 1,622 days = 26.6 / 13.3 / 8.9 / 6.7 / 4.4 years | same | yes |
| AI branch hours (Stats breakdown) | Research 53.2, Math 51.8, Data 44.5, Machine learning 43.3, Programming 41.8, Deep learning 38.5 (sum 273.1) | Math 51.8, Programming 41.8, ML 58.6*, DL 47.3*, Data 39.9*, Research 33.6* | **no** for four branches (the starred mock values); real branch levels would be 7, 7, 6, 6, 6, 6 = skill total 38, not 37 |
| Benchmarks | 6 rows: "Missed deadline" (Guitar > Technique, 40.6 of 45.6 h, `overdue`, 2026-09-21), "Next checkpoint" (AI > Programming, 41.8 of 51.8 h, 2026-11-04), "Stretch goal" (Guitar > Repertoire, 40.9 of 60.9 h, 2027-01-03), "Open ended" (Guitar > Theory, no date), "Beaten early" (reached), "First milestone" (reached) | 3 benchmarks, third named "Earlier target" | **no**: the demo label "Missed deadline" / "错过的期限" (`src/core/demo/titles.ts:51`) contains the banned words `missed` / `错过` and is user-visible on `#/benchmarks?demo=1` |
| Plan window | 22 days 2026-09-28 .. 2026-10-19; today has 3 blocks (08:00 done 30 m, 14:00 inProgress 15 m, 20:00 planned); 2026-10-02 has one `notDone`; 6 repeat blocks (`demo-batch-1`, 18:00, 45 m) from 10-07; no overlaps | 3 blocks today, 1 of 3 done | yes |
| Header | chain 7, best 24, Rest Tokens 1 of 3 | same | yes |
| Log | 153 days with rows (limit 200 rows of 544), at most 2 rows per day, sources `timer:counts` and `manual:progress` | not mocked | n/a |

## 2. Achievements (`features/achievements/`)

### 2.1 Files

| File | Lines | Role | Kind |
| --- | --- | --- | --- |
| `index.tsx` | 90 | `AchievementsPage` (default export), `AchievementsBody`, `Ladder` | presentation, one local UI state (`open` fold, `:11`) |
| `Medal.tsx` | 102 | `useLang`, `ProgressLine`, `MedalCard` | presentation; picks the progress sentence by family |
| `model.ts` | 78 | `buildAchievementsModel(state, ctx)` | pure logic (no React) |
| `achievements.test.tsx` | 151 | ACH-UI-01..06 | tests |

### 2.2 Component tree

```
AchievementsPage                          index.tsx:87   useDerived('achievements') -> AchievementsModel
└─ AchievementsBody({model})              index.tsx:48   renders from props only (testable without a CoreProvider)
   <section data-testid="page-achievements" class="space-y-8">                                  :51
   ├─ <header class="space-y-1">                                                                :52
   │   ├─ <h2 text-xl font-semibold>   t('achievements.title')                                   :53
   │   ├─ <p text-sm text-ink-soft>    t('achievements.summary', {earned, total})                :54
   │   └─ <p text-sm><a class=underline href=buildHash('honest')> t('achievements.honestLink')  :57-61
   ├─ model.ladders.map(l => <Ladder/>)  families HOURS, TOTAL_HOURS, STREAK                    :63-65
   │   <section aria-labelledby="ladder-F-h" data-testid="ladder-F" class="space-y-3">          :14-15
   │   ├─ <div flex flex-wrap items-baseline justify-between gap-2>                              :16
   │   │   ├─ <h3 id="ladder-F-h" text-lg font-semibold> family + <span ml-2 text-sm text-ink-soft> "{earned} of {total}"  :17-22
   │   │   └─ <button type=button aria-expanded aria-controls="ladder-F-list" data-testid="ladder-F-toggle" class="text-sm underline">  :23-34
   │   ├─ <p text-sm text-ink-soft> noneYet   (only when earned.length === 0 && !open)           :36-38
   │   └─ <ul id="ladder-F-list" class="grid gap-2 md:grid-cols-2"> MedalCard x (earned + next | all)  :39-43
   └─ model.singles.map(...)  families DAYS, PLAN, OTHER (empty ones dropped)                    :66-82
       <section aria-labelledby="single-F-h" data-testid="group-F" class="space-y-3">
       ├─ <h3 id="single-F-h" text-lg font-semibold> family                                      :73-75
       └─ <ul class="grid gap-2 md:grid-cols-2"> MedalCard x entries                             :76-80

MedalCard({entry})                         Medal.tsx:56
<li data-testid="achievement-KEY" class="flex gap-3 rounded-lg border border-line bg-paper-raised p-3 [opacity-90 if unearned]">  :61-64
├─ <Medal tier glyph locked={!earned} size={56}/>                                                 :65  (visuals/Svgs.tsx:36)
└─ <div min-w-0 flex-1>
   ├─ <h4 font-medium> name[lang]                                                                 :67
   ├─ <p text-sm text-ink-soft> description[lang]                                                 :68
   ├─ earned   -> <p mt-1 text-sm data-testid="earned-date"> t('achievements.earnedOn', {date})  :69-73
   │  unearned -> ProgressLine = [<p text-sm text-ink-soft>text</p>] + <ProgressBar height=6>     :74, :15-54
   ├─ <div mt-2 flex flex-wrap gap-2 text-xs> badges, each "rounded border border-line px-1.5 py-0.5"  :76-95
   │     edited [data-testid="edited"], inGameOnly [data-testid="in-game-only"], sync [data-testid="sync-waiting|sync-sent|sync-found"]
   └─ inGameOnly note <p mt-1 text-xs text-ink-soft>                                              :96-98
```

### 2.3 Data read

- Hook: `useDerived('achievements', ({state, ctx}) => buildAchievementsModel(state, ctx))` (`index.tsx:88`). Not live: it
  recomputes only when the document, prefs or practice day change. The page dispatches nothing and reads no other hook.
- `model.ts` builds on `achievementEntries(state, ctx)` (`src/core/views/achievements.ts:19-27`), one `AchievementEntryView`
  per definition (111): `key, family, n, name: Bi, description: Bi, tier 1..4, glyph, hidden, masked, earned, unlockedAt,
  inGameOnly, progress {value, threshold, ratio}` (`src/shared/views.ts:261-278`). Rules inside it: value is
  `max(metric, Steam high-water * unit)` (`achievements.ts:30-45`); an earned entry reports `max(value, threshold)`
  (`:65-66`); a hidden entry that is not earned is masked: name and description are `???`, progress is `{0, 0, 0}`
  (`:15`, `:55-56`, `:64`).
- `model.ts` adds `sync` (`'waiting' | 'sent' | 'found' | null`, `:48-52`: earned and not in-game-only; `origin === 'steam'`
  gives found, `steamSyncedAt === null` gives waiting, else sent) and `edited` (`:53-56`: earned, `origin === 'local'`, and the live
  metric is below the threshold). It calls `computeMetrics` once itself (`:43`) and once inside `achievementEntries`.
- Output shape (`model.ts:10-35`): `ladders[3]` (`HOURS`, `TOTAL_HOURS`, `STREAK`; each `{family, earned[], next | null, all[]}`),
  `singles[]` (`DAYS`, `PLAN`, `OTHER`, in that order, empty families dropped, `:37-39`, `:68-71`), `earnedCount`, `total`.
- Definition order and counts (`src/shared/achievements.ts:90-184`, `tests` LAD-01): HOURS 12 (1, 10, 50, 100, 200, 300, 500,
  1000, 2500, 5000, 7500, 10000 h), TOTAL_HOURS 12 (same rungs), STREAK 65 (1..10, 15..100 step 5, 150..1000 step 50, 365,
  1500..10000 step 500), DAYS 3 (30, 100, 365), PLAN 2 (`PLAN_FIRST`, `PLAN_DAY_KEPT`), OTHER 17 (12 visible, 5 hidden:
  `SECRET_FINE_PRINT`, `SECRET_ROOSTER`, `SECRET_COMEBACK`, `SECRET_PIVOT`, `SECRET_WRONG_UNITS`). Total 111, `onSteam` 93
  (the 18 streak rungs above 1000 days are in-game only). Tiers: HOURS 1 h T1, 10 and 50 h T2, 100 to 7,500 h T3, 10,000 h T4;
  TOTAL_HOURS tier is `max(1, hours tier - 1)` (`achievements.ts:116`); STREAK per `STREAK_NAMED` and `STREAK_PATTERN_T2`
  (`achievementData.ts:84-110`); DAYS and fixed ones carry their own tier. Tier counts over the 111 (probe): T1 48, T2 42, T3 18, T4 3
  (`HOURS_10000`, `STREAK_1000`, `STREAK_10000`).
- Glyphs used by definitions: `clock` (HOURS, `DAY_ONE`, `DAILY_HOUR`, `DEEP_DIVE`), `hourglass` (TOTAL_HOURS), `flame` (STREAK),
  `sun` (DAYS), `calendar` (PLAN), `tree` (`FIRST_WISH`, `DIVIDE_CONQUER`, `TO_THE_MINUTE`, `NODE_CLEARED`, `ALL_ACCOUNTED`), `flag`
  (`OWN_YARDSTICK`, `BENCHMARK_BEATEN`, `MILESTONE_MAKER`), `star` (`REST_WELL`), `key` (the five hidden ones). That is the
  9-glyph set `GLYPH_PATHS` (`visuals/medal.ts:7-18`).

### 2.4 Test ids and ARIA hooks

| Id / hook | Where | Meaning |
| --- | --- | --- |
| `page-achievements` | `index.tsx:51` | page root; waited for by `tests/a11y/screens.axe.test.ts` and `run-axe.mjs` |
| `ladder-HOURS`, `ladder-TOTAL_HOURS`, `ladder-STREAK` | `index.tsx:15` (`id = ladder-${family}`) | one section per ladder; the test counts `achievement-*` inside it |
| `ladder-<F>-toggle` | `index.tsx:27` | fold toggle, `aria-expanded`, `aria-controls="ladder-<F>-list"` |
| `group-DAYS`, `group-PLAN`, `group-OTHER` | `index.tsx:70` | the three single-family sections |
| `achievement-<KEY>` (111 possible, e.g. `achievement-HOURS_200`) | `Medal.tsx:62` | one card per definition |
| `earned-date` | `Medal.tsx:70` | only on earned cards |
| `edited` | `Medal.tsx:78` | "history edited" badge |
| `in-game-only` | `Medal.tsx:83` | "In-game only" badge |
| `sync-waiting`, `sync-sent`, `sync-found` | `Medal.tsx:89` | Steam sync badge |
| `progress-fill` | `ui/ProgressBar.tsx:29` | inside every unearned card |
| `aria-labelledby` on every section; `role="progressbar"` with label `achievements.progress.label` | `index.tsx:15,69`, `ui/ProgressBar.tsx:20-26` | landmark and progress semantics |
| `role="heading"` per card (`h4`) | `Medal.tsx:67` | ACH-UI-03 reads the masked name through `getByRole('heading')` inside the card |

### 2.5 i18n

- Namespace `achievements` only (`useTranslation('achievements')` at `index.tsx:10,49`, `Medal.tsx:22,57`); `Medal.tsx:11`
  reads `i18n.language` through `useTranslation()` to get `Lang`.
- Keys used: `achievements.title` (`index.tsx:53`), `.summary` (`:55`), `.honestLink` (`:59`), `.count` (`:20`), `.noneYet` (`:37`),
  `.showAll` (`:33`, `{{count}}` rungs), `.showFewer` (`:32`), `.family.{HOURS,TOTAL_HOURS,STREAK,DAYS,PLAN,OTHER}` (`:18`,
  `:74`), `.earnedOn` (`Medal.tsx:71`), `.edited` (`:79`), `.inGameOnly` (`:84`), `.inGameOnlyNote` (`:97`),
  `.sync.{waiting,sent,found}` (`:92`), `.progress.label` (`:49`), `.progress.hours` (`:28`), `.progress.streak` (`:33`),
  `.progress.days` (`:38`). All 24 leaf keys are used.
- en strings that matter for layout: title "Achievements"; summary "{{earned}} of {{total}} earned."; family names "Hours on a single
  mastery", "Total hours", "Streaks", "Practice days", "Plan", "Discovery"; "Show all {{count}} rungs"; "Earned {{date}}";
  "Waiting for Steam", "Sent to Steam", "Found on Steam"; "history edited"; "In-game only"; note "Steam allows 100 achievements for a
  new game. This one is kept here and goes to Steam when the limit is lifted."; progress "{{value}} of {{target}} credited hours",
  "best chain {{value}} of {{target}} days", "{{value}} of {{target}} practice days". zh-CN: 成就, 已获得 {{earned}} / {{total}}。,
  单个目标的小时数, 总小时数, 连续练习, 练习日, 计划, 探索, 显示全部 {{count}} 档, 获得于 {{date}}, 等待同步到 Steam, 已发送到 Steam,
  已在 Steam 上找到, 历史已编辑, 仅限游戏内.
- Not in locale files: names and descriptions (`entry.name[lang]`, `entry.description[lang]`, `Medal.tsx:49,67-68`), e.g. "Rain or
  Shine" / 风雨无阻, "Practice 200 hours on a single mastery." / 在同一个目标上累计练习 200 小时。

### 2.6 Tests (`achievements.test.tsx`, helper `view()` renders `AchievementsBody` with `makeCtx({now: NOW})` inside only an `I18nextProvider`)

| ID | Lines | Exactly what it asserts |
| --- | --- | --- |
| ACH-UI-01 | `:27-46` | world with unlocks `HOURS_1, HOURS_10, STREAK_1, STREAK_2, STREAK_3`: `ladder-HOURS` holds 3 `achievement-*` cards (2 earned + next), `ladder-TOTAL_HOURS` 1 (next only), `ladder-STREAK` 4; for each of HOURS 12, TOTAL_HOURS 12, STREAK 65 the toggle text contains `Show all N rungs`, a click makes the ladder hold N cards and sets `aria-expanded="true"` |
| ACH-UI-02 | `:48-71` | unlocks `STREAK_1, 2, 3, 1500`; `STREAK_2` synced, `STREAK_3` steam-origin synced: `sync-waiting` "Waiting for Steam" on STREAK_1, `sync-sent` "Sent to Steam" on STREAK_2, `sync-found` "Found on Steam" on STREAK_3; `STREAK_1500` shows `in-game-only` "In-game only", its card text contains the full Steam-cap sentence, and it has no `sync-*` badge |
| ACH-UI-03 | `:73-84` | `achievement-SECRET_FINE_PRINT` has a heading whose text is `???` until unlocked, then its text contains "Read the Fine Print" (it is visible without opening any ladder because it lives in `group-OTHER`) |
| ACH-UI-04 | `:86-124` | progress from high-water marks: `STAT_PEAK_MASTERY_MIN = 120*60` and `STAT_BEST_STREAK_DAYS = 41` give `HOURS_1000` text "120 of 1,000 credited hours" and `STREAK_50` "best chain 41 of 50 days" (both after opening the ladders); `HOURS_1` earned with no sessions shows `edited` "history edited"; model check: `DAILY_HOUR` with a 90-minute session has `edited === false` (read through `singles.at(-1)` = OTHER); a steam-origin `HOURS_1` has `sync === 'found'` and `edited === false` |
| ACH-UI-05 | `:126-142` | `AchievementsPage` on the demo world (`renderWithCore`): `page-achievements` present, link named /honest page/ has `href="#/honest"`, text "Discovery" present, no axe violations; `AchievementsBody` with every ladder opened has no axe violations |
| ACH-UI-06 | `:144-150` | zh-CN with `STREAK_1500`: text "连续练习" present, `container.textContent` does not match `/achievements\./`, the card contains "仅限游戏内" |

Core-level tests of the same data: `src/core/views/achievements.test.ts` (LAD-04 `achievementsView`, LAD-05 `nextAchievements`);
`src/shared/tables.test.ts:34-36,70,218-221` (111 definitions, unique names in both languages, all 111 `onSteam` when the streak cap is
10000); visual builders: `visuals/medal.test.ts` (MED-01, MED-02, all definitions drawable), `visuals/components.test.tsx:11`.

### 2.7 Presentation versus logic

| Part | Kind |
| --- | --- |
| `buildAchievementsModel` (sync state, `edited`, grouping, counts) | logic, pure, keep as is |
| `Ladder` fold (`shown = open ? all : earned + next`, `index.tsx:12`) | small UI logic |
| `ProgressLine` sentence choice per family (`Medal.tsx:27-42`): HOURS and TOTAL_HOURS print `floor(value/3600)` of `round(threshold/3600)` hours; STREAK and DAYS print counts; PLAN and OTHER print no sentence but still draw the bar (`:46-51`) with raw metric units (seconds for timer-based rungs) | logic in the view |
| date text `new Date(unlockedAt).toLocaleDateString(lang)` (`Medal.tsx:59`) | formatting, host zone (the rest of the app uses `formatDate(lang, at, tzOffsetMin)`) |
| everything else (card chrome, grids, badges, headings) | presentation |

### 2.8 Layout assumptions

- Page is a vertical stack (`space-y-8`) with no width cap; cards fill two columns from the `md` breakpoint (768 css px)
  (`md:grid-cols-2`, `index.tsx:39,76`). Expanded STREAK holds 65 cards (33 rows in two columns).
- A card is `flex gap-3 p-3` with a fixed 56 px medal and a text column that wraps; the badge row wraps (`flex-wrap`).
  Measured over the 111 definitions (probe): the longest English description is 115 characters (`STREAK_10000`, with the Rest Token clause), the longest zh-CN
  description 50; the longest English name is 24 characters ("Every Hour Accounted For"), the longest zh-CN name 10.
- Unearned cards are only `opacity-90`; locked state is carried by the medal (`locked` prop) and by the progress bar.

### 2.9 Visuals

- `Medal` (`visuals/Svgs.tsx:36-39`) wraps `buildMedal(spec, palette, size, title)` (`visuals/medal.ts:40-104`): a 100x100 viewBox,
  outer disc in the tier metal (`METALS`, `:30-35`: T1 #c98a4b/#7a4a22, T2 #c9ced4/#6f7882, T3 #e0be4a/#8f6f0e, T4 #f0d36a/#c8402b),
  inner disc, a 24x24 stroke glyph scaled to 44 (or 30 with digits), 12 rays for T3 and 16 for T4 (`:49-59`), `locked` swaps the
  metal for `paperSunken`/`line` and fades the glyph to 0.55. It is injected with `dangerouslySetInnerHTML` into an inline-flex
  `<span>` (`Svgs.tsx:16-24`) and re-resolves the palette from CSS variables through `usePalette()` (`visuals/usePalette.ts:5-19`,
  a `MutationObserver` on `data-theme` and a `matchMedia` listener).
- Quirk: `Medal`'s props are `Common & MedalSpec`, and both define `label` (accessible name versus stroke digits);
  `Svgs.tsx:36` destructures `label` as the accessible name, so the React `Medal` never draws stroke digits. Only the pure
  `buildMedal` (Steam art script) draws them. `MedalCard` passes neither, so the in-app medal is `aria-hidden`.
- No other drawing: unearned progress is the HTML `ProgressBar`.

### 2.10 Redesign notes (derived)

- Spec D section 11 and `D-pixel-quest/achievements.png` turn this page into an "Items 34/111" window: four tabs (HOURS 5/12, WATER
  6/12, FLAME 12/65, DAYS+SPECIALS 11/22), a 6x2 slot grid, a 20x8 collection map of all 111 slots, a detail window and a "next
  item" window. The model already has what the tabs need: HOURS = `ladders[0].all`, WATER = `ladders[1].all`, FLAME =
  `ladders[2].all`, DAYS+SPECIALS = `singles` flattened (DAYS 3 + PLAN 2 + OTHER 17 = 22, in that order; the sample orders them
  differently); 12 + 12 + 65 + 22 = `model.total` = 111; per-set earned counts are `all.filter(e => e.earned).length`.
- Not in the model today: "next item" (closest unearned, non-hidden, not in-game-only, which `nextAchievements`
  `core/views/achievements.ts:105-123` computes but the page does not call), "recently found" (sort earned by `unlockedAt`; in the demo all
  34 share one timestamp, so ties fall back to definition order), a "NEW" tag (no stored "seen" state exists; a rule must be
  invented, for example recency), the "BEST 24" marker (it is `progress.value` of the next STREAK entry, because the metric is the
  best chain), and set-level progress bars.
- Functions of the current page the sample does not draw and that "every function kept" requires: the fold (moot when tabs show every slot),
  the link to the Honest page, the `edited` badge, the in-game-only badge and its Steam-cap note (18 slots in FLAME), the `waiting`
  and `found` sync labels (the sample has only "SENT TO STEAM"), the description and progress of an unearned selected slot (the sample
  shows a silhouette with thresholds only), the detail of a masked slot, PLAN and OTHER progress bars, the empty-state sentence,
  zh-CN layout.
- Test migration: ACH-UI-01 (fold counts and toggles), ACH-UI-03 (`heading` role inside the card) and the `ladder-*` / `group-*` ids
  describe the current structure; an inventory needs new ids and the old assertions must be rewritten (keep `page-achievements`,
  `achievement-<KEY>`, `earned-date`, `edited`, `in-game-only`, `sync-*`, the honest link and the zh-CN no-raw-key check).
- Keep `AchievementsBody({model})` renderable with only an i18n provider (its tests do that) and keep `buildAchievementsModel`
  free of React.

## 3. Stats (`features/stats/`)

### 3.1 Files

| File | Lines | Role | Kind |
| --- | --- | --- | --- |
| `index.tsx` | 116 | `StatsPage`, `Card`, `stat()` tiles, breakdown list | presentation + scope state |
| `Road.tsx` | 83 | `Road`, `etaText` (exported) | presentation + ETA wording logic |
| `Heatmap.tsx` | 96 | `Heatmap`, `levelFill` (exported) | SVG chart + table alternative |
| `Bars.tsx` | 75 | `Bars` | SVG chart + table alternative |
| `TableToggle.tsx` | 43 | `TableToggle` disclosure | presentation, a11y pattern |
| `stats.test.tsx` | 147 | STA-UI-01..03 | tests |

### 3.2 Component tree

```
StatsPage                                           index.tsx:34   <section data-testid="page-stats" class="flex flex-col gap-4">  :54
├─ <header class="flex flex-wrap items-end justify-between gap-3">                                                              :55
│   ├─ <h2 text-xl font-semibold> t('title')                                                                                     :56
│   └─ <Select data-testid="stats-scope" label=t('scope.label')> options: auto + one per live, unarchived root  (only if roots.length > 1)  :57-68
├─ <dl class="grid grid-cols-2 gap-2 md:grid-cols-4"> stat() x4  ids total-today, total-week, total-month, total-all             :70-75
├─ <dl class="grid grid-cols-2 gap-2"> stat() x2  ids avg-7, avg-30                                                              :76-79
├─ Card data-testid="stats-road-card"  title road.for({title}) when scoped/known else road.title                                 :80-89
│   └─ Road({road, today})                                                                                                       Road.tsx:17
│       <div data-testid="stats-road" class="flex flex-col gap-3">                                                               :31
│       ├─ <p> t('road.hours',{done,total,pct}) + ' ' + t('road.rank',{rank})                                                    :32-39
│       ├─ <ProgressBar value=rolledSec max=masterSec label=road.progress>                                                       :40
│       └─ !ready: <p data-testid="projection-hidden" text-ink-soft> road.notReady                                               :41-44
│          ready:  <div data-testid="projection">                                                                                :46
│                  ├─ <p data-testid="eta-next"> road.nextRank {rank, eta, date}   (needs nextRankEtaDays and nextName)           :47-51
│                  ├─ masterHidden: <p data-testid="eta-master-hidden" text-ink-soft> road.masterFar                              :52-55
│                  │  else masterEtaDays: <p data-testid="eta-master"> road.master {eta, date}                                    :56-63
│                  └─ whatIfs: <h4 font-medium> road.whatIf + <ul data-testid="what-ifs" text-sm> 5 x <li> road.whatIfRow         :64-78
├─ Card "The past year" -> Heatmap({cells})                                                                                      :90-92, Heatmap.tsx:19
│   <div overflow-x-auto><svg role=img data-testid="stats-heatmap" aria-label=heatmap.label({days})> 371 x <rect data-testid="heat-cell" data-day data-level> with <title>   :28-56
│   legend (aria-hidden): "Less" + 5 swatches + "More"                                                                           :58-66
│   TableToggle(testId="heatmap-table-toggle") -> <table data-testid="heatmap-table"> newest first, only days with sec > 0         :67-93
├─ Card "The past 28 days" -> Bars({bars})                                                                                       :93-95, Bars.tsx:12
│   <svg role=img data-testid="stats-bars" aria-label=bars.label({time}) viewBox 560x120 class="w-full max-w-2xl"> 28 x <rect data-testid="bar" data-day> with <title>   :22-48
│   TableToggle(testId="bars-table-toggle") -> <table data-testid="bars-table"> 28 rows newest first                              :49-72
└─ Card "Where the time went" (only if breakdown.length > 0)                                                                     :96-113
    <ul> per child: <span text-sm>"{title} · {duration}"</span> + <ProgressBar value=b.pct max=1 label=breakdown.progress>        :98-111

TableToggle({open, onToggle, testId, label, children})    TableToggle.tsx:6-43
<Button size=sm variant=ghost data-testid=testId aria-expanded aria-controls=id> t('table.show'|'table.hide')                      :24-33
<div id=id class="max-h-72 overflow-y-auto" [open: tabIndex=0 role=region aria-label=label]> {open ? children : null}              :34-40
```

### 3.3 Data read

- `useDoc()` (`index.tsx:38`): only for `liveRoots(doc).filter(n => n.archivedAt === null)` (`:45`) and the root title in the Road
  card title (`:83`).
- `useDerived('stats', ({state, ctx}) => statsView(state, ctx, scope ? {masteryId: scope} : {}), {deps: [scope]})`
  (`index.tsx:40-44`); not live. Local state: `scope` (`''` means auto, `:39`).
- `statsView` (`src/core/views/log.ts:69-131`, type `src/shared/views.ts:180-200`):
  `masteryId` (chosen root), `today`, `totals {todaySec, weekSec (Monday start), monthSec, allSec}`, `averages {avg7Sec, avg30Sec}`
  (a shorter history divides by its own length, `core/progress/stats.ts:115-122`), `heatmap` 371 cells
  `{day, sec, level 0..4, weekday 1..7 (Monday = 1)}`, `bars` 28 days oldest first, `road {rolledSec, masterSec = 36,000,000,
  pct, rank: RankView, ready, nextRankEtaDays, masterEtaDays, masterHidden, whatIfs[5]}`, `breakdown[]` (children of the chosen
  mastery, largest first, `{nodeId, title, rolledSec, share, pct}`).
- Rules worth knowing: charts count every live timer, manual and import session (baseline hours have no interval) and follow the
  scope; the Road and the breakdown follow the scope, else the mastery with the most rolled time, and that auto choice includes
  archived roots (`log.ts:79-86`) while the Select lists only unarchived ones; heat level =
  `min(4, max(1, ceil(4 * sec / ref)))` with `ref = max(1800, p95 of non-zero days)` (`core/progress/stats.ts:194-207`);
  the projection is `ready` with at least 7 practiced days (>= `RULES.practiceDaySec` 900 s) in the last 30 and a non-zero 30-day
  rate (`:152-166`), `masterHidden` above 50 years (`:175`), what-ifs for 1, 2, 3, 4 and 6 h a day (`WHAT_IF_HOURS`, `:21`).
- No commands; the page is read-only.

### 3.4 Test ids and ARIA hooks

| Id / hook | Where | Meaning |
| --- | --- | --- |
| `page-stats` | `index.tsx:54` | page root |
| `stats-scope` | `index.tsx:62` | mastery `<select>` (only when 2 or more unarchived roots) |
| `total-today`, `total-week`, `total-month`, `total-all`, `avg-7`, `avg-30` | `index.tsx:48` (`stat(label, sec, id)`) | the six tiles |
| `stats-road-card` | `index.tsx:86` (Card `testId`, `:25`) | road card; title contains "Road to 10,000: Piano" |
| `stats-road` | `Road.tsx:31` | road body |
| `projection-hidden`, `projection`, `eta-next`, `eta-master`, `eta-master-hidden`, `what-ifs` | `Road.tsx:42,46,48,57,53,67` | projection states |
| `stats-heatmap`, `heat-cell` (371, with `data-day`, `data-level`) | `Heatmap.tsx:32,41` | heatmap |
| `heatmap-table-toggle`, `heatmap-table` | `Heatmap.tsx:70,73` | table alternative |
| `stats-bars`, `bar` (28, with `data-day`) | `Bars.tsx:24,35` | bars |
| `bars-table-toggle`, `bars-table` | `Bars.tsx:52,55` | table alternative |
| `progress-fill` | `ui/ProgressBar.tsx:29` | road bar and breakdown bars |
| `role="img"` + `aria-label` on both SVGs; `role="region" tabIndex=0 aria-label` on an open table wrapper (`TableToggle.tsx:37`); `<caption class="sr-only">`; `<th scope="col">`; `aria-expanded` and `aria-controls` on the toggle | | the a11y pattern for "chart with a table alternative" |

### 3.5 i18n

- Namespace `stats` only (`index.tsx:35`, `Bars.tsx:13`, `Heatmap.tsx:20`, `Road.tsx:24`, `TableToggle.tsx:20`). Keys used (all 42
  leaf keys are referenced): `title`, `unit.h`, `unit.min`, `scope.label`, `scope.auto`, `totals.{today,week,month,all}`,
  `averages.{d7,d30}`, `road.{for,title,hours,rank,progress,notReady,nextRank,master,masterFar,whatIf,whatIfRow}`,
  `heatmap.{title,label,caption,less,more}`, `bars.{title,label,caption}`, `table.{show,hide,day,time}`,
  `breakdown.{title,progress}`, `eta.{days,months,years}` (plural `_one` / `_other`; zh `_other` only).
- Strings the design must hold: "Road to 10,000: {{title}}", "{{done}} of {{total}} ({{pct}}).", "Current rank: {{rank}}.",
  "{{rank}} in {{eta}}, around {{date}}, at your 30-day pace." (zh: "按最近 30 天的节奏，{{eta}}后到达{{rank}}，约在 {{date}}。"),
  "Master in {{eta}}, around {{date}}, at that pace.", "At this pace Master is more than 50 years away. These what-ifs show what a
  steadier pace could do.", "What if you practiced", "{{hours}} h a day: Master in {{eta}}", "Practice on 7 of the last 30 days and a
  projection shows up here.", "The past year", "The past 28 days", "Where the time went", "Show as table" / "Hide table".
- Words the strings avoid on purpose and the test asserts: no "overdue", no "behind" in the projection (STA-UI-02).
- `common` keys: none (the page passes its own `unit.h` and `unit.min`).

### 3.6 Tests (`stats.test.tsx`; helper `practice(minutes[])` creates one "Piano" mastery and manual sessions `i + 1` days ago, `mount` renders `<main><StatsPage/></main>` with a core)

| ID | Lines | Exactly what it asserts |
| --- | --- | --- |
| STA-UI-01 a | `:43-60` | `getAllByTestId('heat-cell')` has length 371; for sessions [5, 30, 90, 240, 0] minutes the cell levels satisfy: 5 days ago is 0, 1 day ago is >= 1, levels are non-decreasing from 1 to 4 days ago, 4 days ago is 4 |
| STA-UI-01 b | `:62-72` | 28 `bar` rects; `bars-table` is absent until `bars-table-toggle` is clicked, then has 28 body rows; after `heatmap-table-toggle`, `heatmap-table` has 2 body rows (only days with time) |
| STA-UI-01 c | `:74-79` | with 70 min yesterday and 70 min 29 days ago: `avg-7` contains "10 min" (70 / 7), `avg-30` contains "5 min" (140 / 30 rounded) |
| STA-UI-01 d | `:81-88` | no axe violations with both tables open |
| STA-UI-02 a | `:92-98` | 6 practiced days: `projection-hidden` present, `projection` and `what-ifs` absent |
| STA-UI-02 b | `:100-109` | 8 days of 180 min: `eta-next` precedes `eta-master` in DOM order, `projection` text does not match the regex `overdue` or `behind` (case-insensitive), `what-ifs` has 5 `li` |
| STA-UI-02 c | `:111-118` | 8 days of 20 min: `projection` present, `eta-master` absent, `eta-master-hidden` present, `what-ifs` present |
| STA-UI-02 d | `:120-128` | demo world in zh-CN: heading "统计"; selecting `picker.options[1]` still gives 371 cells; axe clean |
| STA-UI-03 a | `:132-139` | open table wrapper (`closest('[role="region"]')`) has `tabIndex === 0` and an `aria-label` |
| STA-UI-03 b | `:141-146` | with two masteries `stats-road-card` text contains "Road to 10,000: Piano" |

Core-level: `src/core/views/views.test.ts:267-322` (VW-06 `statsView`); `src/core/progress/stats.test.ts`, `stats.perf.test.ts`.

### 3.7 Presentation versus logic

| Part | Kind |
| --- | --- |
| `etaText` (`Road.tsx:11-15`): under 90 days "about N days" (ceil), under 730 "about N months" (`round(days / 30.4)`), else years to one decimal; `on(days)` = `dayLabel(addDays(today, ceil(days)))` (`:29`) | wording logic, keep |
| Road sentence assembly and the four projection states (`:41-80`) | presentational branching over view flags |
| Heatmap geometry (`offset`, `cols`, x = floor((i + offset) / 7) * 13, y = (weekday - 1) * 13, `Heatmap.tsx:24-25,44-45`) and Bars scaling (`h = max(2, sec / max * (H - 4))`, `Bars.tsx:17-31`) | chart layout math inside the component |
| `levelFill` (`Heatmap.tsx:14-17`) | token-driven colour (mix of `--jade` into `--paper-sunken`, 28/52/76/100%) |
| `scope` and `roots` | tiny UI logic |
| tiles, cards, lists | presentation |

### 3.8 Layout assumptions

- Page is a flex column (`gap-4`), six tiles in a 4-column grid from `md` (2 columns below), Cards full width with `p-4`.
- Heatmap SVG is fixed in css px: cell 11, gap 2, step 13 (`Heatmap.tsx:9-11`), 53 or 54 week columns (371 days plus a 0 to 6 day
  offset: `ceil((371 + offset) / 7)`), so 689 to 702 px wide and 91 px high, inside `overflow-x-auto` (`:29`). No month, weekday or
  axis labels exist. The tooltip is the native SVG `<title>`.
- Bars SVG uses `viewBox 0 0 560 120`, `w-full max-w-2xl` (672 px cap), slot = 560 / 28 = 20 units, 2 unit inset each side, `rx` 2
  (`Bars.tsx:9-10,18,37-41`).
- Tables sit in `max-h-72` (288 px) scroll regions (`TableToggle.tsx:36`).
- Everything flows and scrolls inside `main`; no fixed heights besides the above.

### 3.9 Visuals

- Two inline SVGs with token colours only (`var(--jade)`, `var(--line)`, `var(--paper-sunken)`); the legend repeats five swatches at 11x11
  (`Heatmap.tsx:60-64`). No `Ring`, no icon.
- Honest-number rule already in the code: the heatmap level reference is the player's own p95, not a fixed scale.

### 3.10 Redesign notes (derived)

- No Pixel Quest mockup covers Stats. Spec D section 12 gives two bullets only: "Travel what-ifs: 1 h a day walking 26.6 years, 2 h
  horse 13.3, 3 h ship 8.9, 4 h train 6.7, 6 h airship 4.4, labelled 'explore a pace'; year as a pixel garden (371 plots, crop
  height = minutes)". The toolkit adds time equivalents (273 h = 11.4 days nonstop = 6.8 forty-hour weeks; item 8) and year
  skyline plus pace paths (item 13). All of these are derivable from `StatsView` (`road.rolledSec`, `road.whatIfs[].etaDays`,
  `heatmap[].sec`); none needs a new builder except formatting. Level numbers need `floor(sqrt(hours))` from `road.rolledSec`.
- The honest rules to keep: the minimum-days gate, the 50 year cap, the wording without "behind" or "overdue", and a table
  alternative for every chart (the sample's "TABLE" button maps to `TableToggle`).
- Numbers that are plain text today and the request wants clearer: six tiles, road sentence, ETA lines, what-if lines
  (`index.tsx:47-52`, `Road.tsx:32-77`); all go through `Intl` (section 1.4), so a change of number font does not change the data path.
- The heatmap's 371 cells are 371 DOM nodes with `<title>` children; at a finer pixel grain the same data could be one canvas or one
  SVG path, but `heat-cell` (371, `data-day`, `data-level`) and `bar` (28) are asserted by STA-UI-01.

## 4. Plan (`features/plan/`)

### 4.1 Files

| File | Lines | Role | Kind |
| --- | --- | --- | --- |
| `index.tsx` | 228 | `PlanPage`, `DayCard`, delete-series dialog | presentation + data composition (live memo) + delete flow |
| `BlockRow.tsx` | 146 | one block: time, path, status, progress, actions | presentation + dispatch |
| `editor.tsx` | 295 | `PlanEditor` dialog (add, edit, Repeat) | form logic (validation, overlap, repeat count, save routing) + presentation |
| `host.tsx` | 20 | dialog host for intent `planEditor` | glue (section 11) |
| `model.ts` | 29 | `hhmm`, `parseHhmm`, `dayLabel` | pure helpers |
| `plan.test.tsx` | 406 | PLN-UI-01..08 | tests |

### 4.2 Component tree

```
PlanPage                                         index.tsx:92   <section data-testid="page-plan" class="flex flex-col gap-4">  :164
├─ <header class="flex flex-wrap items-center justify-between gap-3">                                                          :165
│   ├─ <div><h2 text-xl font-semibold> t('title') </h2> <p text-ink-soft> t('intro') </p></div>                                :166-169
│   └─ <Button variant=primary data-testid="plan-add" disabled={readonly}> <Plus 16/> t('add')   -> emitIntent('planEditor', {day: today})   :170-178
├─ <nav aria-label=t('nav.label') class="flex flex-wrap items-center gap-2">                                                   :180-197
│   ├─ <Button sm data-testid="plan-prev"> <ChevronLeft 14/> nav.previous        (weeks - 1)                                   :181-184
│   ├─ <Button sm data-testid="plan-today" disabled={weeks === 0}> nav.today     (weeks = 0)                                   :185-192
│   └─ <Button sm data-testid="plan-next"> nav.next <ChevronRight 14/>           (weeks + 1)                                   :193-196
├─ group(t('group.ahead'),   ahead,   'plan-ahead')    <section aria-labelledby=id data-testid="plan-group-plan-ahead"   class="flex flex-col gap-3"><h3 id text-lg font-semibold>   :198, :141-161
├─ group(t('group.earlier'), earlier, 'plan-earlier')  <section ... data-testid="plan-group-plan-earlier">                     :199
│     each group: DayCard x days (every day of the window, empty days included)
└─ <Dialog testId="plan-delete-dialog" title=delete.title> body delete.body; footer: Button delete.cancel,
        Button data-testid="plan-delete-only" delete.only, Button danger data-testid="plan-delete-following" delete.following   :200-225
        (opens when a row with a batchId is deleted; a row without batchId is deleted at once)

DayCard({day, loggedSec, today, onDelete})       index.tsx:19
<section data-testid="plan-day-<YYYY-MM-DD>" aria-labelledby="plan-day-h-<day>" class="flex flex-col gap-2 rounded-xl border border-line bg-paper-raised p-4">   :38-42
├─ <header class="flex flex-wrap items-center justify-between gap-2">                                                          :43
│   ├─ <h4 id="plan-day-h-<day>" class="font-semibold"> dayLabel [+ today pill <span ml-2 rounded-full bg-paper-sunken px-2 py-0.5 text-xs font-normal> day.today]   :44-51
│   └─ <div flex items-center gap-3>
│        [blocks > 0] <span text-sm text-ink-soft data-testid="plan-day-totals-<day>"> day.totals {logged, planned}                :53-60
│        <Button sm ghost data-testid="plan-add-<day>" aria-label=day.add({date}) disabled={readonly || tooOld}> <Plus 14/>       :61-70
└─ no rows: <p text-sm text-ink-soft> day.empty        else <ul aria-label=day.list({date}) class="flex flex-col gap-2"> BlockRow x   :73-87

BlockRow({row, isToday, today, onDelete})        BlockRow.tsx:18
<li data-testid="plan-block-<id>" data-status=<done|inProgress|planned|notDone> class="flex flex-col gap-2 rounded-lg border border-line bg-paper px-3 py-2">   :30-34
├─ <div flex flex-wrap items-center gap-x-3 gap-y-1>                                                                           :35-57
│   ├─ <span data-testid="plan-time-<id>" class="w-16 text-sm tabular-nums text-ink-soft"> hhmm(startMin) | block.anyTime        :36-41
│   ├─ <span class="min-w-0 flex-1 truncate font-medium" title=path> path joined with ' › '                                       :42-44
│   ├─ <span text-sm text-ink-soft> block.planned {minutes}                                                                      :45
│   ├─ <span data-testid="plan-status-<id>" class="rounded-full bg-paper-sunken px-2 py-0.5 text-xs"> status.<key>              :46-51
│   └─ [overlaps] <span data-testid="plan-overlap-<id>" text-xs text-ink-soft> block.overlap                                     :52-56
├─ [note] <p text-sm text-ink-soft>                                                                                              :58
├─ <ProgressBar value=fraction max=1 height=6 color=(met ? var(--jade) : var(--gold)) label=block.progress({path})>              :59-65
├─ <p text-xs text-ink-soft data-testid="plan-logged-<id>"> block.logged {logged, planned}                                      :66-68
└─ <div flex flex-wrap items-center gap-2>                                                                                       :69-143
     ├─ [isToday] <Button sm data-testid="plan-start-<id>" disabled={readonly || nodeArchived} aria-describedby=reasonId> <Play 14/> block.start    :70-86
     ├─ <Button sm ghost data-testid="plan-done-<id>" aria-pressed={checked}> <Check 14/> block.markDone | block.unmarkDone                           :87-99
     ├─ [status === 'notDone'] <Button sm data-testid="plan-move-<id>" aria-label=block.moveLabel> block.moveToToday                                 :100-115
     ├─ <Button sm ghost data-testid="plan-edit-<id>" aria-label=block.editLabel> <Pencil 14/> block.edit                                            :116-126
     ├─ <Button sm ghost data-testid="plan-delete-<id>" aria-label=block.deleteLabel> <Trash2 14/> block.delete                                      :127-137
     └─ [nodeArchived] <span id=reasonId text-sm text-ink-soft> block.archived                                                                       :138-142

PlanEditor({onClose, blockId?, nodeId?, day?})   editor.tsx:25   inside <Dialog open title=editor.titleAdd|titleEdit testId="plan-editor">   :181-198
  footer: <Button> common:action.cancel, <Button variant=primary data-testid="plan-editor-save" disabled={!ready}> common:action.save          :186-198
  body <div class="flex max-h-[70vh] flex-col gap-3 overflow-y-auto pr-1">                                                                   :200
  ├─ <ComboBox testId="plan-node" label=editor.node placeholder=editor.nodePlaceholder options=nodePickerView items (label = pathText)>     :201-208
  ├─ <div grid grid-cols-2 gap-3> <Field type=date testId="plan-date"> + <Field type=time testId="plan-start-time">                          :209-224
  ├─ <DurationField testId="plan-planned" minMin=1 maxMin=720 onCommit=save>                                                                 :225-233
  ├─ <Field testId="plan-note" maxLength=200 onCommit=save>                                                                                   :234-241
  ├─ [overlap] <p role=status data-testid="plan-overlap-warning" text-sm text-ink> editor.overlap                                              :242-246
  └─ [new block only] <fieldset data-testid="plan-repeat"> <legend> repeat.heading                                                           :247-291
        ├─ <div role=group aria-label=repeat.weekdays flex flex-wrap gap-2> 7 x <Button sm aria-pressed aria-label=weekdayLong.N data-testid="plan-weekday-N"> weekday.N (variant primary when on)   :250-264
        └─ [any weekday] <Field type=number testId="plan-weeks">; <p data-testid="plan-repeat-count" aria-live=polite text-sm text-ink-soft>; <p role=alert data-testid="plan-repeat-error" text-sm text-danger>   :265-289
```

### 4.3 Data read and written

- `useDerived('planPage', build, {live: true, deps: [weeks]})` (`index.tsx:99-117`): `planView(state, ctx, {from: addDays(today, -7 + weeks * 7), live})`
  (22 days: the 7 before the shifted today, today, 14 ahead; `src/core/views/plan.ts:26-27,88-113`) plus `logged`: per day, the
  sum of `blockDaySupply(state, {dsh, creditedOnly: false, live})` over all nodes (so the day card counts every logged minute,
  not only minutes allocated to blocks). The memo recomputes every timer second while a timer runs; with no running timer it recomputes only when the document, prefs or the practice day change.
- `useDoc()` (`:95`): counts live blocks of a batch on or after the clicked day for the Undo message (`:124-127`).
- `useDispatch()`: `plan.deleteBatch {batchId, fromDay}` with `undoMessage = t('toast.deletedMany', {count})`, else `plan.delete {id}` with
  `toast.deleted` (`:121-135`). `BlockRow`: `timer.start {nodeId, mode: 'stopwatch'}` (`noUndo`, `BlockRow.tsx:77-80`), `plan.update {id, done}`
  (`noUndo`, `:94`), `plan.update {id, day: today}` with `toast.moved` (`:107-110`), `emitIntent('planEditor', {blockId})` (`:122`).
- `useReadonly()`: disables add, start, done, move, edit, delete and the per-day add (`index.tsx:66`, `BlockRow.tsx:74,92,105,121,132`).
- Editor: `useDoc`, `useToday`, `useDispatch`, `usePrefs` (only `prefs.lastNodeId`, used as the single recent, `editor.tsx:42-50`),
  `useReadonly`; `useDerived('plan.picker', nodePickerView(state, '', recents, 100000).items, {deps: [last]})` (`:43-50`).
  Save routing (`:127-170`): existing block gives `plan.update` with only the changed fields; new with weekdays gives
  `plan.createRepeated {nodeId, fromDay, weekdays, weeks, startMin, plannedMin, note}`; otherwise `plan.create`. Undo messages are
  `toast.saved`, `toast.addedMany {count}`, `toast.added`.
- Editor logic: `parseHhmm(time)` (`:59`), `dateOk` regex (`:61`), `weeksN` 1 to 26 (`:63-64`), `repeating = !existing && weekdays.size > 0` (`:65`),
  `count = expandRepeat(date, weekdays, weeksN).length` (`:66-70`), overlap check of the candidate against every day it would create
  (`findOverlaps`, `:71-113`), `repeatError` = weeks range, none, or more than 100 (`:115-122`), `ready` (`:124-125`).
- Limits (`src/shared/constants.ts:86-94`): `PLAN_MAX_MIN` 720, `PLAN_NOTE_MAX` 200, `PLAN_PAST_DAYS` 1 (the per-day add is disabled for days
  before yesterday, `index.tsx:35`), `PLAN_MAX_PER_DAY` 24, `PLAN_MAX_LIVE` 3000, `PLAN_MAX_REPEAT` 100, `PLAN_MAX_WEEKS` 26.
- `PlanRowView` (`src/shared/views.ts:300-319`): `id, nodeId, day, path[], startMin | null, plannedMin, allocatedSec, fraction (0..1), met,
  checked, status ('done' | 'inProgress' | 'planned' | 'notDone'), overlaps[], nodeArchived, batchId | null, note`. Status rule
  (`src/core/time/plan.ts:163 planStatus`, PLN-07): done when met, notDone for an unmet block of an earlier day, inProgress for an unmet block of
  today or later with logged minutes, planned otherwise; the word is never "missed" or "overdue".

### 4.4 Test ids and ARIA hooks

| Id | Where | Meaning |
| --- | --- | --- |
| `page-plan` | `index.tsx:164` | page root (axe tests wait for it) |
| `plan-add` | `index.tsx:172` | header add button (same id as Home's strip `home/TodayPlan.tsx:115`) |
| `plan-prev`, `plan-today`, `plan-next` | `index.tsx:181,187,193` | week navigation |
| `plan-group-plan-ahead`, `plan-group-plan-earlier` | `index.tsx:146` (`plan-group-${id}`) | groups; DOM order asserted |
| `plan-day-<YYYY-MM-DD>` | `index.tsx:39` | one card per window day |
| `plan-day-totals-<day>` | `index.tsx:54` | "X logged of Y planned" |
| `plan-add-<day>` | `index.tsx:64` | per-day add |
| `plan-delete-dialog`, `plan-delete-only`, `plan-delete-following` | `index.tsx:204,209,216` | series delete dialog |
| `plan-block-<id>` (with `data-status`) | `BlockRow.tsx:31` | block row (also on Home) |
| `plan-time-<id>`, `plan-status-<id>`, `plan-overlap-<id>`, `plan-logged-<id>` | `BlockRow.tsx:37,47,53,67` | cells |
| `plan-start-<id>`, `plan-done-<id>`, `plan-move-<id>`, `plan-edit-<id>`, `plan-delete-<id>` | `BlockRow.tsx:73,90,103,119,130` | actions |
| `plan-editor`, `plan-editor-save` | `editor.tsx:185,191` | dialog and save |
| `plan-node`, `plan-date`, `plan-start-time`, `plan-planned`, `plan-note` | `editor.tsx:207,215,222,232,240` | fields (`plan-planned` wraps `duration-input` and `duration-unit`) |
| `plan-overlap-warning` | `editor.tsx:243` | `role=status` warning |
| `plan-repeat`, `plan-weekday-1..7`, `plan-weeks`, `plan-repeat-count`, `plan-repeat-error` | `editor.tsx:248,258,272,276,284` | Repeat fieldset |
| ARIA: `aria-labelledby` on groups and day cards; `aria-label` on `nav`, on the per-day `ul`, on icon-only and path-specific buttons; `aria-pressed` on done and weekday chips; `aria-describedby` on a disabled start; `role=progressbar` per block | | |

### 4.5 i18n

- `useTranslation(['plan', 'common'])` (`index.tsx:30,93`, `BlockRow.tsx:19`), editor `['plan', 'common', 'errors']` (`editor.tsx:26`); `plan` is the
  default namespace, so keys have no prefix. All 77 leaf keys of `plan.json` are referenced (heading `title`, `intro`, `add`, `nav.*`, `group.*`,
  `day.*`, `block.*`, `status.*`, `delete.*`, `toast.*`, `editor.*`, `repeat.*`, `weekday.1..7`, `weekdayLong.1..7`; plurals `toast.addedMany`,
  `toast.deletedMany`, `repeat.count`). `common` keys: `unit.hours`, `unit.minutes` (`index.tsx:33`, `BlockRow.tsx:23`), `action.cancel`, `action.save`
  (`editor.tsx:188,195`). `errors:errors.<CODE>` comes from `useDispatch` (e.g. `PLAN_LIMIT`, `PLAN_PAST`).
- Copy lint applies in full: `plan` has the ban list and the strict list (no "missed", "overdue", 错过, 逾期). Statuses read "Done", "In progress",
  "Planned", "Not done" (zh 已完成, 进行中, 已计划, 未完成). Other strings: "Plan" / "Pick when you want to practise. Blocks are a gentle plan, not a
  promise.", "Today and ahead" / "Earlier", "{{logged}} logged of {{planned}} planned" (zh: "计划 {{planned}}，已记录 {{logged}}", the order
  differs), "Nothing planned.", "Move to today", "This goal is archived. Restore it to start a timer.", "This block belongs to a repeating
  series.", "This block only", "This and the following", "Keep it".

### 4.6 Tests (`plan.test.tsx`; world = AI template, TEST_NOW 2026-03-10 12:00 UTC, so TODAY = `2026-03-10`, YESTERDAY = `2026-03-09`, a Monday)

| ID | Lines | Exactly what it asserts |
| --- | --- | --- |
| PLN-UI-01 a | `:78-93` | open the editor by intent for node `a`, Save (today), open again, set Date `2026-03-11` and Start time `09:30` through their labels, Save: stored days sorted equal [TODAY, 2026-03-11], the second has `startMin === 570`, `plan-day-2026-03-11` is in the page |
| PLN-UI-01 b | `:95-107` | editing an existing block: `plan-repeat` is absent; typing "scales" into "Note (optional)" and saving stores the note and keeps `nodeId` |
| PLN-UI-02 a | `:120-131` | Mon, Wed, Fri for 4 weeks from Monday: `plan-repeat-count` text contains "12 blocks"; saving makes 12 blocks that share one non-null `batchId`; the Undo button (name "Undo") removes all |
| PLN-UI-02 b | `:133-138` | start on Wednesday 2026-03-11: "11 blocks", 11 stored |
| PLN-UI-02 c | `:140-154` | all 7 weekdays x 15 weeks: `plan-repeat-error` text "That would be 105 blocks. Pick up to 100."; Save is disabled; clicking it stores nothing |
| PLN-UI-03 | `:157-170` | a block on node `b` at 10:00 for 60 min; adding on `a` at 10:30 shows `plan-overlap-warning`; saving still stores both; two elements match `/^plan-overlap-(?!warning)/` (an overlap badge on each row) |
| PLN-UI-04 a | `:173-198` | blocks 09:00 and 10:00 (60 min each) on `a`; `aria-valuenow` starts 0; start the timer and tick 30 minutes (minute by minute): first bar about 0.5 (`toBeCloseTo(0.5, 1)`) and `plan-status-<id>` reads "In progress"; after 31 more minutes and Stop the bar is `1` and the status "Done"; checking off the second block makes it "Done" and leaves `plan-logged-<other>` text unchanged; `plan-start-<id>` exists for a today block |
| PLN-UI-04 b | `:200-215` | a check-off does not take time from an open block: two 30-min blocks, 30 min logged: first "Done"; checking off the second leaves the first "Done" with bar `1` |
| PLN-UI-05 a | `:219-234` | today block is "Planned", yesterday's is "Not done"; text "Earlier" present; no `plan-start-<past>`; `plan-start-<now>` present; clicking `plan-move-<past>` moves it to TODAY, its status becomes "Planned" and `plan-move-<past>` disappears |
| PLN-UI-05 b | `:236-250` | week navigation: `plan-day-2026-03-10` present; after `plan-next` it is still present and `plan-day-2026-03-31` exists; after `plan-prev` twice `plan-day-2026-03-03` exists; `plan-today` brings `plan-day-2026-03-24` back |
| PLN-UI-05 c | `:252-261` | archived goal: `plan-start-<id>` is disabled and the text "This goal is archived. Restore it to start a timer." is present |
| PLN-UI-06 a | `:265-276` | deleting a single block removes it and the Undo button restores it |
| PLN-UI-06 b | `:278-297` | a Mon/Wed/Fri 2-week series (6 blocks): deleting the Wednesday 2026-03-11 block and choosing `plan-delete-following` leaves only the Monday block (past kept) |
| PLN-UI-06 c | `:299-316` | Mon/Wed 1 week: deleting the Wednesday block with `plan-delete-only` leaves 1 block |
| PLN-UI-07 a | `:320-333` | IME: Enter with `isComposing: true, keyCode: 229` in the note does not save; a plain Enter saves with note "练习" |
| PLN-UI-07 b | `:335-350` | zh-CN: page plus open editor with weekday chip 1 contain "已计划", "未完成", "移到今天", "更早", "重复", match `/\d+ 个计划块/`, and match none of the raw-key pattern `\b(?:block, status, nav, group, editor or repeat)\.[a-zA-Z]+` |
| PLN-UI-07 c | `:352-361` | no axe violations on the page, then on `document.body` with the editor open and a weekday pressed |
| PLN-UI-08 a | `:365-376` | a 60-min block, 90 min logged: `plan-day-totals-<TODAY>` text matches `/^1 ?h 30/` and `/of 1 ?h planned/` |
| PLN-UI-08 b | `:378-385` | `plan-add-2026-03-03` is disabled; `plan-add-<YESTERDAY>` and `plan-add-<TODAY>` are enabled |
| PLN-UI-08 c | `:387-396` | a Wednesday block on `b` at 10:00; the editor from Monday at 10:30 shows no warning until weekday chips 1, 3, 5 are pressed, then it does |
| PLN-UI-08 d | `:398-405` | `plan-group-plan-ahead` precedes `plan-group-plan-earlier` in DOM order |

Core-level: `src/core/views/plan.test.ts` (PLN-09 `todayPlanView`, `planView`, `nodePlanView`, `resultsView` plan line), `src/core/time/plan.test.ts`,
`src/core/plan/plan.test.ts`, `plan.prop.test.ts`, `src/core/store/plan.test.ts`; end to end `e2e/plan.spec.ts` (E2E-09, uses Home's strip).

### 4.7 Presentation versus logic

| Part | Kind |
| --- | --- |
| window and "logged" supply composition (`index.tsx:99-117`) | data logic, keep |
| series-delete flow (`:121-139`) | UI logic |
| editor validation, overlap, repeat count, save routing (`editor.tsx:59-170`) | logic, keep |
| row, card, nav, dialog markup | presentation |
| status pill, progress colour (`met ? jade : gold`) | presentation driven by `row.status` and `row.met` |
| `tooOld` rule for the per-day add (`index.tsx:35`) | UI rule from a constant |

### 4.8 Layout assumptions

- One DayCard per window day, 22 cards by default, each with an add button; empty days are cards with one sentence. That is a long scroll (22 cards plus the 3 to 4 line rows inside them). Nothing virtualises it.
- A row is a three-to-four line stack: a wrapping header line (fixed `w-16` time cell, a single-line truncated path with a `title` tooltip, planned text, status
  pill, overlap note), a full-width 6 px bar, a caption, an action row of up to five buttons. Wide paths such as "Artificial Intelligence › Math › Math: Basics › Exercise 4"
  are truncated, not wrapped.
- The editor is a `max-w-md` dialog (28 rem) with a two-column date and time row and a seven-chip weekday row that wraps; `max-h-[70vh]` with its own scroll.
- Week paging is by 7 days; there is no month view.

### 4.9 Visuals

- No SVG. `ProgressBar` (div) in jade when met, gold otherwise; lucide icons (`Plus`, `ChevronLeft`, `ChevronRight`, `Play`, `Check`, `Pencil`, `Trash2`) at 14 and 16 px.
  Status is carried by a text pill plus colour; the bar colour alone is not the only signal.

### 4.10 Redesign notes (derived)

- Home already has the quest-log mock (spec D section 9): three rows with time, status line, a two-line path, a meter and a START arrow, plus a day ring. A Plan page
  in the same language needs a multi-day list, week paging, per-day add, series deletion, the editor with Repeat, overlap badges, notes and the Move to today action;
  none of those is drawn. The row content to keep is exactly `PlanRowView`.
- Copy: the spec calls the strip "QUEST LOG" and rows "quests"; the app's glossary term is "Plan block" / 计划块 and "Today's plan" / 今日计划 (PLAN 9
  glossary, enforced for the forbidden zh variants). A rename needs the locale files, `docs/dev/copy-deck.md` and the glossary check.
- `Not done` must stay neutral (copy lint strict list); the sample's "DONE / IN PROGRESS / PLANNED" are the same words.
- The row duplication between `plan/BlockRow.tsx` and `home/TodayPlan.tsx` (section 1.6) is where a shared "quest row" component would remove drift.
- Performance: Plan is the only page in this map with `live: true` (it recomputes every second while a timer runs). A canvas-drawn meter per block would redraw once a second
  during a session; the idle rule (brief 6.6) is not broken by that, but one number per row is all that changes, so only the affected bar needs redrawing.

## 5. Benchmarks (`features/benchmarks/`)

### 5.1 Files

| File | Lines | Role | Kind |
| --- | --- | --- | --- |
| `index.tsx` | 54 | `BenchmarksPage` | presentation + intent and delete wiring |
| `BenchmarkRow.tsx` | 107 | one benchmark card | presentation (status tone, Steam reason text) |
| `editor.tsx` | 151 | `BenchmarkEditor` dialog, exports `CHIP_HOURS` | form logic + presentation |
| `host.tsx` | 21 | dialog host for intent `benchmarkEditor` | glue (section 11) |
| `dates.ts` | 19 | `dayLabel`, `addDays` (also used by Stats) | pure helpers |
| `rung.ts` | 12 | `hoursRungFor(thresholdMin, isRoot)` | pure logic |
| `benchmarks.test.tsx` | 283 | BEN-UI-01..03 | tests |

### 5.2 Component tree

```
BenchmarksPage                                   index.tsx:8    <section data-testid="page-benchmarks" class="flex flex-col gap-4">   :17
├─ <header class="flex flex-wrap items-center justify-between gap-3">                                                              :18
│   ├─ <div><h2 text-xl font-semibold> t('title') </h2><p text-ink-soft> t('intro') </p></div>                                     :19-22
│   └─ <Button variant=primary data-testid="benchmark-add"> t('add')   -> emitIntent('benchmarkEditor', {})                         :23-25
└─ rows.length === 0 -> <EmptyState testId="benchmarks-empty" title=empty.title body=empty.body action=<Button>add</Button>>      :27-33
   else <ul class="flex flex-col gap-3"> BenchmarkRow x rows   (isRoot = doc.nodes.get(row.nodeId)?.parentId === null)            :35-50

BenchmarkRow({row, isRoot, onEdit, onDelete})    BenchmarkRow.tsx:24
<li data-testid="benchmark-row-<id>" data-status=<reached|upcoming|overdue> class="flex flex-col gap-2 rounded-xl border border-line bg-paper-raised p-4">   :37-41
├─ <div flex flex-wrap items-center justify-between gap-2>                                                                          :42-53
│   ├─ <div><h3 font-medium> label </h3><p text-sm text-ink-soft> path joined ' > ' </p></div>                                      :43-46
│   └─ <span data-testid="benchmark-status" class="rounded-full px-2.5 py-0.5 text-sm {TONE}"> status.<key>                        :47-52
│        TONE (:18-22): reached "bg-jade text-accent-ink"; upcoming "bg-paper-sunken text-ink"; overdue "border border-line bg-paper text-ink"
├─ <ProgressBar value=rolledSec max=thresholdMin*60 label=row.progress({label})>                                                   :54-58
├─ <p text-sm> row.hours {done: formatHours(rolled), total: formatHours(threshold)}                                                :59-64
├─ [reached && reachedAt] <p text-sm text-ink-soft> row.reachedOn {date: formatDate(lang, reachedAt, tz)}                          :65-71
├─ [targetDate] <p data-testid="benchmark-target" text-sm text-ink-soft> (overdue ? row.pastTarget : row.target) {date}
│                + (paceMin && status !== 'reached' ? ' ' + row.pace {time} : '')                                                 :72-81
├─ <p data-testid="benchmark-steam" data-counts={true|false} text-sm> <strong> steam.yes|steam.no </strong> <span text-ink-soft> steam.reason.<...>   :82-91
├─ [rung] <p data-testid="benchmark-rung" text-sm text-ink-soft> row.rung {name}                                                    :92-96
└─ <div flex gap-2> <Button sm> row.edit </Button> <Button sm ghost> row.delete </Button>                                           :97-104

BenchmarkEditor({onClose, nodeId?, benchmarkId?}) editor.tsx:19   <Dialog open title=editor.titleAdd|titleEdit testId="benchmark-editor">   :76-94
  footer: <Button> common:action.cancel, <Button primary data-testid="benchmark-editor-save" disabled={!ready}> common:action.save
  body <div flex flex-col gap-3>                                                                                                     :95
  ├─ [new only] <ComboBox testId="benchmark-node" label=editor.node options = every live, unarchived node (label title, hint path), sorted by path>    :96-107
  ├─ <Field testId="benchmark-label" maxLength=80 onCommit=save>                                                                      :108-115
  ├─ <DurationField testId="benchmark-threshold" parentTargetMin=target maxMin=target onCommit=save>                                  :116-124
  ├─ [chips] <div role=group aria-label=editor.chips flex gap-2> <Button sm data-testid="benchmark-chip-<100|200|300>"> editor.chip {hours}   :125-138
  ├─ <Field type=date testId="benchmark-date" hint=editor.dateHint>                                                                   :139-146
  └─ <p text-sm text-ink-soft> editor.steamHint                                                                                       :147
```

### 5.3 Data read and written

- `useDerived('benchmarks', ({state, ctx}) => benchmarksView(state, ctx))` (`index.tsx:10`; not live). `benchmarksView` (`src/core/views/benchmarks.ts:15-49`, type
  `src/shared/views.ts:202-218`): live benchmarks on live nodes with `{id, nodeId, path[], label, thresholdMin, targetDate | null, status ('reached' | 'upcoming'
  | 'overdue'), rolledSec, pct, paceMin | null, steamReason ('counts' | 'notReached' | 'tooClose'), reachedAt | null}`; order: unreached first (by target date then threshold), then
  reached newest first (`:38-47`).
- Rules in `src/core/progress/benchmarks.ts`: reached = `rolledSec >= thresholdMin * 60` (never rounded up); `overdue` = not reached and `targetDate < today` (worded "Past target
  date"); `paceMin = ceil(remainingMin / daysLeft)` with today and the target day both counted, null without a date, when reached, or past (`benchmarkPace`); the Steam rule is
  "set at least 60 minutes (`BENCHMARK_BEAT_MARGIN_MIN`) above the credited hours at creation" (`steamReason`).
- `useDoc()` for `isRoot` (`index.tsx:40`) and for the editor's node list and target (`editor.tsx:25,34-46`). `useDispatch()`: `benchmark.delete {id}` with
  `undoMessage = t('deleted', {label})` (`index.tsx:42-46`); editor `benchmark.create {nodeId, label, thresholdMin, targetDate}` or `benchmark.update {id, label,
  thresholdMin, targetDate}` (`editor.tsx:56-70`; errors toast through `useDispatch`, for example `BENCHMARK_LIMIT`, 20 per node). `useCore()` in the row for
  `core.ctx.tzOffsetMin(reachedAt)` (`BenchmarkRow.tsx:32,68`).
- Unlike Plan and Log, this page never reads `useReadonly()`: add, edit and delete stay enabled in a read-only save and fail through the `errors.READONLY` toast.
- `hoursRungFor` (`rung.ts:5-12`): on a mastery root, a threshold equal to an HOURS rung (`n * 60` minutes) names that achievement; TOTAL_HOURS rungs are never linked.
- Editor rules: threshold must be 1..node target (`editor.tsx:53`, `DurationField maxMin`), chips 100, 200, 300 h only when they fit (`:11,47`), label trimmed and non-empty
  (`:48`), the node ComboBox is hidden when editing, changing the node clears the threshold (`:101-104`), date empty means null (`:55`).

### 5.4 Test ids and ARIA hooks

| Id | Where | Meaning |
| --- | --- | --- |
| `page-benchmarks` | `index.tsx:17` | page root |
| `benchmark-add` | `index.tsx:23` | header add (the EmptyState action button has no id) |
| `benchmarks-empty` | `index.tsx:29` | empty state |
| `benchmark-row-<id>` (`data-status`) | `BenchmarkRow.tsx:38` | one per benchmark |
| `benchmark-status`, `benchmark-target`, `benchmark-steam` (`data-counts`), `benchmark-rung` | `BenchmarkRow.tsx:48,73,82,93` | row parts |
| `benchmark-editor`, `benchmark-editor-save` | `editor.tsx:80,86` | dialog and save |
| `benchmark-node`, `benchmark-label`, `benchmark-threshold`, `benchmark-date`, `benchmark-chip-100`, `-200`, `-300` | `editor.tsx:105,114,123,145,131` | fields and chips |
| `role=progressbar` per row; `role=group aria-label=editor.chips`; `role=alert` from `DurationField` errors | | |

### 5.5 i18n

- `useTranslation(['benchmarks', 'common'])` in the page and editor, `useTranslation('benchmarks')` in the row. Keys used (all 36 leaf keys): `title`, `intro`, `add`, `empty.{title,body}`, `deleted`,
  `unit.{h,min}`, `status.{reached,upcoming,overdue}`, `row.{progress,hours,reachedOn,target,pastTarget,pace,rung,edit,delete}`, `steam.{yes,no}`, `steam.reason.{counts,notReached,progressOnly,tooClose}`,
  `editor.{titleAdd,titleEdit,node,label,threshold,chips,chip,date,dateHint,steamHint}`; `common:action.cancel`, `common:action.save`.
- Strings: status "Reached" / "Upcoming" / "Past target date"; `pastTarget` "Past target date ({{date}}). Pick a new one whenever you like."; `pace` "About {{time}} a day gets you there."; `steam.yes`
  "Counts for Steam: yes"; the four reason sentences; `rung` "It also unlocks the achievement {{name}}." The internal status key is `overdue` but the word never reaches the screen.
- No ban list for this namespace in `copyLint.ts`, but the brief bans "overdue" and "missed"; the current copy complies, the demo label does not (section 1.7).

### 5.6 Tests (`benchmarks.test.tsx`; world = "Piano" root plus child "Scales" with `targetMin` 6000 (100 h); root target 600,000 min)

| ID | Lines | Exactly what it asserts |
| --- | --- | --- |
| BEN-UI-01 a | `:56-66` | for the child, typing a label and `101` (hours) into `duration-input`: a `role=alert` appears, `benchmark-editor-save` is disabled, no benchmark is stored |
| BEN-UI-01 b | `:68-83` | for the child `benchmark-chip-100` exists and `benchmark-chip-200` does not; re-opened for the root `benchmark-chip-300` exists; label "First hundred" + chip 100 + Save stores `thresholdMin` [6000] and closes the dialog (`benchmark-editor` absent) |
| BEN-UI-01 c | `:85-100` | IME: Enter with `isComposing: true` and Enter with `keyCode: 229` in the label do not save; plain Enter saves one benchmark |
| BEN-UI-01 d | `:102-114` | 20 benchmarks on the root: saving one more shows text matching `/as many benchmarks as it can hold/` and still 20 stored |
| BEN-UI-01 e | `:116-129` | editing: clear the label, type "Renamed", Save: stored label is "Renamed" |
| BEN-UI-02 a | `:133-139` | no benchmarks: `benchmarks-empty` is present; clicking the first `benchmark-add` opens `benchmark-editor` |
| BEN-UI-02 b | `:141-160` | after 1 h baseline: "Done" (30 min) status text is exactly "Reached"; "B6000" with target 2026-04-01 "Upcoming"; "Late" (12000 min, target 2026-03-01) "Past target date" and its row text does not match `/overdue/i`; `benchmark-target` of B6000 matches `/a day/` |
| BEN-UI-02 c | `:162-185` | Steam text: B1 `data-counts="false"` with "Counts for Steam: no" and "less than 1 h above"; B300 "Counts for Steam: no" and "counts once you reach it"; B120 (reached with 3 h manual) `data-counts="true"`, "Counts for Steam: yes", "at least 1 h above" |
| BEN-UI-02 d | `:187-208` | `benchmark-rung` contains "The First Percent" for a root benchmark at 6000 min; absent for the same threshold on the child and for a root threshold of 6001 |
| BEN-UI-02 e | `:210-220` | Delete (button named "Delete" inside the row) removes the heading "B120"; the "Undo" button brings it back |
| BEN-UI-02 f | `:222-229` | axe clean for the page (with a past-target benchmark) and for `benchmark-editor` |
| BEN-UI-03 a | `:233-258` | with a `CoreContext` override whose `tzOffsetMin` returns 14 h, the reached row's text matches `/Reached on/` and, if the UTC and shifted dates differ, contains the shifted day number |
| BEN-UI-03 b | `:260-269` | a reached benchmark (3 h baseline, threshold 120 min): status "Reached", the Steam text does not contain "counts once you reach it" and contains "Only time that counts for Steam" |
| BEN-UI-03 c | `:271-282` | with the root archived and a second mastery "Chess", the editor's ComboBox does not list "Scales" or "Piano" |

Core-level: `src/core/views/views.test.ts:324-378` (VW-07 `benchmarksView`), `src/core/progress/benchmarks.test.ts`.

### 5.7 Presentation versus logic

| Part | Kind |
| --- | --- |
| `benchmarksView` ordering, status, pace, Steam reason | logic in core, keep |
| `hoursRungFor` | logic |
| editor threshold validation, chips, node-change reset | form logic |
| status tone classes (`TONE`), card, rows, buttons | presentation |
| text assembly of target, pace and Steam reason (`BenchmarkRow.tsx:72-91`) | view logic (copy selection) |

### 5.8 Layout assumptions

- A vertical list of cards, each a 5 to 8 line stack (label and path, status pill, bar, hours, optional reached date, optional target and pace, Steam line, optional rung line,
  two buttons). No grid. The Steam reason sentence is the longest line (73 to 87 English characters, 26 in zh-CN; measured on the locale files).
- The editor is a `max-w-md` dialog; chips are at most three buttons.
- Status is a text pill (tone by colour: jade fill for reached, sunken fill for upcoming, outlined for past target date), so it is not colour-only.

### 5.9 Visuals

- None. One `ProgressBar` per card (jade, 8 px). The jade pill uses `text-accent-ink`.

### 5.10 Redesign notes (derived)

- Spec D maps "Benchmarks = signposts" (section 2) and shows one flag chip on a node row (section 10: "NEXT CHECKPOINT 41.8 OF 51.8 H BY 4 NOV 2026"). A Benchmarks page has no mock:
  list, three states, pace, Steam yes/no with reason, the HOURS-rung note, edit and delete are all unmocked.
- Labels the design must keep honest: "Counts for Steam: yes/no" plus reason (BEN-UI-02 c asserts the strings), the neutral past-date wording, and `data-counts`.
- The demo world has 6 benchmarks and the sample used 3 (section 1.7); screenshots from `?demo=1` will show all six, including the "Missed deadline" label.

## 6. Log (`features/log/`)

### 6.1 Files

| File | Lines | Role | Kind |
| --- | --- | --- | --- |
| `index.tsx` | 167 | `LogPage` (sessions by day) | presentation + wiring |
| `ManualDialog.tsx` | 174 | add or edit a session (`Form` inside `open ? <Form/> : null`), exports `manualWarning` | form logic (wall time to epoch, warnings, command build) |
| `BaselineDialog.tsx` | 107 | prior experience add or edit | form logic |
| `EntryFields.tsx` | 52 | `useGoalOptions`, `GoalPicker`, `FormError` | shared bits |
| `host.tsx` | 27 | dialog host for `manualEntry` and `baselineEntry` | glue (section 11) |
| `reason.ts` | 30 | `reasonOf(row, rules)` | pure logic |
| `wall.ts` | 10 | `wallParts(at, offsetMin)` | pure helper |
| `log.test.tsx`, `reason.test.ts` | 322, 43 | LOG-02..05, cleanup, LOG-01 | tests |

### 6.2 Component tree

```
LogPage                                          index.tsx:22   <section data-testid="page-log" class="flex flex-col gap-4">   :37
├─ <header class="flex flex-wrap items-center justify-between gap-3">                                                           :38
│   ├─ <div><h2 text-xl font-semibold> log:title </h2><p text-ink-soft> log:intro </p></div>                                    :39-42
│   └─ <div flex gap-2> <Button primary data-testid="manual-entry-open" disabled={readonly}> log:action.addManual   (emitIntent manualEntry {})
│                       <Button data-testid="baseline-open" disabled={readonly}> log:action.addBaseline             (emitIntent baselineEntry {})   :43-59
├─ totalRows === 0 -> <EmptyState testId="log-empty" title=log:empty.title body=log:empty.body>                                  :62-64
│  else days.map -> <section data-testid="log-day-<YYYY-MM-DD>" aria-labelledby="d-<day>">                                      :66-70
│        ├─ <h3 id="d-<day>" class="flex flex-wrap items-baseline gap-2 font-semibold"> formatDate(long) <span text-sm font-normal text-ink-soft> log:day.total {duration}   :71-76
│        └─ <ul class="mt-2 flex flex-col gap-2"> rows                                                                          :77-144
│             <li data-testid="log-row-<id>" class="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-paper-raised px-3 py-2">   :84-88
│             ├─ <span w-14 text-ink-soft> formatTime in the session's own zone | '—' (baseline)                                   :89-93
│             ├─ <span min-w-0 flex-1> <span block truncate font-medium> path joined ' > ' [+ ' (deleted goal)']
│             │                        <span block text-sm text-ink-soft> ['Prior experience · '] + note                           :94-103
│             ├─ <span tabular-nums> formatDuration                                                                                :104
│             ├─ <span max-w-48 text-sm text-ink-soft> reason text (log:reason.<key>)                                              :105
│             ├─ <a href="#/honest" data-testid="log-badge-<id>" data-badge=<counts|progress> title=reason aria-label=badge.link
│             │     class="rounded-full border border-line px-2 py-0.5 text-sm underline"> badge ("Counts for Steam" | "Progress only")   :106-115
│             ├─ <Button sm ghost data-testid="log-edit-<id>" aria-label=row.editLabel> row.edit                                   :116-125
│             └─ <Button sm ghost data-testid="log-delete-<id>" aria-label=row.deleteLabel> row.delete  -> session.delete with Undo   :126-140
├─ totalRows > limit -> <Button data-testid="log-more"> log:action.more   (limit += 200)                                         :148-152
├─ <ManualDialog open={editing && source !== 'baseline'} edit offsetAt>                                                          :154-159
└─ <BaselineDialog open={editing && source === 'baseline'} edit>                                                                 :160-164

ManualDialog Form                                ManualDialog.tsx:34-170   <Dialog testId="manual-entry-dialog" title=log:manual.title|editTitle>   :99-168
  footer: <Button> log:manual.cancel, <Button primary data-testid="manual-entry-save" disabled={!valid || busy}> log:manual.save
  body: GoalPicker (ComboBox testId="entry-goal"); <div grid grid-cols-2 gap-3> Field date testId="manual-entry-date" + Field time testId="manual-entry-time";
        DurationField testId="manual-entry-duration" minMin=0; Field "Note" (maxLength 500, no test id); [warning] <p data-testid="manual-entry-warning" text-sm text-ink>; FormError <p role=alert data-testid="entry-error">
BaselineDialog Form                              BaselineDialog.tsx:18-103  <Dialog testId="baseline-dialog" title=log:baseline.title|editTitle>   :56-101
  footer: Cancel, <Button primary data-testid="baseline-save">
  body: <p data-testid="baseline-caption" text-sm text-ink-soft>; GoalPicker; DurationField testId="baseline-duration" parentTargetMin=600 (unit defaults to hours) minMin=0; Field note; FormError
```

### 6.3 Data read and written

- `useDerived('log', ({state}) => logView(state, {limit}), {deps: [limit]})` (`index.tsx:30`; not live). `logView` (`src/core/views/log.ts:31-63`, type `src/shared/views.ts:155-178`): live sessions
  grouped by the practice day of the session's own zone (`dayKey(startedAt, tzOffsetMin, dsh)`), newest first; row `{id, nodeId, path[], nodeDeleted, startedAt, durationSec,
  source ('timer' | 'manual' | 'baseline' | 'import'), badge ('counts' | 'progress'), note, flags[]}`; `totalRows` is the count before `limit`.
- `useDoc()` for `doc.sessions.get(id).tzOffsetMin` so times show in the zone the session was logged in (`index.tsx:33`); `useReadonly()`; `useDispatch()` for
  `session.delete {id}` with `undoMessage = t('log:row.deleted')` (`:133-136`). Page size 200 rows (`PAGE_ROWS`, `:15`) and a "Show older sessions" button.
- `reasonOf(row, RULES)` (`reason.ts:12-30`) picks the explanation key from `RULES.credit` (`timer`, `manualAll`, `manualInWindow`, `baseline`, `import`, `clockSkew`, `overlap`,
  `manualTooLong`, `manualTimerOnly`, `manualOld`, `other`); the text is shown twice (as visible text and as the badge `title`).
- ManualDialog: `useCore` (`core.ctx.now()`), `useDispatch`, `useDoc`, `useGoalOptions` (= `nodePickerView(doc, '', [], 500)` items, `EntryFields.tsx:9-20`). Defaults: now minus 30 minutes in the host
  zone, 30 minutes (`:51-55`). `startedAt` = `wallToEpoch(date + 'T' + time, zoneAt)`; an edit keeps the session's stored zone and only re-derives `startedAt` when date or time changed (`:47-62`).
  Warning when the entry ended outside the manual-credit window (`manualWarning`, `:27-32`). Commands: `session.update` (diff only) or `session.addManual`; failures are shown in-dialog as
  `entry-error` (`silent: true`) from `errors:errors.<CODE>`.
- BaselineDialog: `session.addBaseline` or `session.update`; same error handling.

### 6.4 Test ids and ARIA hooks

| Id | Where | Meaning |
| --- | --- | --- |
| `page-log` | `index.tsx:37` | page root |
| `manual-entry-open`, `baseline-open` | `index.tsx:46,53` | header buttons (`e2e/hours100.spec.ts:15` uses the first `manual-entry-open`) |
| `log-empty` | `index.tsx:63` | empty state |
| `log-day-<day>` | `index.tsx:68` | day section |
| `log-row-<id>`, `log-badge-<id>` (`data-badge`), `log-edit-<id>`, `log-delete-<id>` | `index.tsx:86,108,119,129` | row parts |
| `log-more` | `index.tsx:149` | paging |
| `manual-entry-dialog`, `manual-entry-save`, `manual-entry-date`, `manual-entry-time`, `manual-entry-duration`, `manual-entry-warning` | `ManualDialog.tsx:103,109,137,147,158,162` | manual dialog |
| `baseline-dialog`, `baseline-save`, `baseline-caption`, `baseline-duration` | `BaselineDialog.tsx:60,66,76,96` | prior-experience dialog |
| `entry-goal`, `entry-error` | `EntryFields.tsx:41,48` | shared goal picker and error |
| ARIA: `aria-labelledby` on day sections; `aria-label` on edit and delete (with the path) and on the badge link (`badge.link` = "<badge>: <reason> How credit works."); `role=alert` on errors | | |

### 6.5 i18n

- `useTranslation(['log', 'common'])` in the page (keys written with the `log:` prefix), dialogs `['log', 'errors', 'common']` and `['log', 'errors']`. Keys used (57 of 58 leaf keys):
  `title`, `intro`, `action.{addManual,addBaseline,more}`, `empty.{title,body}`, `day.total`, `row.{baseline,nodeDeleted,edit,editLabel,delete,deleteLabel,deleted}`, `badge.{counts,progress,link}`,
  `reason.{timer,manualAll,manualInWindow,manualOld,manualTooLong,baseline,import,clockSkew,overlap,manualTimerOnly,other}` (plurals on the three hour ones), `manual.*`, `baseline.*`;
  `common:unit.hours`, `common:unit.minutes`; `errors:errors.<CODE>`. Unreferenced: `manual.noGoal`.
- Strings: badge "Counts for Steam" / "Progress only" (zh 计入成就 / 仅计进度); empty "No practice logged yet. Ten minutes is plenty to begin."; caption "Hours you already have. They raise your rank,
  nothing else."

### 6.6 Tests

| ID | Lines | Exactly what it asserts |
| --- | --- | --- |
| LOG-01 (`reason.test.ts:25-42`) | | `reasonOf` returns `timer`, `manualInWindow` (72 h), `manualAll` (null window), `manualOld` (24 h), `manualTimerOnly` (0 h), `manualTooLong` (13 h, count 12), `baseline`, `import`, `clockSkew`, `overlap` for the matching rows and rules |
| LOG-02 a | `log.test.tsx:40-58` | page + host: click `manual-entry-open`, then `manual-entry-save`: one session, `source 'manual'`, `credit 'full'`, `durationSec 1800`, dialog gone, `log-badge-<id>` has `href="#/honest"` |
| LOG-02 b | `:60-91` | with UTC offsets: first save stores one session; a second save shows `entry-error` "That overlaps time you already logged."; time 13:00 gives "That time hasn't happened yet."; time 08:00 + duration `0` gives "That's too short to save."; duration `13h` gives "That's longer than a single entry can be." |
| LOG-02 c | `:93-100` | zh-CN: time 13:00 gives an `entry-error` containing "还没到呢" |
| LOG-02 d | `:102-122` | with `manualWindowH` 24 there is no warning at first; date 2026-03-08 gives a `manual-entry-warning` containing "ended more than 24 hours ago"; window 1 with time 09:00 gives "more than 1 hour ago" |
| LOG-02 e | `:124-140` | window 0: warning contains "progress only"; window null and date 2026-01-01: no warning |
| LOG-02 f | `:142-151` | New York offset provider, 2026-03-08 02:30 (nonexistent): stored `startedAt` is `Date.UTC(2026, 2, 8, 7, 30)` |
| LOG-03 a | `:170-177` | click `log-delete-<id>`: the row disappears; `toast-undo` brings it back |
| LOG-03 b | `:179-189` | edit: duration field `20`, note "scales": stored `durationSec` 1200 and note "scales", dialog closed |
| LOG-04 a | `:193-213` | `baseline-open`: `baseline-caption` contains "raise your rank, nothing else"; `baseline-duration` `5` + save: one session `source 'baseline'`, 18,000 s, and `log-badge-<id>` has `data-badge="progress"` |
| LOG-04 b | `:215-221` | `10001h` shows an `entry-error` |
| LOG-05 | `:225-243` | axe clean on the page with a baseline session, then on `manual-entry-dialog` |
| cleanup a | `:247-269` | a session stored in zone +480: its row text contains "00:30"; the badge `aria-label` does not contain ".."; the row text contains the badge `title`; edit opens with date 2026-03-10 and time 00:30 |
| cleanup b | `:271-293` | editing the start reads in the stored zone (time 00:30, no `manual-entry-zone-note`); setting 00:00 stores `2026-03-09T16:00Z`, keeps `tzOffsetMin` 480, and the row shows "00:00" |
| cleanup c | `:295-321` | editing prior experience says "Prior experience updated." (with an injected undo) |

### 6.7 Presentation versus logic

| Part | Kind |
| --- | --- |
| `logView` grouping, zone handling | core logic |
| `reasonOf`, `manualWarning`, `wallParts`, wall-time to epoch in the dialog | logic, keep |
| row layout, badge link, dialogs' field layout | presentation |
| `PAGE_ROWS` paging and `editing` state | UI logic |

### 6.8 Layout assumptions

- One section per day with a stack of single-row `li`s. A row is up to seven elements in a wrapping flex row: fixed `w-14` time, a truncated path (+ second line for baseline note and
  note), `tabular-nums` duration, a `max-w-48` (12 rem) reason sentence, a pill link, two ghost buttons. With a wider pixel font or zh at 30% more text the row wraps to two lines.
- 153 day sections in the demo (200 row cap), so the page is the longest list of the app; no virtualisation.
- Dialogs are `max-w-md` with a two-column date and time row.

### 6.9 Visuals

- None (text and pills). The badge is a link to `#/honest`, not a button.

### 6.10 Redesign notes (derived)

- The shell menu icon for Log in the sample is a scroll (`lorc/scroll-unfurled`), but no Log screen is mocked; sessions, badges, reasons, edit and delete, prior experience, manual
  entry warnings and paging are unmocked.
- Everything on this page is text or a number; the "clearer text and numbers" request lands here in time (24 h clock), duration (`formatDuration`), path (` > ` separators) and reason sentences.
- `e2e/hours100.spec.ts` drives this page and its dialog by test id; keep `manual-entry-open|save`, `manual-entry-dialog`.

## 7. Settings (`features/settings/`)

### 7.1 Files

| File | Lines | Role | Kind |
| --- | --- | --- | --- |
| `index.tsx` | 41 | `SettingsPage`: h2, four sections, About links | presentation |
| `General.tsx` | 104 | `GeneralSection`: 5 selects, 2 switches | prefs wiring + presentation |
| `Practice.tsx` | 120 | `PracticeSection`, `WholeField` | form logic (parse, commit on blur or Enter, re-seed on outside change) |
| `Data.tsx` | 195 | `DataSection`, `Banners`, `Backups`, `Verify` | IPC wiring + presentation |
| `ImportBox.tsx` | 96 | file picker, merge or replace, typed confirmation | IPC wiring |
| `Steam.tsx` | 68 | `SteamSection` | presentation of `SteamStatus` |
| `channel.ts` | 27 | `useChannel`: runs an IPC call, toasts `errors.<CODE>` on failure | logic |
| `model.ts` | 37 | `parseWhole`, `SCALE_PERCENTS`, `scaleOptions`, `steamDotState`, `cloudProblem` | pure logic |
| `header.tsx` | 29 | `SteamDot` header slot | presentation (section 10) |
| `settings.test.tsx` | 357 | SET-01..07 | tests |

### 7.2 Component tree

```
SettingsPage                                      index.tsx:9    <section data-testid="page-settings" class="space-y-10">   :12
├─ <h2 text-xl font-semibold> settings.title                                                                                  :13
├─ GeneralSection                                  General.tsx:7  <section aria-labelledby="settings-general-h" data-testid="settings-general" class="space-y-4">  :18-22
│   ├─ <h3 id text-lg font-semibold> settings.general.heading                                                                  :23-25
│   ├─ <div grid gap-4 md:grid-cols-2> 5 x <Select>                                                                            :26-81
│   │     language   testId=settings-language      values auto | en | zh-CN       (labels: Automatic (Steam, then system), English, 简体中文)
│   │     theme      testId=settings-theme         values system | light | dark   (labels: Follow system, Paper (light), Moonlit ink (dark))
│   │     scale      testId=settings-scale         values 80 90 100 110 125 150 175 200 (+ the current value if custom)  -> prefs.uiScale and system:setZoom
│   │     reduceMotion testId=settings-motion      values system | on | off       (labels: Follow system, Reduce, Full motion)
│   │     resultsMode testId=settings-results-mode values events | always | never (labels: When something happened, Always, Never)
│   └─ <div flex flex-wrap gap-6> 2 x <label flex items-center gap-3 text-sm><Switch testId=settings-quiet|settings-sound label/> <span aria-hidden>label</span></label>   :82-101
├─ PracticeSection                                 Practice.tsx:56  <section data-testid="settings-practice" class="space-y-4">   :72-75
│   ├─ <h3> :77-79
│   └─ <div grid gap-4 md:grid-cols-2>                                                                                          :80-117
│        WholeField dayStart   testId=settings-day-start     0..6, hint dayStartHint, error dayStartInvalid                     :81-90
│        DurationField dailyTarget testId=settings-daily-target 1..1440 min, commits on blur or Enter                            :91-107
│        WholeField promptHours testId=settings-prompt-hours 1..8 (PROMPT_AFTER_HOURS_MIN/MAX), error promptHoursInvalid          :108-116
├─ DataSection                                     Data.tsx:147   <section aria-labelledby="settings-data-h" data-testid="settings-data" class="space-y-4">   :160
│   ├─ <h3> + Banners (:12-38): <p role=status data-testid="banner-readonly" class="rounded-lg border border-line bg-paper-sunken p-3 text-sm"> and <p ... data-testid="banner-cloud">
│   ├─ Export: <h4 font-medium> + <Button data-testid="export-json"> + <Button data-testid="export-csv">                           :165-175
│   ├─ ImportBox (ImportBox.tsx:24-96): <h4>; <Select testId="import-mode"> merge | replace; hidden <input type=file data-testid="import-file" accept=".json,.csv" aria-label>; <Button data-testid="import-choose">; <ConfirmDialog> (replace, typed word)
│   ├─ Backups (Data.tsx:40-103): <h4>; <p data-testid="backups-empty">; <ul> <li data-testid="backup-<name>"> text + <Button data-testid="restore-<name>">; <ConfirmDialog> (restore, typed word)
│   ├─ Verify (:105-145): <h4>; <Button data-testid="data-verify">; <div role=status data-testid="verify-result"> text, or a list of problems
│   └─ Folders: <h4> + <Button data-testid="open-data"> + <Button data-testid="open-backups"> + <Button data-testid="open-logs">     :179-192
├─ SteamSection                                    Steam.tsx:8    <section aria-labelledby="settings-steam-h" data-testid="settings-steam" class="space-y-4">   :34
│   ├─ <h3> :35-37
│   ├─ <dl class="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1 text-sm"> rows kind, status, app-id, pending, last-sync, [reason]: <dt text-ink-soft> + <dd data-testid="steam-<id>">   :38-45
│   ├─ <Button data-testid="steam-retry">                                                                                      :46-51
│   └─ [!isRelease()] <div data-testid="steam-dev" class="rounded-lg border border-line p-3 text-sm">                              :52-61
└─ <section aria-labelledby="settings-about-h" data-testid="settings-about" class="space-y-2"> <h3> + <ul text-sm> <a data-testid="link-about" href=#/about>, <a data-testid="link-honest" href=#/honest>   :18-38
```

### 7.3 Data read and written

- General: `usePrefs()` (`General.tsx:10`); `set(patch)` calls `update(patch)` (`prefs.update`, validated by `PrefsPatchSchema`, `src/shared/schema.ts:212`, wired at `:406`); the scale also calls
  `core.transport.invoke('system:setZoom', {factor})` (`:12-16`). `DevicePrefs.volume` has no control on this page.
- How a pref reaches the screen: `main.tsx:41-45` (`Root` reads `prefs` and `steam.language`) gives `appearanceFromPrefs` (`data/appearance.ts:6-17`), `App` resolves it with the hash
  query (`App.tsx:20-24`), `applyAppearance` writes `html lang`, `data-theme`, `data-reduce-motion` and `--ui-scale` (`app/appearance.ts:22-29`) and `createI18n(lang)` swaps the
  language synchronously.
- Practice: `useDoc().settings` (`dayStartHour` 0..6, `dailyTargetMin`, `promptAfterHours`) and `settings.update` through `useDispatch` with `noUndo` (`Practice.tsx:58-70`).
  `WholeField` keeps local text, re-seeds when the stored value changes from outside (state set during render, `:30-35`), shows an error for non-empty invalid text, and commits on blur
  or Enter only if the parsed value differs (`:36-40`); full-width digits are normalised by `normalizeNumeric` (`model.ts:4-10`).
- Data: IPC through `useCore().transport.invoke` wrapped by `useChannel` (`channel.ts:9-26`): `data:export {format}` (toast "Exported to {{path}}" when a path is returned, `Data.tsx:152-156`),
  `data:import {kind, mode, text}` (`ImportBox.tsx:32-35`; CSV can only merge, `:46-49`; replace asks for a typed word, `:80-93`), `data:backups` (list on mount, `Data.tsx:47-54`),
  `data:restoreBackup {name}` (typed word, `:55-63`), `data:verify` (`:112-119`), `system:openPath {target}` (`:157-158`). `useReadonly()` and `useSteamStatus().cloud` feed the two banners
  (`:12-38`, `cloudProblem` in `model.ts:31-36`).
- Steam: `useSteamStatus()`, `core.ctx.tzOffsetMin` for the last-sync stamp (`Steam.tsx:15-16`), `steam.retry` dispatch (`:46-51`), `isRelease()` hides the developer block (`:52`).
- Read-only saves: only the Data banner reads `useReadonly()` (`Data.tsx:14`); the Practice fields and the Data buttons stay enabled and a rejected `settings.update` arrives as the `errors.READONLY` toast.

### 7.4 Test ids and ARIA hooks

| Id | Where |
| --- | --- |
| `page-settings` | `index.tsx:12` |
| `settings-general`, `settings-practice`, `settings-data`, `settings-steam`, `settings-about` | `General.tsx:20`, `Practice.tsx:74`, `Data.tsx:160`, `Steam.tsx:34`, `index.tsx:20` |
| `settings-language`, `settings-theme`, `settings-scale`, `settings-motion`, `settings-results-mode` | `General.tsx:29,40,51,61,72` |
| `settings-quiet`, `settings-sound` | `General.tsx:86,95` |
| `settings-day-start`, `settings-daily-target` (wraps `duration-input`), `settings-prompt-hours` | `Practice.tsx:85,100,111` |
| `banner-readonly`, `banner-cloud` | `Data.tsx:21,30` |
| `export-json`, `export-csv` | `Data.tsx:168,171` |
| `import-mode`, `import-file`, `import-choose` | `ImportBox.tsx:60,73,77` |
| `backups-empty`, `backup-<name>`, `restore-<name>` | `Data.tsx:68,76,85` |
| `data-verify`, `verify-result` | `Data.tsx:113,123` |
| `open-data`, `open-backups`, `open-logs` | `Data.tsx:182,185,188` |
| `steam-kind`, `steam-status`, `steam-app-id`, `steam-pending`, `steam-last-sync`, `steam-reason` (`steam-<id>`), `steam-retry`, `steam-dev` | `Steam.tsx:42,47,53` |
| `link-about`, `link-honest` | `index.tsx:28,33` |
| `steam-dot` (header slot) | `header.tsx:22` |
| `confirm-dialog`, `confirm-ok`, `confirm-cancel`, `confirm-input` (from `ConfirmDialog`) | `ui/ConfirmDialog.tsx` |
| ARIA: `aria-labelledby` per section, `role=switch` with `aria-checked` and an `aria-label` equal to the visible label (the visible duplicate is `aria-hidden`), `role=status` banners and verify result | |

`e2e/locale.spec.ts` selects `settings-language`; `e2e/data.spec.ts` clicks `export-json` and calls `setInputFiles` on `import-file`.

### 7.5 i18n

- `useTranslation('settings')` throughout; `channel.ts` uses `errors`. All 88 leaf keys are referenced: `settings.title`, `settings.general.*` (heading, language, languageAuto|En|Zh, theme,
  themeSystem|Light|Dark, scale, scaleOption, reduceMotion, motionSystem|On|Off, quiet, sound, resultsMode, resultsEvents|Always|Never), `settings.practice.*`, `settings.data.*` (heading,
  readonly, cloudAccount, cloudApp, export*, import*, replace*, restore*, backups*, verify*, folders*, open*), `settings.about.*`, `settings.steam.*` (kind*, status*, appId, pending, reason,
  lastSync, never, retry, dev, devLanguage, devNone, dot.{ok,mock,down}).
- Strings tied to the old look: theme labels "Paper (light)" and "Moonlit ink (dark)" (zh "纸色（浅色）", "月下墨色（深色）"); the Steam kind label "Practice mode (no Steam)".
- Typed confirmation words are localized (`replaceWord` "REPLACE" / 替换, `restoreWord` "RESTORE" / 恢复).

### 7.6 Tests (`settings.test.tsx`; `page()` wraps the page in a `Localized` provider that follows `prefs.language`)

| ID | Lines | Exactly what it asserts |
| --- | --- | --- |
| SET-01 a | `:62-69` | heading "Settings"; selecting `zh-CN` in `settings-language` shows heading "设置" and stores `prefs.language === 'zh-CN'` |
| SET-01 b | `:71-87` | selecting `dark`, `on`, `never` in theme, motion and results-mode, clicking `settings-quiet` and `settings-sound`: prefs become `dark`, `on`, `never`, `quiet true`, `sound` the inverse of the default |
| SET-01 c | `:89-95` | selecting `150` in `settings-scale` calls `transport.invoke('system:setZoom', {factor: 1.5})` and stores `uiScale` 1.5 |
| SET-02 a | `:99-113` | day start: typing `9` shows "Pick a whole hour from 0 to 6." and leaving the field keeps the stored 4; typing full-width `２` then Tab stores 2 and clears the error |
| SET-02 b | `:115-129` | the field shows `4`; an outside `settings.update dayStartHour 2` makes it show `2`; click then Tab sends no `invoke` and keeps 2 |
| SET-02 c | `:131-148` | prompt hours `12` is rejected (not stored), `5` is stored; daily target `45` (inside `settings-daily-target`) then Tab stores `dailyTargetMin` 45 |
| SET-03 a | `:154-182` | uploading `save.json` in merge mode calls `invoke('data:import', {kind:'json', mode:'merge', text:'{"x":1}'})`; in replace mode a `confirm-dialog` appears first, `confirm-ok` is disabled and no import call is made until "replace" is typed |
| SET-03 b | `:184-194` | a `.txt` upload shows "Only .json and .csv files can be imported." and imports nothing; a failing import result still reaches the call |
| SET-04 a | `:198-217` | with mocked channels: `data-verify` shows "bad row"; `export-json` shows "Exported to /tmp/x.json"; `open-logs` calls `system:openPath {target:'logs'}` |
| SET-04 b | `:219-242` | the backups list shows `restore-auto-2026-03-09`; the confirm needs "restore" typed, then `data:restoreBackup {name}` is called |
| SET-04 c | `:244-248` | `link-about` href `#/about`, `link-honest` href `#/honest` |
| SET-04 d | `:250-262` | replace mode plus a `.csv` shows "CSV files can only be merged", opens no confirm and calls no import |
| SET-04 e | `:264-267` | `backups-empty` is shown on a fresh profile |
| SET-05 | `:271-295` | an emitted offline `steam:status` with reason "Steam is not running" and 3 pending: `steam-status` "Not connected", `steam-pending` "3", `steam-app-id` "480", `steam-reason` text, `steam-last-sync` "Never"; clicking `steam-retry` changes last sync from "Never"; `steam-dev` exists |
| SET-06 a | `:298-308` | `steam-dot` `data-state` goes `mock`, `ok`, `down` with the status and its accessible name is "Steam: not connected" |
| SET-06 b | `:310-326` | the Cloud banner appears for `{account:false, app:true}` ("Steam account"), for `{account:true, app:false}` ("for this game") and disappears when both are true |
| SET-06 c | `:328-333` | the read-only banner follows `mirror.setState({readonly: true})` |
| SET-07 a | `:337-346` | `parseWhole(' ３ ', 0, 6) === 3`, invalid inputs give null, `scaleOptions(1.15)` contains 115, `cloudProblem` null cases |
| SET-07 b | `:348-356` | no axe violations in en and in zh-CN (waits for `backups-empty` and the "设置" heading) |

### 7.7 Presentation versus logic

| Part | Kind |
| --- | --- |
| `parseWhole`, `scaleOptions`, `steamDotState`, `cloudProblem` | pure logic (`model.ts`) |
| `WholeField` text, error and commit behaviour; `DurationField` blur commit | form logic |
| IPC calls and their toasts; typed-word confirmations; CSV merge-only rule | wiring and safety logic, keep |
| prefs to appearance mapping (`data/appearance.ts`, `app/appearance.ts`) | outside the page, but the only route by which a Settings choice changes the look |
| section markup, grids, `<dl>` | presentation |

### 7.8 Layout assumptions

- One long single column (`space-y-10`), no width cap, forms in two columns from `md` (768 css px); sections: General (5 selects in 3 rows, 2 switches), Practice (3 fields), Data (export, import, backups,
  verify, folders), Steam (a two-column definition list, a button, an optional dev box), About links. It needs several screens of scroll at 1280x800.
- Native `<select>` elements and `<input type=date|time|file>` inherit the OS chrome; they are not skinned by the pages.

### 7.9 Visuals

- CSS only: `Switch` (24 px high, 44 px wide track, 16 px knob that translates, `ui/Switch.tsx:25-31`) and the 10 px Steam dot. No SVG.

### 7.10 Redesign notes (derived)

- Spec D mentions two Settings items: the "Readable text" toggle that swaps the pixel face for Inter (section 5 and 16) and (user request) a skin choice (Summit, Card Album, Guild Forge after the
  main design). Neither exists as a pref today. Touch points for adding a pref are listed in section 1.6 (schema, defaults in three places, `Appearance`, `applyAppearance`, this page, locales, tests).
- The `theme` select (system, light, dark) and its two labels describe the paper look; Pixel Quest is a dark design, while Summit has a light scene, so the meaning of "theme" versus "skin" must be
  decided before this select is touched. `settings-theme` is exercised by SET-01 b.
- The page contains the only destructive flows (replace import, restore backup); the typed-word `ConfirmDialog` and its ids must survive any skin.
- Everything here is native form controls and plain text; it is the page that depends most on `ui/` primitives (Select, Switch, Field, DurationField, Button, ConfirmDialog, Toast).
  Spec D itself says data-entry screens may stay plain but share the skin (brief 6.7).

## 8. Honest (`features/honest/`)

### 8.1 Files

| File | Lines | Role | Kind |
| --- | --- | --- | --- |
| `index.tsx` | 85 | `HonestPage` (marks once, renders `HonestBody`), `HonestBody({rules})`, `Section` | presentation + one side effect |
| `credit.ts` | 49 | `creditLines(rules, capText)`, `inGameCounts(rules)` | pure logic |
| `honest.test.tsx` | 115 | HON-01..04 | tests |

### 8.2 Component tree

```
HonestPage                                       index.tsx:74   useDoc().marks['seen:honest'], useReadonly, useDispatch -> effect dispatches meta.mark once   :75-84
└─ HonestBody({rules = RULES})                   index.tsx:31   <div data-testid="page-honest" class="max-w-prose space-y-8">   :38
   ├─ <header space-y-2> <h2 text-xl font-semibold> honest.title </h2> <p text-ink-soft> honest.intro </p>                       :39-42
   ├─ Section id=myth       (data-testid="honest-myth")       <h3 text-lg font-semibold> + 3 <p> (p1, p2, p3)                    :43-47
   ├─ Section id=credit     (data-testid="honest-credit")     <h3> + <p> intro + <ul list-disc space-y-1 pl-5> creditLines().map -> <li data-testid="honest-credit-<id>"> t(key, params)   :48-57
   ├─ Section id=in-game    (data-testid="honest-in-game")    <h3> + p1 {cap, total, count} + p2 {days} + p3                      :58-62
   ├─ Section id=privacy    (data-testid="honest-privacy")    <h3> + p1 + p2                                                      :63-66
   └─ Section id=steam-hours (data-testid="honest-steam-hours") <h3> + p1                                                         :67-69
   Section (:12-29): <section aria-labelledby="honest-<id>-h" data-testid="honest-<id>" class="space-y-2"> <h3 id=... text-lg font-semibold>
```

### 8.3 Data and logic

- `HonestBody` is pure over `rules` (default `RULES`): `creditLines` (`credit.ts:11-43`) yields up to 7 lines in this order and ids: `timer`, `manual` (variant by `RULES.credit.manualWindowH`: `manualWindow`,
  `manualTimerOnly`, `manualAll`), `cap` (needs the formatted `dayCapSec`, "16 h"), `practice-day` (minutes), `rest` (`restTokens` or `noRestTokens`), `progress-only`, `plan`. `inGameCounts` (`:46-49`) returns the
  number of definitions (111) and how many are not `onSteam` (18); both go into `honest.inGame.p1`, and `RULES.steamStreakMaxDays` into `p2`.
- `HonestPage` effect (`:79-83`): if the mark `seen:honest` is absent, the save is writable and no request was made yet, dispatch `{t: 'meta.mark', key: 'seen:honest'}` with `noUndo` and `silent`.
  That mark drives the hidden achievement `SECRET_FINE_PRINT` (section 1.6).
- No other hooks, no IPC.

### 8.4 Test ids

`page-honest` (`:38`), `honest-myth`, `honest-credit`, `honest-in-game`, `honest-privacy`, `honest-steam-hours` (`:22` as `honest-${id}`), `honest-credit-timer`, `-manual`, `-cap`, `-practice-day`, `-rest`,
`-progress-only`, `-plan` (`:52`). Landmarks: each section has `aria-labelledby`.

### 8.5 i18n

`useTranslation('honest')` (`:32`) plus `t('common:unit.hours')` and `t('common:unit.minutes')` (`:34`, cross-namespace). All 27 leaf keys used: `honest.title`, `.intro`, `.myth.{heading,p1,p2,p3}`,
`.credit.{heading,intro,timer,cap,manualWindow,manualTimerOnly,manualAll,practiceDay,restTokens,noRestTokens,progressOnly,plan}`, `.inGame.{heading,p1,p2,p3}`, `.privacy.{heading,p1,p2}`,
`.steamHours.{heading,p1}`. Sentences are long: the page holds 27 strings and 2,540 English characters (1,008 in zh-CN), the longest being `honest.myth.p1` (238 English characters) and `honest.credit.progressOnly` (235); the zh text cites 格拉德威尔《异类》 and 艾利克森《刻意练习》, asserted by HON-03.

### 8.6 Tests (`honest.test.tsx`)

| ID | Lines | Exactly what it asserts |
| --- | --- | --- |
| HON-01 | `:16-34` | spying `transport.invoke`, rendering `HonestPage` and settling yields exactly one `core:dispatch` call whose request has `t === 'meta.mark'`; `marks['seen:honest']` is defined; after unmount and a second render the count is still 1 |
| HON-02 | `:36-81` | `honest-credit-manual` text is exactly "Manual entries count when they ended within the last 72 h and are 12 h or shorter." for `RULES`; with window 0 it matches `/progress only/`; with window null and max 8 it is "Manual entries count whenever you add them, if they are 8 h or shorter."; with `dayCapSec: 7200` and tokens off, `honest-credit-cap` contains "capped at 2 h per practice day", `honest-credit-practice-day` "15 minutes", `honest-credit-rest` "no Rest Tokens"; `creditLines(RULES, '16 h')` ids are `timer, manual, cap, practice-day, rest, progress-only, plan` and entry 4 has params `{every: 6, cap: 3}` |
| HON-03 | `:83-108` | `honest-credit-plan` contains "Plan progress counts timer and manual time. The plan achievement counts credited time only."; `honest-in-game` contains `Steam allows ${RULES.steamAchievementCap} achievements` and `${total}, so ${count}`; `honest-myth` contains "Ericsson"; privacy and steam-hours sections exist; in zh-CN the myth section contains 格拉德威尔, 《异类》, 艾利克森, 《刻意练习》 |
| HON-04 | `:110-114` | `HonestBody` has no axe violations |

### 8.7 Presentation versus logic

Logic: `creditLines`, `inGameCounts`, the one-time mark. Everything else is a column of headings and paragraphs.

### 8.8 Layout assumptions

`max-w-prose` (65ch) single column with `space-y-8`; headings `h2` and `h3`; one bulleted list (`list-disc`). It is reached from Settings (`link-honest`), About, Achievements
(`honestLink`) and every Log badge (`href="#/honest"`).

### 8.9 Visuals

None.

### 8.10 Redesign notes (derived)

- No Pixel Quest mock. It is the largest block of running text in the app (2,540 English characters), so it is where a pixel display face must give way to the body face (spec D: Noto Sans SC for
  zh in plain panels, Inter via the "Readable text" toggle). A text window in the sample's chrome plus a scroll region is the natural form; the test ids above are all `section`-level, so the markup can change.
- Keep the one-time mark and the zh citations. The copy is the product's honesty statement; do not shorten it for fit.

## 9. About (`features/about/`)

### 9.1 Files

| File | Lines | Role |
| --- | --- | --- |
| `index.tsx` | 49 | `AboutPage` |
| `credits.ts` | 39 | `CREDITS` list and `CreditRole` type (font, icons, library or runtime) |
| `about.test.tsx` | 36 | ABT-01, ABT-02 |

### 9.2 Component tree

```
AboutPage                                        index.tsx:9    <section data-testid="page-about" class="max-w-prose space-y-6">   :13
├─ <header space-y-1> <h2 text-xl font-semibold> about.title; <p text-ink-soft> about.tagline; <p data-testid="about-version"> about.version {version: getAppVersion()}   :14-18
├─ <div flex flex-wrap items-center gap-3>                                                                                          :19-29
│    <Button data-testid="about-logs" onClick -> core.transport.invoke('system:openPath', {target: 'logs'})> about.logs
│    <a class=underline href=buildHash('honest')> about.honest
└─ <section aria-labelledby="about-credits-h" class="space-y-2">                                                                     :30-46
     <h3 id text-lg font-semibold> about.creditsHeading; <p text-sm text-ink-soft> about.creditsIntro
     <ul data-testid="about-credits" class="space-y-1 text-sm"> CREDITS.map -> <li><span font-medium>name</span> · role · "License: X"</li>   :35-45
```

### 9.3 Data

- `getAppVersion()` from `@shared/buildInfo`; `useCore()` for the IPC call; `CREDITS` (`credits.ts:11-39`) has 12 entries: Inter, Noto Sans SC, JetBrains Mono (fonts, SIL OFL-1.1), Lucide (icons, ISC),
  Electron, steamworks.js (runtime, MIT), React, i18next, Zustand, Zod (MIT), d3-hierarchy (ISC), Tailwind CSS (MIT). The `url` field of each entry is not rendered (no external link is possible: the
  allow-list of `system:openExternal` is `store.steampowered.com` and `steamcommunity.com`, `src/shared/ipc.ts:49`).

### 9.4 Test ids

`page-about` (`:13`), `about-version` (`:17`), `about-logs` (`:21`), `about-credits` (`:35`).

### 9.5 i18n

`useTranslation('about')`; keys `about.title`, `.tagline`, `.version`, `.logs`, `.honest`, `.creditsHeading`, `.creditsIntro`, `.license`, `.role.{font,icons,library,runtime}` (all 12 used). The intro sentence says "No
third-party art, music or samples ship with the game. These fonts, icons and libraries do." which stops being true if game-icons.net art is pixelated into the game (see 9.7).

### 9.6 Tests (`about.test.tsx`)

| ID | Lines | Exactly what it asserts |
| --- | --- | --- |
| ABT-01 a | `:11-20` | `about-version` contains `Version ${getAppVersion()}`; `about-credits` has `CREDITS.length` children; clicking `about-logs` calls `invoke('system:openPath', {target: 'logs'})`; axe clean |
| ABT-01 b | `:22-25` | zh-CN renders the heading "致谢" |
| ABT-02 | `:28-35` | `CREDITS` names include `Inter`, `Noto Sans SC`, `JetBrains Mono`, `Lucide`; every `url` starts with `https://` |

### 9.7 Redesign notes (derived)

- Obligations the Pixel Quest inputs create for this page: spec D and `notes.md` name game-icons.net (CC BY 3.0, "credit line: Icons by Lorc, Delapouite, Carl Olsen, Skoll, Lord Berandas and contributors,
  game-icons.net, CC BY 3.0.") and four OFL fonts (Pixelify Sans, Jersey 10, Press Start 2P, Silkscreen). `CREDITS` has no entry for them and `about.creditsIntro` denies third-party art (PLAN 8.3 states the same; `docs/release/zh-CN-review.csv:3` carries the sentence for the Chinese review). ABT-02 pins four names (Inter, Noto Sans SC, JetBrains Mono, Lucide), so removing a face the new design no longer ships needs the test updated; adding entries is free.
  The `role` union has `icons` already.
- Presentation is a plain text page, same as Honest.

## 10. Header slots (`features/home/header.tsx`, `features/settings/header.tsx`)

### 10.1 Home header slot: chain flame with Rest Token pips

```
HomeHeaderSlot                                   home/header.tsx:6   useDerived('header', ({state, ctx}) => headerView(state, ctx))  -> <ChainBadge header/>
ChainBadge({header, size = 28, pips = true})     home/ChainBadge.tsx:40
<div data-testid="chain-badge" class="flex items-center gap-2">                                                                        :43
├─ <Flame days=header.chain size label=t('home.chain.flame', {count})/>   (role=img SVG; visuals/Svgs.tsx:41-49)                       :44-48
├─ <span class="font-semibold tabular-nums" data-testid="chain-days"> t('home.chain.days', {count})  ("7 days")                         :49-51
└─ [pips && header.tokens] TokenPips                                                                                                    :52
TokenPips({tokens})                              :13-38
<span data-testid="rest-pips" role="img" aria-label=t('home.tokens.summary', {count, cap}) class="inline-flex items-center gap-1">         :19-25
  tokens.pips.map -> <span data-testid="rest-pip" data-full="true|false" aria-hidden class="inline-block h-2.5 w-2.5 rounded-full border border-jade" style={{background: full ? 'var(--jade)' : 'transparent'}}>   :26-35
```

- Data: `headerView` (`src/core/views/header.ts:11-42`, type `src/shared/views.ts:24-33`): `chain` (current streak), `best`, `tokens {count, cap, pips[]}` only while `RULES.restTokens.enabled`, `atRisk`,
  `practicedToday`, `todaySec`. The slot uses `chain` and `tokens` only; `best`, `atRisk` and `practicedToday` are read by Home's own chain card (`ChainPanel`, `home/Sections.tsx:15-42`), which reuses `ChainBadge`
  with `size 56` and `pips={false}` and lists the pips on a separate line (`:24`, `:29-31`).
- Flame (`visuals/flame.ts:5-40`): `flameLevel(days)` is 1 for 1 to 6 days, 2 for 7 to 99, 3 for 100 to 999, 4 from 1000 (`:6-8`); outer path vermilion (gold at level 4), mid path gold from level 2, core
  `paperRaised` from level 3, three diamond sparks at level 4; 100x100 viewBox, `stroke ink 2.4`.
- Test ids: `chain-badge`, `chain-days`, `rest-pips`, `rest-pip` (3 with `RULES.restTokens.cap`, `data-full`). i18n: namespace `home` (`home.chain.flame`, `home.chain.days`, `home.tokens.summary`).
- Tests: `home/home.test.tsx:68-72` "the header slot renders the chain badge with pips" (HOM-01, `renderWithCore(<HomeHeaderSlot/>, {demo: true})`: `chain-badge` contains `RULES.restTokens.cap` `rest-pip`s) and
  `getAllByTestId('rest-pip')` on Home (`:64`); `app.test.tsx:50-66` injects a stub slot to prove `HeaderSlots` renders slot modules inside `app-header`.
- Layout: the slot sits in `HeaderSlots`' `flex items-center gap-3` inside `<div class="ml-auto">` at the right end of the header (`Shell.tsx:77-86`, `ml-auto` at `:83`).

Pixel Quest comparison: the HUD in spec D section 8 has a "Streak window" (flame sprite, "7", "BEST 24") at (1008, 8) 140x72 and a "Tent window" ("TENT 1/3" with three tent pips) at (1156, 8) 88x72,
next to a hero portrait, an XP bar, a Practice level window, a Guitar slot and a Japanese slot. The slot data covers streak, best and tokens already (`best` is in `HeaderView`); the other HUD windows
(hero level from hours, practice level, two more masteries) have no slot module today and no view model builder (they need `floor(sqrt(hours))` per mastery and all-time hours; `homeView` has
`masteries[]` with `rolledSec`).

### 10.2 Settings header slot: Steam status dot

```
SteamDot                                         settings/header.tsx:13
<a href=buildHash('settings') aria-label=t('settings.steam.dot.<state>') title=same data-testid="steam-dot" data-state=<ok|mock|down> class="inline-flex h-6 w-6 items-center justify-center rounded-full">   :18-25
  <span aria-hidden class="h-2.5 w-2.5 rounded-full {bg-jade | bg-ink-soft | bg-danger}"/>                                                                                                        :26
```

- Data: `useSteamStatus()` and `steamDotState` (`settings/model.ts:22-28`: `down` when not available or kind offline, `mock` for the mock adapter, else `ok`).
- i18n: `settings.steam.dot.{ok,mock,down}` = "Steam: connected" / "Steam: practice mode" / "Steam: not connected" (zh "Steam：已连接" / "Steam：练习模式" / "Steam：未连接").
- Tests: SET-06 a (section 7.6).
- Layout: a 24 px square link target holding a 10 px dot. The state is carried visually by colour only (green, grey, red) and textually by `aria-label` and `title`; the sample's 12 px green LED has the same
  property (its notes say it has a tooltip and an `aria-label`).

## 11. Dialog hosts (`features/{plan,benchmarks,log,onboarding}/host.tsx`)

All four are default-exported components with no props, discovered by the glob in `app/hosts.tsx:9-11` and mounted once inside `DialogHosts` (`Shell.tsx:94`), so a dialog can open from any page.
They are glue only: a host holds state, subscribes with `useIntent`, and renders the feature's dialog. No host contains markup of its own except the onboarding one.

| Host | Intent | State and mounting | Dialog it shows | Tests that mount it |
| --- | --- | --- | --- | --- |
| `plan/host.tsx` (20 lines) | `planEditor {blockId?, nodeId?, day?}` | `{payload, n}` or null; `n` increments per intent so `<PlanEditor key={n}>` remounts with fresh state (`:7-19`); renders nothing when closed; passes only defined props | `PlanEditor` (`testId="plan-editor"`, section 4) | `plan.test.tsx:31-38` (`<PlanPage/><PlanHost/>`), opened by `emitIntent('planEditor', ...)` (`:65-67`); `app.test.tsx:50-66` injects a stub host |
| `benchmarks/host.tsx` (21 lines) | `benchmarkEditor {nodeId?, benchmarkId?}` | same `{payload, n}` pattern (`:7-20`) | `BenchmarkEditor` (`testId="benchmark-editor"`, section 5) | `benchmarks.test.tsx:43-50` |
| `log/host.tsx` (27 lines) | `manualEntry {nodeId?}`, `baselineEntry {nodeId?}` | two independent states; both dialogs are always mounted and take an `open` prop (they render `null` when closed) (`:8-26`) | `ManualDialog` (`manual-entry-dialog`), `BaselineDialog` (`baseline-dialog`) (section 6) | `log.test.tsx` LOG-02 a, LOG-04 a, LOG-05 (host mounted next to the page) |
| `onboarding/host.tsx` (31 lines) | `newMastery {}` | `open` and `round` state; `round` is the `key` of the wizard (`:11-16`); `onCreated` closes the dialog and `navigate('mastery/<rootId>')` (`:17-20`) | `<Dialog open title=t('onboarding.title') testId="new-mastery-dialog">` containing `<Wizard key={round} mode="dialog">` (`Wizard` is mapped elsewhere) | `onboarding.test.tsx:247-266` (ONB-06) |

- ONB-06 asserts: after `firstRunDone` is marked, with only `<NewMasteryHost/>` rendered the dialog is absent; `emitIntent('newMastery')` shows `new-mastery-dialog`; inside it `onboarding-pace-60` is absent
  (dialog mode has no pace control); typing "Rust" into `onboarding-name` and clicking `onboarding-plant` creates the mastery, closes the dialog and leaves the hash matching `/^#\/mastery\//`.
  Wizard ids visible through this host: `onboarding-form`, `onboarding-name`, `onboarding-template-<id>` (`aria-pressed`), `onboarding-preview`, `preview-root`, `preview-<key>`, `onboarding-more`, `onboarding-options`,
  `onboarding-prior`, `onboarding-why`, `onboarding-plant`, `onboarding-short`, `onboarding-stripped` (route mode only: `onboarding-pace-15|30|60`, `onboarding-planting`, `onboarding-skip`).
- Every dialog is a `ui/Dialog`: a portal into `document.body` (`ui/Dialog.tsx:78-114`) with a full-screen scrim (`var(--scrim)`), `max-w-md`, `rounded-xl border border-line bg-paper-raised p-5`, an `h2` title, a
  `×` close button and an optional footer row. It therefore lives outside the page frame and outside any "window" chrome a page draws; one reskin of `Dialog` re-skins all four hosts, the Plan delete
  dialog, both `ConfirmDialog`s and the Log dialogs.
- Intent producers outside this map (Home strip, mastery panels, timer prompts) rely on `emitIntent` returning a handler count; removing a host silently turns those buttons into no-ops
  (`data/intents.ts:24-33`).

### 11.1 Redesign notes (derived)

- The hosts need no change for a re-skin; they only compose dialogs. Spec D section 7.0 defines the window chrome (4 px outer border, inner border, highlight, shade, notched corners, hard shadow, pressed
  button shift); that chrome belongs in `ui/Dialog` and `ui/Button`.
- The Wizard text mentions the bonsai ("Plant my bonsai", "Planting your bonsai", `onboarding.json`); the host title is `onboarding.title` ("Start a mastery"). Rewording is a copy and locale task in the
  onboarding namespace (copy lint applies there).

## 12. What the Pixel Quest sample covers for these pages

Sample files: `docs/design/v2-proposals/D-pixel-quest/{home,mastery,achievements}.{html,png}`, `notes.md`; spec `specs/D-pixel-quest.md`. Only three screens were drawn; `notes.md` lists what was not
(two-column zh layouts, Table dialogs, Graph and Mosaic tabs, WATER, FLAME and DAYS tabs).

| Page or part | Material | Drawn | Not drawn (needs design) |
| --- | --- | --- | --- |
| Achievements | spec section 11, 7.1; `achievements.png` | Items window 784x592: title "Items 34/111" with a 30.6% bar, four tabs with counts, HOURS tab as 12 slots (5 earned in tier frames with dates, 1 progress slot at 78% "234 / 300 H", 6 silhouettes with thresholds), 20x8 collection map of 111 slots with set counters, legend, detail window (Rain or Shine, "SENT TO STEAM", tier pips), next-item window (66 h to go) with "NEW" tags | WATER, FLAME (65 slots), DAYS+SPECIALS tabs (spec describes them in text); detail of an unearned or masked slot; `edited`, in-game-only and `waiting`/`found` states; the honest link; the Table dialog; keyboard model; zh layout |
| Stats | spec section 12 bullets, toolkit items 8 and 13 | nothing on its own screen; Home shows a road sentence in the overworld title bar and three horizon bars | the whole page: six tiles, scope picker, projection states, what-ifs ("explore a pace"), year as a pixel garden, 28-day bars, breakdown, table alternatives |
| Plan | spec section 9 (Quest log), `home.png` | today's three quests (done, in progress with a 15/30 meter, planned) and the day ring | 22-day list, week paging, per-day add, editor with Repeat, series delete, overlap and Not-done states, notes, Move to today |
| Benchmarks | spec section 2 ("signposts"), section 10 node row flag chip | one chip "NEXT CHECKPOINT 41.8 OF 51.8 H BY 4 NOV 2026" (in the spec text of the node window) | the page, states, Steam reason, editor |
| Log | menu icon only | nothing | the page, dialogs |
| Settings | spec section 5 and 16 ("Readable text" toggle), user request (skins) | nothing | the page; the toggle and skin picker are new controls |
| Honest, About | none | nothing | both |
| Header slots | HUD (spec section 8), `home.png` | Streak window (flame sprite, 7, BEST 24), Tent window (1/3 with three pips), Steam LED (12 px green square with tooltip and `aria-label`) | zh, the states `mock` and `down`, narrow widths; the other HUD windows have no slot today (section 10.1) |
| Dialog hosts | spec section 7.0 window chrome | the window chrome as a drawing rule | dialogs as windows, their sizes, focus ring (spec 15: 4 px yellow outline), scrim |

Pieces of these pages that the sample shows on other screens (so the data and wording are needed outside the page that owns them today):

- Stats' road sentence "Journeyman in about 18 months (around 19 Apr 2028) at your 30-day pace" is printed in the Home overworld title bar (`home.png`); today `etaText` and the sentence live in `stats/Road.tsx:11-15,47-51`
  and Home has only the shorter `home.masteries.eta`.
- The bottom bar on every screen shows "NEXT ITEM 66 H" (the next achievement, from `progress.threshold - progress.value` of `NextAchievementView`, `src/core/views/achievements.ts:105-123`), "NEXT RANK 227 H"
  (`RankView.remainingSec`) and "NEXT LV 16 H" (needs `floor(sqrt(hours))`). The first is the Achievements data, the second the Stats road data.
- The HUD itself shows streak, tents, levels and the Steam LED; the item count (34/111) and the tier legend appear only inside the Items window.

### 12.1 How much a token and primitive re-skin reaches (code facts)

- Reached by tokens alone: every colour utility in the pages (section 1.3). Not reached: shapes. Radii are fixed Tailwind utilities in the pages and `ui/`: `rounded-lg` 15, `rounded-full` 11, `rounded-xl` 5, `rounded` 5
  (grep over the eight features and `ui/`); the tokens `--radius` (`tokens.css:34`) and `--radius-card` (`styles/index.css:30`) exist and are used nowhere. Borders are 1 px `border border-line`.
- Card-like containers that would become pixel windows (grep `border border-line`): `stats/index.tsx:26` (`Card`), `plan/index.tsx:41` (`DayCard`), `plan/BlockRow.tsx:33`, `benchmarks/BenchmarkRow.tsx:40`, `log/index.tsx:87`,
  `achievements/Medal.tsx:63`, `settings/Data.tsx:22,31` (banners), `settings/Steam.tsx:53`, plus the pills at `achievements/Medal.tsx:78,83,90`, `benchmarks/BenchmarkRow.tsx:21`, `log/index.tsx:112`.
  A single panel component could replace about 9 of these. No test of this map's features reads a class name; the class-reading tests only scan `ui/*.tsx`, `mastery/DeleteNodeDialog.tsx` and `mastery/NodePanel.tsx`
  (`tests/a11y/control-boundary.contrast.test.ts:58-79`).
- The seam that already exists: pages call `ProgressBar({value, max, label, color?, height?})`, `Button({variant, size})`, `Select`, `Switch`, `Field`, `DurationField`, `ComboBox`, `Dialog`, `ConfirmDialog`, `EmptyState`,
  `Toast`; none passes a class name except `Button`'s `className`. A skinned `ProgressBar` could draw pips or blocks (spec 7.5: 33 pips, 10-block horizon bars) with no page edit, but `color` and `height` are passed by
  Achievements (`height 6`), Plan (`color` jade or gold, `height 6`) and Benchmarks, so the skin must define what those mean.
- Not reached: `visuals/medal.ts` (hard-coded metals), the Heatmap `color-mix` formula (token driven, so recoloured, but still square 11 px cells with 2 px gap), native `<select>`, `<input type=date|time|file>`.

## 13. Risks (ranked; each with the evidence)

1. **Seven of the eight pages have no complete Pixel Quest design.** Only Achievements is drawn; Plan has just the Home quest-log strip (section 12). Stats, Plan, Benchmarks, Log, Settings, Honest, About and the dialog hosts need screens before they can be built;
   Plan (22 cards, an editor with Repeat) and Log (153 day sections in the demo) are the longest and need an in-window scroll model.
2. **Achievements tests describe the fold, not an inventory.** ACH-UI-01 (fold counts, toggle text, `aria-expanded`), ACH-UI-03 (heading role inside a card) and the `ladder-*` / `group-*` ids (`achievements.test.tsx:27-46,73-84`)
   cannot survive a tabbed 111-slot grid; they must be rewritten while `page-achievements`, `achievement-<KEY>`, `earned-date`, `edited`, `in-game-only`, `sync-*`, the honest link and the zh-CN raw-key check stay
   (`tests/a11y/screens.axe.test.ts` and `run-axe.mjs` wait for `page-achievements`).
3. **A new required pref resets every existing player's preferences.** `DevicePrefsSchema` is a strict object (`src/shared/schema.ts:208-211`); `main/persistence/prefs.ts:74-78` replaces an invalid `device.json` with
   defaults. A `skin` or `readableText` pref must be optional or defaulted, and the defaults exist in three more places (`main/persistence/files.ts:67-81`, `data/mirror.ts:12-24`, `dev/memoryTransport.ts:28-42`) plus the
   `Appearance` type and `applyAppearance` (`app/appearance.ts:5-29`).
4. **Fonts: bundling, CSP, glyphs, zh.** The sample loads Google Fonts; the app's CSP is `font-src 'self' data:`, `style-src 'self' 'unsafe-inline'` (`src/renderer/index.html`), and `main.tsx:1-3` bundles only three
   `@fontsource-variable` faces. `package.json` and the lockfile are frozen by `README.md` convention 6 (for the original waves; a redesign wave has to lift it). The UI uses `· › — × ∞` (section 1.4), which a pixel face may lack; zh-CN has no pixel CJK face
   (spec D risks), so zh falls back to Noto Sans SC and the "Readable text" switch needs a place in Settings. `check:bundle` and `pack-verify` size gates were not read here.
5. **Scale and grid.** The UI scale is applied twice (rem via `--ui-scale` and Electron zoom, section 1.6) and every page flows in `main` with `p-6`; the sample is a fixed 1280x800 frame with a 1048x592 content window
   (spec 9 to 11: x 224 to 1272, y 104 to 696) and integer pixel scaling (spec 7.0: 4 px per art pixel; the user asked for finer). Pages here are scroll lists, so a window with an internal, keyboard-reachable scroll region is
   needed (the pattern exists in `stats/TableToggle.tsx:34-40`).
6. **Demo world differs from the mock, and one demo label breaks the tone rules.** Different earned "others" and hidden counts, all dates equal, four different branch hours, and the benchmark label "Missed deadline" /
   "错过的期限" (`src/core/demo/titles.ts:51`) shown on `#/benchmarks?demo=1` (section 1.7). Screenshots and any parity check against the sample will not match without changing the demo generator. The demo tests pin structure, not labels or the earned set:
   `src/core/demo/demo.test.ts:73-82` (benchmarks exist in every state) and `:84-96` (20 plan blocks, 9 in one batch), so relabelling is safe; what makes a different achievement set
   (session shapes in `src/core/demo/sessions.ts`) was not audited.
7. **Tokens and primitives are pinned by tests.** `tests/a11y/tokens.contrast.test.ts` parses three blocks of `styles/tokens.css` for named 6-digit tokens; `control-boundary.contrast.test.ts` and
   `switch.boundary.test.tsx` read class names in `ui/*.tsx`. Adding per-skin token blocks passes only if the old three blocks stay valid; a dark-only Pixel Quest still has to satisfy "light" and "dark" or the tests
   change. `run-axe.mjs` checks real contrast for six routes x two languages x light and dark only, so Stats, Benchmarks, Honest and About are not contrast-checked in a browser today and a skin matrix multiplies the runs.
8. **Copy lint covers only part of the namespaces.** Ban lists do not run on `stats`, `benchmarks`, `log`, `settings`, `honest`, `about` (`tests/i18n/copyLint.ts:6-31`), yet the brief bans the same words everywhere. The glossary
   (PLAN 9) fixes "Rest Token" / 休息券, "Plan block" / 计划块, "Today's plan" / 今日计划; Pixel Quest renames them (Tent, Quest log), so renames need the glossary, `docs/dev/copy-deck.md` and the lint updated together.
9. **Performance and test harness.** Plan recomputes every second while a timer runs (`live: true`, `index.tsx:116`); a per-second redraw of pixel art there would cost; 111 medal sprites and 371 heatmap cells need cached
   drawing; the jsdom canvas stub returns `undefined` from every context method except `measureText` (`tests/setup-renderer.ts:42-56`), so a runtime icon pixelator (spec 7.1) needs a guard or a pre-baked sprite path to keep component tests green.
10. **The Steam achievement art is generated from the in-app medal builder** (`scripts/gen-assets.mjs:7-16` through `visuals/build.ts`). Replacing `Medal` must keep `buildMedal`, `GLYPHS`, `buildSigil` and `buildFlame` working
    or fork them; `visuals/medal.test.ts` pins them.
11. **Credits and the "no third-party art" sentence.** game-icons.net icons (CC BY 3.0) and four OFL faces need entries and an attribution line; `about.creditsIntro` (and `docs/release/zh-CN-review.csv:3`) say no third-party art ships.
    ABT-02 pins four existing names.
12. **Header slots cover three of the HUD's eight elements** (streak, tents, Steam LED). The hero portrait, hero level and XP bar, Practice level and the other two masteries have no slot module or builder, and the sample moves the timer to a bottom bar, so the Shell layout
    (header with `TimerBar` and slots, sidebar) changes; `e2e/typing.spec.ts:21` (`h1` text), `nav-<route>`, `app-header` and `timer-*` ids are asserted.
13. **Smaller items.** `Medal`'s `label` prop collision means stroke digits never render in-app (section 2.9); Achievements' date uses the host zone while the rest of the app injects a zone (`Medal.tsx:59`); two `dayLabel`
    implementations; `home/TodayPlan.tsx` duplicates `plan/BlockRow.tsx`; the Honest page's one-time mark must survive restyling (HON-01); the file-size limit (about 400 lines, ESLint max 450) leaves little room once pixel chrome is added to
    `plan/editor.tsx` (295 lines), `plan/index.tsx` (228) or `settings/Data.tsx` (195); `settings.general.theme*` labels name the old look.

## 14. Questions the plan has to answer (taken from the gaps above, not decided here)

1. What frame do the seven unmocked pages use inside the 1048x592 window: one scrolling window per page, or two or three windows composed like Home?
2. Achievements: where do "next item", "recently found" and the "NEW" rule come from (the model has none; `nextAchievements` exists in core), and which of the 4 tabs holds the 18 in-game-only slots?
3. Is `theme` (system, light, dark) kept next to a new `skin` pref, and how do skins that have a light scene (Summit) map onto it; is "Readable text" a pref or part of the skin?
4. Pixel grain and rendering route for medals, icons and the heatmap: runtime canvas pixelator, baked sprite sheets, or crisp SVG; and what that means for jsdom tests, `scripts/gen-assets.mjs` and the 80 to 200% scale.
5. Do glossary terms change (Rest Token to Tent, Plan block to Quest), and who updates `docs/dev/copy-deck.md`, the zh glossary list and the lint?
6. HUD: header slot modules (glob, one file per feature) or one Shell-level HUD component that reads view models?
7. Which demo values should the generator be changed to so screenshots match the approved mock (earned set, dates, branch hours, benchmark titles)?

## Appendix A. Reproducing the probe numbers

Run from the repo root (read-only; builds an in-memory Vite SSR server and prints):

```
node --input-type=module -e "
import { loadTs } from './scripts/lib/load-ts.mjs'
const demo = await loadTs('src/core/demo/index.ts')
const views = await loadTs('src/core/views/index.ts')
const NOW = Date.UTC(2026, 9, 5, 14, 20)
const state = demo.createDemoWorld({ lang: 'en', now: NOW, scale: 'normal', tzOffsetMin: 0 })
const ctx = { now: () => NOW, tzOffsetMin: () => 0, newId: () => 'x', deviceId: 'd', stamp: () => NOW, clockSkewed: () => false }
const a = views.achievementsView(state, ctx)
console.log(a.earnedCount, a.total)                       // 34 111
console.log(views.statsView(state, ctx).road)             // rolledSec 982920, masterHidden true, whatIfs ...
console.log(views.benchmarksView(state, ctx).rows.map(r => r.label))
console.log(views.planView(state, ctx).days.filter(d => d.rows.length).length)
"
```

Other builders used the same way: `views.logView(state, {limit: 200})`, `views.headerView(state, ctx)`, `views.homeView(state, ctx)`.

## Appendix B. Text these pages print that does not come from their locale files

| Source | Text | Where |
| --- | --- | --- |
| `src/shared/achievementData.ts`, `achievements.ts` | achievement names and descriptions (en, zh-CN) | Achievements cards, Honest counts |
| `src/shared/ranks.ts:15-26` | rank names (Newcomer .. Master; 初出茅庐 .. 大师) | Stats road (`road.rank`, `nextName`) |
| `src/core/demo/titles.ts` | mastery, branch, benchmark, note titles of the demo world | every page under `?demo=1` |
| user data | node titles, benchmark labels, plan notes, session notes, `why` | Plan paths, Benchmarks cards, Log rows |
| `Intl` | month, weekday, number, percent, 24 h time in en and zh-CN | Stats, Plan, Benchmarks, Log, Settings |
| `src/shared/buildInfo` | `getAppVersion()` | About |
| `CREDITS` | library and font names, licences | About |
| `SteamStatus.reason` | free text from the adapter ("Steam is not running") | Settings Steam `steam-reason` |
| `backup.name`, `problems[]` strings from `data:verify` | file names and problem lines | Settings Data |
