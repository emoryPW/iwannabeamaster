# Onboarding: the wizard and the camp setup (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Routes and mounts: `#/onboarding` (first run, `page-onboarding`) and the dialog `new-mastery-dialog` opened by the intent `newMastery` (Masteries page). Binding inputs: `../DESIGN-SYSTEM.md` (5.4, 5.5, 5.15, 6.2, 6.3), `../SKINS.md` (3.3 `CelebrationArt` kind `planted`), `../maps/pages-a.md` section 5 (every id, flow and test ONB-01 to 07, INT-01, e2e `first-run`), `../maps/data-visuals.md` 3.1. The sample has no onboarding screen. Frame, HUD, number helpers and example data: `shell.md` (read 0.1 to 0.4). The screen that follows is the first-run strip of `home.md`.

## 中文摘要

- **向导做成“建角色”界面**：左边窗口里是那句话“我想成为 ____ 大师”（输入框用 24 像素的大字）和一个会随输入变化的英雄预览（名字、`Lv`、段位；填了已有经验小时数，等级和段位也会跟着变）；右边窗口是 6 个模板（每个有一个小图标）和“目标树的样子”预览；下面一个折叠的“更多选项”窗口（颜色带形状、已有经验、为什么、每日节奏）；最下面是大按钮“开始这个目标”。1280x800 时全部装进第一屏。
- **“种盆景”改成“搭营地”**：点按钮后出现一个 18 步、不超过 1.8 秒的像素动画（天空和地面抖动出现，帐篷升起，木柴摆好，篝火点燃，英雄走进画面），可以点“跳过”；开了“减少动效”就直接跳过，和原来一样。旧文案里的“盆景”在像素皮肤下不成立，改成与皮肤无关的说法（“开始这个目标”“正在搭建营地”）。
- 保留全部功能和流程：名称规则（去掉结尾的“大师”/“master”、至少 2 个字、最多 80 个字、输入法组合时回车不提交）、按关键词推荐模板且手动选择优先、已有经验 0 到 10,000 小时校验、每日节奏只在首次进入时出现、创建失败回到表单、首次进入最多 6 次点击和 90 秒。
- 所有 id 保持；新增的只有英雄预览和动画容器。新文案有中英文；“已有经验只提高段位”这句要改成“段位和等级”（与等级按累计小时计算一致）。

## 0. Decisions

| Question | Decision |
|---|---|
| Layout | Route mode at Full: two windows side by side (left: the sentence and the hero preview; right: templates and the tree preview), a collapsed `More options` window under the left one, and the primary button under that. The DOM order is name, templates, tree preview, options toggle and fields, `Start my mastery`, so Tab and reading order are the order of the old wizard. Dialog mode is one column in a `lg` dialog. |
| The sentence | `I wanna be a master of [____]` in PQ Head with the input on the same line (zh `我想成为 [____] 大师`, the prefix and suffix are the pinned separate elements). The input is a native `<input>` in the PQ Head role (20 px type, Chinese in the sans, digits and Latin in Jersey 20), a 2 art px silver underline. |
| Hero preview | A small card that shows what the player is creating: the cloth-outfit portrait, the typed name, `Lv` and the rank name, one empty XP pip. It is a stated function of the form: with prior experience of 200 h it reads `Lv 14` and `Apprentice` (rolled hours drive both, `shell.md` 0). Decorative (`aria-hidden`): the name is already in the field. |
| Words | `Plant my bonsai` and `Planting your bonsai` become **skin neutral** (`Start my mastery`, `Setting up camp`); "bonsai" is false under the pixel skin and `classic` can override through its own namespace later. The test ids keep `plant` and `planting`. |
| Planting | A camp setup animation of 18 steps in at most 1.8 s (`PLANTING_MS`), skippable, skipped entirely under Reduce Motion (existing behaviour). It is `CelebrationArt kind="planted"` with a new `progress` prop (0 to 1), drawn on a canvas by a pure function of the step and the typed name. |
| Prior experience | The help text changes with the Level rule: `Hours you already have. They raise your rank and level, nothing else.` (needs the test edit in section 5). A line under the field shows the honest consequence when the value is above 0. |
| Colours | Eight swatches with **shapes** (the same eight as the node panel), `aria-pressed`, stored hex from `PAPER_PALETTE.goals` unchanged. |
| Templates | Six buttons with a class icon each: blank (sprout), ai (brain), software (cpu), language (conversation), music (guitar), drawing (paint brush); `aria-pressed` and the keyword suggestion rules are unchanged. |

