# 已知缺口清单（R10，2026-10-11）

范围：分支 `redesign/pixel-quest`，波次 1 到 4（R0 到 R9）完成之后、R10 评审包之前的真实状态。老板已接受设计并会自己微调，所以本文只记录差距，不重新设计，也不改产品代码。

依据：`findings/{LEAD-W4,R8a,R8b,R8c,R8d}.md`、第 4 波工作报告 `/tmp/iwbam-w4.json`（标注 partly 或 not fixed 的条目）、R10 重拍的 `docs/release/review/` 截图（逐张看过）、`docs/release/CHECKLIST.md`。

怎么读：每条给出「在哪里」和「精调意味着什么」。标记含义：

- 部分：已经改了一部分，剩余部分写在「现状」里。
- 未修：没有改动。
- 未见：代码改了，但没有在真实窗口里看到过，需要有人看一眼。
- 人工：只有人在特定机器上才能验证（见第四节）。

截图名都在 `docs/release/review/` 下，`extra/` 子目录里是附加的几张；索引见 `docs/release/review/INDEX.md`。

## 一、画面和布局

| 编号                    | 位置                                                                                                         | 现状                                                                                                                                                                                                 | 精调意味着什么                                                                                                                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| G-01（部分）LEAD 4      | 导图页 `features/mastery/GraphTab.tsx`、`visuals/graphModel.ts`、`visuals/TreeGraph.tsx`；截图 `en-04-graph` | `openDepth=1` 去掉了被切掉的第三列，但英文里 “Programming” 仍压到 +20 角标，根节点标签显示为 “Artificial Intellige…”。`GraphTab.tsx:45` 用 `(metrics as {zoom?: string})` 强转读取度量，类型不安全。 | 改标签和角标的宽度度量（graphModel 与 TreeGraph），或让标签换行；把 `zoom` 放进 `GraphMetrics` 类型再去掉强转。                |
| G-02（部分）LEAD 8      | 目标页 Tight 的纯图标页签 `Workspace.tsx`、`css/page-mastery-tree.css`                                       | 用 `font-size: 0` 折叠文字、保留可访问名称；没用 `iconOnly`（它不能按档位切换）。Tight 实际样子没有截到。                                                                                            | 在 Tight 档位真实看一次；要么给 `Tabs` 加按档位切换的 `iconOnly`，要么确认现在的做法可以接受。                                 |
| G-03（部分）LEAD 8      | 目标页 Wide 版式 `css/page-mastery.css:40`                                                                   | 用 `@media (min-width: 1620px)`（CSS 像素）替代 678 艺术像素；`data-tier` 没有 wide 取值。放大倍数 m=1 时目标树会固定 400 艺术像素、旁边的编辑窗口过宽，m=3 时永远不触发。                           | 给 `data-tier` 增加 wide，或用页面自己量宽度（Home 已经这样做）；然后在 1700x1000 和 2560x1440 看。                            |
| G-04（未修）LEAD 8 Home | 首页路线 `skins/pixel/road/tiles.ts` 的 `layoutFor()`、`css/road.css`                                        | 决定 D22 选了「路滚动、36 像素瓦片」，26 像素的 Medium 变体已删除；统计页 Medium 的路最后一块仍被切（有提示行 “Scroll sideways…”，未见）。                                                           | 老板决定：保持滚动，还是恢复 26 像素瓦片（改 `layoutFor()` 和 `road.css`）。                                                   |
| G-05（部分）LEAD 22     | 练习徽章卡片 `css/page-achievements-badges.css`；截图 `zh-CN-960-achievements`                               | Medium 及以下每张卡片左图右文、图以 `zoom: 0.5` 半尺寸画，卡片约矮 15 %，但整面墙仍不在首屏内；半尺寸让一个源像素和其他界面的像素不一样大。                                                          | 要么接受，要么去掉紧凑模式里的材质名称一行、或为紧凑模式画真正的小图（Skin 契约的 `MaterialBadge` “stage” 尺寸没有紧凑变体）。 |
| G-06（未修）新发现      | 网格 2（`grain=2`）在 1280x800 时是 Compact；截图 `extra/en-grain2-home`                                     | 导航竖栏只看得到 5 个图标加一个小圆点（Steam 点），基准、记录、设置三项看不到，也没有滚动提示；首页营地被切在视口里。可能是可滚动，没有核实。                                                        | 核实竖栏是否可滚动；加滚动提示或缩小图标；确认 Compact 下 8 个入口都可达（可达性的目标尺寸扫描只覆盖了点击目标大小）。         |
| G-07（未修）新发现      | HUD 槽位；截图 `en-01-home`、`zh-CN-01-home`                                                                 | 第三个目标槽 “Japanese” 在中文里显示 “日语 … 初窥…”，主角名 “Artificial Intellig…” 在 Full 档也被省略。                                                                                              | 检查 HUD 槽位宽度，或在 Full 档允许两行；中文名称缩写规则。                                                                    |
| G-08（未修）新发现      | 统计页 what-if 卡片；截图 `zh-CN-10-stats`                                                                   | 中文卡片换行为 “每天 1 小时：约 26.6 / 年后成为大师”，“年” 孤零零落在下一行。                                                                                                                        | 在 `stats` 的卡片里用 `keep-all` 或不换行空格（与徽章规则字符串的做法一致）。                                                  |
| G-09（未修）新发现      | 提示条位置；截图 `en-12-honest`、`zh-CN-12-honest`                                                           | “Read the Fine Print” 的 16 像素轻庆典提示条盖住右侧窗口 “At a glance / 一眼看懂” 的标题行。这也是第一次在真实窗口里看到 16 像素的提示条：图标框和文字都完整。                                       | 提示条偏移是否应跟随 `--frame-*` 并避开窗口标题；1 像素描边与图标外圈的重叠没有放大检查。                                      |
| G-10（未见）LEAD 11     | 首页空档案营地画面（布衣剪影、未点燃的火坑）                                                                 | 实现并有 vitest，但从未在屏幕上见过：空档案会跳到引导页，截图工具没有 `firstRunDone` 开关。                                                                                                          | 给截图工具加一个「空档案但已过引导」的启动方式后看一次。                                                                       |
| G-11（未见）LEAD 13     | 计划编辑器重复星期芯片的 3x3 对勾 `css/page-plan.css`                                                        | 没有截到按下状态。                                                                                                                                                                                   | 打开编辑器、按下几个星期，截图看。                                                                                             |
| G-12（部分）LEAD 12     | 里程碑编辑对话框 `css/page-benchmarks.css`                                                                   | 百分比文字已经有（截图 `en-09-benchmarks`）；对话框的像素样式（凹陷的虚线快选组、按下的对勾、青色边的 Steam 提示）没有截图看过。                                                                     | 打开对话框截图，必要时调整。                                                                                                   |
| G-13（部分）LEAD 7      | 里程碑已逾期精灵的变暗 `css/page-benchmarks.css:116`                                                         | 用 4 选 1 的抖动代替不透明度；`en-09-benchmarks` 里 “Earlier target” 的精灵读起来像噪点棋盘，比报告说的重；Tight 档本来就隐藏精灵。                                                                  | 换成更淡的令牌色或更稀的抖动图案。                                                                                             |
| G-14（部分）LEAD 8      | 里程碑页 Compact 的 24 像素精灵、统计页 Tight 的 26 周热力图                                                 | 精灵是 32 像素图标缩到 24，非整数倍；26 周裁剪和 “Show the full year” 只有单元测试，没有截图；`fullYear` 状态不会重置。                                                                              | 画一张 24 像素的真图（或改 32），截 Tight 统计页，必要时重置状态。                                                             |
| G-15（部分）LEAD 15     | 引导页 `templates.pick` 与对话框模式                                                                         | 模板按钮的可访问名称已接上；对话框模式的扁平化要改 `ui/Dialog.tsx`，没做。                                                                                                                           | 需要有人改 `Dialog.tsx`。                                                                                                      |
| G-16（部分）LEAD 9      | 轻庆典图标 `features/celebrations/LightIcon.tsx`、`css/page-celebrations.css`                                | 提示条 16、横幅 24 艺术像素的图标框有了，但是 CSS 斜角方框加档位描边，不是规格里按档位变形的物品框精灵（圆、六边形、盾、爆裂）；里程碑图标是指南针、每日目标是日历（规格是路标和日环）。             | 若要真正的精灵框，需给 `CelebrationArtProps`（`skins/types.ts`）加可选 kind，再画 16 与 24 的框。                              |
| G-17（未修）R8b 16      | `tests/a11y/run-axe.mjs` 的高窗口兜底                                                                        | 800 像素高度下目标页大纲行在内层滚动区，axe 的颜色对比规则会因 “midpoint exceeds the grid bounds” 整条不跑；run-axe 自动改用 2400 像素高窗口兜底（0 违规）。不是产品缺陷。                           | 保留兜底；任何不经 run-axe 的 axe 运行都有同样盲区。                                                                           |
| G-18（部分）LEAD 3      | 目标页大纲选中行的 “小时”                                                                                    | 小时列 `min-width` 68 改成 76 艺术像素，没能复现被切的状态；Medium 与 Tight 的大纲行在首屏之外没截到。                                                                                               | 目标页（`zh-CN-03-outline`）看起来紧但不切；Medium/Tight 需要人看。                                                            |
| G-19（未修）新发现      | 目标页首屏布局；截图 `en-03-outline`                                                                         | 800 像素高度时角色面板和技能占去约 360 像素，大纲只露出 4 行；Graph 与 Mosaic 页签要往下滚才在视口里（评审包用方向键滚动）。                                                                         | 属于版式取舍；可以考虑可折叠的角色面板，或把页签放到面板上方。                                                                 |
| G-20（未修）R8b         | HUD 窗口，易读文字模式、1.5 倍显示、960x640                                                                  | 练习窗口已修；其他 HUD 窗口（主角名与 17/33 小时行、吉他与日语槽位）在这个组合下仍被切。                                                                                                             | 用同样的办法修 `HudRow`、主角和槽位 CSS；先在 `--readable --dpr 1.5` 下看。                                                    |
| G-21（未修）新发现      | 英文徽章 “N more for <Material>” 的换行；截图 `en-08-achievements`                                           | 换行会落在材质名的两个单词之间（“149 more for Grand / Master”）。中文已改。                                                                                                                          | `materials.json` 英文的 `remaining` 用不换行空格。                                                                             |

