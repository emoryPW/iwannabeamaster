# Settings: General, Practice, Data, Steam, About, and the skin picker (Pixel Quest HD screen spec)

Status: design only, no source file changed. Branch `redesign/pixel-quest`, HEAD `2d95177`, 2026-10-07. Route `#/settings`, root `data-testid="page-settings"`. Sources: `../maps/pages-b.md` section 7 and 10.2, `../SKINS.md` sections 2 and 5 (pref `skin`, `readableText`, `SKIN_META`, `availableSkins()`), `../DESIGN-SYSTEM.md` 2.2 (grain engine), 4 (dark only) and 5.4 (fields, switches), spec D section 5 and 16 ("Readable text"), the user request (Card Album, Guild Forge and Summit join later as skins). BRIEF 6.1 and 6.3.

## 中文摘要

- 设置页保持“所有分区在同一页”（测试需要它们同时存在），左边加一个 72 宽的分区导航（通用、练习、数据、Steam、关于），点击滚动到对应窗口；右边是五个窗口。
- “通用”窗口最上面是**皮肤选择**：一个原生下拉框 `settings-skin`（只列出已存在的皮肤，现在只有“像素远征”），下面一排 4 张皮肤卡片：像素远征（使用中）、登顶、卡册、锻造行会（后三张暗淡、带锁、写着“暂未开放”，不可操作）。新皮肤做好后卡片自动变成可选，不改页面。
- 新增“易读文字”开关（`settings-readable`），把像素字换成无衬线字体；像素皮肤是夜色风格，主题下拉框在使用期间禁用并说明原因；界面缩放旁边说明“像素皮肤按 1、2、3 倍绘制”。
- 数据窗口保留所有破坏性操作的“输入单词确认”；Steam 窗口用文字加指示灯显示状态，不只靠颜色。
- 旧测试要改的只有两处：主题下拉框（像素皮肤下禁用）和缩放（像素皮肤下缩放由主进程固定为 1）。

## 0. Decisions

| Question | Decision |
|---|---|
| Structure | All five sections stay on one page, in the same order and in the DOM at the same time (the tests drive them together). A small **section navigator** (buttons, not links, because the router owns the hash) jumps between them. Each section is a window with an `h3` title bar. |
| Skin picker | Two parts, one pref. **Control of record:** the native `Select` `settings-skin` (`SKINS.md` 2.2 row 9), options only for `availableSkins()` (today `Pixel Quest`). **Showcase:** a list of four cards (Pixel Quest, Summit, Card Album, Guild Forge) under the select. The active card says "In use". Cards of skins whose folder does not exist are dimmed with a dither, carry a padlock, say "Not available yet" and are not interactive; when a folder appears the card becomes a button that sets the select. The list is built from `SKINS` and `availableSkins()`, so adding a skin needs no page edit. |
| Dark only | `SKIN_META.pixel.themes = ['dark']`: the Theme select is disabled and a hint says why (`settings.general.themeLocked`); the stored theme preference is kept untouched for skins that offer light. |
| Scale | The select keeps its eight presets. Under a pixel skin Electron zoom is pinned to 1 and the grain engine picks the integer tier (`DESIGN-SYSTEM.md` 2.2); the hint line says so. 80 and 90 % select the compact density (hint). |
| Readable text | New `Switch` `settings-readable`, device pref `readableText` (default off). On: every pixel family becomes Inter and Noto Sans SC at the sizes of DESIGN-SYSTEM 3.4; art and layout keep the integer tier. |
| Honest words | "Quiet mode", "Sound effects", "Results screen" and the other labels stay (tests pin some). The theme labels `Paper (light)` and `Moonlit ink (dark)` belong to the classic look and stay as they are. |
| Destructive flows | Replace import and Restore backup keep the typed-word `ConfirmDialog` (`confirm-dialog`, `confirm-input`, `confirm-ok`, `confirm-cancel`) in pixel dress. |