## 1. Layout

**Units and boxes.** As `shell.md` 0.1: art px (1 art px = 2 CSS px at m = 1), coordinates relative to the content box (`main`), usable box after the gutter **518 x 296** (Full) and **358 x 216** (Medium); a titled body is the outer size minus 14 wide and 25 high; line heights PQ Text 8, figures 10, PQ Head 16, reading sans 10 (zh 12).

### 1.1 Full, route mode (1280 x 800, content 518 x 296)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Window A, `Start a mastery` | 0 | 0 | 262 | 111 | title bar `h2`; body 248 x 86: sentence (20), hint (18, up to two lines), hero preview (40) with gaps of 4 |
| Window B, `Start from a template` | 266 | 0 | 252 | 227 | title bar `h3`; body 238 x 202: hint, 6 template buttons, the tree preview |
| Window D, `More options` | 0 | 115 | 262 | 18 closed, 161 open | title bar `h3` with the disclosure button `More options` (`onboarding-more`); body 248 when open |
| Start button | 0 | 137 | 262 | 32 | primary large `Start my mastery` (`onboarding-plant`), full width; moves down when D opens |

Everything the player needs for the shortest path (type a name, maybe pick a template, press the button) is inside the first screen at Full: the left column ends at y 169, the right at 227.

Window A body: the sentence line (20 high, y 0): prefix `I wanna be a master of` (PQ Head, 132 art px), then the input (flexible, at least 60, 112 here), then the suffix (zh `大师`; empty in English). Hint line (y 24, 8 to 18 high): examples `Guitar, Japanese, AI`, or the tooShort or stripped message (`onboarding-short` is `role="status"`). Hero preview (y 46, 40 high): portrait 36 x 36 (`MasteryPortrait size='hud'`, cloth outfit or the outfit of the prior-experience rank), name in PQ Head (the typed name, or the placeholder `Guitar` in silver; ellipsis), `Lv 0` (figs yellow) and `Newcomer` (cyan), an XP bar of one pip (`pips`, unlit).

Window B body: hint `Templates only suggest a tree. You can change every branch later.` (8, reading sans if it wraps), template grid y 12: two columns of 117, three rows of 30, gap 4 (98 high); each button: class icon 20 x 20 at the left, name (PQ Text white, one line) and `8 branches` or `Start with just the goal` (silver). Selected: `--band` fill, white text, a 2 art px cyan outline, a 6 x 6 check pixel at the top right (`aria-pressed`, never colour alone). Tree preview (`onboarding-preview`, y 114, up to 88 high): a sunken pit with `h4` `What the tree looks like`, then rows of 10: the root (`preview-root`, white) and each branch (`preview-<key>`, indent 6, `Math  · 4 sub-goals`), hours right aligned in figures (`10,000 h`, `1,000 h`, `1,500 h`), ellipsis on titles only; the AI template has 8 branches, so 9 rows (90) and the pit grows to 100.

Window D open (body 248 x 136): colour group (20): label and 8 swatches of 12 x 12 with gaps of 4; prior hours (30): `Field` (`onboarding-prior`), hint and, when above 0, the line `That starts you at Lv 14, Apprentice.`; why (46): multiline `Field` 30 high (`onboarding-why`) and its hint; daily pace (28, route mode only): three buttons `15 minutes a day`, `30 minutes a day`, `60 minutes a day` (`onboarding-pace-15|30|60`, `aria-pressed`, 12 high) and the help line. Gaps of 4. The window is 161 high.

### 1.2 Planting phase (route mode)

The two windows are replaced by one window `Start a mastery` centred horizontally: outer 336 x 170 at x 91 (body 322 x 145): the scene canvas 322 x 100, then the status text `Setting up camp` (PQ Head, centred, 16), a 10-block strip (decorative, shows the step), and `Skip` (ghost, 12 high, centred). The whole body is `onboarding-planting` (`role="status"`).

### 1.3 Medium (960 x 640, content 358 x 216)

One column of full-width windows in DOM order: A (358 x 111), B (358 x about 193: the template grid has three columns of 112, two rows of 30; the preview pit is 344 wide), D (358 x 18 or 161), the button (358 x 32). Planting window 336 x 170 centred (22 free each side). The page scrolls (about 370 art px with options closed).

### 1.4 Dialog mode (`new-mastery-dialog`)

