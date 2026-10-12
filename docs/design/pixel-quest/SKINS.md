# Pixel Quest HD: skin contract

Status: design only, no source file changed. Companion of `DESIGN-SYSTEM.md` (read its sections 2 to 6 first). Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07, revised after the independent review (token cascade, unbuilt skin ids; see `IMPLEMENTATION.md` "Review decisions").

The product owner chose Pixel Quest as the main design and wants Summit (B), Card Album (E) and Guild Forge (F) added later as **skins**. This file fixes the contract now so those skins plug in **without editing pages**: a device pref, `html[data-skin]` tokens, a `SkinProvider`, and the smallest set of skin parts that still lets B, E and F differ in shell placement, pictures and metaphors. Specs: `../v2-proposals/specs/B-summit.md`, `E-card-album.md`, `F-guild-forge.md` (samples next to them). Evidence for the grain and type decisions that the `pixel` skin owns: `DESIGN-SYSTEM.md` section 9.

## 中文摘要

- **做法**：先把 Pixel Quest 做成第一个皮肤（`pixel`，默认），页面只从一个门面文件（`skins/parts.tsx`）里取“皮肤部件”，不直接引用任何一种画法。以后加 Summit、Card Album、Guild Forge 只需要新增 `skins/<id>/` 文件夹和一行注册，**不改任何页面**。
- **偏好**：设备偏好 `skin`（默认 `pixel`）和 `readableText`（易读文字）；`schema.ts` 里默认值只能放在存盘用的 `DevicePrefsSchema` 上，不能放进共享的 `prefsShape`（否则每次 `prefs.update` 都会把皮肤重置；必填无默认则老的 `device.json` 全部作废，已用 zod 4.6.5 验证）。已知但还没做出来的皮肤 id（比如存盘里是 `summit`）一律按 `pixel` 处理（`BUILT_SKINS` 和 `resolveSkin`）：属性、缩放、Electron zoom、部件都用同一个结果，存盘的值保持不动，以后做出来了自动恢复。
- **15 个部件**：`ShellFrame`、`Panel`、`Icon`、`MasteryPortrait`、`HomeScene`、`RankTrack`、`StreakEmblem`、`RestTokens`、`DayRing`、`AchievementItem`、`AchievementWall`、`BranchMark`、`CelebrationArt`、`MosaicPainter`、`GraphNode`。每个都只收“视图模型”（纯数据）和回调，不碰数据层；缺哪个就退回到文字加表格的后备实现（同时也是无障碍所需的表格替代）。
- **令牌与层**：像素色板在 `tokens.css` 的三个**无层**块里（特异性最高 0,2,0），所以其他皮肤的令牌块也必须是**无层**的，选择器必须比它们高：`html:root[data-skin='<id>']`（0,2,1）、`html:root[data-skin='<id>'][data-theme='dark']` 以及暗色媒体查询里的 `html:root[data-skin='<id>']:not([data-theme='light'])`（都是 0,3,1）。原来写的 `html[data-skin='<id>']`（0,1,1）会输给 `:root[data-theme='dark']`（0,2,0），暗色皮肤就永远是像素配色；放进 `@layer` 更会输给所有无层规则。皮肤的**规则**（不是令牌）放进 `@layer skin`（声明在 Tailwind 各层之后）。测试 SKN-12b 检查这一点。
- **不同皮肤的缩放**：`SKIN_META[id].grain` 说明是 `pixel`（整数档缩放）还是 `smooth`（沿用现在的 rem 缩放）；主进程据此决定要不要把 Electron zoom 固定为 1。
- **经典皮肤**：v1 纸墨风格（git tag `design-v1-paper-ink`）可以作为 `classic` 皮肤回来：现有的组件和 `visuals/*` 本来就要为 Steam 图保留，正好当作它的部件。

## 1. What exists today and what is missing

Seams that already carry a skin (from `maps/shell-ui.md` 12): the token names in `tokens.css` and the Tailwind `@theme` mapping; `Appearance` and `applyAppearance` (the only writer of `<html>` attributes); the class strings of the 17 `ui/` components; the glob-discovered header slots and dialog hosts (`app/hosts.tsx`); the SVG `Palette`; `Confetti` colours; the audio cue table.

Missing, and added by this contract:

| Missing seam | Added |
|---|---|
| a preference for the look | `skin` and `readableText` in `DevicePrefs` (section 2) |
| a place for skin code, tokens and fonts | `src/renderer/src/skins/<id>/` (section 5) |
| a way for a page to ask for a picture | the facade `skins/parts.tsx` with 15 dispatchers (section 4) |
| a layout seam | `ShellFrame` receives the shell's pieces instead of owning them (section 6) |
| a repaint when the skin changes | `usePalette` observes `data-skin`; sprites use CSS variables (section 7) |
| a card primitive | `Panel`, replacing about 300 raw `rounded-xl border bg-paper-raised` sites (section 4.2) |
| per-skin scaling rules | `SKIN_META[id].grain`: `pixel` uses the integer grain engine, `smooth` keeps the rem scale |

## 2. Preferences and appearance plumbing

### 2.1 Pure shared module (new, no react, no node, no clock)

```ts
// src/shared/skins.ts
export const SKINS = ['pixel', 'summit', 'card-album', 'guild-forge', 'classic'] as const
export type Skin = (typeof SKINS)[number]
export const DEFAULT_SKIN: Skin = 'pixel'
export const isSkin = (v: unknown): v is Skin => typeof v === 'string' && (SKINS as readonly string[]).includes(v)
/** The skins whose folder exists. Each skin's S-x1 task appends its id here (one line); the renderer's `availableSkins()` must equal it (SKN-04b). */
export const BUILT_SKINS: readonly Skin[] = ['pixel']
/** The skin to USE for a stored, hashed or typed value: unknown and not-yet-built ids resolve to the default. The stored value itself is never rewritten. */
export const resolveSkin = (v: unknown, built: readonly Skin[] = BUILT_SKINS): Skin =>
  isSkin(v) && built.includes(v) ? v : DEFAULT_SKIN

/** Static facts every layer needs before a skin module is loaded (main decides zoom, the renderer decides scale and theme). */
export const SKIN_META: Record<Skin, { grain: 'pixel' | 'smooth'; themes: readonly ('light' | 'dark')[] }> = {
  pixel: { grain: 'pixel', themes: ['dark'] },
  summit: { grain: 'smooth', themes: ['light'] },
  'card-album': { grain: 'smooth', themes: ['dark'] },
  'guild-forge': { grain: 'smooth', themes: ['dark'] },
  classic: { grain: 'smooth', themes: ['light', 'dark'] }
}
```