## 1. Layout

**Units and boxes.** All sizes are art px (1 art px = 2 CSS px at tier m = 1; text pixels stay 1 CSS px). Coordinates are relative to the top-left of the content box (`main`). Usable content box after the 6 art px stable scrollbar gutter (DESIGN-SYSTEM 5.13): **Full** = 1280 x 800 at m = 1, 518 x 296 at viewport (112, 52); **Medium** = 960 x 640 at m = 1, 358 x 216 (derived from DESIGN-SYSTEM 7 by keeping HUD 36, bar 44 and gaps 12 and 4; if the shell spec changes them only these two numbers move). **Compact** and **Tight** reflow as in 1.3. A window has a 3 art px frame, an 11 art px title bar and 4 art px padding: titled body = outer minus 14 wide and 25 high. Fields are 14 high, switches 10 x 18, buttons 12 or 14 high. Line heights: PQ Text 8, a line with numbers 10, PQ Head 16, reading sans 10 (zh 12). Settings paragraphs (hints, banners, explanations) use the reading sans (`data-read` on `main`).

### 1.1 Full (content 518 wide, page scrolls, about 830 art px)

| Region | x | y | w | h | Content |
|---|--:|--:|--:|--:|---|
| Header window | 0 | 0 | 518 | 17 | title bar only: `h2` "Settings" |
| Section navigator | 0 | 21 | 72 | 105 | window titled `Sections`; five buttons 14 high (`General`, `Practice`, `Data`, `Steam`, `About`); sticky at the top of `main`; the section in view has the `--band` fill, white text, the hand sprite and `aria-current="true"` |
| General | 76 | 21 | 442 | about 270 | below |
| Practice | 76 | after | 442 | about 105 | below |
| Data | 76 | after | 442 | about 245 | below |
| Steam | 76 | after | 442 | about 130 | below |
| About links | 76 | after | 442 | 66 | two rows |

General window (body 428), top to bottom:

| Part | h | Content |
|---|--:|---|
| Skin | about 112 | label `Skin`, the select (200 wide); under it `settings.general.skinHint`; then the card list `ul[aria-label=Skins]`: 4 cards 58 x 72 with gaps 4 (4 x 58 + 3 x 4 = 244): thumbnail 50 x 34 (the active card is a live miniature of the HUD and menu in the skin's own tokens; the others show three swatches of that skin's palette and a dither), name chip (up to 2 lines), status chip (8 high: lime `In use` or silver `Not available yet`) |
| Selects | about 78 | two columns of 212: Language and Theme; UI scale and Reduce motion; Results screen alone. Each is the existing `Select` (label above, native `<select>` below). Under Theme the hint (`themeLocked`), under UI scale the hints (`scaleHint`, `scaleCompact`) |
| Switches | about 48 | three rows of 16: Quiet mode, Sound effects, Readable text (+ its hint under it), each `Switch` with its visible label |

Practice window (body 428): three fields in two columns: `settings-day-start` (whole hour 0 to 6, hint and error), `settings-daily-target` (duration field, echo line), `settings-prompt-hours` (whole hour 1 to 8). Errors appear under the field in rose with the `!` sprite (`role=alert`).

Data window: banners first (`banner-readonly`, `banner-cloud`: cyan `i` sprite, white text on a sunken strip, `role=status`; never rose), then four blocks with `h4` headings: Export (`export-json`, `export-csv`), Import (`import-mode` select, `import-choose` button, hidden `import-file` input, selected file name), Backups (`backups-empty` or a list of rows `backup-<name>`: name truncated with `title`, `saved {{date}}`, `restore-<name>` button; 6 rows visible, then an inner scroll), Verify (`data-verify`, `verify-result` with `role=status`, problems as a list), Folders (`open-data`, `open-backups`, `open-logs`).