`Dialog` large (288 wide, body 274), title bar `h2` `Start a mastery`, the same content in one column separated by dotted rules: sentence, hint, hero preview, templates (two columns of 135), tree preview, `More options` (no pace buttons), button. No planting phase; on success the dialog closes and the page navigates to `#/mastery/<id>`. The dialog body scrolls inside (`max-height: calc(100% - 16 art px)`).

### 1.5 Reflow

| Tier | Change |
|---|---|
| Compact | single column; hero preview hides (its facts are in the fields); templates two columns; the planting scene is 240 wide and 80 high; `Skip` stays |
| Tight | templates one column of icon plus name (the second line moves to `title`); planting shows only the camp fire and the status text |
| Wide (content 678) | windows A (300) and B (374) side by side, D and the button under A; the template grid gets three columns of 120 |

## 2. Elements and data

No new data and no new commands: `Wizard.tsx` keeps its state (`typed`, `templateId`, `touched`, `open`, `color`, `prior`, `why`, `pace`, `phase`, `animDone`, `created`, `busy`) and `submit`. New pure code only for the preview: `startLevel(priorHours)` (renderer-pure, uses `levelProgress` and `rankIndexForSec`; `0 h` gives `Lv 0` and rank 0) and the planting frame function `campSetupFrame(step, seed)` (below).

| Element | Source | Behaviour |
|---|---|---|
| Sentence | `onboarding.sentence.*` | label `sr-only` (`onboarding.sentence.label`); prefix and suffix are `aria-hidden` spans as today; `maxLength` 80; Enter submits through `useImeSafeKeys` and never while composing |
| Hint | `stripMasterSuffix`, `MASTERY_TITLE_MIN` | three states: `examples`, `tooShort` (status), `stripped` (`Typed "piano master"? We'll keep "piano".`) |
| Hero preview | typed name, `colorHex`, `startLevel(priorValue)` | updates with each keystroke; colour shows as a `BranchMark` chip beside the name; the preview is not announced |
| Template buttons | `TEMPLATES` (`blank ai software language music drawing`), `suggestTemplate` | `onboarding-template-<id>`, `aria-pressed`; a manual pick wins over later typing (`touched`); class icons from the icon plan (`lorc/sprout`, `lorc/brain`, `delapouite/cpu`, `lorc/conversation`, `lorc/guitar`, `delapouite/paint-brush`; each needs a look at 20 art px) |
| Tree preview | `previewOf(template, lang, rootTitle)` | root always `10,000 h`; every figure is one text node (`getByText('1,000 h')` inside `preview-math`); blank: `Just the goal. You add the branches.` |
| Options | `open` state | `onboarding-more` is a ghost button with `aria-expanded` and `aria-controls`, inside D's title bar; closed D shows only the title bar |
| Colour | `PAPER_PALETTE.goals` | eight `button`s with `aria-pressed` and `aria-label` `Colour {{n}}`; the shape is drawn on the swatch and named in `title` (`Colour 2, square`); clicking the pressed swatch clears it |
| Prior hours | `parsePrior`, `normalizeNumeric` | `Field` with `error` `onboarding.more.priorInvalid` (`role="alert"`) for values outside 0 to 10,000; the Start button is disabled while invalid; full-width digits normalise |
| Why | `WHY_MAX` 200 | multiline `Field` |
| Pace | `PACES = [15, 30, 60]`, route mode only | three buttons, default 30; written to `settings.update { dailyTargetMin }` at submit |
| Start | `valid && !busy` | `onboarding-plant`; disabled = dither over the fill; on submit: `mastery.create`, then (route) `settings.update` and `meta.mark firstRunDone`; on failure the form returns and the data layer's error toast shows (`onboarding.failed` exists but is not wired today) |
| Planting | `Planting` component, `PLANTING_MS = 1800`, `STEPS = 18` | `setInterval` every 100 ms advances `step`; `onDone` at step 18, on `Skip`, or at mount under Reduce Motion; seed = the typed name (as today) |

**Camp setup frames** (`campSetupFrame(step, seed)`, 0 to 18, drawn on the 322 x 100 canvas through `CelebrationArt kind="planted" progress={step / 18}`; only `fillRect`, the seeded `rng` of `visuals/svg.ts`, no clock):