## 二、文案和格式

| 编号                     | 位置                                                                | 现状                                                                                                                                                                        | 精调意味着什么                                                                  |
| ------------------------ | ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| G-30（未修）新发现       | 结果页 “How far it moved”；截图 `en-07-results`、`zh-CN-07-results` | 变化量显示成 “+less than 0.1”、“+less than 0.01”（中文 “+不到 0.1”）：加号后面跟文字，读起来别扭。                                                                          | 小于阈值时去掉加号，或写成 “under 0.1”（`results` 命名空间，不改核心数值）。    |
| G-31（部分）R8a 7        | 百分号前的空格 `src/shared/i18n/format.ts` 的 `formatPercentSpaced` | 空格是设计文档定的（与 “273.0 h” 一致），没有字体清晰度方面的理由；中文母语者可能要求去掉（“51.6 %”）。已记入 `docs/dev/copy-deck.md` 和 CHECKLIST。                        | 老板或母语审校决定；改动只在 `format.ts`，会牵动测试快照。                      |
| G-32（未修）R8a 9        | 日志文件路径 `span.pq-log-path`（pages-misc）                       | 长路径被截断，没有 title 或屏幕阅读器全文。                                                                                                                                 | 加 `title={fullPath}` 和 sr-only 全文，或允许两行。                             |
| G-33（部分）LEAD 5       | 首页今日计划紧凑行 `PlanWindow.tsx:26`                              | 英文紧凑行显示 “30 min”（短格式 `plannedShort`），完整句 “N min planned” 只放在 title 提示里，触屏和多数读屏器看不到；中文不变，与规格 “30 min planned” 不同。              | 恢复完整文字（让行更高），或把完整句放到 sr-only。                              |
| G-34（未修）新发现       | “+N extra” 一行 `PlanWindow.tsx:68`                                 | 只要当天秒数大于目标就显示，数值取整分钟，超出 30 秒时会写 “+0 min extra”。                                                                                                 | 超出不足一分钟时不显示，或显示秒。                                              |
| G-35（未修）新发现       | 里程碑百分比 `BenchmarkRow.tsx:45`                                  | `Math.floor(x*100)/100` 的浮点乘法会让整数百分比少 1 个点。                                                                                                                 | 先取整再除；加边界测试。                                                        |
| G-36（部分）R8a          | 动态键                                                              | `material.*`、`badge.*`、`outfit.*`、结果页缩放键已逐个对照；`status.*`、`errors.*` 没有枚举；结果页只看了中文空状态，没看有内容的结果页里每种庆典。                        | 用一次完整演示跑全部庆典种类，中英各一遍。                                      |
| G-37（人工）原 CHECKLIST | 中文新增 402 条、改动 72 条字符串                                   | 母语审校还没做。`docs/release/zh-CN-review.csv` 已于 R10 用 `npm run export:copy` 重新导出（1469 行）。名称冲突：材质 “大师” 与段位 “大师”；“目标” 既是 Mastery 又是 Goal。 | 母语审校；材质改名只改 `materials.json`（见 `MATERIAL-LADDER.zh-CN.md` 末节）。 |

