# Map A: home, masteries, mastery, onboarding, timer, results, celebrations

Read-only survey of `/Users/qaxlaptop567423/Documents/iwannabeamaster`, branch `redesign/pixel-quest`, HEAD `2d95177` ("Readable goal-tree graph view"), plus the untracked `docs/design/`. No source file was changed. Nothing was run: every statement comes from reading code, tests and docs. Statements that need a run to confirm are marked UNVERIFIED.

Conventions: paths are relative to `src/renderer/src/` unless they start with `src/`, `tests/`, `e2e/`, `docs/` or `scripts/`. `file:N` is a line, `file:A-B` a range. "Pure" means no React and no I/O. The Pixel Quest target is the three mockups in `docs/design/v2-proposals/D-pixel-quest/` plus `specs/D-pixel-quest.md`, `specs/TOOLKIT.md` and `BRIEF.md`.

Contents: 0 At a glance. 1 Shell and cross-cutting contracts. 2 home. 3 masteries. 4 mastery. 5 onboarding. 6 timer. 7 results. 8 celebrations. 9 SVG and canvas visuals. 10 Where the Pixel Quest mockups meet this code. 11 Risks. Appendix A test ids. Appendix B role and text queries the tests use.

---

## 0. At a glance

| Feature | Route or mount | Entry | Files / lines (tests) | In-folder tests |
|---|---|---|---|---|
| home | `#/home`; header slot | `features/home/index.tsx` (HomePage), `header.tsx` (slot) | 8 / 797 (242) | `home.test.tsx` HOM-01..04 |
| masteries | `#/masteries` | `features/masteries/index.tsx` | 3 / 235 (87) | `masteries.test.tsx` MST-09 |
| mastery | `#/mastery/:id` | `features/mastery/index.tsx` -> `Workspace.tsx` | 17 / 1994 (556 + 46 testkit) | `mastery.outline\|panel\|views.test.tsx` MST-01..08 |
| onboarding | `#/onboarding`; dialog host of intent `newMastery` | `index.tsx`, `host.tsx`, `Wizard.tsx` | 7 / 819 (286) | `onboarding.test.tsx` ONB-01..07 |
| timer | no route; `<TimerBar/>` in the Shell header | `TimerBar.tsx` | 5 / 1051 (381) | `tbar.test.tsx` TBAR-01..08 |
| results | `#/results` | `features/results/index.tsx` | 2 / 279 (102) | `results.test.tsx` RES-01..04 |
| celebrations | no route; `<CelebrationHost/>` in the Shell header | `CelebrationHost.tsx`, `BeatViews.tsx` | 7 / 971 (354 + 39 testkit) | `celebrations.test.tsx` CEL-01..06, 09 |