| Steps | What appears |
|---|---|
| 0 to 3 | sky bands and ground dither in at 25, 50, 75, 100 % Bayer density; stars |
| 4 to 7 | the tent rises one quarter per step (bottom to top rows) at x 219 |
| 8 to 11 | logs appear (two per step, 7 in all) around the pit, unlit |
| 12 to 14 | the fire lights: flame frame 1, 2, 3 (static frames, not a CSS loop) |
| 15 to 17 | the hero (cloth outfit) walks in from the left in three steps of 16 art px and stops beside the fire |
| 18 | the full camp; `onDone` runs |

The final frame is the opening state of Home's camp (unlit logs replaced by lit ones, tents at 0 of 3 until the first practice day). The Home camp seeds with the mastery id and this scene with the typed name, so the stars and hills differ slightly (open question 3).

## 3. States

| State | Look |
|---|---|
| First visit | name field focused (route mode: focus on mount, new), hint `Guitar, Japanese, AI`, template `Blank` selected, button disabled |
| Typing | the hero preview shows the name; the keyword suggestion selects a template until the player clicks one |
| Name too short (1 character) | `onboarding-short` status line, button disabled |
| Trailing `master` or `大师` | `onboarding-stripped` line; the name used is the stripped one |
| Prior hours above 0 | `That starts you at Lv 14, Apprentice.`; the preview follows |
| Prior hours invalid | rose message with the `!` sprite (`role="alert"`), button disabled |
| Busy | button disabled with dither; the planting window opens (route) |
| Create fails | back to the form, error toast (`errors:*`), nothing lost |
| Reduce Motion | no planting phase: creation completes and the page navigates to Home at once |
| Dialog mode | no pace buttons, no planting, closes on success |
| Chinese | `我想成为`, input, `大师` on one line; template names from the bilingual data; the hero preview shows `初出茅庐` and `Lv 0`; IME composition is respected in the input |
| Long name (80 characters) | the input scrolls inside; the preview and the tree root title ellipsize |
| Archived | not applicable: a mastery cannot be archived in the wizard (the Masteries page does that) |
| Loading, error | route `Suspense` and `ErrorBoundary`; the redirect from Home to here happens only when the profile is empty and `firstRunDone` is not set |

## 4. Interactions

Focus order: name field; the six template buttons; `More options`; (when open) colour swatches as a group, prior hours, why, pace buttons; `Start my mastery`. During planting: `Skip` (focus moves to it when the phase starts so the keyboard can leave). In the dialog the order starts at the close button and wraps. Keys: Enter in the name field submits (not while an IME composes); Space and Enter activate buttons; Esc closes the dialog (and does nothing on the route); digits 1 to 8 and Space are ignored while the name field has focus (the shared guard). Pointer: hover on a template shows its name and branch count as a tooltip only when the text is clipped. First run keeps the budget of the e2e test: type, Start, Skip, `first-start` is four clicks, at most six.

## 5. Test ids

Kept: `page-onboarding`, `onboarding-form`, `onboarding-name`, `onboarding-short`, `onboarding-stripped`, `onboarding-template-<id>`, `onboarding-preview`, `preview-root`, `preview-<key>`, `onboarding-more`, `onboarding-options`, `onboarding-prior`, `onboarding-why`, `onboarding-pace-15|30|60`, `onboarding-plant`, `onboarding-planting`, `onboarding-skip`, `new-mastery-dialog`; they lead into Home's `first-run` and `first-start`. Pinned roles and texts that stay true: `aria-pressed` on templates, swatches and pace buttons; `getByRole('alert')` containing `0 to 10,000`; exactly one element whose own text is `我想成为` and one whose own text is `大师` (the hero preview shows the rank name `初出茅庐`, never `大师`, and the sr-only label is `我想成为 大师` as one string); `onboarding-short` text `A name needs at least 2 characters.`; the tree preview texts `10,000 h`, `1,000 h`, `1,500 h`, `Computer Science`, `Just the goal` and zh `1,000 小时`; `PLANTING_MS <= 2000` and `onDone` after 1,850 ms of fake time.

New: `onboarding-hero-preview`, `onboarding-start-level` (the line under the prior field), `onboarding-scene` (the canvas wrapper of the planting phase).

Test edits caused by the copy decisions: `onboarding.test.tsx` 218 expects `Hours you already have. They raise your rank, nothing else.` and `log.test.tsx` 204 expects `raise your rank, nothing else` (the Level rule, `shell.md` open question 1); nothing reads `Plant my bonsai` or `Planting your bonsai` (grep of tests, e2e and scripts is empty), so the two button and status texts change freely.