Steam window: definition list in two columns (label 110, value): connection kind, status (the LED sprite of `shell.md` 2.2: solid square connected, hollow square practice mode, square with a diagonal cut not connected, plus the word `Connected` or `Not connected`), app id, pending (PQ Num), last sync (date and time or `Never`), reason (when set); `steam-retry` button; `steam-dev` block only in a development build.

About links: two rows with an icon (scroll, book) and the hand sprite on focus: `link-about` to `#/about`, `link-honest` to `#/honest`.

Confirm dialogs (`confirm-dialog`): 224 wide, title, message, the typed word prompt (`common:dialog.typeToConfirm`), `confirm-input` (autofocus), `Cancel`, danger `Replace` or `Restore` (`confirm-ok`, disabled until the word matches after NFKC and case folding).

### 1.2 Medium (content 358 x 216)

The navigator becomes a one line group of five buttons at the top (358 x 18, wraps to two lines in zh when needed) and stops being sticky. Windows are 358 wide, selects one column, the four skin cards stay in one row (244 fits 344), backups and steam rows wrap.

Medium regions (heights about; the page is about 1,000 art px tall):

| Region | x | y | w | h |
|---|--:|--:|--:|--:|
| Header window | 0 | 0 | 358 | 17 |
| Section navigator | 0 | 21 | 358 | 18 (32 when it wraps) |
| General | 0 | 43 | 358 | 363 |
| Practice | 0 | 410 | 358 | 139 |
| Data | 0 | 553 | 358 | 290 |
| Steam | 0 | 847 | 358 | 135 |
| About links | 0 | 986 | 358 | 66 |

### 1.3 Reflow

| Tier | Change |
|---|---|
| Compact (m = 2 or UI scale 150 to 200 %) | the card list scrolls horizontally inside General (fixed pixel pictures never scale); all form grids one column. |
| Tight | cards two per row; Data blocks stack; the navigator hides (the page is one column). |

## 2. Elements and data

Unchanged data and commands: `usePrefs()` (`prefs.update`), `useCore().transport.invoke` through `useChannel` (`system:setZoom`, `data:export`, `data:import`, `data:backups`, `data:restoreBackup`, `data:verify`, `system:openPath`), `useDoc().settings` for Practice (`settings.update`, `noUndo`), `useSteamStatus()`, `useReadonly()`, `steam.retry`. New:

| Element | Source | Notes |
|---|---|---|
| `settings-skin` select | `prefs.skin`, `availableSkins()` | `prefs.update({ skin })`; applies at once (`applyAppearance` writes `data-skin`); the previous skin keeps drawing until the next is loaded (`SkinProvider`) |
| Skin cards | `SKINS` order, `availableSkins()`, `prefs.skin`; static preview data `SKIN_PREVIEW[id].swatches` in `src/shared/skins.ts` (decorative hex triples from the specs: pixel `#1A1C2C #29366F #FFCD75`, summit `#14213D #FFC83D #7FB4E2`, card-album `#0D3B36 #F4ECDA #F2C14E`, guild-forge `#15100D #FF7A1A #C9A24A`) | the `classic` id is not listed until its folder ships |
| `settings-readable` | `prefs.readableText` | `prefs.update({ readableText })` |
| Theme disabled | `SKIN_META[prefs.skin].themes.length === 1` | `disabled` plus the hint with `aria-describedby` |
| Scale | `scaleOptions(prefs.uiScale)` (kept), `uiScale` stored as today | under a pixel skin the renderer still stores `uiScale`; the main process keeps zoom at 1 (`SKIN_META.grain === 'pixel'`); the hint says so |
| Section navigator | local `section` state, `IntersectionObserver` (a no-op in jsdom) | buttons call `scrollIntoView({ block: 'start' })` and focus the section `h3` (`tabIndex=-1`) |

## 3. States