## 三、测试、工具和文档

| 编号                      | 位置                                            | 现状                                                                                                                                                                                                                             | 精调意味着什么                                                                                                                           |
| ------------------------- | ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| G-40（未修）R8b 17 的尾巴 | `tests/skins/parts.contract.test.ts`            | 「被抑制的升级只通知一次」只循环 pixel，注释说回退版从不调用 `onPromotionEnd`，现在已不对；回退版只有 `skins/_fallback/MaterialBadge.test.tsx` 覆盖。                                                                            | 把回退版加进契约循环，改注释。                                                                                                           |
| G-41（未修）R8c           | `css/hidden.pause.test.ts`                      | 只是文本匹配 CSS 源码；`measure-idle` 的 hidden 场景现在报告 0 个运行中也 0 个暂停，不再演练 MaterialBadge 与庆典光环的暂停规则。                                                                                                | 加一个在 Electron 里真实检查 `animation-play-state` 的场景。                                                                             |
| G-42（未修）R8c           | `docs/dev/PERF.md` 的测量表                     | 表和说明还是修复前的数字和解释，只有 “Closing ladder” 一节是新的。R10 在本机重跑的结果见第五节。                                                                                                                                 | 在安静的机器上重跑并更新表格。                                                                                                           |
| G-43（未修）R8b           | `MosaicPainter.tsx` 图例悬停                    | 只支持鼠标，图例行不可聚焦，没有键盘等价操作；文件在 R9 里是越界编辑（已披露）。                                                                                                                                                 | 让图例行可聚焦并响应焦点。                                                                                                               |
| G-44（未修）R8c 3         | 真正最小化窗口时的 CPU                          | 自动化无法让 `document.hidden` 经真实最小化变真；已记入 CHECKLIST。                                                                                                                                                              | 人工，见第四节。                                                                                                                         |
| G-45（未修）新发现        | 评审包工具                                      | `shot-flow.mjs` 没有「滚动」步骤，评审包用方向键滚动目标页；结果页需要真实等待一分钟（每种语言一次）；`shot-flow` 的 `demo: true`（主进程演示世界）会忽略哈希里的 `lang`，评审包因此只用渲染进程演示世界（路由里写 `?demo=1`）。 | 若要更快或更稳，给 `shot-flow` 加 scroll 与 `time` 步骤。                                                                                |
| G-46（未修）新发现        | 许可证文本                                      | 关于页写了 Fusion Pixel Font 包含 Boutique Bitmap 9x9，但 `fonts/LICENSES/` 只带 ark-pixel、cubic-11、galmuri 三份，所以包里也没有 Boutique Bitmap 的声明。本次没有联网，没有补。                                                | 从 Fusion Pixel Font 发行包取该声明放进 `fonts/LICENSES/`，再把路径加进 `scripts/pack-verify.mjs` 的 `LICENSE_FILES`。已写入 CHECKLIST。 |
| G-47（已处理）新发现      | Inter、Noto Sans SC、JetBrains Mono 的 OFL 文本 | 之前不随包发布。R10 在 `electron-builder.yml` 的 `extraResources` 加了这三个包的 `LICENSE`，pack-verify 断言存在。                                                                                                               | 无。                                                                                                                                     |
| G-48（未修）新发现        | 截图和商店胶囊图                                | 商店胶囊图仍是旧的程序化风格（盆景），和 16 张新截图不是同一种外观，设计上本来就不覆盖；Steam 成就图标同理。                                                                                                                     | 可选：`npm run store-art` 重新做。                                                                                                       |