Reskin classification at a glance (details in each section's "Presentation vs logic" and "Layout" parts):

| Feature | Restyle with classes and tokens only | Needs re-layout or a new component | Logic to carry over verbatim |
|---|---|---|---|
| home | cards, headings, buttons, bars, pips, medals | two-column grid and scroll, camp / overworld / HUD are new, mastery card art | `useDerived('home')`, `continueTarget`, FirstRun, plan dispatches and disabling |
| masteries | everything visual | none | archive and typed-title delete flow, `newMastery` intent |
| mastery | header chrome, panel chrome, swatches | Outline row (fixed `w-40`/`w-24`), `lg` two-column grid, `TreeGraph` metrics, skills and character sheet are new | tree keyboard map, `TitleInput`, `TargetEditor`, allocation fill/distribute, `MovePicker`, delete modes |
| onboarding | sentence line, template cards, option controls | planting picture | `Wizard.submit` state machine, `templates.ts`, `Planting` timing |
| timer | button and field chrome | placement (bottom bar), upward combobox list, chips | all of `TimerBar.tsx`, `Prompts.tsx`, `format.ts` |
| results | layout and type | day ring with a bonus lap | `ResultsPage` copy variants, `PlanLine` |
| celebrations | toast and ceremony chrome | region placement, per-beat pixel visuals | all of `CelebrationHost.tsx`, `session.ts`, `beatText.ts` |

Shared code these pages stand on: `visuals/` (2105 lines, 6 SVG/canvas visuals), `ui/` primitives (Button, ProgressBar, Ring, Tabs, Dialog, ConfirmDialog, EmptyState, HatchedBar, Field, DurationField, ComboBox, Select, Switch, Toast, LiveAnnouncer), `app/Shell.tsx`, `styles/*.css`, `data/hooks.ts`, `core/views/*` (pure view-model builders), `shared/locales/<lng>/<ns>.json`.

The one-paragraph picture: every page is a thin React layer over pure view builders (`@core/views`), laid out with Tailwind v4 utility classes that point at paper-and-ink CSS tokens, inside a Shell whose single scroll container is `<main>`. Logic and presentation are interleaved in the same files (no separate "view" components), but the logic is concentrated in a few hooks and handlers per file, listed in each section's "Presentation vs logic" table. The visuals are pure SVG-string builders (plus one canvas and one React SVG), parameterised by a colour `Palette` read from CSS variables.

---

## 1. Shell and cross-cutting contracts

### 1.1 Shell geometry, scroll containers, sizes

| Fact | Where |
|---|---|
| Root: `div.flex.h-full.bg-paper.text-ink` | `app/Shell.tsx:74` |
| Left sidebar `aside.w-52.shrink-0` (13 rem = 208 px at scale 1), `border-r bg-paper-raised p-3`; contains `<h1>` with `common:app.title` and the 8 nav links `data-testid="nav-<route>"` (`aria-current="page"`; the mastery route highlights `masteries`) | `Shell.tsx:36-51`, `NAV_ITEMS` at `:19-28` |
| Right column `div.flex.min-w-0.flex-1.flex-col` | `Shell.tsx:76` |
| Header `header[data-testid=app-header].flex.items-center.gap-4.border-b.px-4.py-2` holding `<TimerBar/>`, `<CelebrationHost/>` (renders a `fixed` region, so no flow space) and `div.ml-auto > <HeaderSlots/>` | `Shell.tsx:77-86` |
| `main.min-h-0.flex-1.overflow-auto.p-6` is the ONLY page scroll container; the routed page sits inside `ErrorBoundaryByRoute` (`:100-103`) and `Suspense` (fallback `p[role=status][data-testid=page-loading]`, `app/router.tsx:15-22,162`) | `Shell.tsx:87-91` |
| `DialogHosts` render outside the flex layout | `Shell.tsx:94` |
| Toast region `fixed right-4 bottom-4 z-[60]`, `role=region`, `aria-live=polite`, `data-testid=toast-region` | `ui/Toast.tsx:92-102` |
| Celebration region `fixed top-16 right-4 z-[55]` (64 px from the top), `data-testid=celebration-host` | `celebrations/CelebrationHost.tsx:221-230` |
| Dialog overlay `fixed inset-0 z-50 p-4`, panel `w-full max-w-md ... p-5`, NO max-height and NO overflow handling | `ui/Dialog.tsx:79-96` |
| Window 1280x800, minimum 960x640 | `src/main/app/window.ts:66-69` |
| UI scale 80-200 % is applied by Electron zoom (`webContents.setZoomFactor`, `src/main/app/window.ts:87,98`; Settings calls `system:setZoom`, `features/settings/General.tsx:12-16`) AND `html { font-size: calc(16px * var(--ui-scale)) }` (`styles/base.css:1-3`, `--ui-scale` set from the same pref by `app/appearance.ts:28`). Whether the two multiply is UNVERIFIED (not run); it matters for any integer-scale pixel grid | see left |
| Breakpoints used by pages are viewport widths in CSS px (`md` 768, `lg` 1024, `xl` 1280); Electron zoom shrinks the CSS viewport (1280/zoom), so at 200 % the app is 640 CSS px wide | pages below |
| `html[data-ready=1]` is set after the first route rendered and `document.fonts.ready` resolved; e2e and `scripts/shot.mjs` wait for it | `src/renderer/src/App.tsx:28-40` |
| Provider order: I18nextProvider > ErrorBoundary > ToastProvider > LiveAnnouncer > Shell. LiveAnnouncer adds two `sr-only` live regions (`live-polite`, `live-assertive`) after the Shell | `App.tsx:42-50`, `ui/LiveAnnouncer.tsx:14-35` |

Reduce Motion: `tokens.css:87-105` forces `animation-duration`/`transition-duration` to 0.01 ms for all elements when `html[data-reduce-motion=on]` or (system prefers reduce and the pref is not `off`). JS animation reads `useReducedMotion(pref)` (`feel/useReducedMotion.ts`), which returns `pref || system`. CelebrationHost special-cases `off` (`CelebrationHost.tsx:65-66`); Wizard (`Wizard.tsx:55`) and `Confetti` (`feel/Confetti.tsx:25`) do not, so an explicit `off` does not override a system "reduce" there.

### 1.2 Slots, hosts and the intent bus

- `app/hosts.tsx:6-11` globs `../features/*/header.tsx` and `../features/*/host.tsx` (eager) and renders them sorted by path (`:13-24`). Today: header slots `features/home/header.tsx` (chain badge) then `features/settings/header.tsx` (Steam dot, `data-testid=steam-dot`, `settings/header.tsx:13-29`); hosts `onboarding`, `plan`, `log`, `benchmarks`. A new feature gets a slot just by adding the file (no registry).
- Intent bus `data/intents.ts:5-11`: `manualEntry`, `baselineEntry`, `benchmarkEditor`, `newMastery`, `planEditor`. Emitters in scope: Home TodayPlan -> `planEditor{day}` (`TodayPlan.tsx:116`); Masteries -> `newMastery` (`masteries/index.tsx:41`); NodePanel -> `manualEntry{nodeId}` (`NodePanel.tsx:213`), `benchmarkEditor{nodeId}` (`:220`); PanelPlan -> `planEditor{nodeId}` (`PanelPlan.tsx:70`); timer `NoticeDialog` -> `manualEntry{nodeId?}` (`Prompts.tsx:210`). Hosts: onboarding (`host.tsx:13`), plan, log, benchmarks (not read in this map).
- Navigation call sites in scope: `navigate('mastery/<id>')` Home card (`Sections.tsx:135`); `navigate('onboarding',{replace})` first-run redirect (`home/index.tsx:72`); `navigate('home',{replace})` after first start (`home/index.tsx:32`); onboarding -> `home?first=<leafId>` (`onboarding/index.tsx:10`); dialog wizard -> `mastery/<rootId>` (`onboarding/host.tsx:19`); CelebrationHost -> `results` (`CelebrationHost.tsx:164`); Results -> `home` (`results/index.tsx:55,171`). Router is a hash router (`app/router.tsx`), routes `home plan masteries mastery/:id benchmarks achievements stats log settings honest about onboarding results`.

### 1.3 Data hooks these features use (`data/hooks.ts`, re-exported by `data/index.ts`)

| Hook | Use in scope |
|---|---|
| `useDerived(name, build, {live?, deps?})` | Memoised per hook instance, recomputed per document version, day, prefs, deps (and per timer view when `live`) (`hooks.ts:127-162`). Home, TodayPlan, header slot, masteries list, Workspace (`masteryView`, `treeView`), MosaicTab, PanelPlan, NodePicker, TimerBar (`committed` sum) |
| `useDispatch()` | Sends a `Command`; on failure toasts `errors:errors.<CODE>`; on an undoable success toasts Undo unless `noUndo` (`hooks.ts:37-87`) |
| `usePrefs()` | `[prefs, update]`: `lastNodeId`, `sound`, `quiet`, `volume`, `reduceMotion`, `resultsMode` |
| `useReadonly()`, `useDoc()`, `useToday()`, `useTimerView()`, `useNotices()`, `useDomainEvents(cb)`, `useSteamStatus()`, `useCore()` | as named |
| `emitIntent`, `useIntent` | see 1.2 |

Commands dispatched by these features (by `t:`): `timer.start` (home 3x, mastery 1x, timer), `timer.pause|resume|stop|answerPrompt` (timer), `plan.update` (home), `node.update|create|delete|move|reorder|setDone|archive` (mastery, masteries), `mastery.create`, `settings.update{dailyTargetMin}`, `meta.mark{firstRunDone}` (onboarding). Results and celebrations dispatch nothing.

### 1.4 View models: builders (pure, `src/core/views/*`) and types (`src/shared/views.ts`)

| Builder | Reads | Used by |
|---|---|---|
| `homeView(state, ctx, {lastNodeId, live?})` (`core/views/home.ts:32-51`) -> `HomeView {empty, header, day, plan, continue, masteries, nextAchievements}` | doc, clock | `home/index.tsx:62-69`. NOTE `view.plan` is never read by the page; `TodayPlan` recomputes the same plan with `live:true`. `day.fraction` is clamped to 1 (`home.ts:45`) but `day.sec` and `day.targetSec` are raw, so a "bonus" ratio above 100 % is derivable |
| `headerView(state, ctx, {masteryId?})` (`header.ts:11-42`) -> `HeaderView {chain, best, tokens?{count,cap,pips[]}, atRisk, practicedToday, todaySec}` | credited days, streak | header slot, `homeView.header`, `masteryView.header` |
| `masteryCard(state, ctx, id)` (`mastery.ts:24-53`) -> `MasteryCardView {id,title,color,archived,rolledSec,targetSec,pct,rank,nextRankEtaDays}` | rollup, 30-day projection | Home cards, Masteries cards |
| `masteryView` (`:55-91`) -> `MasteryView` adds `why`, `creditedSec` (never shown today), `nodeCount`, `header`, `masterEtaDays` | | MasteryHeader |
| `treeView` (`:93-149`) -> `TreeView {rows: TreeRowView[]}` pre-order rows with `depth, color, targetMin, ownSec, rolledSec, pct, done, archived, hasChildren, allocation{allocatedMin,unplannedMin,overMin}, benchmarks[]` | | Workspace, Outline, NodePanel, GraphTab, MasteryHeader |
| `mosaicView` (`:166-220`) -> `MosaicView {baselineSec, creditedSec, branches[], cells[] (<=10,000), overflowHours}` | credited sessions only (`credit==='full'`) plus baseline | MosaicTab |
| `todayPlanView(state, ctx, live)` / `nodePlanView` (`plan.ts:81-141`) -> `PlanRowView {id,nodeId,day,path[],startMin,plannedMin,allocatedSec,fraction,met,checked,status,overlaps[],nodeArchived,...}` | | TodayPlan, PanelPlan |
| `nodePickerView` (`picker.ts:22-73`) -> `PickerItemView {id,title,path[],pathText,recent}`; recents first (max 5), archived subtrees hidden | | NodePicker |
| `resultsView(summary)` (`core/views/benchmarks.ts:52-92`) -> `ResultsView` (added/credited sec, `path[]`, `day{before,after,target,crossed}`, `chain`, `rank{up}`, `planLine`) | `ChangeSummary` from the last change | Results |
| `nextAchievements` (`achievements.ts:105-123`) -> `NextAchievementView {key,family,name,description,tier,glyph,progress{value,threshold,ratio}}`; next rung of each ladder plus up to 3 closest singles, never hidden or in-game-only; hour families are in seconds, streak in days (`shared/achievements.ts:31,104,119,136,152`) | | Home |
| `RANKS` (`shared/ranks.ts:16-29`): 12 ranks, `minHours` 0,10,50,100,250,500,1000,2500,5000,7500,9000,10000, bilingual names | | rank labels, celebrations |

Constants that shape content volume: `MAX_CHILDREN=100`, `MAX_NODES_PER_MASTERY=1000`, `MAX_BENCHMARKS_PER_NODE=20`, `PLAN_MAX_PER_DAY=24`, `ROOT_TARGET_MIN=600000`, `MASTERY_HOURS=10000`, `RULES.restTokens.cap=3`, `UNDO_MS=6000` (`shared/constants.ts`).

### 1.5 Styling vocabulary (what a reskin has to retarget)

Tokens: `styles/tokens.css:3-39` defines `--paper --paper-raised --paper-sunken --ink --ink-soft --line --line-strong --vermilion --accent --accent-ink --jade --jade-ink --gold --focus --danger --shadow --scrim --goal-1..8 --font-sans --font-mono --radius --ui-scale --motion-*`; dark values twice (`:root[data-theme='dark']` `:41-61` and a `prefers-color-scheme` media block `:63-85`). `styles/index.css:5-31` maps them into Tailwind v4 `@theme` colours (`bg-paper-raised`, `text-ink-soft`, `border-line`, `bg-accent`, `text-jade-ink`, `bg-danger`, `text-gold`, `goal-N`) and fonts (`--font-sans` Inter + Noto Sans SC, `--font-mono` JetBrains Mono). `styles/base.css` adds `.sr-only`, `.hatched` (diagonal hatch), `.fade-in`, `:focus-visible` 2 px `--focus` outline, `:lang(zh-CN)` line-height 1.65. Fonts come from `@fontsource-variable/{inter,noto-sans-sc,jetbrains-mono}` imported in `main.tsx:1-3`; CSP allows `font-src 'self' data:` only (`../index.html:7`).

Semantic classes used in the 7 feature folders plus `ui/*.tsx`, `app/Shell.tsx`, `visuals/TreeGraph.tsx` (counts): `text-ink-soft` 68, `border-line` 20, `bg-paper-raised` 19, `bg-paper-sunken` 16, `text-ink` 14, `border-line-strong` 13, `bg-paper` 7, `text-danger` 4, `border-accent` 4, `text-jade-ink` 2, `text-accent-ink` 2, `border-ink` 2, `border-gold` 2, and one each of `text-paper text-gold text-accent border-jade border-danger bg-jade bg-ink bg-danger bg-accent`. Inline CSS-variable uses in scope: `var(--jade)` Home pips and bars (`ChainBadge.tsx:33`, `Sections.tsx:146`, `TodayPlan.tsx:48`), `var(--gold)` plan bar (`TodayPlan.tsx:48`), `var(--shadow)` (`BeatViews.tsx:57`); `TreeGraph.tsx` uses `--line --focus --paper-raised --jade --ink --line-strong` directly. Hard-coded hex in scope: node colour swatches from `PAPER_PALETTE.goals` (`NodePanel.tsx:166`, `Wizard.tsx:234`), `METALS` in `visuals/medal.ts:30-35`, Confetti default colours `#C8402B #2F7D6B #C9A227 #F6F1E7` (`feel/particles.ts:52`).

Type scale in use (Tailwind defaults; px at scale 1): `text-xs` 12 (8 uses in the 7 feature folders, 5 of them in `Outline.tsx`), `text-sm` 14 (52 uses there), body 16, `text-lg` 18 (section h3), `text-xl` 20 (page h2, timer elapsed), `text-2xl` 24 (mastery title, onboarding sentence). Most numbers are small grey text: Outline row hours `w-40 text-xs text-ink-soft` (`Outline.tsx:196`), Home card hours `text-sm text-ink-soft` (`Sections.tsx:149`), plan row time `w-14 text-sm tabular-nums text-ink-soft` (`TodayPlan.tsx:25`), Results path change `text-sm text-ink-soft` (`results/index.tsx:104`), Ring percent `text-sm` (`ui/Ring.tsx:54`). `tabular-nums` appears only 5 times: chain days, plan time, two TreePreview hour columns, timer elapsed (20 px, `TimerBar.tsx:296`). Count of `text-xs|text-sm|text-lg+` per file: Sections 1/7/3, TodayPlan 2/4/1, Outline 5/1/0, Wizard 0/8/1, Results 0/5/2, BeatViews 0/4/1, MasteryHeader 0/3/1, NodePanel 0/3/0, PanelAllocation 0/3/0, PanelPlan 0/3/0, DeleteNodeDialog 0/3/0.

Non-font glyphs used as icons or separators (need font coverage in any pixel font): `▾ ▸` (`Outline.tsx:166`), `⚑` (`Outline.tsx:193`, `PanelAllocation.tsx:126`), `×` (Dialog, Toast, LightBeat dismiss), `›` path separator on Home (`Sections.tsx:93`, `TodayPlan.tsx:16`), ` > ` (picker `pathText`, MovePicker `SEP`), ` · ` (MasteryCard, MasteryHeader, TreePreview), `−` and `+N` in TreeGraph badges. Icons from `lucide-react` in scope: `Play` (`Sections.tsx:107`, `TodayPlan.tsx:64`), `Check` (`TodayPlan.tsx:78`), `Plus` (`TodayPlan.tsx:118`); Shell nav uses 8 lucide icons (`Shell.tsx:1-10`).

### 1.6 UI primitives these pages compose (contract that tests rely on)

| Primitive | DOM contract | Notes |
|---|---|---|
| `Button` (`ui/Button.tsx`) | `button`, variants `primary\|secondary\|ghost\|danger`, sizes `sm\|md`; spreads `data-testid`, `aria-*`, `disabled` | `rounded-lg border font-medium`, `disabled:opacity-50`. The control-boundary test scans its source for `border-line` (see 1.8) |
| `ProgressBar` (`ui/ProgressBar.tsx:10-34`) | `div[role=progressbar][aria-label][aria-valuemin=0][aria-valuemax][aria-valuenow]`, child `div[data-testid=progress-fill]` with `style.width` in % | Tests read `aria-valuenow` and `style.width` of `progress-fill` (`ui/primitives.test.tsx:25-29`). Default height 8 |
| `Ring` (`ui/Ring.tsx:13-57`) | `div[role=img][aria-label]` wrapping an `svg` (rotated -90deg) with a track circle and `circle[data-testid=ring-arc]` (`strokeDasharray`); children centred | `fraction` is clamped to 1, so no bonus lap today |
| `HatchedBar` (`ui/HatchedBar.tsx:17-41`) | `div[role=img][aria-label="<label>: <seg> <n>, ..."]`, segments `div[data-testid=bar-segment-<id>][data-hatched]` with percentage widths | Hatched segment uses `.hatched`. MST-05 asserts `bar-segment-unplanned` `data-hatched="true"` |
| `Tabs` (`ui/Tabs.tsx:17-77`) | `role=tablist/tab/tabpanel`, automatic activation, only the active panel renders; ids from `useId` | Tests query `getByRole('tab',{name})` |
| `Dialog` (`ui/Dialog.tsx:24-116`) | portal to `body`; `div[role=dialog][aria-modal=true][aria-labelledby][data-testid=<testId>][tabindex=-1]`; focus to `[data-autofocus]` else first focusable; Tab wraps; Esc and scrim click close; close `button[aria-label=common:dialog.close]` "×"; panel class `fade-in w-full max-w-md rounded-xl border bg-paper-raised p-5` | Shell shortcuts check `document.querySelector('[aria-modal="true"]')` (`TimerBar.tsx:185`, `Workspace.tsx:68`) |
| `ConfirmDialog` (`ui/ConfirmDialog.tsx`) | Dialog `testId=confirm-dialog`, `confirm-cancel`, `confirm-ok`, `confirm-input` (typed word compared after NFKC and lower-casing) | Masteries delete flow |
| `EmptyState` (`ui/EmptyState.tsx`) | `div[data-testid=<testId>]` dashed card with title, body, action | |
| `Field` (`ui/Field.tsx:23-86`) | label + `input\|textarea` (`data-testid`), `aria-invalid`, error `p[role=alert]`, hint `p`; `FIELD_CLASS` exported | Onboarding asserts `getByRole('alert')` text |
| `DurationField` (`ui/DurationField.tsx`) | wrapper `data-testid=<testId>`, `input[data-testid=duration-input]`, `select[data-testid=duration-unit]` (values `h\|min`), echo `duration-echo` (aria-live), hint `duration-hint`, error `role=alert` | Used by NodePanel (`node-target`), timer custom countdown (`timer-custom`) |
| `ComboBox` (`ui/ComboBox.tsx:24-144`) | `input[role=combobox]` + absolutely positioned `ul[role=listbox]` (`top-full`, `max-h-60 overflow-auto`, `z-40`) of `li[role=option]` | The list always opens DOWNWARD |
| `Select` (`ui/Select.tsx`) | `label` + native `select[data-testid]` | Timer mode uses it; tests `selectOptions(getByLabelText('Mode'), '15')` |
| `Switch` (`ui/Switch.tsx`) | `button[role=switch][aria-checked][aria-label][data-testid]` | `node-done` |
| `Toast` / `useToast` (`ui/Toast.tsx`) | `div[data-testid=toast][data-tone]`, Undo `toast-undo`, dismiss "×"; max 4 kept; 5 s, 6 s with Undo | |
| `LiveAnnouncer` / `useAnnounce` | `sr-only` `live-polite` / `live-assertive` | Timer and celebrations announce through it |
| `ErrorBoundary` (`ui/ErrorBoundary.tsx:16-36`) | `div[role=alert][data-testid=error-boundary]`; reset per route | Tests assert it is absent |

### 1.7 i18n mechanics, copy rules, unused keys

- Namespaces are `src/shared/locales/<lng>/<ns>.json` (en and zh-CN), globbed in `app/i18n-glob.ts:7`. In scope: `home`, `masteries`, `mastery`, `onboarding`, `timer`, `results`, `celebrations`, plus `common` (units, durations, dialog, toast, action words), `errors` (`errors.<CODE>` toasts from `useDispatch`), `nav` (Shell). `check:i18n` (`scripts/check-i18n.mjs`, enforced by `tests/i18n/i18n.test.ts`) fails on missing keys, placeholder mismatch and plural categories (en `_one/_other`, zh `_other` only). Plurals in scope: `home.chain.days`, `home.chain.flame`, `home.masteries.eta`, `onboarding.templates.branches`, `onboarding.preview.subgoals`, `mastery.header.eta|chain`, `mastery.graph.more`, `mastery.plan.more`, `timer.announce.elapsed`, `results.chain.tokens`, `celebrations.streak.days`, `celebrations.digest.title`.
- Copy lint (`tests/copy-lint.test.ts`, rules in `tests/i18n/copyLint.ts:7-31`): in `home results celebrations achievements onboarding plan` en bans `streak lost, don't break, hurry, last chance, falling behind, you failed, grind` and zh `断签 最后机会 限时 落后 失败了 内卷`; in `home results plan` also `missed overdue` / `错过 逾期`; every zh namespace bans `自订 基准线 盆栽 诚实页 时间块 「 」`. The check runs over every JSON string, so new HUD copy (LEVEL, XP, QUEST...) is linted in the namespace it is added to.
- Voice: `docs/dev/copy-deck.md` (dry, warm, second person; "Not done", never harsher; "a broken chain is a fresh start"). PLAN 9 glossary: Mastery 目标, Rank 段位, Chain 连续练习, Rest Token 休息券, Bonsai 盆景, Plan block 计划块, Today's plan 今日计划, Results 本次成果.
- Number and duration formatting is `shared/i18n/format.ts` (`formatNumber`, `formatPercent`, `formatMinutes`, `formatDuration` "1 h 30 min", `formatHours` max 1 decimal, `formatDate`, `formatTime`); unit words are injected from `common:unit.hours|minutes` ("h"/"min" vs "小时"/"分钟"); wrappers `useFmt` (`mastery/format.ts:23-35`) and `useUnits` (`home/useUnits.ts:6-10`) duplicate each other.
- Keys present in the JSON but never referenced by renderer code (found by script): `home.chain.none`, `home.tokens.pipFull`, `home.tokens.pipEmpty`, `home.masteries.open`, `home.achievements.progress`, `home.plan.startShort`, `onboarding.creating`, `onboarding.failed`, `timer.bar.nodeNone`, `timer.prompt.stopAtTime`, `celebrations.streak.days`. All keys that code references exist in both languages.
- Raw-key guard: `tests/integration/routes.test.ts:53` fails if any page's `textContent` matches `/\b[a-z]+\.[a-z]+\.[a-zA-Z]+\b/` (and `home.test.tsx:229`, `onboarding.test.tsx:274` check their own namespaces).

### 1.8 Safety nets outside the feature folders (what a reskin will hit)

| Check | What it pins |
|---|---|
| `tests/integration/routes.test.ts` INT-02 | Every route renders in the real `Shell` in demo mode, en and zh-CN: `document.querySelector('main')` has children, no `page-loading`, no `error-boundary`, no raw-key text |
| `tests/a11y/screens.axe.test.ts` A11Y-02 | Routes `home plan mastery/demo-m1 log achievements settings`, en and zh-CN: root test ids `page-home`, `page-mastery`, ... exist inside `main`; axe (colour contrast OFF in jsdom) finds nothing in the whole Shell |
| `tests/a11y/tokens.contrast.test.ts` A11Y-01 | Parses `styles/tokens.css` with a regex: blocks `:root {`, `:root[data-theme='dark'] {`, `:root:not([data-theme='light']) {` must exist and the media block must equal the dark block; ink, ink-soft, accent, danger >= 4.5 on paper, paper-raised, paper-sunken; focus >= 3; accent-ink on accent >= 4.5; jade-ink >= 4.5; jade >= 3; line-strong >= 3. Only 6-digit hex tokens are read |
| `tests/a11y/control-boundary.contrast.test.ts` A11Y-04 | Reads SOURCE TEXT: `ui/Button.tsx, ComboBox, DurationField, ConfirmDialog, ErrorBoundary, Field, Select, Switch` and `features/mastery/DeleteNodeDialog.tsx` must not match `/border-line(?![-\w])/`; `NodePanel.tsx` must match `/node-color-[\s\S]{0,200}border-line-strong/`; boundary tokens `line-strong ink accent danger` >= 3 on all three surfaces; `line` < 3 on paper |
| `tests/a11y/run-axe.mjs` | Real-Chromium axe WITH colour contrast, 6 routes x 2 langs x 2 themes, at 1280x800 with reduced motion; manual, not part of `npm test` |
| `tests/integration/firstrun.test.ts` INT-01 | Whole `App`: type `AI` in `onboarding-name`, click `onboarding-plant`, `onboarding-skip`, `first-start`, then `page-home`, 35 simulated minutes, click `timer-stop`, URL `#/results`, `results-screen` |
| `app/app.test.tsx` SHL-01, `app/shortcuts.test.tsx` SHL-02..06 | Nav order and `nav-*` ids; `app-header` contains `timer-bar` and `celebration-host`; Space toggles the timer from `document.body` unless a field/button/dialog has focus; Cmd/Ctrl+N adds a child on the mastery page; every route renders with an empty profile |
| `e2e/*.spec.ts` (Playwright on the built app; not part of `npm test`) | `boot`: `page.locator('h1')` text "I Wanna Be A Master" (the sidebar `h1`); `smoke`: `app-header` visible, `html[data-ready=1]`; `first-run`: click `onboarding-template-ai`, `onboarding-plant`, `onboarding-skip`, `first-start` then `timer-elapsed` visible, at most 6 clicks and 90 s; `timer-results`: `timer-elapsed`, click `timer-stop`, `results-screen`, `results-line`; `plan`: `today-plan`, `plan-block-<id>`, click `plan-start-<id>`, `results-plan` text "Today's plan: 1 of 1 blocks done"; `typing`: click `node-row-<id>`, `node-title` fill and Enter, row `toContainText`; `hours100`: `manual-entry-open\|save`, `rank-up-dialog` containing `[data-kind="rankUp"][data-beat^="rankUp:"]`; `recovery`: `timer-recovered`, `recovered-ok`; `locale`: `nav-settings`, `settings-language` |
| `scripts/shot.mjs` | Loads `#/<route>?demo=1&lang=&theme=` at a given size and waits for `html[data-ready]`; used for the release review shots in `docs/release/review/` |
| Conventions (`README.md`, PLAN 12.0) | Strings only through i18n keys, PLAN 10 test ids, files under about 400 lines (ESLint max 450), `package.json` and the lockfile frozen, no network, `src/core` and `src/shared` pure, renderer coverage gate 60 % lines, `src/core` and `src/shared` 90/85 |

jsdom specifics (`tests/setup-renderer.ts`): `HTMLCanvasElement.getContext('2d')` is a no-op Proxy, `ResizeObserver` is a no-op, `matchMedia` defaults to `matches:false`, `scrollIntoView` is mocked; there is no layout, so no test measures sizes, overlap or clipping.

---

## 2. features/home

### 2.1 Files

| File | Lines | Role |
|---|---|---|
| `index.tsx` | 89 | `HomePage` (default export), `FirstRun`, `useFirstNode` |
| `Sections.tsx` | 214 | `ChainPanel`, `DailyRing`, `ContinueCard`, `MasteryCard` (internal), `MasteryCards`, `NextAchievements` |
| `TodayPlan.tsx` | 143 | `PlanRow`, `TodayPlan`, `hhmm` |
| `ChainBadge.tsx` | 55 | `TokenPips`, `ChainBadge` (shared by the header slot and `ChainPanel`) |
| `header.tsx` | 9 | header slot: `useDerived('header', headerView)` -> `<ChainBadge header/>` |
| `continueNode.ts` | 35 | pure `continueTarget(state, view)`: `homeView.continue`, else first live leaf of the newest non-archived mastery if `canStartTimer` |
| `useUnits.ts` | 10 | `{lang, units}` from `common` |
| `home.test.tsx` | 242 | tests |

### 2.2 Component tree

```
HomePage  section[page-home].mx-auto.flex.max-w-5xl.flex-col.gap-5        (index.tsx:75-88)
  h2 home.heading
  FirstRun  section[first-run]  h3, p, Button[first-start]               (only when #/home?first=<leafId>)
  div.grid.gap-4.md:grid-cols-2
    ChainPanel  section[home-chain]  ChainBadge(size 56, no pips) + best + Rest Token line (TokenPips) + at-risk/secured line
    DailyRing   section[home-ring]   Ring(96) + label + met/left line
  TodayPlan     section[today-plan]  h3 + totals + Button[plan-add]
    ul > PlanRow li[plan-block-<id>][data-status]  time, path, "N min planned", status pill[plan-status-<id>],
         ProgressBar(6), Button[plan-start-<id>], Button[plan-done-<id>] (aria-pressed), archived note
    p[plan-empty] | p[plan-all-done]
  ContinueCard  section[home-continue]  h3, p[continue-path], Button[continue-start] | "none" text
  MasteryCards  section[home-masteries]  h3 + ul.grid.md:grid-cols-2 > li > button[mastery-card-<id>]
                 Bonsai(72) + title + rank + ProgressBar(6) + "N h of 10,000 h" + ETA line
  NextAchievements section[home-achievements]  h3 + ul.grid.md:grid-cols-2 > li[next-achievement-<key>]
                 Medal(44, locked) + name + description + ProgressBar(5)
```

If `view.empty && !firstRunDone`, the page renders only `<section data-testid="page-home"/>` and redirects (`index.tsx:70-74`).

### 2.3 Data and side effects

- Reads: `usePrefs()[0].lastNodeId`; one `useDerived('home', ..., {deps:[lastNodeId]})` returning `{view: homeView, target: continueTarget, firstRunDone: state.marks.firstRunDone}` (`index.tsx:62-69`); `TodayPlan` has its own `useDerived('todayPlan', todayPlanView, {live:true})` (`TodayPlan.tsx:93-95`); header slot has its own `useDerived('header')`. `useReadonly()` disables Start/Continue/Mark done.
- Fields consumed from `HomeView`: `empty`, `header` (`chain`, `best`, `tokens`, `atRisk`, `practicedToday`), `day` (`sec`, `targetSec`, `fraction`, `met`), `masteries` (`id,title,color,rolledSec,targetSec,rank.name,rank.nextName,nextRankEtaDays`), `nextAchievements` (`key,tier,glyph,name,description,progress.ratio`); `continue` only through `continueTarget`.
- Writes: `timer.start` countdown 900 s from FirstRun (`index.tsx:28-30`), stopwatch from Continue (`Sections.tsx:100-105`) and from plan rows (`TodayPlan.tsx:57-62`); `plan.update{id, done:!checked}` (`TodayPlan.tsx:74-77`); intent `planEditor{day}`; `navigate('mastery/<id>')`. All with `{noUndo:true}`.
- Hash read without a router Provider via `useSyncExternalStore` on `hashchange` (`index.tsx:42-55`).
- Number text: `formatDuration` for ring and plan, `formatHours(…, 1)` done and `(…, 0)` target on cards, `formatPercent` in the ring and achievement bar labels. ETA branch (`Sections.tsx:150-156`): `rank.nextName===null` -> `home.masteries.top`; `nextRankEtaDays===null` -> `etaNone`; else `eta` with `max(1, round(days))`.

### 2.4 Test ids (home)

`page-home`, `first-run`, `first-start`, `home-chain`, `at-risk-hint`, `home-ring`, `home-continue`, `continue-path`, `continue-start`, `home-masteries`, `mastery-card-<id>` (a `button`, `Sections.tsx:129`), `home-achievements`, `next-achievement-<key>`, `today-plan`, `plan-totals`, `plan-add`, `plan-empty`, `plan-all-done`, `plan-block-<id>` (+ `data-status`), `plan-status-<id>`, `plan-start-<id>`, `plan-done-<id>`, `chain-badge`, `chain-days`, `rest-pips` (role=img, `aria-label`), `rest-pip` (+ `data-full`). Note `mastery-card-<id>` is ALSO the id of the Masteries-page card (3.4); `chain-badge`, `chain-days`, `rest-pip` appear both in the header slot and in `ChainPanel` (the full app has two of each on Home).

### 2.5 i18n (namespace `home`, plus `common:unit.*`)

`home.heading`; `home.chain.{label,days,best,flame,secured}`; `home.tokens.{label,summary}`; `home.atRisk` (`{{minutes}}`); `home.ring.{label,title,met,left}`; `home.continue.{title,button,none}`; `home.masteries.{heading,hours,eta,etaNone,top,cardLabel}`; `home.achievements.{heading,none,barLabel}`; `home.first.{title,body,start}`; `home.plan.{heading,totals,empty,allDone,add,planned,start,archived,markDone,unmarkDone,progress,overlap,noTime,status.done|inProgress|planned|notDone}`. Unused: see 1.7. Composed accessible names: card `aria-label = home.masteries.cardLabel {title, rank, hours}` (zh `打开{{title}}：{{rank}}，{{hours}}`), plan bar label `home.plan.progress {path}`, achievement bar label `home.achievements.barLabel {name, pct}` (zh `{{name}}：已完成 {{pct}}`).

### 2.6 Tests and exactly what they assert (`home.test.tsx`)

- HOM-01 (56-105): `page-home`, `home-chain`, `home-ring`, `mastery-card-demo-m1`, `home-achievements` exist; `continue-start` enabled; `rest-pip` count equals `RULES.restTokens.cap` (3) in `<HomePage/>` alone; header slot renders `chain-badge` containing 3 `rest-pip`; click `continue-start` starts a running timer; an empty profile with `firstRunDone` and a created mastery shows an enabled Continue and stays on `#/home`; `at-risk-hint` text "Practise 15 minutes today and the flame stays lit".
- HOM-02 (107-121): empty profile without the mark redirects to `#/onboarding`; with the mark it stays, shows `home-continue` and no `home-masteries`.
- HOM-03 (123-206): `plan-empty` text "Nothing planned today. Add a block if it helps." and `plan-add` emits `planEditor {day:'2026-03-10'}`; blocks render in start order (`plan-block-*` DOM order early then late), row has text "Planned"; click `plan-done-<id>` -> `plan-status-<id>` text "Done"; the late block's single `getByRole('progressbar')` has `aria-valuenow` 0, then after starting the timer and 90 simulated seconds it is in (0,1) and `plan-status` reads "In progress"; `plan-all-done` appears when all met; archived node: `plan-start` disabled with accessible description matching /archived/i.
- HOM-04 (208-242): zh card `aria-label` matches `^打开.+：.+，.+$` with no `": "`, `", "` or `{{`; every progressbar in `home-achievements` has a label matching `^.+：已完成 .+$`; zh renders without raw `home.x` keys, text "今日计划" and "已计划" present; axe clean with a demo plan block.
- Not tested here: ContinueCard "none" copy, DailyRing met/left lines, MasteryCard ETA branches, NextAchievements medals, ChainPanel best/secured text, layout. `FirstRun` (`first-run`, `first-start`) is exercised only by ONB-02, INT-01 and e2e `first-run`.

### 2.7 Presentation vs logic

| Keep (logic) | Swap freely (presentation) |
|---|---|
| `useDerived('home')` block and its `deps` (`index.tsx:62-69`); redirect effect (`:70-74`); `useFirstNode` (`:42-55`); FirstRun dispatch and navigate (`:25-35`) | All class names, card wrappers, headings, grid breakpoints, spacing |
| `continueTarget` (`continueNode.ts`) | `Bonsai`, `Medal`, `Flame`, `Ring`, `ProgressBar` choices and sizes |
| Start/mark-done dispatches and the `readonly`/`nodeArchived` disabling with `aria-describedby` reason (`TodayPlan.tsx:52-86`) | Section order, two-column grid, the "Continue" card as a separate block |
| ETA branching and text keys (`Sections.tsx:150-156`); at-risk/secured branching (`:33-39`); `plan-empty`/`plan-all-done` branching (`TodayPlan.tsx:123-140`) | Icon choice (`Play`, `Check`, `Plus`) |
| Accessible-name composition (card `aria-label`, bar labels, `rest-pips` summary) | Visual of pips (circle `h-2.5 w-2.5 rounded-full border-jade`) as long as `rest-pip` x cap and `data-full` stay |
| Test ids in 2.4 | |

### 2.8 Layout assumptions

`max-w-5xl` (1024 px) centred inside `main`'s `p-6`; two-column grids at `md` (768 px viewport); a 3-block plan plus Continue plus cards makes the page taller than 800 px at 1280x800 (the v1 review shot `docs/release/review/en-01-home.png` is cut at the Continue card), so the page relies on `main` scrolling. The plan list has up to `PLAN_MAX_PER_DAY` 24 rows; mastery cards are bounded only by the configurable mastery limit (error `MASTERY_LIMIT`, `core/tree/mastery.ts:122`) and next-achievement cards by `nextAchievements` (ladder heads plus at most 3 singles). Plan path text is `truncate` with a `title` tooltip (`TodayPlan.tsx:28`).

### 2.9 Visuals on Home

`Flame` via `ChainBadge` (28 px in the header slot, 56 px in `ChainPanel`; labelled `home.chain.flame`); `Bonsai seed={m.id} hours={m.rolledSec/3600} size={72}` per mastery card (decorative: no label, so `aria-hidden`); `Medal tier glyph locked size={44}` per next achievement (decorative). `Ring` (96) for the day. See 9 for how each is built.

---

## 3. features/masteries

### 3.1 Files

`index.tsx` (80: `MasteriesPage`), `MasteryCard.tsx` (68: card with Bonsai, rank, hours, `ProgressBar`, Archive, Delete), `masteries.test.tsx` (87). It imports `useFmt` from `features/mastery/format.ts` (cross-feature dependency).

### 3.2 Component tree

```
MasteriesPage  section[page-masteries].flex.flex-col.gap-4
  div.flex.justify-between: h2 masteries.title + Button[mastery-new] (primary)
  EmptyState[masteries-empty] | div.grid.gap-4.md:grid-cols-2.xl:grid-cols-3 > MasteryCard x live
  section[aria-labelledby=archived-h] (if any archived): h3#archived-h + same grid
  ConfirmDialog (typed title) when deleting
MasteryCard  article[mastery-card-<id>][aria-label=title].rounded-xl (opacity-70 when archived)
  Bonsai(72) | h3 > a[mastery-open-<id>][href=#/mastery/<id>] + rank (+ " · Archived") + "done of 10,000 h"
  ProgressBar(8) | Button[mastery-archive-<id>] + Button[mastery-delete-<id>] (danger)
```

### 3.3 Data and side effects

`useDerived('masteryCards', roots(state).flatMap(masteryCard))` (`index.tsx:16-18`; `roots` includes archived ones, split by `archived`); dispatch `node.archive{id, archived:!c.archived}` (`noUndo`), `node.delete{mode:'cascade', confirmTitle}` with `undoMessage masteries.delete.done` (undo toast); `emitIntent('newMastery')`. State: `deleting` card. Card hours text `t('card.hours', {done: fmt.hours(rolledSec), target: fmt.number(MASTERY_HOURS)})` ("273 h of 10,000 h").

### 3.4 Test ids

`page-masteries`, `mastery-new`, `masteries-empty`, `mastery-card-<id>` (an `article` here, a `button` on Home), `mastery-open-<id>`, `mastery-archive-<id>`, `mastery-delete-<id>`, plus the `ConfirmDialog` ids `confirm-dialog`, `confirm-input`, `confirm-ok`, `confirm-cancel`, and `toast-undo`.

### 3.5 i18n (`masteries`)

`title`, `new`, `archivedTitle`, `empty.{title,body}`, `card.{archived,hours,progress,archive,unarchive,delete}`, `delete.{title,message,confirm,done}`; `common:dialog.typeToConfirm`, `common:action.cancel|confirm`.

### 3.6 Tests (`masteries.test.tsx`, MST-09)

Two AI masteries rendered: `mastery-card-<ai>` has text "AI"; `mastery-open-<piano>` has `href="#/mastery/<id>"`; click `mastery-new` fires the `newMastery` intent once; axe clean. Archive: click `mastery-archive-<piano>` sets `archivedAt`, a heading with name exactly "Archived" appears, the button text becomes "Unarchive"; click again removes the heading. Delete: click `mastery-delete-<piano>`, `confirm-ok` disabled, type "Piano" into `confirm-input`, confirm, store has only "AI" and the card is gone, `toast-undo` restores both. Empty state text "Nothing here yet.".

### 3.7 Presentation vs logic

Logic: the derived list, archive and delete dispatches, typed-title confirm, intent emit. Presentation: grid, card chrome, Bonsai. Contract: the card title must be a link `a[href="#/mastery/<id>"]`; exactly one heading named "Archived" for the archived section; `confirm-*` ids.

### 3.8 Layout

`md:2 / xl:3` columns inside `main` scroll. No fixed heights. Bonsai 72 px inline-flex span.

---

## 4. features/mastery (every file)

### 4.1 Files

| File | Lines | Role |
|---|---|---|
| `index.tsx` | 8 | route page: `useRoute().params.id` -> `<MasteryWorkspace key={id} id/>` |
| `Workspace.tsx` | 173 | owner of local state and the page grid; Cmd/Ctrl+N |
| `MasteryHeader.tsx` | 69 | bonsai, title, rank, hours, progress, ETA, chain, why |
| `Outline.tsx` | 216 | ARIA tree (keyboard map), exports `isOpen`, `visibleRows` |
| `NodePanel.tsx` | 244 | right panel: title, target, note/why, colour, done, allocation, plan, actions, move, archive, delete; inner `TargetEditor`, `NoteField` |
| `PanelAllocation.tsx` | 137 | allocation bar, Fill unplanned, Distribute evenly (+undo toast), benchmark flags |
| `PanelPlan.tsx` | 77 | the node's next 3 blocks, Schedule this |
| `MovePicker.tsx` | 64 | move-under select |
| `TitleInput.tsx` | 87 | IME-safe rename field |
| `DeleteNodeDialog.tsx` | 136 | reassign or cascade delete dialog |
| `GraphTab.tsx` | 77 | wraps `TreeGraph` + sr-only table |
| `MosaicTab.tsx` | 62 | wraps `HourMosaic` + legend + overflow note |
| `format.ts` | 42 | `useFmt`, `clockText` |
| `testkit.tsx` | 46 | test harness (`createAi`, `setupWorkspace`) |
| 3 test files | 556 | see 4.6 |

### 4.2 Component tree

```
MasteryWorkspace  section[page-mastery].flex.flex-col.gap-4                          (Workspace.tsx:111)
  [not found]  EmptyState + a[href=#/masteries] "Back to Masteries"                    (:76-86)
  MasteryHeader  header.flex.flex-wrap.items-center.gap-6.rounded-xl.border.p-4
    Bonsai(140, branches=depth-1 pct, blossoms=reached benchmarks, label)
    h2[mastery-title], RankSigil(28) + span[mastery-rank], p[mastery-hours], ProgressBar(10), ETA · chain line, archived note, italic why
  div.grid.gap-4.lg:grid-cols-[minmax(0,1fr)_22rem]                                    (:113)
    Tabs (label "Views"): Outline | Graph | Mosaic                                     (:114-147)
      Outline: hint + Button[node-add] ; div[role=tree][aria-label=Goals] > div[role=treeitem][node-row-<id>] x visible rows
               (▾/▸, colour dot, title span, Cleared, Archived, Over[node-over-<id>], ⚑ flags, "done / target" text w-40, ProgressBar(6) w-24)
      Graph:   TreeGraph(height 520) + table.sr-only
      Mosaic:  HourMosaic (canvas + table.sr-only) + ul legend + overflow note | EmptyState[mosaic-empty]
    NodePanel (key=selected id)  aside[node-panel][aria-label=Selected goal].rounded-xl.p-4                 (:148-158)
      TitleInput[node-title] ; root: p[node-target-fixed] | TargetEditor (DurationField[node-target] + Button[node-target-save])
      NoteField (Field multiline [node-note], "Why" on root) ; colour radiogroup (button[role=radio] node-color-<i>)
      Switch[node-done] (non-root) ; PanelAllocation ; PanelPlan[node-plan]
      Buttons: node-start-timer, manual-entry-open, benchmark-add ; MovePicker (non-root) ; node-archive, node-delete
  DeleteNodeDialog (when deleting)
```

### 4.3 Data and side effects

- `useDerived('masteryView', masteryView(state, ctx, id), {deps:[id]})`, `useDerived('treeView', treeView(state, id), {deps:[id]})` (`Workspace.tsx:19-22`). `rows = tree.rows`; `selectedRow = rows.find(selected) ?? rows[0]`.
- Local state: `tab` ('outline'), `selected`, `open` (per-node expansion; default open for depth < 2, `Outline.tsx:24-25`), `deleting`; refs `titleRef`, `pendingTitle` (focus and select the title of a node just created, `Workspace.tsx:35-48`).
- Writes: `node.create{parentId, title:'New goal'}` (Add sub-goal and Cmd/Ctrl+N, `:49-58`; also "Fill unplanned" with `targetMin`, `PanelAllocation.tsx:26-37`), `node.update{title|note|targetMin|color}` (`NodePanel.tsx:118-123`), `node.setDone`, `node.archive{archived:!ownArchived}`, `node.delete{mode: reassign|cascade, confirmTitle}` with an Undo toast, `node.move{id,parentId}`, `node.reorder{id, afterId}` (Alt+Up/Down, `Workspace.tsx:91-107`), `node.update{targetMin}` loop for Distribute evenly with a custom Undo toast (`PanelAllocation.tsx:39-67`), `timer.start{nodeId, stopwatch}`; intents `manualEntry`, `benchmarkEditor`, `planEditor{nodeId}`.
- Pure helpers from core used by the panel: `distributeEvenly`, `fillUnplanned` (`@core/tree`), `pathTo`, `roots` (MovePicker options = other rows of this mastery plus other masteries' roots so that CYCLE, DEPTH_LIMIT, CROSS_MASTERY come back as data-layer messages).
- Graph input: `rows -> {id,parentId,title,targetMin, creditedMin: rolledSec/60}` (`GraphTab.tsx:20-30`). Mosaic input: `mosaicView` -> `{cells: branch(+1 if baseline), total 10000, goals:[baseline?, ...branches]}` (`MosaicTab.tsx:18-31`).

### 4.4 Test ids (mastery)

`page-mastery`, `mastery-title`, `mastery-rank`, `mastery-hours`, `node-add`, `node-row-<id>` (`Workspace.tsx:89` also queries it by this id to move focus), `node-over-<id>`, `node-panel`, `node-title`, `node-target` (DurationField wrapper), `node-target-save`, `node-target-fixed`, `node-note`, `node-color-<i>` (i = 0 none, 1..8 palette), `node-done`, `alloc-summary`, `alloc-over`, `alloc-fill`, `alloc-distribute`, `bar-segment-allocated|unplanned`, `flag-<benchmarkId>`, `node-plan`, `node-plan-<blockId>`, `schedule-this`, `node-start-timer`, `manual-entry-open`, `benchmark-add`, `node-move`, `node-move-go`, `node-archive`, `node-delete`, `mosaic-empty`, `delete-dialog`, `delete-cancel`, `delete-confirm`, `delete-mode-reassign|cascade`, `delete-confirm-input`; from `visuals/TreeGraph.tsx`: `tree-focus`, `tree-ring`, `tree-more-<id>`, `graph-reset`; from `ui`: `duration-input`, `duration-unit`, `toast`, `toast-undo`.

### 4.5 i18n (`mastery`, plus `common`, `errors`)

`notFound.{title,body,back}`; `tabs.{label,outline,graph,mosaic}`; `header.{bonsai,hours,progress,eta,etaUnknown,chain,archived}`; `outline.{label,hint,add}`; `row.{cleared,archived,over,flag,flagReached,progress,progressLabel}`; `node.newTitle`; `panel.{label,mastery,title,rootTarget,target,setTarget,why,note,color,colorNone,colorN,done,startTimer,addManual,addBenchmark,archive,unarchive,delete}`; `move.{label,placeholder,go}`; `alloc.{title,allocated,unplanned,summary,over,fill,distribute,distributed}`; `flags.{title,reached,pending}`; `plan.{title,none,anyTime,status.*,progress,more,schedule,row}`; `delete.{title,done,cancel,confirm,rootNote,mode,reassign,reassignHint,cascade,cascadeHint,typeTitle,summaryLeaf,summaryTree}`; `graph.{label,node,less,more,reset,table}`; `table.{goal,practiced,target,hours}`; `mosaic.{baseline,empty,label,table,legend,legendItem,overflow}`. zh tab names asserted: `大纲 / 导图 / 小时方格`.

### 4.6 Tests and exactly what they assert

`mastery.outline.test.tsx` (MST-01):
- add sub-goal: click row "Math", click `node-add`; "New goal" exists under Math; `node-title` has focus and value "New goal".
- rename on Enter: Enter on a row focuses `node-title`; typing 数学基础 with `isComposing` or keyCode 229 Enter does nothing; plain Enter renames and focus returns to that `node-row-<id>`.
- retarget: `1h30{Enter}` gives 90 min; under the AI root the unit select `duration-unit` is `h` and `1000` + click `node-target-save` gives 60,000 min.
- errors: `300h{Enter}` on a child shows toast "A goal can't be bigger than the goal it sits under." and the target stays 90; no resend on later focus-outs (one toast, field resets to "1.5").
- Alt+Down / Alt+Up reorder keeps focus; archive toggles (`node-archive` text "Unarchive", `node-start-timer` disabled, `schedule-this` removed); done switch + `node-color-2` -> `#56b4e9` + note saved on blur; root edit (`node-target-fixed`, rename to "Deep learning", `mastery-title` follows); axe clean.

`mastery.panel.test.tsx`:
- MST-02 delete: reassign default (`delete-mode-reassign` checked), hours move to parent, Undo restores; cascade needs the typed title (`delete-confirm` disabled until `Calculus and optimization`); root offers no reassign radio, `delete-cancel` closes.
- MST-03 keyboard: Arrow Down/Up/Right/Left, collapse hides children (`queryByText('Linear algebra',{selector:'span'})` null), `aria-expanded`, End focuses the last `getAllByRole('treeitem')`, Home focuses the AI row; Enter edits, Escape returns focus and discards, Delete opens `getByRole('dialog')` containing the title.
- MST-04 move: select a parent in `node-move`, click `node-move-go`; CYCLE, CROSS_MASTERY and DEPTH_LIMIT toasts ("A goal can't be moved inside itself.", "Goals can't move to a different mastery.", "That's as deep as goals go.").
- MST-05 allocation: `alloc-over` text "50 h" and `node-over-<id>`; `bar-segment-unplanned[data-hatched=true]`; Fill unplanned creates a child with 14,910 min; Distribute evenly sets [7500, 7500] and Undo restores.
- MST-06: `schedule-this`, `manual-entry-open`, `benchmark-add` emit intents with `{nodeId}`; `node-plan` has exactly 3 `listitem`s, text "09:00", "Planned" x3, "and 1 more block"; `node-start-timer` starts a running timer on the node; a benchmark shows `img` named "Benchmark: First 100" on the row and text "First 100 (100 h)" in the panel; axe clean.
- `TitleInput` standalone: Escape, change, blur commits the next edit.

`mastery.views.test.tsx` (MST-07, MST-08):
- header: `mastery-title` "AI", `mastery-hours` text "0 h of 10,000 h"; unknown id shows link "Back to Masteries" -> `#/masteries`.
- Graph tab: `getByRole('tab',{name:'Graph'})`; `getByRole('tree',{name:'Goal graph'})`; click `treeitem` named `/^Computer Science/` selects it (`node-title` value); `getByRole('table',{name:'Goals with practice and target'})`; axe.
- Mosaic: tab "Mosaic"; `mosaic-empty` with no hours; after 3 h manual + 2 h baseline: `table` "Credited hours by top-level goal", `img` `/Hour mosaic, 5 credited hours/`, text "Prior experience: 2 h".
- zh: tabs `大纲`, `导图`, `小时方格`. Route: `#/mastery/<id>` through `createRouter`.

Also `visuals/components.test.tsx`, `treeGraph.test.tsx`, `graphModel.test.ts`, `layout.test.ts`, `mosaic.test.ts`, `bonsai.test.ts`, `medal.test.ts` (section 9).

### 4.7 Presentation vs logic

| Logic (do not move) | Presentation (swap) |
|---|---|
| `visibleRows`, `isOpen`, the whole `onKeyDown` switch, `refs` focus restore (`Outline.tsx:24-110`); tree ARIA (`role=tree/treeitem`, `aria-level/posinset/setsize/expanded/selected`, roving `tabIndex`) | Row chrome: indent `marginLeft = depth*1.25rem` (`:156`), chevrons, dots, progress text and bar |
| Workspace state, `created`/`addChild`/`reorder`, Cmd/Ctrl+N (`Workspace.tsx:35-74`) | Page grid (`lg:grid-cols-[minmax(0,1fr)_22rem]`) and header |
| `TitleInput` (IME, Enter/Escape/blur semantics), `TargetEditor` (commit on blur, reset on failure), `NoteField` | Panel section order and chrome |
| `PanelAllocation.fill/distribute` and the undo closure | The `HatchedBar` look (keep `bar-segment-*` ids, `data-hatched`) |
| `MovePicker` option building; `DeleteNodeDialog` mode logic (`ok` rule, `confirm`) | Dialog chrome |
| `GraphTab` node mapping + sr-only table; `MosaicTab` data mapping + table and legend | `TreeGraph` drawing, `HourMosaic` drawing |
| The colour swatch mapping `[null, ...PAPER_PALETTE.goals]` to `node-color-<i>` and the stored hex (`'#56b4e9'` asserted) | Swatch look; the unselected border must stay `border-line-strong` in the source text (A11Y-04) |

### 4.8 Layout assumptions

- Two columns only at `lg` (1024 px viewport): at 1280 the left column is about 656 px and the panel is exactly 22 rem (352 px); below 1024 the panel stacks under the tabs. The page scrolls in `main`; the Outline has no inner scroll and renders every visible row (up to 1000 nodes per mastery; depth below 2 starts collapsed).
- Outline row: `flex items-center gap-3 px-2 py-1.5`, fixed `w-40` text and `w-24` bar (`Outline.tsx:196,202`); title `truncate` so long zh titles shrink first.
- `TreeGraph` is a fixed `height={520}` SVG at `width=100%` with its own pan/zoom and `touch-action:none`; fit scale clamped to [0.6, 1.25] (`graphModel.ts:7-8`).
- Mosaic canvas is 699x699 px natural (100 columns x (6 px cell + 1 px gap)) scaled by `max-width:100%; height:auto` (`HourMosaic.tsx:24-31`, `mosaic.ts:27`); no `image-rendering` set today.
- `NodePanel` is a long form (title, target, note, colour, done, allocation, plan, 3 action buttons, move, archive/delete); `MasteryHeader` bonsai is 140 px.

### 4.9 Visuals on the mastery page

`Bonsai` 140 px with `branches` (up to 8 depth-1 `pct` values, capped at 1) and `blossoms` (count of reached benchmarks) and an accessible label; `RankSigil` 28 px (decorative) next to the rank name; `TreeGraph` in the Graph tab; `HourMosaic` in the Mosaic tab; `HatchedBar` and `ProgressBar` for allocation and progress. Mosaic colours follow goal INDEX (`palette.goals[i % 8]`), not the node colour the player picked; the legend squares use `var(--goal-N)` (`MosaicTab.tsx:49`).

---

## 5. features/onboarding

### 5.1 Files

`index.tsx` (19, route page), `host.tsx` (31, dialog host of intent `newMastery`), `Wizard.tsx` (304, the form and the phase machine), `Planting.tsx` (45), `TreePreview.tsx` (57), `templates.ts` (77, pure: `stripMasterSuffix`, `suggestTemplate`, `previewOf`), `onboarding.test.tsx` (286).

### 5.2 Component tree

```
OnboardingPage  section[page-onboarding].mx-auto.flex.max-w-2xl.flex-col.gap-5  (route; h2 onboarding.title)
NewMasteryHost  Dialog[new-mastery-dialog] (intent newMastery; key=round remounts the wizard)
  Wizard(mode route|dialog)
    phase 'form':  div[onboarding-form]
      sentence line: sr-only label + span prefix + input[onboarding-name] (underline field, text-2xl) + span suffix
      hint p: tooShort[onboarding-short] | stripped[onboarding-stripped] | examples
      templates: h3 + hint + role=group of 6 buttons[onboarding-template-<id>][aria-pressed] + TreePreview[onboarding-preview]
      Button[onboarding-more] (aria-expanded) -> div[onboarding-options]: colour swatches (aria-pressed), Field[onboarding-prior],
          Field multiline[onboarding-why], (route only) group of 3 Buttons[onboarding-pace-15|30|60] + help
      Button[onboarding-plant] (primary)
    phase 'planting' (route mode only):  Planting  div[onboarding-planting][role=status]  Bonsai(160) + text + Button[onboarding-skip]
```

### 5.3 Logic (Wizard)

- Name rules: `stripMasterSuffix` removes one trailing " master" or 大师 (never to empty); length `MASTERY_TITLE_MIN=2 .. TITLE_MAX=80` (input `maxLength` 80); `why <= WHY_MAX=200`; prior hours `0..10000` through `normalizeNumeric` (full-width digits), invalid -> `Field error` `onboarding.more.priorInvalid` (role=alert) and the Plant button disabled (`Wizard.tsx:42-47,71-79`).
- Template: `TEMPLATES` (blank, ai, software, language, music, drawing; `shared/templates/*`); typing suggests a template by keywords until the player clicks one (`touched`, `Wizard.tsx:83-86`, `templates.ts:12-42`). The AI template has 8 top-level branches (Math 1000 h, Computer Science 1500, Machine learning 2000, Applied projects 2500, Research reading and reproduction 1000, Data and MLOps 700, Domain specialty 800, Communication and teaching 500); only Math and Computer Science have sub-goals (four each, and Linear algebra has "Chapter 3 exercises" of 90 min, the first leaf) (`shared/templates/ai.ts`). The preview root always reads 600,000 min = 10,000 h (`templates.ts:65`).
- `submit` (`:88-116`): `mastery.create{title:name, lang, templateId?, color?, baselineMin?, why?}` (`noUndo`); on failure back to the form; in `route` mode also `settings.update{dailyTargetMin: pace}` and `meta.mark firstRunDone`; `setCreated(firstLeafOf(patch nodes))`.
- Completion: `ready = created && (mode==='dialog' || animDone)` then `onCreated`. Route: `navigate(home?first=<leafId>, replace)`. Dialog: close and `navigate(mastery/<rootId>)`.
- Enter on the name input submits via `useImeSafeKeys` (never while composing).
- `Planting`: `PLANTING_MS=1800`, `STEPS=18` interval ticks growing `Bonsai hours = step*25` (0..450) with `seed` = the typed name (not the mastery id the cards use later), `Skip` calls `onDone`; Reduce Motion calls `onDone` at mount (`Planting.tsx:21-31`). `Wizard` passes `reduced = useReducedMotion(prefs.reduceMotion==='on')`.

### 5.4 Test ids

`page-onboarding`, `onboarding-form`, `onboarding-name`, `onboarding-short`, `onboarding-stripped`, `onboarding-template-<id>` (`blank ai software language music drawing`), `onboarding-preview`, `preview-root`, `preview-<templateNodeKey>` (e.g. `preview-math`, `preview-cs`), `onboarding-more`, `onboarding-options`, `onboarding-prior`, `onboarding-why`, `onboarding-pace-<15|30|60>`, `onboarding-plant`, `onboarding-planting`, `onboarding-skip`, `new-mastery-dialog`; leads into Home's `first-run`, `first-start`.

### 5.5 i18n (`onboarding`, plus `common:unit.*`)

`onboarding.title`; `onboarding.sentence.{label,prefix,suffix,examples,placeholder,stripped,tooShort}` (zh prefix 我想成为, suffix 大师, so the sentence is `[prefix] [input] [suffix]` with an EMPTY suffix in English, `Wizard.tsx:150-152`); `onboarding.templates.{heading,hint,branches,blank,blankHint}`; `onboarding.preview.{heading,blank,subgoals}`; `onboarding.more.{toggle,color,colorOption,prior,priorHelp,priorInvalid,why,whyHint,pace,paceOption,paceHelp}`; `onboarding.{plant,planting,skip}`. Unused: `creating`, `failed`.

### 5.6 Tests (`onboarding.test.tsx`)

- ONB-01: typing "AI" preselects `onboarding-template-ai` (`aria-pressed=true`); `preview-root` text "10,000 h", `preview-math` "1,000 h", `preview-cs` "1,500 h", preview contains "Computer Science"; "G" shows `onboarding-short` "A name needs at least 2 characters."; `suggestTemplate` keyword table (AI, ai, 人工智能, 机器学习, Machine learning -> ai; Guitar -> music; Japanese -> language; Pottery and empty -> null); a manual template pick wins over later typing; Blank preview text "Just the goal".
- ONB-02: from empty profile "AI" -> `onboarding-plant` -> `onboarding-skip` -> `first-start` gives a running timer on "Chapter 3 exercises", at most 6 clicks, `firstRunDone` set, `dailyTargetMin` 30, hash `#/home`; Blank starts the timer on the root; More options: `onboarding-pace-60` and `onboarding-why` saved (`dailyTargetMin` 60, root note); `PLANTING_MS <= 2000` and `Planting` calls `onDone` after 1850 ms of fake time.
- ONB-03: `stripMasterSuffix` cases; typed "piano master" shows `onboarding-stripped` `Typed "piano master"? We'll keep "piano".` and the root title is "piano".
- ONB-04: Enter with `isComposing` or keyCode 229 does nothing (no root, no `onboarding-planting`); plain Enter creates 吉他.
- ONB-05: prior 200 h creates one `baseline` session of 720,000 s with `credit==='progress'`, no `RankUp` event, no HOURS/RANK achievement unlock, a `rankCelebrated:*` mark, hash not `results`; text "Hours you already have. They raise your rank, nothing else."; `20000` disables Plant and `getByRole('alert')` contains "0 to 10,000".
- ONB-06: `NewMasteryHost` opens on `emitIntent('newMastery')`, no pace controls in the dialog, creating "Rust" closes it and goes to `#/mastery/...`.
- ONB-07: zh shows `我想成为` and `大师` (each `getByText` must match exactly one element), no raw `onboarding.x` text, typing 人工智能 selects the AI template and `preview-math` shows "1,000 小时"; axe clean with options open.

### 5.7 Presentation vs logic

Logic: `Wizard` state machine and `submit`, `parsePrior`, `firstLeafOf`, host/route differences, `Planting` timing contract, all of `templates.ts`. Presentation: sentence layout, template cards (2/3 columns), `TreePreview` list, option controls, the planting picture. Contract: ids in 5.4; `aria-pressed` on templates, colour swatches and pace buttons; `role=alert` from `Field`; `role=status` on planting; exactly one element whose own text is `我想成为`/`大师` in zh.

### 5.8 Layout and visuals

`max-w-2xl` (672 px) column; template grid `grid-cols-2 md:grid-cols-3`; the sentence input is `min-w-[10ch] flex-1` with `text-2xl` and a bottom border only (`Wizard.tsx:148`). Visuals: `Bonsai(160)` growing during planting is the only picture; colour swatches use `PAPER_PALETTE.goals` hex (stored in the new mastery's `color`).

---

## 6. features/timer

### 6.1 Files

`TimerBar.tsx` (365), `NodePicker.tsx` (56: `usePickerItems`, `NodePicker`), `Prompts.tsx` (224: `StillPracticing`, `GoalReached`, `NoticeDialog`, `useNodeTitle`, `instantOf`), `format.ts` (25: `clock(sec)` gives `MM:SS`, or `H:MM:SS` from one hour, no localisation; `words(t, sec)` gives "less than a minute" under 60 s else "1 hour 5 minutes" through `common:duration.*`; `COUNTDOWN_PRESETS=[15,25,45,60,90]` minutes), `tbar.test.tsx` (381). Mounted only by `Shell` (`Shell.tsx:81`); also rendered standalone in tests.

### 6.2 Component tree

```
TimerBar  div[timer-bar][role=group][aria-label=Timer].flex.min-w-0.flex-1.flex-wrap.items-end.gap-3     (TimerBar.tsx:259-364)
  NodePicker  div.min-w-0.flex-1 style maxWidth 360 > ComboBox[timer-node]  (label "What are you practicing?", placeholder "Search goals")
  Select[timer-mode] (label "Mode"; options sw | 15 | 25 | 45 | 60 | 90 | custom)
  [custom] div width 150 > DurationField[timer-custom]
  div.flex-col: span.text-sm (Elapsed time | Time left | "Past the goal by 05:00") + " · Paused…" ; span[timer-elapsed][data-seconds].text-xl.font-semibold.tabular-nums
  div.flex.gap-2: Button[timer-resume] (paused only), Button[timer-start] (Start | Switch here), Button[timer-pause], Button[timer-stop]
  [countdown running] div.w-full > ProgressBar "Countdown progress"
  StillPracticing (Dialog[timer-prompt]) | GoalReached (Dialog[timer-goal]) | NoticeDialog (Dialog[timer-slept|timer-recovered|timer-missing])
```

### 6.3 Logic

- State sources: `useTimerView()` (idle | running | paused; `elapsedSec`, `targetSec`, `runId`, `nodeId`, `promptDue`, `pausedReason`), `usePickerItems()` (`useDerived('timer.picker')`, `nodePickerView` with recents from `prefs.lastNodeId` and the latest sessions, `NodePicker.tsx:9-33`), `usePrefs()` (`lastNodeId`, `sound`, `quiet`, `volume`), `useDerived('timer-run-committed')` (sum of finished segments of the run).
- Local state: `pick {id, runId}` (a pick belongs to the run state it was made in and is dropped when the run changes, `:97-112`), `mode` ('sw' | preset minutes | 'custom'), `custom` (25), `goalDismissed`.
- `useLiveElapsed` (`:42-61`): main pushes a view only on side effects (about every 15 s), so the bar adds whole seconds since the view arrived using a 1 s `setInterval` that exists only while running.
- Displayed seconds: stopwatch `committed + live`; countdown running `abs(total - live)`; paused countdown `targetSec`; progress `min(committed+live, total+committed)` (`:221-247`).
- `start` (`:119-156`): `engine.unlock()`, dispatch `timer.start{nodeId, mode, targetSec?}`, update `prefs.lastNodeId`, play cue `start`, announce `timer.announce.started`, toast when switching (`toast.switched`, `switchedSec`, `switchedShort`). `pause`/`resume`/`stop` similar (`stop` plays cue `stop`).
- Space toggles start/pause/resume via a `window` keydown listener that ignores repeat, modifiers, IME, fields/buttons/links/roles listed in `takesSpace`, and any `[aria-modal="true"]` (`:170-190`, `:27-36`).
- Announcements: elapsed minutes at most once per minute through `useAnnounce` (`:192-207`); `timer-elapsed` has no `aria-live`.
- Cues: `prompt` when `promptDue`, `stop` when a countdown goal is reached (`:209-219`), `AudioEngine` is a module singleton unless injected (`audio` prop).
- Dialogs: `StillPracticing` (Keep going / Stop now / Stop at `HH:MM` with `instantOf`, Esc keeps), `GoalReached` (Keep going / Stop), `NoticeDialog` (oldest of `slept | recovered | missingTime` notice; slept offers Resume only when `pausedReason==='sleep'`; missing offers `emitIntent('manualEntry')`). `words()` renders "less than a minute", "1 hour 5 minutes" through `common:duration.*`.

### 6.4 Test ids

`timer-bar`, `timer-node` (the combobox input), `timer-mode` (native select), `timer-custom`, `timer-elapsed` (+ `data-seconds`), `timer-start`, `timer-pause`, `timer-resume`, `timer-stop`, `timer-prompt`, `prompt-keep`, `prompt-stop-now`, `prompt-stop-at`, `prompt-time`, `timer-goal`, `goal-keep`, `goal-stop`, `timer-slept`, `slept-resume`, `slept-ok`, `timer-recovered`, `recovered-ok`, `timer-missing`, `missing-add`, `missing-dismiss`; plus `duration-input` etc. inside `timer-custom`, `live-polite`, `toast`.

### 6.5 i18n (`timer`, plus `common:duration.*`)

`lessThanMinute`; `bar.{label,node,nodePlaceholder,mode,modeStopwatch,modeMinutes,modeCustom,custom,start,switch,pause,resume,stop,elapsed,remaining,over,countdownProgress,paused,pausedSleep,pausedGap,running}`; `announce.{elapsed,stopped,paused,started}`; `toast.{switched,switchedShort,switchedSec}`; `prompt.{title,body,keep,stopNow,stopAt,stopAtLabel}`; `goal.{title,body,keep,stop}`; `slept.{title,body,resume,ok}`; `recovered.{title,body,ok}`; `missing.{title,body,add,dismiss}`; `node.unknown`. Unused: `bar.nodeNone`, `prompt.stopAtTime`.

### 6.6 Tests (`tbar.test.tsx`) and what they pin

- TBAR-01: ids present, `timer-pause` disabled while idle; Start -> running, `lastNodeId` set; after 10 simulated minutes `timer-elapsed` text "10:00"; Pause saves a session and `timer-resume` appears; Resume then Stop gives 2 sessions and idle; `live-polite` text "3 minutes of practice" and `timer-elapsed` has no `aria-live`; spoken exactly "1 minute…", "2 minutes…", "3 minutes of practice" when ticked every 15 s; forward counting reads "01:30"; start cue plays once when sound is on.
- TBAR-02: `getByLabelText('Mode')` `selectOptions('15')`, after 5 min `timer-elapsed` "10:00" and `getByRole('progressbar',{name:'Countdown progress'})` `aria-valuenow` "300"; after the goal `timer-goal` dialog with `goal-keep` keeps running; stop.
- TBAR-03/03b/04: switching nodes toasts `/Saved 12 min on/`, new run id; a run started elsewhere shows its node in `timer-node` `.value`; the combobox filters by full path in en ("linear") and zh ("线性"), listbox options all contain the text; recents come first.
- TBAR-05: prompt after 180 minutes: Keep (stays running), Stop now (one session), Stop at 14:00 (`getByLabelText('Time you stopped')`, `prompt-stop-at` disabled until a valid time, session of 7200 s); axe clean on the dialog; `instantOf`.
- TBAR-06: `recovered` notice via `core.transport.emit('app:notice')`, text "30 minutes", `recovered-ok` dismisses; wording table ("less than a minute" for 30/59 s, "1 minute" for 61 s, "2 hours" for 7200 s, zh "不到一分钟", never "0 minutes"); `slept-ok`; `missing-add` calls the `manualEntry` intent with `{nodeId}` and closes.
- TBAR-07: idle bar and a running 25-minute countdown bar are axe clean. TBAR-08: paused stopwatch keeps "05:00" then "06:00" and announces "6 minutes of practice"; a bar that mounts mid-run measures countdown progress against the whole run (`aria-valuemax` 1500, `aria-valuenow` within 540..660); a pick made while idle is dropped after another run starts and ends.
- `app/shortcuts.test.tsx` SHL-02: Space from `document.body` starts, pauses, resumes; it does nothing when `timer-node` has focus, when `timer-pause` is focused, or when an `aria-modal` element exists.

### 6.7 Presentation vs logic

Everything in 6.3 is logic and is tightly coupled to its JSX through the ids and labels. Pure presentation is: wrapper classes (`flex-wrap items-end gap-3`), `NodePicker` width (360 px), the `text-xl` elapsed styling, Button variants, the countdown bar. Contract to preserve: `timer-node` stays an `input[role=combobox]` whose `.value` is the selected path text (typed into by user-event, read by TBAR-03b); `timer-mode` stays a native `select` labelled "Mode" with option values `sw, 15, 25, 45, 60, 90, custom` (a two-button stopwatch/hourglass switch would lose the presets and the custom length and break TBAR-02/07); `timer-elapsed` stays a non-live element whose text is `clock()` ("MM:SS" or "H:MM:SS"); `timer-start` shows "Start" while idle and "Switch here" in any other state (running or paused), and is disabled when the picked node is already the running node (`sameNode`) or a custom length is empty; exactly one `progressbar` named "Countdown progress" while a countdown runs.

### 6.8 Layout

The bar is `flex-1 flex-wrap` in a header row that is `flex items-center gap-4 px-4 py-2`; at 960 px it wraps to two or three lines. The combobox list opens downward (`top-full`) with `z-40`; there is no upward variant, so placing the bar at the bottom of the window pushes the list off-screen. Dialogs are portals (`Dialog`), so the bar's position does not matter for them. No visuals; the only graphics are the `ProgressBar`.

---

## 7. features/results

### 7.1 Files

`index.tsx` (177: `ResultsPage`, `PlanLine`, `dayStartMs`), `results.test.tsx` (102). Imports `beatText` and `useResultsSession` from `features/celebrations`.

### 7.2 Component tree and data

```
ResultsPage  section[results-screen].mx-auto.flex.max-w-xl.flex-col.gap-6
  no session:  EmptyState (title, body) + Button -> navigate('home')
  header: h2 results.title, p[results-line].text-lg, p.text-sm (Counts for Steam | Progress only)
  "Where it went": h3 + for each path row div[results-path-<nodeId>]: title, "before to after", ProgressBar(after / node target)
  day: Ring(afterSec/targetSec, label) + h3 + p + (crossed) p
  div[results-chain]: h3, chain line (gained | same), tokens line, p[results-rank] (when rank.up)
  p[results-plan]  (PlanLine: today | other date)           when planLine
  div[results-moments]: h3 + ul > li[results-moment] beat titles    when beats exist
  Button primary "Back to Home"
```

- Input is the module-level `ResultsSession {summary: ChangeSummary, beats: Beat[]}` set by `CelebrationHost` (`celebrations/session.ts:15-28`), NOT the document. It is in memory only: a reload shows the empty state. `resultsView(session.summary)` (`core/views/benchmarks.ts:52`) derives the display; `useToday()` decides today-versus-other-day copy (`dayRing` has three variants: neutral without plan, other date, today, `index.tsx:65-80`).
- Path bars use the node's OWN target (`p.targetSec`), so a leaf with a 90-min target fills and the 10,000 h root bar is a sliver; the `Ring` clamps at 100 %, so a bonus above the target is not drawn; the sentence "Daily target reached." appears only when `day.crossed`.

### 7.3 Test ids and i18n

Ids: `results-screen` (both states), `results-line`, `results-path-<nodeId>`, `results-chain`, `results-rank`, `results-plan`, `results-moments`, `results-moment`. Keys: `results:{title,line,counted,progressOnly,path.heading|change|bar,day.heading|ring|headingOther|ringOther|crossed|headingNeutral|ringNeutral,chain.heading|gained|same|tokens,rank.up,plan.today|other,moments.heading,empty.title|body,home}`; `celebrations:*` through `beatText`; `common:unit.*`.

### 7.4 Tests (`results.test.tsx`)

RES-01: `results-line` text "Nice. 47 min closer to ten thousand hours."; `results-path-n1` text "1 h to 1 h 47 min" and its single `progressbar` has `aria-valuenow` 6420; `getByRole('img',{name:'57 min of 30 min'})` (the Ring label, so exactly one such img); `results-chain` text "Chain: day 3 to day 4"; `results-rank` contains "Learner"; uncredited session shows /Progress only/. RES-02: `results-plan` text "Today's plan: 2 of 3 blocks done", absent without a plan, "Plan for Mar 9, 2026: 2 of 3 blocks done" for another day, zh "今日计划：已完成 2 / 3 个计划块" and line "不错。离一万小时又近了 47 分钟。". RES-03: one `results-moment` "Daily target reached" for a `DailyTargetMet`; empty state text "Nothing to show yet". RES-04: axe clean. e2e `timer-results` and `plan` assert `results-screen`, `results-line`, `results-plan` text "Today's plan: 1 of 1 blocks done".

### 7.5 Presentation vs logic

Logic: the three copy variants for the day ring, `PlanLine` wording, `view.rank.up` and `chain.tokens` conditionals, the `beats` list, the empty state. Presentation: all layout. Contract: exact strings above come from i18n (they are the "honest numbers" the user wants clearer), one `img` named by `results:day.ring`, one `progressbar` per path row with `aria-valuenow` in seconds.

### 7.6 Layout and visuals

`max-w-xl` (576 px) single column in `main`. No custom visuals: `ProgressBar` and `Ring` only; celebration visuals appear separately (section 8).

---

## 8. features/celebrations

### 8.1 Files

`CelebrationHost.tsx` (234), `BeatViews.tsx` (192: `LightBeat`, `Visual`, `Ceremony`), `beatText.ts` (72: `beatText`, `definitionOf`), `session.ts` (55: results session store, `hasBeat`, `decideResults`), `audio.ts` (25: lazy `AudioEngine`, `playCue`, `setCelebrationAudio`), `testkit.ts` (39), `celebrations.test.tsx` (354). The beat planner is pure core code: `src/core/celebration/director.ts` (`planCelebration`, `MAX_HEAVY=3`, `DIGEST_AFTER=3`, `MAX_FLASHES_PER_SEC=3`, `REDUCED_FADE_MS=150`; tiers: T1 toast 5 s, T2 banner 2.5 s with 60 particles, T3 ceremony 4 s with 250 particles and 2 flashes/s, T4 grand 10 s with 400 particles and 3 flashes/s).

### 8.2 Component tree

```
CelebrationHost (mounted in the Shell header; renders a fragment)
  div[celebration-host][role=region][aria-label=Celebrations].pointer-events-none.fixed.top-16.right-4.z-[55].max-w-sm
    LightBeat x light beats:  div[achievement-toast | celebration-toast].fade-in  (data-beat, data-kind, data-tier, data-presentation)
        [T2 banner] Confetti(canvas 320x120)   text title (+ detail unless presentation 'text')   button "×" aria-label Dismiss
  Ceremony (one heavy beat at a time, key=uid):  Dialog[rank-up-dialog] title = heading by kind/family
      div.fade-in (data-beat, data-kind, data-tier, data-presentation, data-gold, data-dim)   <- these attributes live on this INNER div
        Confetti(canvas 360x240) when particles > 0 ;  Visual (unless presentation 'text') ;  p title ; mastery title ; detail ;
        T4 body ; p[celebration-why] (root note) ;  footer Button[celebration-skip]
```

`Visual` selection (`BeatViews.tsx:82-116`): T4 with `gold` -> `Bonsai(seed=masteryId, hours=10000, 160, label grand.bonsai)`; kind `rankUp` -> `RankSigil(beat.rank, 120, label "Rank sigil: <index>")`; STREAK family -> `Flame(days=def.n, 120, label)`; HOURS or TOTAL_HOURS -> `RankSigil(rankIndexForSec(n*3600), 120, label=def name)`; otherwise `Medal(tier, glyph, 120, label=def name)`; none when the definition is unknown.

### 8.3 Logic (CelebrationHost)

- `useDomainEvents(onEvents)`; if the change carries a summary for the node currently timed, it is HELD (`pending`) and merged per run (`continues`, `mergeSummary`), then presented once the timer has stayed idle 500 ms (`IDLE_SETTLE_MS`), so nothing celebrates during practice (`:187-216`).
- `present`: `planCelebration(events, {reduceMotion, quiet, recentLight})`; `play` splits beats into light (T1/T2) and heavy (T3/T4); heavy queue capped at `MAX_HEAVY`; each heavy beat plays for `durationMs` then the next starts; cue via `playCue(sound, volume)`; every beat title is announced through `useAnnounce`; then `decideResults(prefs.resultsMode, events)`: `screen` -> `setResultsSession({summary, beats})` and `navigate('results')`; `toast` -> `toast.show` "+47 min" or "+47 min. Plan: 2 of 3 blocks" (`celebrations:compact.*`); `none` never occurs (mode `never` maps to a toast).
- Reduce Motion: `reduceMotion = prefs.reduceMotion==='off' ? false : useReducedMotion(prefs.reduceMotion==='on')`. Quiet: text-only beats, no cue. Fade: `fadeStyle(beat)` sets inline `animation-duration` to `fadeMs` (150 ms) when positive.
- Copy for each beat kind comes from `beatText` (achievement name and description from `shared/achievements`, rank name and hours, daily-target date variant, benchmark, node, rest token earned/used, digest count).

### 8.4 Test ids

`celebration-host`, `achievement-toast` (kinds `achievement` and `digest`), `celebration-toast` (all other kinds), `rank-up-dialog` (the Dialog for ALL heavy beats, not only rank-ups), `celebration-skip`, `celebration-why`; attributes `data-beat`, `data-kind`, `data-tier`, `data-presentation`, `data-gold`, `data-dim`; `confetti` (canvas test id in `feel/Confetti.tsx`); `toast`.

### 8.5 i18n (`celebrations`, plus `common`)

`region, skip, dismiss`; `achievement.title`; `rankUp.{title,heading,mastery,why,sigil}`; `streak.{heading,days,flame}`; `days.heading`; `milestone.heading`; `hours.heading`; `dailyTarget.{title,titleOther}`; `benchmark.title`; `node.title`; `restToken.{earned,used}`; `digest.title`; `grand.{heading,bonsai,body}`; `compact.{added,addedPlan}`. Unused: `streak.days`.

### 8.6 Tests (`celebrations.test.tsx`)

- CEL-01: an unlock renders `achievement-toast` "Unlocked: <name>", `live-polite` contains the name; zh "解锁成就：<name>".
- CEL-02: two unlocks show 2 toasts; more fold into one `data-kind="digest"` toast containing "things worth noting"; STREAK_1..5 together give one toast (or dialog) for STREAK_5.
- CEL-03: rank-up opens `rank-up-dialog` containing "You reached Apprentice", `celebration-why` "For my mother" and `img` `/Rank sigil/`; `celebration-skip` closes it; a T3 streak ceremony contains `img` `/Chain flame/` and an hours ceremony an `img` named by the achievement name; heavy beats play one at a time and advance after 4 s; queue capped at 3 across changes; a daily target for another day names the date (`/Feb 3, 2001/`); the final rank is T4 with `[data-tier="4"]` having `data-gold="true"` (attribute on the inner div); toasts leave after 5 s.
- CEL-04: Reduce Motion gives `data-presentation="card"`, inline `animationDuration` "150ms", no `data-gold`, and `document.querySelector('canvas')` is NULL (any canvas anywhere in the document fails this test); Quiet gives `data-presentation="text"` for toast and card, `within(dialog).queryByRole('img')` is NULL, and no sound; sound on/off controls cue playback.
- CEL-05: `resultsMode` `events` (toast "+12 min. Plan: 2 of 3 blocks" for a plain session, `#/results` for a beat), `always`, `never`; a real manual entry flows to a "+15 min. Plan: N of M blocks" toast.
- CEL-06: axe clean with a toast and a ceremony. CEL-09: a node switch while a timer is running neither navigates nor toasts; a lasting idle presents after 600 ms; a manual entry for another node shows at once.

### 8.7 Presentation vs logic

Logic: all of `CelebrationHost.tsx`, `session.ts`, `beatText.ts`, `audio.ts`, the beat planner, and the choices in `Visual`. Presentation: the chrome of `LightBeat` and `Ceremony` (border, `border-gold` for T2/gold, fade classes), the visual per beat, `Confetti` placement. Contract: ids and `data-*` attributes above; the `Dialog` (portal, focus on `celebration-skip` through `data-autofocus`, Esc skips); no `canvas` and no `role=img` under Reduce Motion / Quiet; flash budget (<= 3 per second) is a planner constant a skin must respect for any animated sprites.

### 8.8 Layout

The light-beat region is `fixed`, 64 px from the top and 16 px from the right, `max-w-sm`, `z-[55]`: above page content and, because 55 > 50, also above an open `Dialog` (so a toast can overlap a ceremony); the `Toast` region is `z-[60]`. `Ceremony` is a standard `Dialog` panel (`max-w-md`, no scrolling). Confetti canvases are absolute overlays sized 320x120 and 360x240.

---

## 9. SVG and canvas visuals (`visuals/`)

Public API (`visuals/index.ts`): `RankSigil`, `Medal`, `Flame`, `Bonsai` (wrappers in `Svgs.tsx`), `HourMosaic`, `TreeGraph`, `usePalette`, plus pure builders re-exported from `build.ts` (`buildMedal/Sigil/Flame/Bonsai`, `layoutBonsai`, `layoutTree`, `drawMosaic`, `mosaicSize`, `mosaicTotals`, `PAPER_PALETTE`, `INK_PALETTE`, `readPalette`).

### 9.1 Mechanism

- Wrappers (`Svgs.tsx:16-66`): each builds an SVG STRING with the resolved `Palette` and injects it with `dangerouslySetInnerHTML` into an `inline-flex` `span` (class passthrough). Props: `size` (square px), optional `label` (accessible name), `className`. With a label the root `svg` gets `role="img"` and `aria-label` (and a `<title>` in medals); without it `aria-hidden="true"` (`svg.ts:18-32`).
- Palette: `usePalette()` reads CSS variables `--paper --paper-raised --paper-sunken --ink --ink-soft --line --vermilion --jade --gold --goal-1..8` from `document.documentElement` (`palette.ts:54-64`), falling back to the paper hex values, and re-reads when the `data-theme` attribute changes or the OS colour scheme changes (`usePalette.ts:5-20`). It does NOT observe any other attribute, so a future `data-skin` switch would not repaint these visuals. `--line-strong`, `--accent`, `--danger`, `--focus` are not part of `Palette`.
- All builders are deterministic and pure (seeded FNV-1a + mulberry32, `svg.ts:34-54`), loadable from node scripts (`build.ts`). They have non-UI consumers: `scripts/gen-assets.mjs` rasterises (resvg, `PAPER_PALETTE`) the app icon `build/icon.png` and a 256 px Steam icon plus `_locked` variant for every achievement definition into `steam/art/achievements/`, and `scripts/gen-store-art.mjs` the capsules in `steam/art/store/`. Changing `buildMedal`, `buildSigil`, `buildBonsai`, `buildFlame` or `PAPER_PALETTE` in place therefore also changes the Steam and store art; a pixel look should add parallel builders (or accept regenerating those assets).

### 9.2 The visuals

| Visual | Input | Drawing | Palette use | Where it is used (size, labelled?) |
|---|---|---|---|---|
| Bonsai (`bonsai.ts`) | `seed` (string), `hours`, `branches[]` 0..1 (first 8), `blossoms` count (max 30) | viewBox 200x200; L-system pine: trunk height `18 + 112*log10(1+h)/log10(10001)`, wiggle by seed, up to 8 side branches of length `0.35 + 0.65*sqrt(progress)`, pads (ellipses) and needles, blossoms; pot path `M70 168h60l-6 20H76z`; at 10,000 h the wood and leaves are gold. At most 1200 segments, drawn as bucketed `path` strokes (a test caps the SVG at 40 `<path>`) | wood `ink`, leaf `jade`, pot `paperSunken` stroke `ink`, blossoms `vermilion` (or `paperRaised` when gold), gold `gold` | Home card 72 (no label, `Sections.tsx:138`); Masteries card 72 (`MasteryCard.tsx:25`); MasteryHeader 140 with branches, blossoms and label (`MasteryHeader.tsx:29-36`); Planting 160 growing 0..450 h, seed = typed name (`Planting.tsx:38`); Ceremony T4 160 gold (`BeatViews.tsx:94-101`, `className="text-gold"` has no effect because SVG colours come from the palette string) |
| RankSigil (`sigil.ts`) | rank 0..11 | viewBox 100x100: 1..3 concentric rings (`1 + floor(rank/4)`), `3 + ceil(rank*0.75)` petals, centre dot, gems from rank 8 (`rank-6`), gold at 11 | `ink`, `inkSoft`, `vermilion` petals (gold at Master), `gold` gems, `paperRaised` centre | MasteryHeader 28 decorative; Ceremony 120 (rank-up label "Rank sigil: <index>", hours ladders named by the achievement) |
| Medal (`medal.ts`) | `tier` 1..4, `glyph` (clock hourglass flame sun calendar tree flag star key), optional `label` digits (max 5, seven-segment strokes from `digits.ts`), `locked` | viewBox 100x100: coin with inner disc, rays for tier 3 (12) and 4 (16), glyph path scaled, optional digits; locked = muted | metals are hard-coded `METALS` (`medal.ts:30-35`: bronze `#c98a4b`, silver `#c9ced4`, gold `#e0be4a`, red-gold `#f0d36a`, edges); other colours from the palette | Home NextAchievements 44 locked (no label); Ceremony 120 (named); `features/achievements/Medal.tsx` (out of scope) |
| Flame (`flame.ts`) | `days` | viewBox 100x100: outer flame; level 2 (7+ days) adds a gold mid layer, level 3 (100+) a core, level 4 (1000+) gold flame with 3 sparks | `vermilion`, `gold`, `ink`, `paperRaised` | ChainBadge 28 (header) and 56 (Home panel), labelled `home.chain.flame`; Ceremony STREAK 120 |
| HourMosaic (`HourMosaic.tsx`, `mosaic.ts`) | `{cells[], total 10000, goals[]}`, `label`, `table{caption,goal,hours}` | `canvas` 100 columns x 100 rows, 6 px cells + 1 px gap = 699x699, `role=img` + `aria-label`; redraws on data or palette change with one `fillRect` per cell (10,000 calls, colour changes batched); empty cells `palette.line`; plus an `sr-only` table of hours per goal | `goals[i % 8]`, `line` | MosaicTab only |
| TreeGraph (`TreeGraph.tsx`, `graphModel.ts`, `treeLayout.ts`) | `nodes[{id,parentId,title,targetMin,creditedMin}]`, `label`, `describe(n)`, `focusId`, `onFocusNode`, `height` 520, `sessionKey`, `toggleLabel`, `resetLabel` | React SVG `role=tree`: d3-hierarchy tidy tree, depth runs left to right (`COL=230`, `ROW=32`, `RADIUS=12`, label font 20 user units, badge font 15, `UNIT_PX=11.5`, `LABEL_UNITS=21`); depth <= 2 expanded, deeper subtrees behind a `+N` badge (`role=button`, `data-testid=tree-more-<id>`); node = circle with a jade progress ring (`tree-ring`) and truncated title (latin 1 unit, CJK 2 units); wheel zoom (0.3..4), drag pan (swallows the click after a pan for 500 ms), two-pointer pinch, fit scale clamped to [0.6, 1.25], Reset view button (`graph-reset`), keyboard (arrows, Home/End, Enter/Space focus, Right/Left expand/collapse), expansion remembered per `sessionKey` for the renderer's life | CSS variables directly: `--line --focus --paper-raised --jade --ink --line-strong`; text uses the inherited UI font (no `font-family` set) | GraphTab only (`GraphTab.tsx:33-55`) |

### 9.3 Tests that pin the visuals

`visuals/components.test.tsx` (wrappers have `img` roles by label; `readPalette` reads `--gold` with fallbacks; mosaic table; tree click and Enter call `onFocusNode`, wheel/drag changes the `translate`, `tree-ring` count), `treeGraph.test.tsx` (default depth <= 2 and `+2` badge on `tree-more-b`; expand, collapse, per-session memory; truncation with `…` and full title in `<title>`; arrow-key movement; Reset view; pinch; labels stay inside a 656 px viewport using `tx + k*(nx + 20 + 21*11.5) <= 656`, i.e. the constants `r+8`, `LABEL_UNITS=21`, `UNIT_PX=11.5`; badge `pointerdown` is `preventDefault`ed), `graphModel.test.ts`, `layout.test.ts`, `layout.perf.test.ts`, `bonsai.test.ts` (determinism, <= 1200 segments, <= 30 blossoms, <= 40 `<path>`, monotonic growth, gold at 10,000), `medal.test.ts` (valid XML for every tier x glyph x locked, digits stay inside the inner disc, 12 distinct sigils, flame grows), `mosaic.test.ts` (one `fillRect` per cell in grid order, colour batching with `p.line` for empty cells, `mosaicSize` of a 4-column geometry is 23x17, a full 10,000-cell mastery draws 10,000 rects and sets the fill style once).

### 9.4 What replacing a visual with pixel art touches

`Markup` (`Svgs.tsx:16-24`) is the single injection point for the four SVG visuals, so a pixel-art version can keep the same component names and props and change only the builder (a canvas or `image-rendering: pixelated` SVG of `rect`s). Constraints seen above: labelled versus decorative semantics, `size` is a square, no canvas allowed in celebration dialogs under Reduce Motion (CEL-04), no `role=img` in Quiet text beats, deterministic output for the same seed, and the palette hook limitation. `HourMosaic` and `TreeGraph` are separate components with their own tests.

---

## 10. Where the Pixel Quest mockups meet this code

The mockups (`D-pixel-quest/home.png`, `mastery.png`, `achievements.png`) are fixed 1280x800 compositions: HUD row y 0-88 on every screen, a left JRPG menu (208 px wide), a content area, and a bottom bar (y 704-792) with START practice, node chip, elapsed, mode, pause/stop and three goal chips. The current app is a left sidebar + header timer + scrolling `main`.

### 10.1 Region to seam

| Mockup region | Today's seam | Gap |
|---|---|---|
| HUD (hero, `AI LV 16`, 33-pip XP bar, practice level, other masteries, streak, tents, Steam LED) on every screen | Header slot mechanism (`features/*/header.tsx`, sorted by path, rendered at the right of the header); existing slots: chain badge, Steam dot | A new Shell layout region; data: `HeaderView.chain\|best\|tokens`, `masteryCard.rolledSec\|rank`, `useSteamStatus`. Missing: which mastery is "the hero" (no field; candidates `prefs.lastNodeId` -> root, the running timer's node, `homeView.continue`), all-time hours for Practice LV (only in `statsView().totals.allSec`, `core/views/log.ts:69`), level maths `floor(sqrt(hours))` (new pure helper) |
| JRPG menu | `Shell.Sidebar` + `NAV_ITEMS` | Keys 1-8 and arrow navigation are new (the only global shortcuts today are Space for the timer and Cmd/Ctrl+N on the mastery page); `h1` and `nav-<route>` ids must stay |
| Bottom bar (START, node chip, elapsed, mode, pause/stop, goal chips) | `TimerBar` (+ `NodePicker`, `Select`) | Position moves from header to bottom (combobox list opens downward, toast region and celebration region collide with it, see 11). Chips: NEXT LV (derive from `rolledSec`), NEXT RANK (`rank.remainingSec`), NEXT ITEM (`nextAchievements[0].progress.threshold - value`, seconds for hour ladders) |
| Camp vignette (campfire with 7 lit logs and 17 ghost logs to best 24, tent with bedrolls, signpost "Journeyman 227 h") | `ChainPanel` data (`header.chain`, `best`, `tokens`) | Art only; data exists |
| Quest log (3 quests, meter, START arrows) | `TodayPlan` + `PlanRow` | Keep ids `plan-*`; visuals change; day ring block with a bonus lap needs `day.sec/targetSec` (available) |
| Overworld (12 regions, hero at 4.092, fog, true-scale strip, pace sentence, 3 horizon bars) | `MasteryCards` rank text; `RANKS` | New component; data: `rank.index + rank.fraction`, `rank.remainingSec`, `pct`, `nextRankEtaDays` (null while the projection is not ready; the sentence "around 19 Apr 2028" needs a date from `ctx.now()`) |
| Character sheet (hero, gear by rank band, LEVEL/RANK/MASTER bars, credited hours, "11.4 days nonstop") | `MasteryHeader` | `MasteryView.creditedSec` exists and is unused; outfit bands are rank-index maths |
| Skills window (6 skills with levels, bars, percents, total) | depth-1 rows of `treeView` | Real data is N branches: the AI template has 8, the demo world 6, a node can have up to `MAX_CHILDREN` 100; needs scrolling or paging |
| Node window (Outline tab + Graph and Mosaic tabs) | `Outline`, `GraphTab`, `MosaicTab` | Mosaic as a fog-of-war map = new drawing over `mosaicView.cells` |
| Edit window (name, why, 8 swatches, 40-block allocation bar, Fill/Distribute, PLAN) | `NodePanel` | The mock omits: target editor, note (non-root), done switch, plan list, Start timer here, Add manual time, Add benchmark, Move under, Archive, Delete, benchmark flags. All must stay reachable |
| Onboarding, Results, celebrations, dialogs | not mocked | Need the same skin through `Dialog`, `Button`, `Field`, `ProgressBar`, `Ring` |

### 10.2 Numbers the mockups show that no view supplies today

Level and XP pips, practice level, credited hours on the sheet, skill levels and "hours to next level", the bonus lap beyond 100 % of the daily target, "NEXT ITEM 66 h" (derivable), the pace date sentence, time equivalents ("11.4 days nonstop"). Each is arithmetic on existing view fields, but a new pure builder in `src/core/views` (90 % line / 85 % branch gate) is the repo's convention for derived numbers, plus new en/zh keys with `check:i18n` parity and copy-lint, and a glossary decision for "level", "XP", "quest" (not in PLAN 9).

### 10.3 Skins (Card Album, Guild Forge, Summit) against the current seams

What a skin can change with no structural work: CSS tokens (all colours, `--font-*`, `--radius`, `--shadow`) and the `Palette` that the four SVG builders and `HourMosaic` read. What it cannot: layout, component structure, icons, the Shell regions, the bonsai/sigil/medal/flame art (unless builders are made skin-aware), `TreeGraph` drawing. Prerequisites found in code: `usePalette` must also watch the skin attribute; `tokens.css` is parsed by A11Y tests with fixed block names (a skin file needs its own tests or a test that iterates skins); node colours are stored as hex (`PAPER_PALETTE.goals`) so a skin must map or re-render them, not rewrite stored values; `METALS` and Confetti colours are not tokenised. The v1 look is preserved at git tag `design-v1-paper-ink` (branch `design/v1-paper-ink`, commit `2d95177`, which is also the current HEAD) and in `docs/design/v1-paper-ink/` (its README suggests shipping it as a "Classic" skin).

---

## 11. Risks (most important first)

1. **Fixed 1280x800 composition versus a scrolling, resizable, zoomable app.** `main` is the only scroller (`Shell.tsx:87`); window min is 960x640; UI scale 80-200 % uses Electron zoom (CSS viewport down to 640x400 at 200 %) and rem scaling (possible double scaling, UNVERIFIED); `Dialog` has no max height or overflow. The mockups show demo-sized content; real content volumes are larger (8 AI branches, up to 100 children per node, 1000 nodes per mastery, 24 plan blocks a day, 3 to N masteries, zh text longer than en). Every "window" needs an inner scroll or paging plan, and an integer-scale strategy (spec: 4x at 1280, 3x at 960).
2. **Tests and e2e that pin DOM, ARIA, copy and even source text.** Highest-impact ones: one `progressbar` per plan block and per Results path row; `rest-pip` count equals the cap; `timer-node` must stay a typed-into combobox input and `timer-mode` a native select with values `sw/15/25/45/60/90/custom`; exactly one `treeitem` set in the Outline and `role=tree` named "Goal graph"; the sidebar `h1` and a `<main>` with children; no `canvas` anywhere in a celebration under Reduce Motion and no `role=img` in Quiet text beats; `mastery-card-<id>` duplicates across routes (Playwright `getByTestId` locators are strict, so a HUD copy of `timer-elapsed`, `timer-stop`, `plan-*`, `results-*` or a second `app-header` would fail the e2e; HUD elements need their own ids); `data-*` attributes on the inner ceremony div; `border-line` banned in nine source files and `border-line-strong` required near `node-color-` in `NodePanel.tsx`; `tokens.css` regex-parsed with fixed block selectors. Appendices A and B list all of them. A skin that changes tokens must keep `ink-soft >= 4.5`, `line-strong >= 3` etc. on all three surfaces in each theme.
3. **Pixel fonts are not installed and cannot load at runtime.** Only Inter, Noto Sans SC and JetBrains Mono ship (`package.json`, `main.tsx:1-3`); CSP `font-src 'self' data:`; `package.json` and the lockfile are frozen by convention; Pixelify Sans, Jersey 10, Press Start 2P and Silkscreen must be added as bundled assets with credits (`features/about/credits.ts`; PLAN 8.3 says no third-party art ships, and game-icons.net is CC BY 3.0 and needs a credit line). Pixel fonts lack zh glyphs and probably `▾ ▸ ⚑ › ×` (UNVERIFIED), so zh and symbol fallbacks apply; the spec itself notes Pixelify at 16 px smeared numerals and keeps zh at 16 px or more. The user's "clearer text and numbers" ask lands on the type scale in 1.5 (most numerals are 12-14 px grey).
4. **Skin repaint and hard-coded colours.** `usePalette` listens only to `data-theme` and the OS scheme; `METALS` (`medal.ts:30-35`) and Confetti colours are hex literals; the Mosaic colours by branch index not node colour; node colours are stored hex from `PAPER_PALETTE.goals`. A runtime skin switch would leave canvases and SVG strings stale unless these are fixed. The same builders feed the Steam achievement icons, store capsules and app icon through `scripts/gen-assets.mjs` and `gen-store-art.mjs` (9.1), so editing them in place changes shipped art.
5. **TreeGraph text metrics are estimates.** Label width = units x 11.5 at 20 px font (`TreeGraph.tsx:26-30`) and a test hard-codes it; a pixel or wider font shifts badge position and the fit calculation. The graph was retuned in the last commit (`2d95177`).
6. **New data, new copy.** HUD and overworld need a "hero mastery" rule, all-time hours, level maths, bonus ratio, pace date; they belong in pure `src/core/views` builders under the coverage gate. Computing `homeView` on every route adds `computeMetrics` (about 32 ms at 20k sessions, `docs/dev/PERF.md`) per document change and `useDerived` memoises per hook instance, so Home plus a HUD would compute it twice (and `homeView.plan` is already computed and unused). New strings need en/zh parity and must pass copy-lint ("grind", "missed", "overdue" and the zh list); `QUEST COMPLETE`/`LEVEL UP` style banners must stay celebratory-at-the-end only.
7. **Placement collisions.** Celebration region `top-16` (64 px) overlaps a 88 px HUD; toast region `bottom-4 right-4` overlaps the goal-chip area of a bottom bar; the combobox list opens downward and would leave the window from a bottom bar; Dialog z-index (50) is below toasts (60) and celebration toasts (55).
8. **Idle CPU and memory budgets.** Measured 0.57 % of one core and about 455 MB RSS against 3 % and 600 MB (`docs/dev/PERF.md`). Large HiDPI canvas layers (fog, camp scene, sprites at devicePixelRatio 2) and any non-paused animation (campfire 2 fps, hero bob) eat both; spec says CSS `steps()` and paused when hidden. Existing animation code is only the 1 s timer tick while running, Planting (1.8 s), Confetti and CSS fade.
9. **Function loss by omission.** The mockups drop controls (mode presets and custom countdown, target editor, move, archive, manual time, benchmarks, Continue, FirstRun, next achievements on Home). The brief requires every function to stay reachable; the in-scope function list is 2.3, 3.3, 4.3, 5.3, 6.3 and 8.3.
10. **Smaller facts worth knowing.** `Planting` seeds the bonsai with the typed name while every other view seeds with the mastery id, so the planted tree is not the one shown afterwards; the rank-up sigil label uses the rank INDEX ("Rank sigil: 3") rather than the name; `home.chain.none` and other keys are unused; two `useUnits`/`useFmt` helpers duplicate each other; `Wizard` and `Confetti` ignore an explicit Reduce Motion `off`; the Mosaic canvas is scaled by CSS without `image-rendering` so it is smoothed today.

---

## Appendix A. data-testid inventory (non-test source)

Format: id (element or role) `file:line`. Ids built with `<...>` are templated. Tests that assert them are in the feature sections.

Shell and shared (`app/`, `ui/`, `visuals/`): `app-header` `Shell.tsx:78`; `nav-<route>` `Shell.tsx:43`; `header-slots`, `dialog-hosts` `hosts.tsx:33,45`; `page-loading` `router.tsx:18`; `toast-region` `Toast.tsx:96`, `toast`, `toast-undo` `:46,55`; `live-polite`, `live-assertive` `LiveAnnouncer.tsx:27,30`; `error-boundary` `ErrorBoundary.tsx:19`; `progress-fill` `ProgressBar.tsx:29`; `ring-arc` `Ring.tsx:42`; `bar-segment-<id>` `HatchedBar.tsx:30`; `confirm-dialog|cancel|ok|input` `ConfirmDialog.tsx:53,56,63,78`; `duration-input|unit|echo|hint` `DurationField.tsx:107,120,136,143`; `tree-focus` `TreeGraph.tsx:290`, `tree-ring` `:305`, `tree-more-<id>` `:327`, `graph-reset` `:379`; `steam-dot` `settings/header.tsx:23`.

Home: `page-home` `index.tsx:74,76`; `first-run` `:18`; `first-start` `:25`; `home-chain` `Sections.tsx:20`; `at-risk-hint` `:34`; `home-ring` `:52`; `home-continue` `:85`; `continue-path` `:92`; `continue-start` `:98`; `mastery-card-<id>` `:129`; `home-masteries` `:167`; `home-achievements` `:182`; `next-achievement-<key>` `:191`; `today-plan` `TodayPlan.tsx:99`; `plan-totals` `:109`; `plan-add` `:115`; `plan-empty` `:124`; `plan-all-done` `:130`; `plan-block-<id>` `:20`; `plan-status-<id>` `:35`; `plan-start-<id>` `:54`; `plan-done-<id>` `:70`; `chain-badge` `ChainBadge.tsx:43`; `chain-days` `:49`; `rest-pips` `:21`; `rest-pip` `:29`.

Masteries: `page-masteries` `index.tsx:35`; `mastery-new` `:40`; `masteries-empty` `:47`; `mastery-card-<id>` `MasteryCard.tsx:20`; `mastery-open-<id>` `:28`; `mastery-archive-<id>` `:52`; `mastery-delete-<id>` `:60`.

Mastery: `page-mastery` `Workspace.tsx:78,111`; `mastery-title|rank|hours` `MasteryHeader.tsx:38,43,45`; `node-add` `Outline.tsx:123`; `node-row-<id>` `:141`; `node-over-<id>` `:181`; `node-panel` `NodePanel.tsx:128`; `node-title` `TitleInput.tsx:54`; `node-target` `:61`; `node-target-save` `:63`; `node-target-fixed` `:141`; `node-note` `:95`; `node-color-<i>` `:173`; `node-done` `:188`; `node-start-timer` `:201`; `manual-entry-open` `:211`; `benchmark-add` `:219`; `node-archive` `:231`; `node-delete` `:238`; `alloc-summary|over|fill|distribute` `PanelAllocation.tsx:90,98,107,115`; `flag-<id>` `:125`; `node-plan` `PanelPlan.tsx:29`; `node-plan-<id>` `:38`; `schedule-this` `:69`; `node-move` `MovePicker.tsx:43`; `node-move-go` `:51`; `mosaic-empty` `MosaicTab.tsx:34`; `delete-dialog|cancel|confirm|mode-reassign|mode-cascade|confirm-input` `DeleteNodeDialog.tsx:55,58,65,87,100,118`.

Onboarding: `page-onboarding` `index.tsx:14`; `new-mastery-dialog` `host.tsx:26`; `onboarding-form|name|short|stripped|more|options|plant` `Wizard.tsx:131,140,155,159,213,224,295`; `onboarding-template-<id>` `:184`; `onboarding-prior|why` `:251,261`; `onboarding-pace-<p>` `:278`; `onboarding-planting|skip` `Planting.tsx:34,40`; `onboarding-preview` `TreePreview.tsx:23`; `preview-root` `:28`; `preview-<key>` `:38`.

Timer: `timer-bar` `TimerBar.tsx:262`; `timer-node` `NodePicker.tsx:52`; `timer-mode` `:271`; `timer-custom` `:280`; `timer-elapsed` `:294`; `timer-resume|start|pause|stop` `:303,309,316,323`; `timer-prompt` `Prompts.tsx:48`, `prompt-keep|stop-now|stop-at|time` `:56,61,65,82`; `timer-goal` `:100`, `goal-keep|stop` `:105,108`; `timer-slept` `:151`, `slept-resume|ok` `:160,169`; `timer-recovered` `:183`, `recovered-ok` `:187`; `timer-missing` `:199`, `missing-add|dismiss` `:207,215`.

Results: `results-screen` `index.tsx:51,83`; `results-line` `:86`; `results-path-<nodeId>` `:99`; `results-chain` `:136`; `results-rank` `:149`; `results-plan` `:36`; `results-moments` `:158`; `results-moment` `:162`.

Celebrations: `celebration-host` `CelebrationHost.tsx:224`; `achievement-toast|celebration-toast` `BeatViews.tsx:46-48,51`; `rank-up-dialog` `:149`; `celebration-skip` `:151`; `celebration-why` `:185`; `confetti` `feel/Confetti.tsx:56`.

Other `data-*` attributes: `data-status` (plan-block), `data-full` (rest-pip), `data-seconds` (timer-elapsed), `data-hatched`, `data-tone` (toast), `data-active` (combobox option), `data-autofocus` (Dialog focus target), `data-beat data-kind data-tier data-presentation data-gold data-dim`; on `html`: `data-theme`, `data-reduce-motion`, `data-ready`, `lang`.

## Appendix B. Role, name and text queries the in-scope tests rely on

`heading` "Archived" (masteries); `progressbar` (single within a plan block, within a Results path row, all within `home-achievements`, "Countdown progress"); `img` named "57 min of 30 min" (Results ring), "Benchmark: First 100" (Outline row), `/Hour mosaic, 5 credited hours/`, `/Rank sigil/`, `/Chain flame/`, the achievement name (hours ceremony); `tab` "Graph", "Mosaic", zh "大纲" "导图" "小时方格"; `tree` "Goal graph" with `treeitem` `/^Computer Science/`; `treeitem` last/first of the Outline; `table` "Goals with practice and target", "Credited hours by top-level goal"; `link` "Back to Masteries"; `dialog` containing the node title; `listbox` / `option` (timer picker); `alert` (invalid prior hours); `getByLabelText` "Mode", "Time you stopped"; `listitem` x3 in `node-plan`; text exact: "Planned", "Done", "In progress", "Unarchive", "Nothing here yet.", "Nothing planned today. Add a block if it helps.", "Practise 15 minutes today and the flame stays lit", "0 h of 10,000 h", "Prior experience: 2 h", "and 1 more block", "First 100 (100 h)" (substring), "Hours you already have. They raise your rank, nothing else.", "10,000 h", "1,000 h", "1,500 h", "1,000 小时", `我想成为`, `大师`, "今日计划", "已计划", "Nothing to show yet", "Progress only", "3 minutes of practice", "Unlocked: <name>", "You reached Apprentice", "things worth noting", "+12 min. Plan: 2 of 3 blocks", "+1 h 15 min", "Daily target reached"; `queryByText('Linear algebra', {selector:'span'})` (the Outline row title is a `span`, and no other `span` may hold that text when its branch is collapsed).