## 6. Copy

Changed existing keys (namespace `onboarding`; ban lists apply: no `hurry`, `grind`, `last chance`, `falling behind`, `you failed`, `streak lost`, `don't break`, `missed`, `overdue`; zh glossary 目标, 已有经验, 段位):

| Key | EN | ZH |
|---|---|---|
| `plant` | Start my mastery | 开始这个目标 |
| `planting` | Setting up camp | 正在搭建营地 |
| `more.priorHelp` | Hours you already have. They raise your rank and level, nothing else. | 你已有的练习小时数。只会提高段位和等级，不影响别的。 |

New keys:

| Key | EN | ZH |
|---|---|---|
| `more.priorStart` | That starts you at {{level}}, {{rank}}. | 这会让你从 {{level}}（{{rank}}）开始。 |
| `templates.pick` | Pick {{name}} | 选择“{{name}}” |
| `scene.label` | Your camp is being set up | 你的营地正在搭建 |

`{{level}}` is `common:level.short` (`Lv 14`), `{{rank}}` the rank name of the language. `templates.pick` is the accessible name of a template button when its visible text is clipped. `scene.label` is the `aria-label` of the canvas wrapper (`role="img"` is not used: the canvas is `aria-hidden`; the status text carries the meaning). Reused unchanged: `title`, `sentence.*`, `templates.heading|hint|branches_*|blank|blankHint`, `preview.*`, `more.toggle|color|colorOption|prior|priorInvalid|why|whyHint|pace|paceOption|paceHelp`, `skip`, `home.first.*` (changed in `home.md`). `onboarding.creating` and `failed` stay unused.

## 7. Motion and Reduce Motion

| Moment | Normal | Reduce Motion |
|---|---|---|
| Camp setup | 18 steps over 1.8 s (one redraw every 100 ms, 18 redraws in all), then Home | skipped: `onDone` at mount (the explicit `off` of the Reduce Motion setting does **not** beat the OS here today, the Wizard rule; the CelebrationHost rule would be better, open question 4) |
| Hero preview, template selection, options | instant | same |
| Flame in the last steps | static frames per step | frame 3 is not used: the flame is drawn as frame 1 |
| Dialog open | two `steps()` frames, 120 ms | none |

No sound. No flashing: the largest luminance change is the sky dither fading in over four steps (a few percent per step). After the animation nothing runs.

## 8. Skin components

`Panel` (windows A, B, D; heading levels 2, 3, 3), `MasteryPortrait` (`hud`, for the preview), `CelebrationArt` (`kind="planted"`; props gain `progress?: number`), `BranchMark` (swatches and the colour chip), `Icon` (class items, sprout, plus), `ProgressBar` (`pips`, one pip), `Field`, `Button`, `Dialog`. The dialog mode and the route share one `Wizard`. A later skin supplies its own planting art (Summit: a flag climbs a peak; Card Album: a card is dealt; Guild Forge: a billet goes into the furnace) through the same `progress` prop and keeps the ids, the sentence, the rules and the 1.8 s limit.

## 9. Open questions

1. **Skin neutral wording** of `plant` and `planting` (and `home.first.title`) changes the copy for every skin; `classic` would want "bonsai" back through a skin namespace.
2. **Hero preview with prior hours** depends on the Level rule (rolled hours); if Level stays on practised hours the preview must not move with the prior field.
3. **Seed.** The animation seeds with the typed name, the Home camp with the mastery id; the two scenes differ in stars and hills. Passing the new root id into `Planting` once created would change the seed mid-animation.
4. **Reduce Motion `off`.** The Wizard uses `useReducedMotion(pref === 'on')`, so an explicit `off` does not beat the OS; align with the CelebrationHost rule (R14) when the Wizard is touched.
5. **Focus on mount in route mode** is new (the name field); drop it if a screen reader user would rather land on the heading.
6. **Template icons at 20 art px** (`lorc/conversation` and `delapouite/cpu` especially) need a contact-sheet look before use.
7. **Two windows at Full** put the templates beside the sentence; the old order (sentence, templates, options) is kept in the DOM, so nothing breaks, but the visual order reads left column first.
8. **Real run needed:** IME composition in the 20 px Head input (Noto Sans SC glyphs for Chinese, Jersey for Latin); an 80-character name in the preview; the first-run click budget with the pixel bar (four clicks, limit six); Skip focus on an 18-step animation.