## 四、只有人在特定机器上才能验证（CHECKLIST 里都有）

1. Windows 125 % 与 150 % 显示缩放：`border-image` 清晰度、数字族 `PQ Num` 的 `size-adjust` 基线、小数像素漂移；150 % 时默认窗口是 Medium（D29，老板确认）。
2. 带 Fusion Pixel 的输入法组合输入（Windows 微软拼音、macOS 拼音）。
3. 1440p 与 4K 的舞台外观（舞台约 1580 像素后不再变大，两侧是星空背景）。
4. 中文新字符串的母语审校（G-37）；Steam 成就文本冻结（D14）通读。
5. 真实 Steam 客户端：Steam 圆点、解锁提示条、叠加层。
6. Windows 上的空闲 CPU 与最小化 CPU（`measure-idle.mjs` 用 `ps`，只能在 macOS 或 Linux 跑）；打包版最小化后的 CPU。
7. 屏幕阅读器（VoiceOver、Narrator 或 NVDA）的实际 Tab 顺序。
8. 签名与公证（R10 只做了 ad hoc 签名的 `pack:mac`）；Windows 包（`pack:win`）和通用 macOS 包没有在本机构建。
9. 授权文本：Boutique Bitmap 声明（G-46）。

## 五、R10 实测记录（本机 M 系列 Mac，2026-10-11）