| State | Look |
|---|---|
| Skin card, in use | frame in `--accent`, lime chip `In use`, hand sprite above, `aria-current="true"` on the `li` |
| Skin card, not available | dither over the thumbnail, padlock sprite, silver chip `Not available yet`, not focusable, `aria-disabled="true"`, `li` text read in order as "Summit, Not available yet" |
| Skin card, available but not in use (future) | a button with `aria-pressed="false"`; activating it changes the select and the pref |
| Theme locked | select disabled (dither), the hint visible; the value shown is the stored preference |
| Readable text on | every pixel family swapped to the sans; this page already uses the sans for paragraphs, so only labels, buttons and numbers change |
| Read-only save | `banner-readonly` shown; Practice fields and Data buttons stay enabled and fail with the `READONLY` toast (as today); recommended: disable them as well (open question 3) |
| Cloud banners | `banner-cloud` for `{ account: false }` ("Steam account") or `{ app: false }` ("for this game") |
| Import | `Only .json and .csv files can be imported.`, `CSV files can only be merged` (replace mode with a csv opens no confirm), imported count toast; replace asks the typed word first |
| Backups | none: `backups-empty`; many: inner scroll after 6 rows |
| Verify | `Checked N items. Nothing wrong found.` or the list of problems |
| Steam | `mock` kind shows `Practice mode (no Steam)`; `down` shows the reason; pending count in PQ Num; `Never` before the first sync |
| Invalid number | rose text, `!` sprite, `aria-invalid`; the stored value stays (`SET-02`) |
| Chinese | label widths: `连续计时多久后问我是否还在（1-8 小时）` is 113 art px (one line in a 212 art px column) and the English `Ask whether I'm still there after (hours, 1-8)` is 144 art px (also one line); skin names `像素远征`, `登顶`, `卡册`, `锻造行会` |
| Archived | not applicable (nothing on this page depends on a mastery) |
| Loading, error | none specific (mirror state is synchronous) |

## 4. Interactions

Focus order: navigator buttons (one stop each), then the page in DOM order: skin select, language, theme (skipped when disabled), scale, motion, results mode, the three switches, Practice fields, Data controls, Steam retry, the two links. A switch toggles with Space or Enter. A `Select` opens with Alt+Down or Space (native). Practice text fields commit on blur or Enter (not while composing) and re-seed from outside changes (`SET-02 b`). Dialogs trap focus, Escape closes, Enter confirms only when the typed word matches. The navigator uses roving tabindex arrows only if the page lists more than five sections; here every button is a tab stop. The digit shortcuts (1 to 8) of the menu are ignored while a field, select or switch has focus (same guard as Space).

## 5. Test ids

Kept: `page-settings`, `settings-general`, `settings-practice`, `settings-data`, `settings-steam`, `settings-about`, `settings-language`, `settings-theme`, `settings-scale`, `settings-motion`, `settings-results-mode`, `settings-quiet`, `settings-sound`, `settings-day-start`, `settings-daily-target` (wraps `duration-input`), `settings-prompt-hours`, `banner-readonly`, `banner-cloud`, `export-json`, `export-csv`, `import-mode`, `import-file`, `import-choose`, `backups-empty`, `backup-<name>`, `restore-<name>`, `data-verify`, `verify-result`, `open-data`, `open-backups`, `open-logs`, `steam-kind`, `steam-status`, `steam-app-id`, `steam-pending`, `steam-last-sync`, `steam-reason`, `steam-retry`, `steam-dev`, `link-about`, `link-honest`, `confirm-dialog`, `confirm-ok`, `confirm-cancel`, `confirm-input`, and the header slot `steam-dot` (with `data-state` and its accessible name, owned by the shell spec). New: `settings-skin` (the select), `settings-skin-list`, `settings-skin-<id>` (the cards, `data-state="active"` or `"unavailable"`), `settings-readable`, `settings-nav`, `settings-nav-general`, `settings-nav-practice`, `settings-nav-data`, `settings-nav-steam`, `settings-nav-about`, `settings-theme-hint`, `settings-scale-hint`.