Ids may be listed before the skin ships. `BUILT_SKINS` says which folders exist (the renderer's `availableSkins()` must equal it, test SKN-04b) and Settings offers only those. **Every consumer calls `resolveSkin`**: main (Electron zoom and window background), `appearanceFromPrefs` (`data-skin`, the grain engine), `SkinProvider` and Settings. Without it a stored `summit` that has no folder yet would write `data-skin='summit'` (no CSS matches, so the pixel parts render unstyled) while main zooms by `uiScale` on top of a layout that is already pixel-sized: an unstyled, double-scaled screen. With it the stored id resolves to `pixel` everywhere at once and `device.json` keeps `summit`, so a later build that ships the skin restores the choice (test SKN-02b).

### 2.2 Edit list (verified against `maps/tests-tooling.md` section 7)

| # | File | Change |
|---|---|---|
| 1 | `src/shared/types.ts` | `DevicePrefs` gets `skin: Skin` and `readableText: boolean` (additive; log in `docs/dev/contract-log/<task>.md`; `contract.test.ts:309-321` lists the exact type) |
| 2 | `src/shared/schema.ts` | see 2.3 |
| 3 | `src/main/persistence/files.ts`, `src/renderer/src/data/mirror.ts`, `src/renderer/src/dev/memoryTransport.ts` | `skin: DEFAULT_SKIN`, `readableText: false` in the three default literals (keep equal); `data.mirror.test.ts:49-61` literal too |
| 4 | `src/main/persistence/prefs.ts` | optional: drop an unknown stored `skin` before `safeParse` so the rest of the prefs survive a downgrade |
| 5 | `src/renderer/src/app/appearance.ts` | `Appearance.skin?` and `readableText?` (optional so `app.test.tsx:144,148` still compile); `applyAppearance` sets `data-skin` (the resolved skin), `data-readable`, `data-hidden`, writes `--ui-scale` through the grain engine when `SKIN_META[resolveSkin(skin)].grain === 'pixel'`, and writes `data-tier`; `appearanceFromHash` accepts `skin`, `readable`, `grain` only in demo and dev (shots and axe) |
| 6 | `src/renderer/src/data/appearance.ts`, `main.tsx`, `dev/devTransport.ts` | pass the new keys (without it `?demo=1&skin=` is overridden by prefs) |
| 7 | `src/main/index.ts:190`, `src/main/app/window.ts:84-99`, `General.tsx:12-16` | the zoom factor is `zoomFor(prefs.skin, prefs.uiScale)`: `1` when the resolved skin is a pixel skin, else `prefs.uiScale` (ends the double application, R1). `General.tsx` sends the same factor to `system:setZoom` from the first wave on (IMPLEMENTATION R0a), so no wave between R0 and the Settings page double-scales |
| 8 | `src/renderer/src/visuals/usePalette.ts:11` | `attributeFilter: ['data-theme', 'data-skin', 'data-readable']` (R9) |
| 9 | `General.tsx` + both `settings.json` | `Select` `settings-skin` (labels per skin, en and zh) and `Switch` `settings-readable`; the theme select is disabled with a hint when `SKIN_META[skin].themes` has one entry |
| 10 | `scripts/shot.mjs`, `tests/a11y/run-axe.mjs`, `scripts/seed-save.mjs` | `--skin`, `--grain`, `--readable` options (hash params) |
| 11 | `tests/a11y/tokens.contrast.test.ts` | generalise the parser: one `readSkinTokens(skin, theme)` per skin and theme in `SKIN_META` |

### 2.3 The two zod traps (verified with the repo's zod 4.6.5)

```ts
// src/shared/schema.ts
const prefsShape = {
  /* existing keys */
  skin: z.enum(SKINS),            // NO default here: the prefs.update patch schema derives from this shape
  readableText: z.boolean()
}
export const DevicePrefsSchema: z.ZodType<DevicePrefs> = z.strictObject({
  deviceId: id,
  ...prefsShape,
  skin: z.enum(SKINS).default(DEFAULT_SKIN),   // the later key wins: only the stored form has a default
  readableText: z.boolean().default(false)
})
```

* A `.default()` inside the shared `prefsShape` is injected into every `.partial()` patch, so `updatePrefs({ theme: 'dark' })` would reset the stored skin.
* A required key with no default makes every existing `device.json` fail the strict parse, and `loadPrefs` writes defaults over the file (language, theme, scale, volume lost).
* No migration mechanism exists for `device.json`; none is needed with the default above. `repository.ts` is at 446 of 450 lines, so do not touch it; no IPC channel changes (`prefs.update` already carries `Partial<DevicePrefs>`).

## 3. Skin definition, parts, view models

### 3.1 Definition

```ts
// src/renderer/src/skins/types.ts
import type { ComponentType, ReactNode } from 'react'
import type { Skin } from '@shared/skins'

export interface SkinDefinition {
  id: Skin
  /** CSS custom properties the painters read (names only; values live in the skin's tokens.css and follow data-theme). */
  paletteVars: readonly string[]
  /** Lazy CSS: tokens, @font-face, @layer skin rules. The default skin's CSS is in the main bundle (no flash). */
  styles?: () => Promise<unknown>
  /** Any part left out falls back to the base part (text plus table). A skin can therefore ship as tokens and fonts first. */
  parts: Partial<SkinParts>
  feel?: { confetti?: readonly string[] }
}

export interface SkinParts {
  ShellFrame: ComponentType<ShellFrameProps>
  Panel: ComponentType<PanelProps>
  Icon: ComponentType<IconProps>
  MasteryPortrait: ComponentType<MasteryPortraitProps>
  HomeScene: ComponentType<HomeSceneProps>
  RankTrack: ComponentType<RankTrackProps>
  StreakEmblem: ComponentType<StreakEmblemProps>
  RestTokens: ComponentType<RestTokensProps>
  DayRing: ComponentType<DayRingProps>
  AchievementItem: ComponentType<AchievementItemProps>
  AchievementWall: ComponentType<AchievementWallProps>
  BranchMark: ComponentType<BranchMarkProps>
  CelebrationArt: ComponentType<CelebrationArtProps>
  MosaicPainter: ComponentType<MosaicPainterProps>
  GraphNode: ComponentType<GraphNodeProps>
}
```

Rules every part obeys (enforced by tests, section 9): props are **view models and callbacks only** (no `useCore`, no `useDerived`, no data hooks, no IPC); every part that draws data also renders its table alternative (visible behind a `Table` button or `sr-only`) through the shared `DataTable`; pictures are decorative (`aria-hidden`) or `role="img"` with a label; text never sits directly on a canvas (a solid chip carries it); colours come from CSS variables (`var(--pq-*)` style names the skin declares) so a skin or theme switch needs no redraw for SVG parts and one repaint for canvases; no `Math.random()` or clock in render (seeded `rng` from `visuals/svg.ts`).

### 3.2 View models (types only, new file `src/shared/questViews.ts`; names follow `maps/data-visuals.md` section 4, final fields are owned by the data wave)

```ts
// src/shared/questViews.ts
import type { Glyph, Tier } from './achievementData'

export interface LevelProgress {           // level = floor(sqrt(rolled hours)); level L spans 2L + 1 h
  level: number; spanHours: number; intoSec: number; spanSec: number
  litPips: number; partial: number          // whole hours into the level, fraction of the next pip (0..1)
  xpInto: number; xpSpan: number            // whole minutes: 1 XP = 1 minute
  remainingSec: number; fraction: number
}
export interface OutfitView { tier: 0 | 1 | 2 | 3; nextTier: 1 | 2 | 3 | null; nextAtHours: number | null }  // tier = floor(rank / 3)
export interface RegionView {
  index: number; rankName: string; regionName: string; minHours: number
  reached: boolean; current: boolean; fogPercent: 0 | 25 | 50 | 75
}
export interface HeroView {
  masteryId: string; title: string
  rankIndex: number; rankName: string; nextRankName: string | null; rankFraction: number; remainingToRankSec: number
  level: LevelProgress; outfit: OutfitView
  position: number                           // rankIndex + rankFraction (4.092 of 11)
  rolledSec: number; creditedSec: number; masteryPct: number; color: string | null
}
export interface HudView {
  hero: HeroView | null
  practice: { level: LevelProgress; allSec: number }
  others: ReadonlyArray<{ id: string; title: string; level: number; rolledSec: number; rankName: string; archived: boolean; toNextRankSec: number | null }>
  streak: { days: number; best: number }
  tokens: { count: number; cap: number } | null          // null when Rest Tokens are disabled
  steam: 'ok' | 'mock' | 'down'
}
export interface HomeSceneView {
  hero: HeroView
  day: { sec: number; targetSec: number; bonusSec: number; met: boolean }
  streak: { days: number; best: number; flameLevel: 1 | 2 | 3 | 4 }
  tokens: { count: number; cap: number } | null
  regions: readonly RegionView[]
  paceText: string | null                    // "Journeyman in about 18 months ..." (never the rate)
  goals: { nextLevelSec: number; nextRankSec: number | null; nextItem: { name: string; remainingSec: number } | null }
}
export interface BranchView { id: string; title: string; index: number; color: string | null; level: LevelProgress; rolledSec: number; targetMin: number }
export type ItemState = 'earned' | 'next' | 'locked' | 'hidden'
export interface AchievementItemView {
  key: string; name: string; description: string; tier: Tier; glyph: Glyph; state: ItemState
  progress: { value: number; threshold: number; ratio: number } | null
  earnedOn: string | null; steam: 'sent' | 'waiting' | 'found' | 'in-game-only'
}
export interface AchievementSetView { id: 'hours' | 'water' | 'flame' | 'days'; earned: number; total: number; items: readonly AchievementItemView[] }
```

Pure derivations that only one skin needs (altitude for Summit, place-value stock for Guild Forge, the rank fan geometry for Card Album) are **not** added to core views: they are pure functions of `HeroView` in that skin's `model.ts` (tested there). A skin may add a stated function of existing numbers; it may not add stored data, an IPC channel or a currency.

### 3.3 Part props

```ts
export interface ShellFrameProps {
  title: ReactNode            // the single h1 content (the frame may render it sr-only)
  hud: HudView
  nav: ReactNode              // <nav aria-label> with the eight nav-* links, built by the base Shell
  timer: ReactNode            // <TimerBar/>
  celebrations: ReactNode     // <CelebrationHost/>
  status: ReactNode           // header slots (chain badge, Steam dot)
  children: ReactNode         // the routed page; the frame renders <main> around it
  overlays: ReactNode         // DialogHosts
}
export interface PanelProps { title?: ReactNode; actions?: ReactNode; tone?: 'raised' | 'sunken' | 'plain'; as?: 'section' | 'aside' | 'div'; labelledBy?: string; testId?: string; className?: string; children: ReactNode }
export interface IconProps { name: IconName; size?: 16 | 20 | 24 | 32 | 48; tier?: Tier | 'ui' | 'done'; label?: string }   // label present => role=img, else aria-hidden
export interface MasteryPortraitProps { hero: HeroView; size: 'hud' | 'token' | 'sheet' | 'celebration'; showNextOutfit?: boolean }
export interface HomeSceneProps { view: HomeSceneView; onPickMastery?: (id: string) => void }
export interface RankTrackProps { regions: readonly RegionView[]; position: number; paceText: string | null; trueScalePct: number }
export interface StreakEmblemProps { days: number; best: number; size: 'hud' | 'scene' | 'celebration' }
export interface RestTokensProps { count: number; cap: number; size: 'hud' | 'scene' }
export interface DayRingProps { sec: number; targetSec: number; label: string }
export interface AchievementItemProps { item: AchievementItemView; size: 'slot' | 'detail' | 'mini'; selected?: boolean }
export interface AchievementWallProps {
  sets: readonly AchievementSetView[]; activeSet: AchievementSetView['id']; selectedKey: string | null
  onSelect(key: string): void; onSetChange(id: AchievementSetView['id']): void
  next: AchievementItemView | null; recent: readonly AchievementItemView[]
}
export interface BranchMarkProps { branch: { index: number; title: string; color: string | null }; size?: 'chip' | 'row' }
export interface CelebrationArtProps { kind: 'rankUp' | 'achievement' | 'streak' | 'level' | 'master' | 'planted'; tier: Tier; rankIndex?: number; days?: number; glyph?: Glyph; reduceMotion: boolean }
export interface MosaicPainterProps { cells: readonly MosaicCell[]; branches: readonly MosaicBranchView[]; order: 'square' | 'rows' }  // paints the canvas; HourMosaic keeps the table
export interface GraphNodeProps { node: GraphNodeView; selected: boolean; focused: boolean; hiddenChildren: number }                // SVG group; layout, pan, zoom, ARIA tree stay in TreeGraph
```

`IconName` is a semantic name (`nav.home`, `item.hours`, `region.3`, `ui.close`) mapped once to a game-icons ref in `skins/_kit/icons.ts`; one vendored library serves every skin (CC BY 3.0 credit once). A skin chooses its renderer (pixelated bitmap for `pixel`, plain `currentColor` SVG for the others) and may override a mapping.

### 3.4 Why these 15 and no more

Each row is a place where the specs genuinely differ and nothing else can express it. Everything else (buttons, fields, dialogs, toasts, meters, tables) is **tokens plus the skin CSS layer** (`ProgressBar` and `Ring` keep their DOM; skins style them).

| Part | D Pixel Quest | B Summit (`B-summit.md`) | E Card Album (`E-card-album.md`) | F Guild Forge (`F-guild-forge.md`) |
|---|---|---|---|---|
| `ShellFrame` | left JRPG menu window, top HUD of windows, bottom bar | left glass rail 112 px, top glass pill 60 px | right-edge binder tabs on a leather spine, top bar 60 px | left iron tool rack 96 px, top bar 72 px with a guild crest |
| `Panel` | notched navy window with a title band | navy glass plate (86% opacity) over the panorama | felt-table card or leather binder page | iron plaque or parchment ticket |
| `Icon` | game-icons rasterised to pixel art | game-icons as plain SVG (suggested: line weight for glass) | game-icons as plain SVG (suggested: engraved tone) | game-icons as plain SVG (suggested: embossed brass tone) |
| `MasteryPortrait` | hero sprite by outfit tier (hud, token, sheet) | "LV" pack badge, climber disc, altimeter ruler | hero card with sigil and six stat gems | iron "LV" plate and the masterwork viewer |
| `HomeScene` | camp vignette (fire, hero, tent, signpost) | full-bleed Route Panorama | felt table with the hero card and a ghost card | the anvil scene (furnace, anvil, billet, heat ring, banner) |
| `RankTrack` | overworld road, 12 region tiles, fog | switchback route with 12 camps | fan of 12 rank cards | forging track of 12 stage pictograms |
| `StreakEmblem` | campfire: 7 lit logs, 17 ghost logs | boot-print trail of 24 prints | streak card with 24 gem sockets | the forge fire, 7 coals and 17 ghost coals |
| `RestTokens` | tents with bedrolls | rope coils | gem sockets | clay jars of banked coals |
| `DayRing` | 30 dots plus 15 cyan bonus dots | sun ring with a white bonus arc | ring with a second gold lap | heat-gauge ring with a white-gold lap |
| `AchievementItem` | tier frame (round, hexagon, shield, star) with a pixel glyph | pennant by tier shape | card with a metal frame and flourishes | struck medal (round, hexagon, shield, star-burst) |
| `AchievementWall` | inventory grid plus 111-slot collection map | bunting of 111 pennants plus four bands | binder pages of 4 x 3 cards plus set tabs | guild-hall racks |
| `BranchMark` | skill icon plus biome pattern | ridge flag (six shapes) | gem outline pattern | attribute plate icon |
| `CelebrationArt` | hero with outfit and halo, campfire | summit flag | card flip | struck medal on the anvil |
| `MosaicPainter` | fog-of-war map | topographic sheet | sticker sheet | brick wall |
| `GraphNode` | dungeon rooms (size = sqrt hours) | routes up the peak (width = sqrt hours) | cards joined by red string | blueprint rivets and pipes |

Not parts, because they are the same logic with a different look: timer bar (moves with the frame), dialogs, toasts, tabs (`Tabs` DOM kept), tables, forms. Not a part either: the Steam achievement art (stays on the `visuals/*` SVG builders and `PAPER_PALETTE`, see 8).

## 4. Registry, provider, facade

### 4.1 Registry and provider

```ts
// src/renderer/src/skins/registry.ts
import { DEFAULT_SKIN, isSkin, type Skin } from '@shared/skins'
import pixel from './pixel'                                         // default skin: static import, no flash, no suspense
import type { SkinDefinition } from './types'

const loaders = import.meta.glob<{ default: SkinDefinition }>('./[!_]*/index.ts')   // one lazy chunk per skin, discovered like app/hosts.tsx
export const availableSkins = (): Skin[] => Object.keys(loaders).map((p) => p.split('/')[1]).filter(isSkin)   // must equal BUILT_SKINS (SKN-04b)

export async function loadSkin(id: Skin): Promise<SkinDefinition> {
  if (id === DEFAULT_SKIN) return pixel
  const load = loaders[`./${id}/index.ts`]
  if (!load) return pixel                                             // stored id without a folder, or a failed chunk: never a blank screen
  const def = (await load()).default
  await def.styles?.()
  return def
}
```

```tsx
// src/renderer/src/skins/SkinProvider.tsx
export function SkinProvider({ skin, children }: { skin: Skin; children: ReactNode }) {
  const [def, setDef] = useState<SkinDefinition | null>(skin === DEFAULT_SKIN ? pixel : null)   // only the default skin is synchronous
  useEffect(() => {
    let live = true
    loadSkin(skin).then((d) => live && setDef(d)).catch(() => live && setDef(pixel))
    return () => { live = false }
  }, [skin])
  const value = useMemo(() => def && ({ id: def.id, def, parts: { ...baseParts, ...def.parts }, version: skinVersion(def.id) }), [def])
  if (!value) return <div data-testid="core-loading" aria-busy="true" />                       // the same neutral screen the data loader shows
  return <SkinContext.Provider value={value}>{children}</SkinContext.Provider>
}
export const useSkin = () => useContext(SkinContext)
```

`version` increments on every skin or theme change and is the dependency of canvas painters (`PixelCanvas` repaints when it changes). At startup a non-default skin shows the neutral loading screen until its chunk arrives (about 100 ms, no flash of the wrong skin); when the player switches skins in Settings the previous skin's parts keep rendering until the new one is ready. `App.tsx` wraps `Shell` in `SkinProvider` inside `ErrorBoundary`.

### 4.2 The facade pages import (this is why pages never change)

```tsx
// src/renderer/src/skins/parts.tsx
function dispatch<K extends keyof SkinParts>(name: K) {
  type P = ComponentProps<SkinParts[K]>
  const Dispatcher = (props: P) => {
    const Part = useSkin().parts[name] as ComponentType<P>
    return <Part {...props} />                // exact typing of the spread is settled in the implementation
  }
  Dispatcher.displayName = `Skin(${name})`
  return Dispatcher
}
export const Panel = dispatch('Panel')
export const Icon = dispatch('Icon')
export const HomeScene = dispatch('HomeScene')
/* ... one line per part ... */
```

Pages import `{ Panel, Icon, HomeScene, ... } from '@renderer/skins/parts'` and nothing from `skins/pixel`. ESLint `no-restricted-imports` forbids importing `skins/<id>/**` outside `skins/` (the glob loader is the only door) and forbids `skins/**/parts` from importing `@renderer/data/**` and `@renderer/features/**`.

`Panel` is the one primitive that must reach the 300 raw class sites. Rollout: **phase A** (zero page edits) retargets the existing class combination in the skin layer (`html[data-skin='pixel'] .rounded-xl.border.bg-paper-raised { ... }`) so the look arrives first; **phase B** replaces those strings with `<Panel title=...>` file by file (largest first: `home/Sections.tsx` 39 sites, `Wizard.tsx` 26, `BenchmarkRow.tsx` 23, `BeatViews.tsx` 21), which is what lets B, E and F restructure windows rather than recolour them.

### 4.3 Base parts (the fallback and the accessibility floor)

`skins/fallback/` holds one text-and-table implementation per part: `HomeScene` renders the same numbers as a `<dl>`, `RankTrack` an ordered list with the current marker, `StreakEmblem` the sentence "7 days, best 24", `AchievementWall` a sortable table with "Sent to Steam" tags, `MosaicPainter` the hours table. They are what a skin gets for any part it omits, what jsdom tests render, and the table alternative every picture must also expose. A new skin can ship as tokens plus fonts in one commit and add pictures one part at a time.

### 4.4 MaterialBadge: the one raster part

`MaterialBadge` (the 11 material arts of the ladder) is the one part that uses raster PNG strips instead of path-run SVG: 400+ frames of 64 x 64 art would be megabytes of SVG runs. The strips are baked from token colours by `scripts/gen-pixel-materials.mjs` (reads the prototype in `docs/design/pixel-quest/progression-preview/`; every pixel must be fully opaque or transparent and equal a `--pq-m-*`, sprite or ink token; `--check` fails on any byte difference) into `pixel/sprites/materials/` (not `assets/`, which needs a licence per folder), with the generated manifest `index.generated.ts`. Rules: `image-rendering: pixelated`; sizes are multiples of `--px` (64 art px); `idle` loops the strip and `promotion` plays it once with `steps(n)` (last frame blank, then `onPromotionEnd`); no animation when `reduceMotion` or `quiet` (static base only, and a suppressed promotion reports its end at once); paused under `html[data-hidden]`; decorative layers are `aria-hidden` and ignore the pointer; `art: null` draws an empty ink-outlined socket. The fallback part is text only.

## 5. Where things live and how a skin registers

### 5.1 Files

```
src/shared/skins.ts                    SKINS, Skin, DEFAULT_SKIN, isSkin, SKIN_META          (pure, shared)
src/shared/questViews.ts               view-model types for the parts                          (pure, types only)
src/renderer/src/skins/
  index.ts  types.ts  registry.ts  SkinProvider.tsx  parts.tsx
  fallback/                            base parts (text + table), DataTable
  _kit/                                PixelSprite, PixelCanvas, frames.ts (9-slice), grain.ts (grain engine), icons.ts (IconName -> game-icons), usePaletteVars
  pixel/
    index.ts                           export default defineSkin({ id: 'pixel', paletteVars, parts, styles })
    tokens.css  fonts.css  skin.css    custom properties; @font-face composites; @layer skin rules
    parts/*.tsx                        ShellFrame, Panel, Icon, MasteryPortrait, HomeScene, ...
    sprites/*.ts                       hand-authored matrices (hero, campfire, regions, frames), each file under 450 lines
    icons.generated.ts                 output of scripts/gen-pixel-icons.mjs
    assets/fonts, assets/game-icons    woff2 subsets, OFL texts, SVG sources, CC BY LICENSE
  classic/ summit/ card-album/ guild-forge/     same shape; any directory name except "main"
```

Constraints that shape this: no `@skins` alias (aliases are frozen; use `@renderer/skins/...`), no renderer path containing a `main` directory, 450-line cap per file, strict TS without `any`, `package.json` untouched (fonts and icons are vendored, never new dependencies), and renderer files never import `electron` or `node:*`.

### 5.2 Registering a skin (the whole procedure, no page edits)

1. The id is already in `SKINS`; refine its `SKIN_META` row if the guess is wrong (grain, themes, background) and **append the id to `BUILT_SKINS`**. That one line of `src/shared/skins.ts` is the only shared file a skin edits; it makes the skin selectable and stops `resolveSkin` mapping it to `pixel`.
2. Create `src/renderer/src/skins/<id>/` with `index.ts` (`defineSkin`), `tokens.css`, optional `fonts.css`, `skin.css`, `parts/`.
3. Tokens: the **same token names** as `tokens.css` today, 6-digit hex for every colour the contrast tests read, **unlayered**, with selectors that out-rank the pixel defaults. The pixel palette sits in three unlayered blocks of `styles/tokens.css`: `:root` (specificity 0,1,0), `:root[data-theme='dark']` (0,2,0) and, inside `@media (prefers-color-scheme: dark)`, `:root:not([data-theme='light'])` (0,2,0). A skin written as `html[data-skin='x']` (0,1,1) loses to the two dark blocks, so a dark-only skin would keep the pixel navy; wrapped in a layer it would lose to every unlayered rule (`:root[data-skin='x']` alone is 0,2,0, a tie decided by source order, which lazy loading makes fragile). **The rule**: a skin writes its tokens as
   * `html:root[data-skin='<id>']` (0,2,1),
   * `html:root[data-skin='<id>'][data-theme='dark']` (0,3,1), and inside the dark media query
   * `html:root[data-skin='<id>']:not([data-theme='light'])` (0,3,1),

   each strictly above every pixel block whatever the source order (verified in Chromium for both system schemes, `data-theme` dark, light and unset, and the skin CSS placed before and after the pixel blocks: `tools/cascade-check.mjs`; of the 12 combinations the first draft's `html[data-skin]` form wins 6 (never under a dark theme or a dark system), `:root[data-skin]` alone 9 (it depends on source order), the layered form none, the prescribed form all 12); a single-theme skin gives all three the same values and sets `color-scheme` to its theme. `tests/a11y/skinTokens.ts` exports `skinTokenSelectors(id)` (these three strings) and a small specificity calculator; test SKN-12b asserts the order against the real `tokens.css` and a fixture skin block, and SKN-12 checks that each skin's blocks use exactly those selectors. The pixel skin's own extras (`--band`, `--track`, `--pq-*`) sit under `html[data-skin='pixel']` and never collide because no other skin declares them. The default skin's tokens also sit on `:root` so first paint is correct; every other skin's CSS is lazy (`styles: () => import('./skin.css')`).
4. Skin **rules** (everything except the token blocks of item 3) go inside `@layer skin { html[data-skin='<id>'] ... }`. `index.css` declares `@layer theme, base, components, utilities, skin;` before `@import 'tailwindcss'`, so skin rules beat utilities (today's un-layered `base.css` and `tokens.css` rules beat every utility, which is a trap for skins) and stay below un-layered ones.
5. Fonts: vendor OFL files under the skin's `assets/`, declare `@font-face` in the skin's lazy CSS (so unused skins cost no bytes), expose them through the role variables `--font-text`, `--font-num`, `--font-head`, `--font-display`, `--font-read` (base CSS uses only these names; `Readable text` rewrites all of them to Inter and Noto Sans SC).
6. i18n: `settings.general.skin<Name>` in en and zh-CN (parity checked by `check:i18n`); skin-specific vocabulary in its own namespace (`skin-summit` and so on), added to `BAN_NAMESPACES` and `STRICT_NAMESPACES` in `tests/i18n/copyLint.ts`. Real rank names stay visible in every skin; glossary terms the tests pin keep their words.
7. Credits: a `CREDITS` entry per font family and icon pack the skin adds.
8. Tests: the skin appears automatically in the contract suite (section 9) because it is in `availableSkins()`.
9. Screenshots: `npm run shot -- "home?demo=1&skin=<id>&grain=1" name` (the `--skin` option from 2.2 row 10).

## 6. The shell frame contract

A frame positions pieces; it does not rebuild them. Whatever the layout (left menu, right-edge tabs, iron rack, bottom bar), these must hold or `app.test`, `shortcuts.test`, `smoke.test`, `boot.spec`, `locale.spec` and axe fail (`maps/shell-ui.md` section 15):

* Exactly one `<h1>` carrying `common:app.title` (visible or `sr-only`).
* One `<nav aria-label="Main navigation">` of eight `<a href="#/route" data-testid="nav-route">` in the order home, plan, masteries, achievements, stats, benchmarks, log, settings, role `link`, `aria-current="page"` on the active one (`masteries` for `mastery/:id`), label text present (visible or `sr-only`; an icon rail needs the text).
* One element with `data-testid="app-header"` that **contains** `timer-bar`, `celebration-host` and `header-slots`. A bottom bar is allowed: `position: fixed` inside that element keeps the DOM and the tests (R2).
* One `<main>` holding the routed page, the only page scroller; `dialog-hosts`, `toast-region`, `live-polite`, `live-assertive`, `error-boundary`, `page-loading` unchanged; `html[data-ready="1"]` after the first route and fonts.
* The frame publishes CSS variables for overlays, in CSS px: `--frame-top`, `--frame-right`, `--frame-bottom`, `--frame-left` (the inset the HUD, rail or bar consumes). Toast, celebration host and `ComboBox` placement use them (R11) so a right-edge nav or a top pill never covers a toast.
* Keyboard: menu arrows, Enter and digits 1 to 8 use the same guards as Space (not in inputs, selects, textareas, contenteditable, IME composition, and not while `[aria-modal="true"]` exists), and any new role (`gridcell`, `radio`, `slider`) is added to the Space guard list (R10).
* Minimum window 960 x 640: the frame must define its layout tiers (the pixel skin's are in `DESIGN-SYSTEM.md` 2.3); smooth skins use their own breakpoints in CSS px at `--ui-scale`.

`ShellFrame` returns these landmarks; the base `Shell` keeps building `nav`, `timer`, `celebrations`, `status`, `overlays` and the HUD data so no frame can lose them. `ShellContract` (a test helper) walks any frame's output and fails on a missing id or landmark.

## 7. Tokens, themes, grain, fonts

* **Tokens**: the existing names (`--paper`, `--paper-raised`, `--paper-sunken`, `--ink`, `--ink-soft`, `--line`, `--line-strong`, `--accent`, `--accent-ink`, `--jade`, `--jade-ink`, `--gold`, `--focus`, `--danger`, `--vermilion`, `--shadow`, `--scrim`, `--goal-1..8`) in 6-digit hex, plus per-skin extras. The gates (ink, ink-soft, accent, danger, jade-ink 4.5:1; focus, jade, line-strong 3:1; `line` under 3:1; accent-ink on accent 4.5:1) apply to **every surface of every skin and theme**; a skin whose palette cannot pass (Summit's amber on glass, for example) maps the gate token to a passing tone and keeps the pretty one for graphics. The blocks are written unlayered with the selectors of 5.2 item 3 so they out-rank the pixel blocks.
* **Themes**: `SKIN_META[id].themes` lists what a skin implements. A single-theme skin sets all `data-theme` blocks to the same values and Settings disables the theme select with a hint. `data-theme` stays set (axe and tests assert it).
* **Grain**: `pixel` skins use the grain engine (`DESIGN-SYSTEM.md` 2.2) and Electron zoom 1; `smooth` skins keep today's rem scale with `--ui-scale = S` (and may use the zoom or not, but exactly one mechanism).
* **Fonts**: role variables per skin (`Readable text` overrides all). Summit: Barlow Condensed and Barlow with Noto Sans SC; Card Album: Cinzel, Alegreya Sans, Teko with Noto Serif SC and Noto Sans SC; Guild Forge: Zilla Slab, Big Shoulders Display, Source Sans 3 with Noto Serif SC and Noto Sans SC (all OFL, from the specs' section 5). Only the active skin's CSS loads.
* **Palette on skin switch**: SVG parts reference CSS variables, canvases repaint on `SkinContext.version`; the classic SVG builders read the palette through `usePalette`, which now observes `data-skin`. `Confetti` takes `def.feel.confetti`; the hard-coded paper colours in `particles.ts` become the `classic` default.
* **Sound**: optional `feel.cues` overrides (a chiptune tick for `pixel` needs a new `CueName`, which forces a recipe in `sfx.ts` and a name in the hard-coded list of `aud.test.ts`).

## 8. What each future skin implements

Common to B, E and F: grain `smooth`; `Icon` renders the vendored game-icons as plain SVG; `ShellFrame` and `Panel` (without them a skin is only a recolour); the pictures in the table of 3.4; a table alternative (inherited from the base parts when omitted); a lazy CSS bundle; `Readable text` works unchanged.

| | Summit (B) | Card Album (E) | Guild Forge (F) |
|---|---|---|---|
| Theme | light scene, navy glass plates (`themes: ['light']`) | dark felt and leather (`['dark']`) | dark warm (`['dark']`) |
| Frame placement | rail left, pill top, the panorama behind everything | tabs right (x 1176 to 1280), spine, top bar | rack left, top bar with crest |
| Largest picture | Route Panorama (one 1280 x 800 SVG: sky gradient, four ridges from seeded midpoint displacement, hero peak, snow cap, switchback route, camps), cropped to 1136 x 300 on the mastery page | Hero Card (SVG 340 x 476 with metal gradients, sigil, six gems) and the felt table | Anvil scene (SVG 1152 x 430: furnace, anvil, billet generator `bladeStage(0..11)`, heat ring, banner) |
| Rank | 12 camps on the route; 4 pennant shapes by band | 12 cards in a fan (formula in the spec); 4 metals by band | 12 forging stages from the same billet function |
| Skin-only derivations (pure, in `model.ts`) | altitude = 0.8849 m per hour, yardsticks (heights need a source check) | rank fan geometry | place-value stock (2 ingots + 7 bars + 3 nuggets) |
| Mosaic / graph | topographic sheet / routes with `sqrt(hours)` width | stickers / cards on red string | brick wall / blueprint pipes |
| Heaviest risk | seeded terrain legibility at 960 x 640; panorama behind text needs solid plates for contrast | card text at 11 px after scaling; foil sheen without idle animation | feTurbulence relief performance; static only |
| Assets | OFL fonts, game-icons | OFL fonts, game-icons | OFL fonts, game-icons |

**Honest numbers across skins**: every skin shows the same Level, XP, hours and ranks from `HeroView`; a skin may add a *stated* function (altitude, stock) but never a currency, a rarity or a boost (BRIEF 6.2). Real rank names stay visible; a themed name is an addition.

**`classic` (the v1 paper-and-ink look) can return** as a skin because the work to keep it is already forced: the SVG builders (`buildBonsai`, `buildSigil`, `buildMedal`, `buildFlame`, the mosaic canvas, `Medal`, `Bonsai`, `RankSigil`, `Flame` in `visuals/`) must keep working for the Steam achievement art, the store capsules and the app icon (`gen-assets.mjs`, `gen-store-art.mjs`). The classic skin is those builders and today's JSX wrapped as parts:

| Part | `classic` implementation |
|---|---|
| `Panel` | today's `rounded-xl border border-line bg-paper-raised p-4` |
| `Icon` | `IconName` -> `lucide-react` (the five files that import it today) |
| `HomeScene` | `Bonsai` plus the chain card and ring |
| `MasteryPortrait` | `Bonsai` at 72 or 140 px plus `RankSigil` |
| `AchievementItem`, `AchievementWall` | `Medal` and today's fold layout |
| `StreakEmblem`, `RestTokens`, `DayRing` | `Flame` + `TokenPips`, existing `Ring` |
| `CelebrationArt` | the current `BeatViews` pictures |
| `MosaicPainter`, `GraphNode` | `drawMosaic`, `TreeGraph` node drawing (split out first: `TreeGraph.tsx` is near the 450-line cap) |
| tokens | today's `tokens.css` light and dark, moved under `html[data-skin='classic']`; the git tag `design-v1-paper-ink` and `docs/design/v1-paper-ink/` hold the reference screenshots |

`classic` is optional and can be written whenever the product owner wants the paper look back: it needs no page edits because every page already goes through `skins/parts`, and its parts are mostly wrappers around code that must stay anyway.

## 9. Tests and gates that enforce the contract

| Test (new) | What it asserts |
|---|---|
| `SKN-01` to `SKN-05` (`maps/tests-tooling.md` 7.5) | old `device.json` loads with defaults and keeps every other pref; a patch without `skin` leaves it; unknown skin rejected in a patch; `appearanceFromHash` accepts known skins only; `applyAppearance` sets and removes `data-skin`; Settings changes `prefs.skin`; palette re-read on `data-skin` |
| `SKN-02b` | a stored `summit` (known id, no folder): `data-skin="pixel"`, Electron zoom 1 and the pixel grain, and `device.json` still says `summit` |
| `SKN-04b` | `availableSkins()` equals `BUILT_SKINS` (the renderer glob and the shared list cannot drift) |
| `SKN-10` shell contract | for every skin in `availableSkins()`: render the real Shell on the demo world and assert the section 6 landmarks and ids, no error boundary, axe clean (colour contrast off in jsdom) |
| `SKN-11` parts | each part renders with a fixture and exposes a table or `Table` button; no `<img>` without `alt`; decorative SVG is `aria-hidden`; no part imports `@renderer/data` or `@renderer/features` (also an ESLint rule) |
| `SKN-12` tokens | the contrast gates for every skin and theme in `SKIN_META`, from each skin's `tokens.css`; six-digit hex; the media block equals the dark block where both exist; the blocks use exactly the selectors of `skinTokenSelectors(id)` (5.2 item 3) |
| `SKN-12b` cascade | the three skin selectors out-rank every `tokens.css` block (0,2,1 / 0,3,1 / 0,3,1 against 0,1,0 / 0,2,0 / 0,2,0), computed on the real file and on a fixture skin block, so a dark-only skin can never be overridden by the pixel tokens |
| `SKN-13` frames and sprites (pixel) | the 9-slice generator output, `PixelSprite` path strings and the matrix validator (equal row widths, letters in the palette) by string equality; the grain engine table (`DESIGN-SYSTEM.md` 2.2) as a unit test |
| `ABT-03` | every vendored font and icon folder has a `CREDITS` name |
| Manual | `run-axe.mjs --skins` with colour contrast on; screenshots at m = 1, 2, 3 and 1280 x 800, 960 x 640, both languages; idle CPU per `docs/dev/PERF.md` |

## 10. Order of work and what can go wrong

**Phases**

0. Decisions the maps left open: who owns UI scale (this contract: the grain engine), Level on rolled hours and the six "rank only" strings, glossary words (Rest Token versus Tent, Plan block versus Quest), light theme meaning, Readable text pref.
1. Scaffolding: `shared/skins.ts`, prefs plumbing (2.2), `skins/` with `SkinProvider`, the facade, the **base (fallback) parts**, the `grain` engine, and `pixel` as the default skin with tokens and fonts. Every page already goes through `skins/parts`; the app renders with text-and-table parts wherever a pixel part is not written yet. This phase proves the seam without drawing a single sprite.
2. `pixel` skin layer retargets the existing classes (phase A of 4.2): about 70% of the look, zero page edits beyond the facade.
3. `pixel` parts in screen order: Shell (HUD, menu, bottom bar), Home, Masteries and Mastery, Achievements, then Stats, Plan, Benchmarks, Log, Settings and the dialogs on `Panel`.
4. Summit, Card Album, Guild Forge as separate, independent branches, each shippable as tokens and fonts first. `classic` can be added at any time (section 8); it is cheap because the pieces must survive anyway.

**Risks specific to the contract**

1. **Parts that reach into data.** A part that calls a hook cannot be swapped or tested. Mitigation: ESLint import boundary plus `SKN-11`.
2. **Class soup.** Until `Panel` replaces the raw card classes, B, E and F can only recolour. Mitigation: phase B of 4.2 is part of the pixel work, not deferred.
3. **Per-skin contrast.** Palettes designed over imagery (Summit's panorama) fail the mechanical gates unless text sits on solid plates; the gate runs per skin and theme.
4. **Bundle and idle cost.** Each skin brings fonts and art; everything is lazy per skin and drawn once; the budget in `DESIGN-SYSTEM.md` 5.15 applies to all.
5. **First paint for non-default skins.** The loading screen uses the default tokens until the prefs arrive and the skin chunk loads; accepted (a dark navy blank for about 100 ms, no wrong-skin flash).
6. **Frozen files.** `package.json`, lockfile, aliases and ESLint config stay untouched; `tokens.css` regex tests and the 450-line cap shape every file listed in 5.1.
7. **Token specificity.** The pixel blocks are unlayered and dark twice; a skin that copies the old `html[data-skin]` form silently keeps pixel colours. Mitigation: 5.2 item 3 and SKN-12b.
8. **Copy.** Every skin adds vocabulary in both languages under the zh glossary and ban lists; the Pixel Quest sample's RPG nouns are window titles only (`DESIGN-SYSTEM.md` 5.16).

## 11. 炫彩模式 / flashy outlines

An optional device preference ("炫彩模式 / Flashy outlines", Settings, General) that makes frames shine. It is a skin-styled effect, not a skin: every skin may implement it, none must.

**DOM contract (two attributes, two owners)**

| Attribute | Set by | Meaning |
| --- | --- | --- |
| `html[data-flashy]` | `app/appearance.ts`, from the device pref (or the `flashy=1` demo hash) | present exactly when the pref is on |
| `[data-sheen]` | `skins/_kit/sheen.ts`, mounted once by `SkinProvider` | the ONE `[data-ui='panel']` currently sweeping |

**The shared scheduler** (`skins/_kit/sheen.ts`, `startSheen()`) is skin-agnostic. It is active only while `html[data-flashy]` is present, the document is visible (`document.hidden` false, no `html[data-hidden]`) and Reduce Motion is off (`html[data-reduce-motion='on']`, or `system` with `prefers-reduced-motion: reduce`). Every 10 s it marks the next panel that intersects the viewport (IntersectionObserver, document order, wrapping) with `data-sheen` for 1.0 s. One `setTimeout` chain, no `requestAnimationFrame`; when it becomes inactive it clears the timer, disconnects the observer and removes every `data-sheen`. A skin never sets or removes either attribute.

**What a skin may style**

1. Static, under `html[data-skin='<id>'][data-flashy]`: metallic outlines on frames, windows and HUD windows. Stateless, no animation; this is the look under Reduce Motion and while hidden.
2. The sweep, only under `[data-sheen]`: one bright highlight moving along a window edge for 1.0 s.

**Motion and CPU rules**

1. Animate `transform` only, inside an element clipped by the skin (an `overflow: hidden` or `clip-path` pseudo-element); no layout, paint or filter properties in keyframes. One animation, at most 1.0 s, run once (`1`, never `infinite`).
2. Under Reduce Motion and `html[data-hidden]` nothing moves (`display: none` on the sweep). Frame 1 is the static outline.
3. `pointer-events: none`, never above text, never changes layout or hit targets, no new focusable element, no extra DOM (pseudo-elements and filters only), and the accessibility tree is unchanged.
4. Idle CPU with flashy on stays inside the 3 % budget (`node scripts/measure-idle.mjs --scenarios flashy`).
5. Pixel Quest: `skins/pixel/css/flashy.css`, SKN-15 legal (no gradient, no opacity, lengths in `--px`): a 1 art px rim in the gold ramp (silver on HUD windows) with dark stop pixels at two corners, badges left as baked (a `drop-shadow` rim cost +0.8 pt idle CPU and was removed), and a 4 art px highlight stepping along the top edge with `steps(12)` over 1.0 s (the pseudo-element is only the 2 art px edge strip, promoted to its own layer with `will-change: transform` only under `[data-sheen]`).

**Tests:** `skins/_kit/sheen.test.ts` (rotation, pause on hidden, stop on Reduce Motion and when flashy is removed, no rAF), `e2e/flashy.spec.ts`, and the `flashy` scenario of `scripts/measure-idle.mjs`.