- 评审包：`node scripts/review-pack.mjs` 写出评审 26 + 8 张、附加 13 张、商店 16 张；`--check` 逐个核对尺寸与文档链接。
- 打包：`npm run pack:mac` 然后 `npm run pack:verify -- mac-arm64`：34 项检查全部 ok，包括 `Resources/licenses/` 下 11 个许可证文件和署名与 `AUTHORS.json` 一致。
- 关闭梯子的逐条结果见 R10 工作报告；任何失败都在这里作为发现登记，不隐藏。

### 关闭梯子的结果（2026-10-11，本机，全部在最后一次文件改动之后运行）

| 命令                                                       | 结果                                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run verify`（typecheck、lint、test、build、selftest） | 退出码 0；252 个测试文件、3365 通过、4 跳过；selftest 18 行全部 ok；构建只有既有的 chunk 体积警告                                                                                                                                                                                      |
| `npm run test:coverage`                                    | 退出码 0；252 个文件、3365 通过；语句 95.96 %，分支 90.16 %，函数 93.56 %，行 97.38 %                                                                                                                                                                                                  |
| `npm run test:tz`（4 个时区）                              | 退出码 0；每个时区 19 个文件、489 通过                                                                                                                                                                                                                                                 |
| `npm run test:perf`                                        | 退出码 0；5 个文件、12 通过                                                                                                                                                                                                                                                            |
| `npm run test:e2e`                                         | 退出码 0；59 通过（2.5 分钟）                                                                                                                                                                                                                                                          |
| `npm run check:i18n`                                       | ok（21 个命名空间）                                                                                                                                                                                                                                                                    |
| `npm run build:check`                                      | ok                                                                                                                                                                                                                                                                                     |
| `npm run check:bundle`                                     | ok（非发布模式，34 个脚本，2 个带哨兵串）                                                                                                                                                                                                                                              |
| `node scripts/gen-pixel-icons.mjs --check`                 | All files up to date                                                                                                                                                                                                                                                                   |
| `node scripts/gen-pixel-frames.mjs --check`                | frames.css is up to date                                                                                                                                                                                                                                                               |
| `node scripts/gen-pixel-materials.mjs --check`             | All 34 files up to date                                                                                                                                                                                                                                                                |
| `node tests/a11y/run-axe.mjs`                              | 退出码 0；axe: 0 violations（46 个路由和状态组合，两种语言，暗色）；340 个 incomplete 不是失败：298 个按调色板算术满足要求、42 个是透明覆盖文字、低于要求 0 个                                                                                                                         |
| `node tests/a11y/run-target-sweep.mjs`                     | 退出码 0；152 页，0 失败。注意：成就墙页（`achievements`、`wall-flame`、`wall-list`）以及关于、目标列表页在个别缩放下仍有 1 到 6 个「undersized」目标，被工具计为豁免（间距例外），不算失败                                                                                            |
| `node scripts/measure-idle.mjs`                            | 退出码 0；home 2.92 % CPU、平均 502 MB（最大 512 MB）；mastery-graph 1.26 %、520 MB；results 0.91 %、476 MB；hidden 0.52 %、490 MB；四个场景 raf 0、运行中动画 0。预算 3 % 与 600 MB：通过，但首页 2.92 % 非常接近 3 %（运行时本机 load 约 1.5，R8c 在安静机器上测得 1.64 %），见 G-42 |
| `node scripts/review-pack.mjs --check`                     | 63 张图检查完毕，0 个问题                                                                                                                                                                                                                                                              |
| `npm run pack:mac` 然后 `npm run pack:verify -- mac-arm64` | 都是退出码 0；34 项 ok（含 licenses 11 个文件、署名与 `AUTHORS.json` 一致、打包版 selftest 18 行）；ad hoc 签名会提示缺少 `disable-library-validation` 的既有警告                                                                                                                      |

没有失败项需要登记。上面表里的数字以 `/tmp/r10/L-*.log` 为准，运行后可能被清理。

## 主会话补充（2026-10-11 收尾检查）

- **成就页的十一档阶梯：** 展开后只有材质名和次数，没有材质小图。预览原型里每一档都有 64 像素的材质底图，游戏里可以补上（`features/achievements/Badges.tsx`，复用 `MaterialBadge` 的 static 模式）。
- **审查中提到的两个小点：**
  - 备用皮肤的 `MaterialBadge` 只在部分分支里调用 `onPromotionEnd`，目前只有像素皮肤，用户看不到差别。
  - 测试时钟的 `IWBAM_TIME_START` 已经实现，但还没有测试用例使用它。
- **`docs/dev/PERF.md` 的数据表没有更新：**
  - 最新实测：首页空闲 2.92%（预算 3%，测量时机器负载约 1.5）、目标页导图 1.26%、结算页 0.91%、隐藏窗口 0.52%。
  - 上一波在较安静的机器上测到首页 1.64%。
  - 建议在空闲的机器上复测一次。

## 微调轮之后（2026-10-11，主会话）

- **已处理：** 本清单的大多数条目已在微调轮修复，提交信息里有逐条列表。
- **仍是“部分”的条目：**
  - G-12：基准编辑对话框的细节。
  - G-14：紧凑档下统一使用 32 像素精灵（这是主会话的决定）。
  - G-20：在 1.5 倍缩放加易读文字时，HUD 只剩少数情况会切字。
  - G-36：还没有把所有庆典种类都截图看过一遍。
  - G-45：截图工具的时间步骤仍依赖真实等待。
- **G-09 的取舍：** 提示条改到右下角（庆祝）和左下角（提示）以后，不再盖住窗口标题；但在 960x640 时可能短暂盖住页面右下角的内容。提示条会自己消失，这一点接受。
