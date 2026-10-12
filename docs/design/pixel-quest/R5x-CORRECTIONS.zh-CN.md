# R5x 实机纠偏计划

2026-10-09。GPT 6.1 Sol / high 基于实际 PNG、DOM 几何及 E2E 输出规划；按用户本轮最新策略，检查发现问题统一由 Sonnet 5.5 / medium 修复；Sonnet 5.5 / high 独立复核。新实现仍可用 Gemini 3.8 Flash / xhigh，触达 token 限制时也切换到 Sonnet 编码。仍不进入 R6 或新增皮肤，不提交或推送。

## 已核实的输入

- 第一轮 `verify`、i18n、资源 freshness 通过：201 个测试文件，2696 项通过，4 项跳过；旧 13 项 E2E 通过。
- Full 休息券框的 `scrollWidth 80 > clientWidth 76` 已通过仅调整其 padding 修复，后续截图该项通过。
- Medium 960×640：目标筹码内框 56×56 CSS px，纵向内容 61；rank 横向内容 72。证据为 `/tmp/iwbam-r5x-shots.62e5C4/matrix-home-960x640-g1-en.{png,json}`。
- 公共 `Icon size={8}` 会选最近的 16-art 网格，不等于真实 8×8 sprite。
- Full Today 状态行实际 `scrollHeight 36 > clientHeight 34`，新增 E2E 的严格断言捕获了它。
- 1280×800 DPR 1.25 是 Full，DPR 1.5 才是 Medium；已纠正测试预期。
- 窄屏键盘 E2E 在与拍图同时运行时失败，串行隔离用例通过；新鲜 Electron 中 Enter/Escape 前后计时器始终 idle。不能据此修改计时行为，最终 GUI 拍图及 E2E 串行运行。

## 数字与布局纠偏

### A：目标筹码

所有权：`GoalChips.tsx`、`shell.css`、`bar.css`、`shell.test.tsx`。

- 去掉 render 中读取 DOM/Readable 的单位推断。Medium 小时/天数都只显示数量；Full 与 options 显示完整单位，中文为“小时”。精确 title/aria-label 保持。
- 以语义字段区分数量、Top rank 和空值，不靠删除字符串后缀；数字不拆 span，不新增 Quantity 组件。
- 私有真正 8×8-art 星/旗/宝箱 marker 放在 GoalChips 文件内，不改变公共图标目录或把 16-grid 压缩冒充 8-grid。
- Medium 32×32-art 内高 28-art：marker 8 + Head 行 16，还余 4；Full 48×32-art 内高 28：Text 标签 8 + Head 行 16，还余 4。
- 可在局部 CSS 复用 Jersey 20 的 digits-only 字体别名，让完整值仍是一个文本节点，数字外观为 Head、单位为 Text；Readable 对应数字 20、单位 14。
- Readable 的 Text/Head 行预算分别为 en 20T / zh 24T 和 28T，T 是 text scale，不能当作 grain。需要扩大 Full 框时，统一尺寸变量并同步 bar 右侧预留，固定底边向上增长；不允许碰撞控制或缩小数字掩盖问题。
- Master/empty 非数值状态使用 Text 角色，保留完整含义。

### B：Today

所有权：`TodayWindow.tsx`、`hud.css`、`hud.pixel.test.tsx`。

- 用独立、稳定的 met/bonus 行，不拆数字；bonus 与未达标剩余时间都使用 figures 角色。
- 去掉 flex-shrink/max-height 裁切。普通模式内高预算：header 10 + amount 10 + 当前 meter 6 + met Text 8 + 状态间隔 1 + bonus Num 10 =45-art，加 6-art 框仍为 104×51。
- 顶部三行没有额外 gap。未达标状态是 10-art Num 行。
- Readable 各行取实际角色行高与艺术行高的较大者，外高随预算增长，并验证 sidebar 底部及 bar 不相撞。
- 保留未达标/刚达标/超额状态的完整信息，不隐藏 bonus、不降低字体可读性或放宽测试容差。

## 独立审查发现的两个实质问题

1. Tight 隐藏 Pause/Resume/Stop 的可见 span 后，按钮没有 accessible name。为三个按钮补本地化 aria-label/title，保持原有操作和布局；真实 Chromium 中按名称查询并验证。
2. 导航 tooltip 在跨 tier 时保留旧坐标/状态。App NavMenu 与 standalone Menu 都需要正确清理或重算，避免 Compact/Tight 切换错误定位、从 Full 返回时无 hover/focus 仍显示旧 tip。保留 listener cleanup、语言和 Escape 行为。

Practice options 在 modal 后方保持配置不是已证实的数据缺陷，本批不据此改计时或 modal 行为。

## 集成和最后验收

集成测试者独占 `tests/skins/shell.pixel.test.ts`、`e2e/shell-layout.spec.ts`，更新 Medium 裸数量断言并增加新尺寸与 accessible name 回归；保持单实例、完整 options 单位和配置不丢失。每个文件不超过约 400 行，必要时使用独占的小测试 helper。

最后串行执行 repo verify、i18n、资源检查、全部 E2E、实际 PNG/JSON 捕获；严格核验原 61>56、72>56、36>34 消失。覆盖 en/zh、DPR 1/1.25/1.5、Readable、short、options、运行/暂停和导航 focus。交 Sonnet 独立复核，仍在 CP2 等待用户的设计判断。

## 追加实机发现

- Medium/Full 数值与 Today 行预算修正后，继续修复 Compact 的有界导航框（仅 nav 内部滚动，末尾 LED 可见），以及把误写为 `> span` 的火焰选择器改为真实 SVG。Short/Tight 保持 9×12 网格每格 1 art；Tight 的 Best 与 pip caption 仅转为 SR-only，完整内容仍在可访问树及 title。
- Pause/Resume/Stop 非 Tight 槽位扩大到 24 art，消除英文 Resume 的 74>64 横向裁切；没有缩写标签或改变计时行为。
- Master 的 Readable 最高段位文本在真实 widget 中复现内部裁切；Full 最小宽预算从 80T 改为 96T，Medium 使用真实段位名，完整 Top rank 文本仍在 title/aria。几何测试新增 value 自身的 scroll/client 与行数，不再只检查父框。新增中英文 Full/Medium、Text/Readable fixture。
- DPR 测试发现基础 appearance 路径的陈旧状态：页面 dpr=1.5、宽 1280 时，CSS ui-scale 仍为 1，tier 错留 Full。DPR 专用用例改为以真实 Electron `--force-device-scale-factor` 启动，同 DPR 的 resize 只改尺寸，不重复扰动比例；两轮串行压力测试分别 60/60 与 72/72 通过。应用路径本身已在 resize/ResizeObserver 重新读取 DPR，复用原 onDprChange/grainFor 路径并清理 listener，不增加 polling/idle loop；新增缺失 media change 的 1→1.5→1 回归通过。最终 closure 全套复验已通过。
- 最后视觉检查又发现中文 Full Readable 的 Today bottom718 超过 bar top704；改为有界侧栏、仅菜单内部滚动、Today 不收缩，保持字体与奖励行。最终 bottom696、bonus690、bar704；新增1280中英文100/125%回归，全套45E2E与72张逐图碰撞检查通过，独立审查关闭此项。