**Test migration (two edits).** `SET-01 b` selects `dark` in `settings-theme`: under the default pixel skin the select is disabled, so the test renders with `prefs.skin = 'classic'` (or asserts the disabled state and the hint under pixel). `SET-01 c` expects `invoke('system:setZoom', { factor: 1.5 })`: under pixel the renderer sends the pinned factor 1 (or `main` ignores the factor); the stored `uiScale` 1.5 assertion stays. New tests `SKN-04` (the select changes `prefs.skin`) and a card test (unavailable cards are inert). `SET-04 c`, `SET-05`, `SET-06` and `SET-07` stand.

## 6. Copy

Existing keys stay (all 88 are used). New keys in `settings` (add `settings` to `BAN_NAMESPACES`). Plurals: none.

| Key | EN | ZH |
|---|---|---|
| `general.skin` | Skin | 皮肤 |
| `general.skinList` | Skins | 皮肤列表 |
| `general.skinHint` | More looks are on the way. They show up here when they are ready. | 更多外观正在准备中，做好后会出现在这里。 |
| `general.skinPixel` | Pixel Quest | 像素远征 |
| `general.skinSummit` | Summit | 登顶 |
| `general.skinCardAlbum` | Card Album | 卡册 |
| `general.skinGuildForge` | Guild Forge | 锻造行会 |
| `general.skinClassic` | Classic (paper and ink) | 经典（纸与墨） |
| `general.skinInUse` | In use | 使用中 |
| `general.skinSoon` | Not available yet | 暂未开放 |
| `general.readable` | Readable text | 易读文字 |
| `general.readableHint` | Swap the pixel lettering for a plain, easy-to-read font. | 把像素字体换成朴素易读的字体。 |
| `general.themeLocked` | Pixel Quest is a night-time look, so the theme stays fixed while it is in use. | 像素远征是夜色风格，使用期间主题保持固定。 |
| `general.scaleHint` | Pixel skins draw at 1x, 2x or 3x pixel size, so this picks the closest size. | 像素皮肤按 1 倍、2 倍或 3 倍像素绘制，所以这里会选择最接近的大小。 |
| `general.scaleCompact` | 80 % and 90 % use a compact layout. | 80% 和 90% 使用紧凑布局。 |
| `nav.label` | Settings sections | 设置分区 |
| `nav.title` | Sections | 分区 |

Section buttons reuse `general.heading`, `practice.heading`, `data.heading`, `steam.heading` and `about.heading`. The skin names are product names and stay as listed even if a skin changes its own title later.

## 7. Motion and Reduce Motion

None on this page. Switches move their knob by one step with no transition; the skin change is a repaint (SVG sprites follow CSS variables, canvases repaint once on `SkinContext.version`). Reduce Motion needs no alternative. The skin change shows no cross fade.

## 8. Skin components

`Panel` (header, navigator and five section windows), `Icon` (padlock, scroll, book, `i`, `!`), `Select`, `Switch` (lime ON track with a check pixel, hollow OFF), `Field`, `DurationField`, `Button`, `Dialog` and `ConfirmDialog`, `Tooltip`. The skin card thumbnail of the active skin renders `ShellFrame` pieces at scale in a sandboxed box with `aria-hidden`; later skins add their own folder and become selectable without a page edit. The Steam LED is the same 6 x 6 sprite the HUD uses.

## 9. Open questions

1. Select plus cards (this spec) versus cards only. The select is the binding choice of `SKINS.md` and what tests can drive; the cards carry the "not yet available" message.
2. `Paper (light)` and `Moonlit ink (dark)` describe the classic skin; whether to rename them to neutral `Light` and `Dark` once more than one skin exists.
3. Disable Practice and Data actions in a read-only save (recommended) or keep toast-only failures.
4. Whether `classic` appears in the picker before it ships (this spec: no).
5. The thumbnail of the active skin as a live miniature costs one extra render of shell pieces; a static PNG per skin is the cheaper alternative.
