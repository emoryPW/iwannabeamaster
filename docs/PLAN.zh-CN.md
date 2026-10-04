# I Wanna Be A Master：统一实现方案（简体中文版）

> 本文是 `docs/planning/PLAN.en.md` 的中文版，写给开发者（也就是你）。章节编号 0-16 与英文版一一对应，所有决定、规则、数字和成就表都保持一致。编码代理只读英文版，**两版若有出入，以英文版为准**。本中文版已于 2026-10-04 随英文版定稿同步：包含你对四个问题的回答，以及一轮独立核对之后的修订。

首席架构师合并后的方案，定稿于 2026-10-04。以方案 A（`design-A-pragmatic`，范围与任务图）为底，嫁接了方案 B（`design-B-game`）的游戏手感层和方案 C（`design-C-reliability`）的可靠性检查，并已按技术评审与需求评审的意见修订（见第 16 节），随后落实了你对四个问题的回答，又经一轮独立核对后定稿（第 14、16 节）。第 12 节的任务由 Sonnet 5.5（medium effort）代理执行，并以 “PLAN 5.4” 的形式引用章节。规范性附件：research-3 第 9 节（测试 ID 与 given/when/then 文本）、research-2 第 3.6 节（模板）、research-4 第 4 节（已验证的配置）。凡标注 **[unverified]**（未验证）的内容，都表示从未在真实的 Steam 客户端、Windows 或已签名的 macOS 构建上实际跑过。

**阅读约定：** “目标”指 *mastery*，即一棵以 10,000 小时为根的目标树；树上的其他节点叫“子目标”。代码标识符、文件路径和命令保持英文；术语第一次出现时会在括号里附上英文。

**目录：** 0 概要 · 1 产品愿景与定价 · 2 功能规格 · 3 技术栈 · 4 架构 · 5 领域模型 · 6 持久化与同步 · 7 Steam 集成 · 8 UX/UI · 9 国际化 · 10 测试策略 · 11 构建、打包与发布 · 12 实现任务图 · 13 风险 · 14 你已做出的决定 · 15 编码后的人工清单 · 16 评审变更记录

## 已确认的决定

你已于 2026-10-04 回答了编码前的四个问题（详见第 14 节）。下表是你的答案，以及它们在方案里的落实方式；这些答案有约束力，方案和任务都已按它们修订。

| # | 问题 | 你的答案 | 这意味着什么（落实位置） |
|---|------|----------|--------------------------|
| 1 | 技术栈 | **Electron + React + TypeScript**，按原方案 | 方案不变，代价也照旧：两个系统上都没有 Steam 覆盖层，也没有 Steam 原生的成就弹窗（我们自己画 toast）；安装体积 300-520 MB；Windows 版本从未真正跑过（3.2、第 13 节）。 |
| 2 | 连续练习规则 | **休息券保持开启**：每 6 个练习日得 1 张，上限 3 张；一个练习日 = 15 分钟计入时间；一天从 04:00 算起。**但连续练习类成就要密得多** | 休息券的 `RULES` 不变。连续练习的成就阶梯改为 **65 档**：1-10 天逐天、15-100 天每 5 天、150-1000 天每 50 天、再加 365 天（绕日一周），以及 1500-10000 天每 500 天（7.4）。Valve 在新应用通过 Profile Features 门槛之前只允许 100 个成就（research-1），所以最后 **18 档（1500-10000 天）首发仅限游戏内**（定义里的 `onSteam` 为 false）：它们照常评估、庆祝、写入账本、显示在成就页并生成图标，但不会推送给 Steam。上限放开之后，只需改两个 `RULES` 字面量并在 Steamworks 补录这 18 条，账本里已有的解锁就会自动推送给 Steam（7.8、15）。 |
| 3 | 小时类成就 | **两种阶梯都要** | `HOURS_<N>` 看最好的单个目标（`peakMasterySec`），`TOTAL_HOURS_<N>` 看所有目标合计（`totalCreditedSec`）；阈值相同，各 12 档（1、10、50、100、200、300、500、1000、2500、5000、7500、10000 小时）；统计 `STAT_PEAK_MASTERY_MIN` 和 `STAT_TOTAL_MIN` 都启用；`SECRET_WRONG_UNITS` 仍按单个目标；`RULES.hoursScope` 开关已删除（7.4、7.5）。 |
| 4 | “计划到分钟” | **两种都要**：每个节点保留分钟级预算，**另加按日期安排的计划块**，并且提前到 v1.0 | `PlanBlock` 实体（可同步）、6 个 `plan.*` 命令（含按星期重复和按系列删除）、首页“今日计划”条、计划页、节点侧栏的“排进日程”、“本次成果”页面里的计划行；另有两个计入 100 个上限之内的成就 `PLAN_FIRST` 和 `PLAN_DAY_KEPT`（2.8、5.10、7.4）。`schemaVersion` 仍为 1。 |

**按这些答案，首发的数字是：** 游戏内共 **111** 个成就，其中 **Steam 93 个**（47 个连续练习 + 24 个小时类 + 3 个练习日 + 17 个其他 + 2 个计划），仅限游戏内 **18** 个，隐藏 5 个，Steam 统计 5 个；离 Valve 的 100 个上限还剩 7 个名额。关闭休息券时是 110 个，其中 Steam 92 个。任务图为 **36 个任务、10 个波次**。

**已按默认值定下、但随时可改的事项**（括号里是改动位置）：

- **哪些时间计入成就**（原先的“计入时间”问题）：计时器记录，加上结束于 72 小时之内、单条不超过 12 小时的手动记录；其余（更早的手动记录、CSV 导入、已有经验、重叠 / 未来 / 时钟偏差的记录）只推进段位和图表（`RULES.credit`：`manualWindowH: 0` = 仅计时器，`null` = 所有手动记录都计入）。
- 每天最多计入 16 小时（`dayCapSec`）；每日目标默认 30 分钟（`DEFAULT_DAILY_TARGET_MIN`）。
- Steam 的成就上限（`RULES.steamAchievementCap`，现为 100）和“仅限游戏内”的连续练习起点（`RULES.steamStreakMaxDays`，现为 1000）：上限放开时改这两个字面量（7.8）。
- 定价 $9.99，v1.1 提供免费 demo（**2026 年 12 月 15 日前**决定：2027 年 2 月 22 日至 3 月 1 日的新品节 (Next Fest) 须在 2027 年 1 月 10 日前报名，否则只能等到 2027 年 6 月）。
- 简体中文文案先由 AI 起草：你校对 `docs/release/zh-CN-review.csv`，发行前最好再请母语编辑复核，否则商店页要声明使用了 AI 本地化。
- 现在就加入 Apple Developer Program；Windows 版首发不签名。
- 盆景作为主视觉（砍减顺序里靠前，见 2.1）；1.0 没有托盘、迷你计时器、全局热键和提醒。

**发行后不可更改：** App ID、文件夹名 `IWannaBeAMaster`、云存档路径、成就 API 名称，以及（一旦发布）成就文本。T24 之前请确认最终的开发者或公司名称；进入 Steamworks 录入之前，`RULES` 必须最终确定（15.2）。

## 0. 概要

**I Wanna Be A Master** 是一款面向 Windows x64 和 macOS（universal）的 Steam *游戏*（类型 Game）：一个离线优先 (offline-first) 的 Electron 44 应用。玩家种下一个 *mastery*（目标）——一棵固定为 10,000 小时的目标树；把它逐级拆成子目标，一直细化到分钟级的预算；用崩溃安全的计时器或手动录入来记录时间；为之后的日子安排计划块；设定小时里程碑；并在首发时赢得 93 个 Steam 成就（游戏内共 111 个：按单个目标的小时、所有目标合计的小时、连续练习天数各有一条密集的阶梯；其中最长的 18 档连续练习只在游戏内显示，等 Valve 放开 100 个的上限后再上 Steam）和 12 个段位，同时看着一棵盆景慢慢长大，收获一场场庆祝演出。规则全部放在纯 TypeScript 核心 (core) 里，用模拟的 Steam (mock Steam) 做无头测试；Steam 本身藏在适配器 (adapter) 后面。

最重要的五个决定：

1. **Electron 44.5.1 + steamworks.js 0.4.0，置于 `SteamAdapter` 之后，默认使用 mock。** 这是在这台 Mac 上唯一端到端验证过的技术栈；Tauri、Godot、Unity 被否决（3.2）。
2. **主进程 (main process) 持有文档，纯核心持有规则。** 只有一个 `dispatch(Command)` IPC 入口，以补丁 (patch) 的方式同步到渲染进程 (renderer) 的镜像 (mirror)：渲染进程崩溃不会丢任何一个小时。
3. **诚实、持久的数字。** 以秒存储、以分钟规划。“计入”的时间（计时器记录，或距今不超过 72 小时的手动记录）用于连续练习和 Steam；其余的只推进进度。会改变时间的命令在确认之前先 fsync；解锁账本 (unlock ledger) 只增不减。
4. **温和的连续练习。** 一个练习日 = 15 分钟计入时间（一天从 04:00 算起）；休息券（每 6 个练习日得 1 张，上限 3 张）可以顶掉漏掉的日子；最佳纪录永久保留，并由一条含 65 档成就的密集阶梯来标记。
5. **没有美术师也有游戏手感。** 程序化生成的盆景、徽记 (sigil)、奖章和合成音效；奖励显示在“本次成果” (Results) 页面，绝不在练习中途弹出；使用我们自己的 toast（轻提示），因为 Steam 覆盖层在 macOS 上无法 hook Electron。

依赖你的回答或 Valve 限制的规则（休息券、计入时间、练习日时长、Steam 的连续练习起点和成就上限）都是同一个 `RULES` 对象的字段（5.9）：改一个答案只需改一行，文案、统计和测试会随之更新。

### 0.1 源方案之间的冲突及其取舍

- **持久化：** 方案 C 的预写日志 (write-ahead log) 对“单用户、单文件”来说是过度设计。改为：快照 (snapshot)，加上“会改变时间的命令先 fsync 再回复”、“替换前先验证”和守恒校验 (conservation guard)（5.7）。
- **连续练习与计时器：** 练习日固定为 15 分钟（A 和 B 曾做成可配置）；休息券每 6 个练习日 1 张、上限 3 张（A、C 选的是 7 和 2）；A 删掉的“跨时区跳日桥接” (zone-jump bridge) 予以保留；计时器下限 5 秒（不是 60 秒），并增加“3 小时忘记关计时器”的提示（10 分钟宽限期）。
- **范围：** 首发 93 个 Steam 成就、游戏内共 111 个（候选方案分别是 35 / 50 / 46 / 41 个；你随后要求加密连续练习的阶梯、加入合计小时的阶梯和计划块，同时要留在 Valve 的 100 个上限之内）；小时数既按最好的单个目标计，也按所有目标合计；方案 B 的 Ink 经济系统被砍掉；research-3 的 72 小时 / 12 小时计入窗口优于 research-2 的 24 小时 / 8 小时；“被超越 (beaten)”的里程碑采用方案 C 更严格的规则（2.6）；保留 Steam 服务器时间校验——它是防范“改系统时钟后补录计时器记录”的唯一手段。

## 1. 产品愿景、支柱、定位与价格

**愿景。** “Everyone says it takes 10,000 hours. Find out, one honest hour at a time.”（中文：都说一万小时成就大师。那就从第一小时开始。）每一分钟“计入”的练习都会让一棵盆景长大，而这棵盆景同时也是你的目标树：树干粗细代表小时数，枝条是子目标，花是里程碑。

**五大支柱：**

- 长线游戏：只有一把 10,000 小时的标尺。
- 你自己的树：八层结构、分钟级预算、自己设定的里程碑。
- 诚实：绝不四舍五入往上凑，并设有“实话实说” (Honest Page) 页面。
- 温和：休息券，没有愧疚式文案，默认不发通知。
- 轻量且私密：离线、无需账号、无遥测。

**Steam。** 类型选 **Game**（24 个可比产品全是 Game；Valve 的“非游戏”清单里没有追踪类工具）；类别 Casual、Indie、Simulation；标签 Utilities、Time Management、Cozy、Relaxing、Idler、Casual、Singleplayer、Education、Minimalist（绝不使用 Platformer）；只勾选 Achievements、Stats、Cloud 三项特性；支持 Windows 10+ x64、macOS 13+；语言为英文和简体中文。副标题为 “10,000-Hour Mastery Tracker”（同时用来和 *I Wanna Be the Guy* 系列的同人游戏区分开；做胶囊图之前先查商标）。**定价** $9.99（首发 15% 折扣；约 33-38 元人民币），免费更新，以后可能出纯外观 DLC，v1.1 起提供免费 demo。

## 2. 功能规格

### 2.1 范围分级

- **v1.0：** 2.2-2.8 的全部内容（含计划块）；首发 93 个 Steam 成就（游戏内共 111 个），使用我们自己的 toast，并带离线解锁队列；云存档；带四档庆祝的“本次成果”页面；盆景；小时方格 (Mosaic)；树状导图；JSON/CSV 导出与导入；备份；英文 + 简体中文。
- **v1.1：** 免费 demo（2027 年 2 月新品节的报名 1 月 10 日截止）；托盘 / 迷你计时器 / 全局热键，以及需要主动开启的提醒（两者都需要常驻进程）；番茄钟；空闲检测；拆分练习记录 (split)；回收站列表；休假 (Vacation)；每周回顾；以连续天数为目标的里程碑 (streak-length benchmarks)；拖拽改变父节点；繁体中文 / 日语 / 韩语；Rich Presence。**永不做：** 排行榜、付费冻结或加速道具、开箱、广告、强制账号、遥测。
- **进度吃紧时的砍减顺序：** T25 商店美术 → 盆景（改用徽记加进度环）→ 小时方格 → 导图标签页 → 按目标分别统计的连续练习 → 预测的“假设情景” (what-ifs) → T2 横幅与 Digest 合并提示 → 热力图 → 计划的重复功能 → 多余的模板 → 音效 → 休息券（最后才动）。

### 2.2 目标与目标树

- **可以有多个目标**（最多 20 个，含已归档的）。根节点的 `targetMin = 600,000`（即 10,000 小时），不可修改；标题 2-80 个字符，可选颜色，可选的“为什么” (why，最多 200 字符，存为根节点的 note)。可从空白或模板（2.7）创建，并可附带“已有经验”的小时数（一条 baseline 记录）。**上限：** 深度 8（根为 0）；每个节点最多 100 个未删除 (live) 的子节点；每个目标最多 1,000 个未删除节点；每个节点最多 20 个里程碑。
- **目标时长**在每一层都是 ≥ 1 的整数分钟（可输入 `90`、`1h30`、`1.5h`、`1000h`、`90分钟`；输入框会回显解析后的值，且当父节点 ≥ 10 小时时，单位下拉默认选“小时”，所以 Math 的 1,000 小时不会被悄悄当成 1,000 分钟）。**硬约束：** 子节点 ≤ 父节点；父节点不能降到低于它最大的子节点。**软约束：** 同级之和可以超过父节点（显示警告徽标）；不足的部分显示为斜线填充的“未规划” (Unplanned) 段，“填满未规划”和“平均分配”两个操作替你做算术。新建子节点的默认值为 `min(6000, max(1, unplanned))`。“计划到分钟”指的是分钟级的预算，例如 AI > Math 1,000 小时 > 线性代数 250 小时 > “第 3 章” 90 分钟，再加上说明“什么时候做”的计划块（2.8）。
- **记录时间**可以记在任何未删除、未归档的节点上，父节点和根节点也可以；`rolled = own + children`（汇总 = 自身 + 子孙）；进度不设上限；进度达到 100% 的节点为“已练满” (cleared)（也可手动标记 `doneAt`）；没有任何东西会被锁定。**可做的编辑：** 新增、重命名、修改目标时长、排序、移动（限同一目标内）、归档（已有小时仍然计入，但不能再开新计时器）。
- **删除绝不会悄悄丢掉小时数。** 默认方式是**转移 (Reassign)**：被删子树上的练习记录移到被删节点的父节点，所有祖先的总时长都不变。**连同小时一起删除**（级联 cascade）需要输入标题确认，并先做一份 `pre-destructive` 备份。一个目标只能级联删除或归档。每次删除都会弹出 6 秒的撤销 (Undo) toast（靠墓碑记录 (tombstone) 和 `restoreBatch` 实现；撤销一次“转移式删除”时也会把练习记录移回去，见 5.1 中的 `flags.reassign`）。

### 2.3 时间采集

- **全局只有一个计时器**，运行在主进程：正计时 (stopwatch) 或倒计时 (countdown)（15/25/45/60/90 分钟或自定义；到零时响铃，之后继续计时）。窗口标题和 Dock 角标显示已用时间。在计时器运行时再启动一个，会在同一步里保存正在运行的计时段并开始新的一轮。
- **计时段 (segment)：** 暂停、休眠和停止都会把当前计时段提交为一条练习记录 (Session)，所以每条记录都是一段连续的时间区间。短于 5 秒的计时段会被丢弃；手动录入的时长必须在 60 秒到 12 小时之间。
- **崩溃安全：** 开始、暂停、继续时以及每 15 秒，`timer.json` 都按“临时文件 + fsync + rename”写入；启动时如果发现一份仍在“运行中”的文件，就按它最后一次心跳提交（最多丢 15 秒，标记 `flags.recovered`；因 `Session.id = segmentId` 而幂等）；永不自动恢复计时。
- **时钟：** 用单调时钟 (monotonic) 的增量来防范墙钟被改动（5.8）。系统休眠时，提交到休眠那一刻为止；一次 tick 间隔超过 120 秒就以 `gap` 为由暂停；锁屏不会暂停；计时期间启用 `powerSaveBlocker`。计时器运行时关闭窗口，会询问“保存并退出 / 继续练习”；`window-all-closed` 一律退出应用（因为 Steam 按进程运行时间计时）。
- **忘记关计时器：** 同一计时段连续运行 3 小时（可设为 1-8 小时）后，询问“还在练习吗？”（对话框 + 系统通知），选项为：继续（之后每小时再问一次）、立刻停止、停在 HH:MM。10 分钟无人应答，就把计时段提交到提示弹出的那一刻并停止计时，同时给出“补录缺失的时间”通知。12 小时是硬上限。1.0 不做空闲检测。
- **手动录入：** 节点、本地开始时间、时长；不能在未来（允许 +60 秒误差）；不能与计时器或其他手动记录重叠；**已有经验 (prior experience)** 会创建一条 `baseline` 记录（只计进度）。修改时间后要重新校验（只有新区间完全落在旧区间之内，才保留“计入”资格）。

### 2.4 日界、连续练习与休息券

- 每条练习记录都存有 `tzOffsetMin`，所以旅行不会改写历史；`dayStartHour`（一天从几点算起）默认为 4（范围 0-6，会同步）；跨日的记录在日界线处精确切开（5.3）。全部使用整数运算：不用时区数据库，也不用 `Temporal`。
- **练习日 (practice day)**：跨所有目标合计至少有 15 分钟“计入”时间（`RULES.practiceDaySec`），每天计入上限 16 小时（`dayCapSec`）。全局的连续练习驱动页眉显示和 Steam 成就；各目标自己的连续练习显示在目标页面上。
- **休息券**是推导出来的：一条连续练习中每到第 6 个练习日得 1 张（上限 3 张；由 `RULES.restTokens` 控制，关掉它就是严格连续天数）；每个完全漏掉的日子消耗 1 张，使连续练习得以延续但不增加天数；没有券时连续练习中断。两个练习日的日期相差两天（中间被跳过一个日期）、但真实时间间隔不足 22 小时的，免费衔接（向东旅行时会发生）。在手动录入窗口（72 小时）内为漏掉的日子补录，可以修复它。最佳纪录永久保留；没有付费修复，也没有“连续练习中断了”的弹窗；中断之后的提示是：“欢迎回来。你的最佳纪录（N 天）依然是你的。”

### 2.5 计入与完整性

- 每条练习记录有一个 `credit` 字段：**full（计入）**——用于连续练习、练习日和 Steam；或 **progress（仅计进度）**——用于段位、目标树、里程碑和图表。计时器记录 = full；手动记录只有在“结束时间距录入时刻不超过 `manualWindowH`（72）小时，且时长不超过 `manualMaxH`（12）小时”时才是 full（`RULES.credit`）；更早的手动记录、CSV 导入、baseline、重叠、未来日期和时钟偏差 (clock-skewed) 的记录一律是 progress。计入时间在评估时按每天 16 小时封顶（全局统计时跨目标合计，单个目标的小时类指标则按每个目标分别封顶）；按默认值，刚开始使用的第一天，计入时间最多只能到 48 小时，低于 100 小时这第一个大台阶。
- **时钟校验：** Steam 可用时，如果系统时钟与 `utils.getServerRealTime()` 相差超过 5 分钟，新产生的练习记录会被标记为 `clockSkew`（仅计进度），并告知玩家。离线时，开始时间比现在晚 5 分钟以上的练习记录，在真实时间追上它之前不产生任何计入。
- **解锁账本**只增不减：删除练习记录绝不会收回已解锁的成就（无论在应用里还是在 Steam 上）；界面显示“获得于 <日期>”，如果相应指标后来下降了，则额外标注“历史已被编辑”。防篡改不是目标。

### 2.6 里程碑

一个里程碑 (benchmark) 是 `{nodeId, label, thresholdMin ∈ [1, node.targetMin], 可选的 targetDate, creditedAtCreationSec}`：以小时为基础，每个节点最多 20 个，并提供 100/200/300 小时的快速添加按钮 (chips)。每次可能改变总量的变更之后，计算 `reached = rolledSec >= thresholdMin*60`；第一次越线时写入 `reachedAt` 并发出 `BenchmarkReached`（多个同时达成时合并为一条；合并和导入时只打徽标，不触发庆祝）。`reachedAt` 是推导出来的缓存，**不是粘性的**：删除小时数会静默清除它，再次越线会再次通知。状态有三种：已达成、待达成 (upcoming)、已逾期 (overdue，文案写作“已过目标日期”)；节奏 = `ceil(remainingMin / daysLeft)` 分钟/天。

Steam 的成就清单在每个 App ID 下是固定的，所以玩家自己设的里程碑不可能成为独立的 Steam 成就：里程碑只喂给三个通用成就，而小时类（HOURS、TOTAL_HOURS）和连续练习类（STREAK）的各档是固定的阶梯。对 Steam 而言，只有当“计入时间”达到了某个里程碑、且该里程碑设立时比当时的计入小时数至少高出 1 小时，才算“被超越 (beaten)”；编辑器会显示“计入成就”及其原因。

### 2.7 段位、每日目标、预测与模板

- **12 个段位**，按汇总小时数（含已有经验）划分：

  | 小时数 | 英文 | 中文 |
  |-------:|------|------|
  | 0 | Newcomer | 初出茅庐 |
  | 10 | Explorer | 初窥门径 |
  | 50 | Learner | 渐入佳境 |
  | 100 | Apprentice | 小有所成 |
  | 250 | Practitioner | 登堂入室 |
  | 500 | Journeyman | 驾轻就熟 |
  | 1,000 | Adept | 得心应手 |
  | 2,500 | Specialist | 融会贯通 |
  | 5,000 | Expert | 炉火纯青 |
  | 7,500 | Virtuoso | 登峰造极 |
  | 9,000 | Luminary | 出神入化 |
  | 10,000 | Master | 大师 |

  超过 10,000 小时后，盆景变成金色并继续累计（点缀文案：返璞归真）。段位晋升仪式只在“本机发起、且增加了时间的变更”使段位高于 `marks['rankCelebrated:<id>']` 时触发；一次升多级只给一次 RankUp；删除绝不会重放仪式；已有经验 (baseline) 的小时只会静默抬高该标记。
- **每日目标**（默认 30 分钟；可选 15/30/60/120 分钟或自定义）驱动首页的进度环，与 Steam 无关。**预测 (projection)**（需要最近 30 天里有 7 个练习日）：用 30 天内每个日历日的平均分钟数；先给出下一个段位的预计到达时间 (ETA)，再给出 Master 的（超过 50 年则隐藏，此时只显示“假设情景”）；“假设情景”按每天 1/2/3/4/6 小时推算；绝不使用红色。
- **模板：** 空白、AI、软件工程、外语、乐器、绘画（research-2 3.6），每个都恰好是 600,000 分钟，深度 ≤ 3；AI 模板采用需求原文里的 Math 1,000 小时和 Computer Science 1,500 小时，各带四个子目标，外加一个深度为 3 的分钟级叶子（线性代数 > 第 3 章练习，90 分钟）。标题按当前界面语言复制；模板节点带有 `origin: 'template'`（不可变；只有 `origin: 'user'` 的节点才计入 DIVIDE_CONQUER 和 ALL_ACCOUNTED），并在被编辑之前 `fromTemplate = true`（仅用于界面徽标）。

### 2.8 计划块（按日期安排的时间）

分钟级预算（2.2）回答“一个目标需要多少时间”；**计划块 (plan block)** 回答“什么时候做”：为某个练习日（适用 `dayStartHour`，见 5.3）记下 `{节点, 日期, 可选的开始时间, 计划分钟数 1-720, 备注}`。计划块是按墙上时间排的计划（不存时区），可以互相重叠（只给警告，不报错），并且可以手动勾选完成 (`doneAt`)，用来记录没有用本应用完成的练习。形式化的规则见 5.10。

- **创建：** 可在计划页、节点（“排进日程”）或首页的今日计划条中创建：节点必须未删除且未归档，日期不能早于昨天，每天最多 24 个未删除的计划块，总共最多 3,000 个（由各个命令负责校验；多设备合并或节点撤销可能让某一天超过 24 个，界面会如实列出每一个）。**重复：** 选定若干个星期几、持续 1-26 周，会生成多个独立的计划块，共享同一个 `batchId`（每次调用最多 100 个）；每个都可以单独编辑，而“删除此条及之后的重复项”会结束一个系列，已经过去的计划块保留。
- **进度**是记在该计划块的节点及其子孙节点上、并落在该计划块所在日期的计时器记录和手动记录（在界面上，进行中的计时段也算在内）；一秒钟的记录最多只计入一个计划块，而手动勾选绝不会抢走未完成计划块应得的时间（5.10）。一个计划块在达到 100% 的计划时长，或被手动勾选时算**达标 (met)**。它的状态读作：已完成、进行中、待开始或未完成（`planStatus`，5.10）；只有“更早日期里没达标”的计划块才读作“未完成”，并提供“移到今天”。计划块绝不影响连续练习、段位或计入资格。
- **入口：** 首页的“今日计划”条、计划页（过去 7 天和未来 14 天）、节点侧栏里的“排进日程”，以及“本次成果”页面上的计划行（8.1）。**成就**（7.4）：`PLAN_FIRST` 和 `PLAN_DAY_KEPT`。

## 3. 技术栈

### 3.1 版本锁定（精确版本；整套依赖零 peer 冲突，已于 2026-10-04 用 dry-run lockfile 验证）

- **运行时与构建：** electron 44.5.1（Node 24.21.0，Chromium 152）；electron-vite 5.0.0；vite 7.3.6；@vitejs/plugin-react 5.2.0；electron-builder 26.15.3；typescript 6.0.3；@types/node 24.19.1。
- **UI（devDependencies，由 Vite 打包）：** react、react-dom 19.3.0（及 @types 19.3.0）；tailwindcss、@tailwindcss/vite 4.3.3；zustand 5.0.15；zod 4.6.5；i18next 26.4.2；react-i18next 17.0.15；d3-hierarchy 3.1.2（及 @types 3.1.7）；lucide-react 1.52.0；@fontsource-variable/inter、/jetbrains-mono、/noto-sans-sc 5.3.0。
- **Steam（唯一的运行时依赖）：** steamworks.js 0.4.0；备用别名 `npm:@pipelab/steamworks.js@0.12.2`；应急退路（不安装）：steamworks-ffi-node 0.11.3。
- **测试与质量：** vitest、@vitest/coverage-v8 5.0.3；jsdom 30.1.1；@testing-library/react 16.3.3、/dom 10.4.1、/jest-dom 7.0.1、/user-event 14.6.7；fast-check 4.10.2；axe-core 4.13.0；@playwright/test 1.63.0；eslint 10.12.0；@eslint/js 10.0.1；globals 17.13.0；typescript-eslint 8.71.0；eslint-plugin-react-hooks 7.1.1；prettier 3.9.9；@resvg/resvg-js 2.6.2。
- **策略：** 全部使用精确版本；对 electron-winstaller、esbuild、fsevents 将 `allowScripts` 设为 false；CI 使用 Node 24；`engines.node >= 22.12`。**避免使用：** TypeScript 7（没有 compiler API）、vite 8 搭配 electron-vite 5、`--legacy-peer-deps`、react-router、recharts、date-fns、@xyflow/react、SQLite、electron-updater。

### 3.2 为什么选 Electron；被否决的方案

research-4 已在本机构建、运行、打包了这套技术栈，并让它加载了 Steam（macOS arm64 与 universal；Windows x64 目录是在没有 wine 的情况下交叉构建出来的）。这款产品由文本、树、表单和图表组成，还要处理中日韩 (CJK) 输入，这些正是 Web 平台最擅长的。

- **Tauri：** 没有 Rust 工具链，有两套 Web 引擎，Steam 插件还停留在 0.1.x。
- **Godot + GodotSteam：** 覆盖层最好，但表单、输入法 (IME) 和无障碍较弱，无头代理无法检查它，而且领域规格要重写。
- **Unity：** 太重，文本 UI 薄弱。
- **SQLite 或事件日志：** JSON 快照在多设备间合并要简单得多。
- **EDGE 工具链**（electron-vite 6 beta、Vite 8、TS 7）：建立在 beta 版本之上。

## 4. 架构

### 4.1 进程与模块

- **core（`src/core`、`src/shared`）：** 纯 TypeScript，没有 Node、DOM、Electron 或 React 的类型（`tsconfig.core.json`：lib 为 ES2023，`types: []`；ESLint 在这里禁用 `Date.now()`、无参数的 `new Date()`、`Math.random()`、`electron` 和 `node:*`）。时间、ID 和设备信息通过 `Ctx {now(); newId(); deviceId; stamp(); clockSkewed(); tzOffsetMin(at)}` 传入（确切类型见 5.9）。主进程把它当作权威，渲染进程用它做展示。
- **main（主进程）：** Repository（文件、备份、云存档折叠）、Store、TimerService、SteamService、IPC、窗口 / 菜单 / 安全、日志。**preload（预加载脚本）：** 通过 `contextBridge` 暴露 `window.iwbam`。**renderer（渲染进程）：** React 19、zustand 镜像，以及纯函数的 `@core/views` 视图模型。

### 4.2 数据流

界面调用 `dispatch(Command)`；主进程用 zod 校验；Store（`timer.*` 则由 TimerService）运行返回 `Result<DocPatch>` 的纯函数（对节点、练习记录、里程碑、计划块、解锁、highWater、marks、设置做 upsert；删除就是带 `deletedAt` 的 upsert）。Store 应用该补丁，并运行**流水线 (pipeline)**（里程碑检测、晋升检测、指标、成就评估）：流水线会往补丁里追加内容，发出 `DomainEvent`，并为“本次成果”页面构建 `ChangeSummary`。会改变时间的命令（`session.*`、计时器提交、节点删除、导入）在回复之前先 fsync（6.2）。随后广播 `core:change {version, patch, events, summary?, prefs?}`；镜像按 id 做 upsert，版本号出现缺口就重新拉取快照。计时器的 tick 只发生在主进程。

### 4.3 目录布局

```
package.json  .npmrc  .nvmrc  eslint.config.mjs  electron.vite.config.mts  vitest.config.mts  playwright.config.ts  electron-builder.yml  tsconfig*.json
build/  steam/{app-ids.json,*.tmpl,art/{achievements,store}/}  scripts/{shot,run-tz,test-dir,check-scope,build-check,selftest,test-e2e,pack,clean,gen-assets,gen-store-art,steam-export,steam-smoke,seed-save,export-copy,check-*,pack-verify,lib/{aliases,build-iso,gates,electron-env,selftest-parse,load-ts},release/}
e2e/  tests/{fixtures/{saves,timelines},seed,tz,i18n}  docs/{planning,dev,release}   (git-ignored: out/ .out/ dist/ .coverage/ .shots/ .pw/ .cache/)
src/shared/    types constants result schema contract ipc steam views achievements achievementData stats ranks templates/ ids edition buildInfo testing  i18n/  locales/{en,zh-CN}/<ns>.json
src/core/      tree/ time/ timer/ sync/ progress/ plan/ store/ views/ celebration/ demo/    (pure)
src/main/      index.ts selftest.ts app/ ipc/ persistence/ timer/ steam/ platform/       src/preload/index.ts
src/renderer/  index.html  src/{main.tsx App.tsx app/ ui/ styles/ data/ audio/ feel/ visuals/ dev/
               features/{home,onboarding,masteries,mastery,timer,log,plan,achievements,celebrations,results,benchmarks,stats,settings,honest,about}/}
```

（`src/core` 与 `src/shared` 是纯 TypeScript；括号里被 git 忽略的目录是构建、覆盖率、截图和 Playwright 的产物。）

### 4.4 带类型的 IPC 契约（`src/shared/contract.ts`、`ipc.ts`；确切类型见 5.9）

`core:dispatch` 接收经 zod 校验的 `Command`，返回 `Result<{applied, timer}>`。

**路由 (T15a)：**

- Store 执行 `mastery.*`、`node.*`、`session.*`、`benchmark.*`、`plan.*`、`settings.update` 和 `meta.mark`。手动录入会带上来自 `TimerService.reservedInterval()` 的 `env.timer`，因此不可能与正在运行的计时器重叠。
- TimerService 执行 `timer.*`：由 `canStartTimer` 把关；每个提交的计时段都经过 `store.commitTimerSegment`；计时器运行时 `timer.start` 会在一次回复里提交旧计时段并开始新一轮。
- SteamService 执行 `steam.retry`。
- Repository 执行 `prefs.update`（仅本设备；新的 prefs 通过 `Snapshot.prefs` 和 `core:change.prefs` 下发）。

目标的重命名、改色和 why 都是对根节点的 `node.update`；一个目标只能级联删除或归档。内部命令（`unlock.markSynced`）只存在于主进程，通过 IPC 发来会被拒绝。其他 invoke 通道：`core:snapshot`、`data:export`、`data:import {json|csv, merge|replace}`、`data:backups`、`data:restoreBackup`、`data:verify`、`system:openPath`、`system:openExternal`（https 白名单）、`system:setZoom`。事件通道：`core:change`、`timer:view`、`steam:status`、`app:notice`（通知种类见 5.9）。渲染进程从镜像推导各个视图（不为每个页面单独查询）。

### 4.5 错误处理

核心返回带 `ErrorCode` 的 `Result`：错误名取自 research-3 第 1 节，另加 MASTERY_LIMIT、BENCHMARK_LIMIT、PLAN_LIMIT、PLAN_PAST、INVALID_INPUT、READONLY、STORAGE、EDITION_LIMIT、TIMER_STATE、CONFIRM_MISMATCH、IMPORT_INVALID、INTERNAL；每个错误码都有中英文的 `errors.<CODE>` 文本（有测试覆盖）。存储失败时显示常驻的“未保存”横幅，并每 5 秒重试，期间不会丢掉计时器；加载或合并之后的校验失败，会以只读方式打开应用并提供恢复选项；错误边界 (error boundary) 提供“重新加载”和“打开日志”。

### 4.6 安全

启用 `contextIsolation` 和 `sandbox`，禁用 `nodeIntegration`，开启 `webSecurity`。CSP 为：

```
default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'none'
```

（未打包时再加上 Vite 开发服务器。）它是 `index.html` 里的 `<meta http-equiv>` 标签（由一个 Vite 插件加入开发环境的 origin）；有测试断言它存在，Playwright 还会断言 `eval('1')` 被拦截。`window.open` 被拒绝、页面跳转被阻止、各类权限被拒绝，`openExternal` 只允许 store.steampowered.com 和 steamcommunity.com；所有载荷都经 zod 校验，并检查 `event.senderFrame`（为 null 则拒绝），导入文件限制在 50 MB 以内。发行构建会应用 Electron fuses（关闭 runAsNode、NODE_OPTIONS 和 inspect；开启 asar 完整性校验），除非这会让打包后的 selftest 失败；E2E 在未应用 fuses 的构建上运行。

### 4.7 构建常量与环境变量

Vite 在三个构建目标中都做 `define`（声明于 `src/shared/buildInfo.ts`）：

- `__EDITION__`（`full` | `demo`，环境变量 `IWBAM_EDITION`）
- `__STEAM_APP_ID__`（按 edition 取自 `steam/app-ids.json`；开发时可用 `IWBAM_STEAM_APP_ID` 覆盖；除非 `IWBAM_RELEASE=1`，否则为 480）
- `__RELEASE__`、`__APP_VERSION__`

运行时环境变量：`IWBAM_STEAM=mock|real|auto`（打包后为 auto，否则为 mock）、`IWBAM_USER_DATA`（同时设置 `userData` 和 `sessionData`；测试拒绝使用真实目录）、`IWBAM_START_HASH`（初始路由，例如 `#/mastery/demo-m1?demo=1`）、`IWBAM_SELFTEST=1`；仅未打包时可用：`IWBAM_TIME_SCALE`、`IWBAM_DEMO=1`（用 `createDemoWorld` 生成临时档案）。哈希路由写作 `#/<route>[?query]`；在非发行构建中，`demo=1`（可再加 `lang=en|zh-CN` 和 `theme=light|dark`）会让渲染进程即使在 preload 存在时也使用内存传输和演示世界（id 为 `demo-m1..m3`）。仅限工具使用：`IWBAM_TASK` 用来给私有输出目录命名。

## 5. 领域模型

### 5.1 类型（`src/shared/schema.ts` 中的 zod schema 是唯一事实来源）

```ts
type Id = string; type EpochMs = number; type DayKey = string;      // DayKey 'YYYY-MM-DD'：练习记录的是推导出来的；Benchmark.targetDate 和 PlanBlock.day 存的是用户选定的日期
interface Syncable { id: Id; createdAt: EpochMs; updatedAt: EpochMs; updatedBy: Id /*deviceId*/; deletedAt: EpochMs | null }
interface GoalNode extends Syncable { masteryId: Id; parentId: Id | null; title: string; note: string; targetMin: number; sortKey: number;
  color: string | null; archivedAt: EpochMs | null; doneAt: EpochMs | null; fromTemplate: boolean /* 仅界面徽标，编辑后清除 */;
  origin: 'template' | 'user' /* 不可变；决定 DIVIDE_CONQUER 与 ALL_ACCOUNTED */ }
interface Session extends Syncable { nodeId: Id; startedAt: EpochMs /*整秒*/; durationSec: number; tzOffsetMin: number;
  source: 'timer' | 'manual' | 'baseline' | 'import'; credit: 'full' | 'progress'; note: string; runId: Id | null;
  flags: { recovered?: true; autoCapped?: true; overlap?: true; clockSkew?: true; edited?: true;
    reassign?: { from: Id; batch: EpochMs } /* 转移式删除的标记，供撤销使用 */ } }          // 计时器记录：id = segmentId
interface Benchmark extends Syncable { nodeId: Id; label: string; thresholdMin: number; targetDate: DayKey | null;
  creditedAtCreationSec: number; reachedAt: EpochMs | null }
interface PlanBlock extends Syncable { nodeId: Id; day: DayKey /* 本地练习日，适用 dayStartHour */; startMin: number | null /* 当天 0 点之后的分钟数 0..1439，null = 不限时间 */;
  plannedMin: number /* 整数 1..720 */; note: string; doneAt: EpochMs | null /* 手动勾选完成 */; batchId: Id | null /* 重复生成的计划块共享 */ }
interface UnlockRecord { key: string; unlockedAt: EpochMs; metric: string; value: number; steamSyncedAt: EpochMs | null; origin: 'local' | 'steam' }
interface Settings { dayStartHour: 0|1|2|3|4|5|6; dailyTargetMin: number; promptAfterHours: number; updatedAt: EpochMs; updatedBy: Id }
interface DevicePrefs { deviceId: Id; deviceName: string; language: 'auto'|'en'|'zh-CN'; theme: 'system'|'light'|'dark'; uiScale: number;
  reduceMotion: 'system'|'on'|'off'; sound: boolean; volume: number; quiet: boolean; resultsMode: 'events'|'always'|'never'; lastNodeId: Id | null }      // device.json，从不同步
interface SaveData { deviceId: Id; writeSeq: number; savedAt: EpochMs; clock: EpochMs; nodes: GoalNode[]; sessions: Session[]; benchmarks: Benchmark[]; planBlocks: PlanBlock[];
  unlocks: UnlockRecord[]; highWater: Partial<Record<StatName, number>>; marks: Record<string, number>; settings: Settings;
  devices: Record<Id, { name: string; lastSeenAt: EpochMs }> }
interface SaveFile { format: 'iwbam-save'; schemaVersion: 1; checksum: string /*stableStringify(data) 的 sha256*/; data: SaveData }
```

`ActiveTimer`（`timer.json`，仅本设备）沿用 research-3 第 1 节的定义，再加上 `mode: 'stopwatch'|'countdown'` 和 `targetSec`。练习记录存整数秒，目标时长存整数分钟；阈值比较用 `rolledSec >= targetMin*60`，**绝不向上取整**。`marks` 只增不减（合并时取最大值）：`rankCelebrated:<masteryId>`、`seen:honest`、`firstRunDone`。

**取值边界**（zod）：非 baseline 的 `durationSec` 为 1 到 43,200；baseline 最多 36,000,000；`startedAt` 必须在 2000-01-01 到 2100-01-01 之间；字符串有长度上限（标题和里程碑名称 80，note 2,000，根节点的 why 200，计划块的备注 200）；计划块的 `day` 必须是 2000-01-01 到 2100-12-31 之间的真实日期，`startMin` 是 0-1439 的整数或 null，`plannedMin` 是 1-720 的整数，`batchId` 是一个 id 或 null。文件或导入内容里只要有一条记录越界，就整体拒绝（来自其他设备的存档则跳过并记警告）；`splitByDay` 绝不会对 baseline 记录调用。目标的 why 就是根节点的 `note`。

2.x-7.x 中提到的每个数字都是 `constants.ts` 里的具名常量；会随你的回答而变的那些放在 `RULES`（5.9）中（例如 `PRACTICE_DAY_SEC` 900、`REST_TOKEN_EVERY` 6、`REST_TOKEN_CAP` 3、`MIN_TIMER_SEGMENT_SEC` 5、`HEARTBEAT_SEC` 15、`SAVE_DEBOUNCE_MS` 300、`UNDO_MS` 6000、`PLAN_MAX_MIN` 720、`PLAN_MAX_PER_DAY` 24、`PLAN_MAX_LIVE` 3000、`PLAN_MAX_REPEAT` 100）；另有 `LIMITS[edition]`（demo 版：1 个目标、深度 3、25 个计入小时）。

### 5.2 汇总 (rollup) 与分配 (allocation)

一次 O(S+N) 的遍历：`own(n)` 是挂在 n 上的未删除练习记录的 `durationSec` 之和；节点按深度从深到浅，把 `rolled(child)` 加到父节点上。`allocation(n) = {allocated: 未删除子节点 targetMin 之和（含已归档的）, unplanned: max(0, target - allocated), over: max(0, allocated - target)}`。`createNode` / `updateNode` 会拒绝 `CHILD_EXCEEDS_PARENT` 和 `TARGET_BELOW_CHILD`；超配只给警告。同级节点按 `sortKey` 排序（采用中点插入）。`validateTree` 检查：每个目标恰有一个根、无环、未删除的节点其父节点也必须未删除、未删除的练习记录和计划块其节点也必须未删除、根节点目标为 600,000。“计入”版本的汇总只累加 `credit === 'full'` 的记录。

### 5.3 日界划分与计入

`dayKey`、`nextBoundary` 和 `splitByDay` 原样取自 research-3 第 4 节。`creditedDays(state, {dsh, nowMs, masteryId?})` 取出未删除、`credit === 'full'` 且 `startedAt <= nowMs + 5 分钟` 的练习记录，按日切开，每天封顶 57,600 秒（全局统计时跨目标合计，目标类指标则按单个目标），返回 `Map<DayKey, {sec, firstStart, lastEnd}>`。

### 5.4 带休息券的连续练习

```ts
function computeStreak(days: ReadonlyMap<DayKey, DayInfo>, today: DayKey): StreakResult {
  const practiced = (n: number) => (days.get(keyOf(n))?.sec ?? 0) >= PRACTICE_DAY_SEC;                // 900
  const nums = [...days].filter(([, d]) => d.sec >= PRACTICE_DAY_SEC).map(([k]) => dayNum(k));
  if (!nums.length) return EMPTY;
  const t = dayNum(today), zoneJump = (n: number) => practiced(n - 1) && practiced(n + 1) &&
    days.get(keyOf(n + 1))!.firstStart - days.get(keyOf(n - 1))!.lastEnd < 22 * H;
  let len = 0, tokens = 0, best = 0, used = 0, practicedDays = 0;
  for (let n = Math.min(...nums); n <= t; n++) {
    if (practiced(n)) { len++; practicedDays++; best = Math.max(best, len);
      if (len % REST_TOKEN_EVERY === 0) tokens = Math.min(REST_TOKEN_CAP, tokens + 1); }              // 6 和 3
    else if (n === t) { /* 今天还没结束 */ }
    else if (zoneJump(n)) { /* 向东旅行跳过的日期：免费衔接 */ }
    else if (tokens > 0) { tokens--; used++; }                                                          // 一张券顶掉漏掉的一天
    else len = 0;                                                                                       // 连续练习中断（此时券已为 0）
  }
  return { current: len, best, tokens, tokensUsed: used, practicedDays, atRisk: len > 0 && !practiced(t) };
}
```

它是纯函数，所以在 72 小时窗口内补录，会重新推导出更长的连续练习。常量取自 `rules` 参数（默认 `RULES`）；关闭休息券时上限为 0，因此永远不会获得券。

### 5.5 指标与成就评估

指标是“计入”数据的纯函数，最后两个还依赖计划块（带 `Sec` 后缀的指标以秒为单位）。共 20 个：

| 指标 | 定义 |
|------|------|
| `peakMasterySec` | 最好的那个目标的计入秒数（按每个目标分别应用每日上限）；喂给 HOURS_* |
| `totalCreditedSec` | 全局计入秒数：把按全局封顶后的每日总量相加；喂给 TOTAL_HOURS_* |
| `bestStreakDays` | 最佳连续练习天数 |
| `practiceDays` | 累计练习日数 |
| `masteriesCreated` | 曾经创建过的根节点数（含墓碑） |
| `userSubGoals` | 未删除、非根、`origin = 'user'` 的节点数 |
| `minuteNodesCleared` | 非根节点，5 ≤ targetMin ≤ 59，且计入的汇总秒数 ≥ 目标 |
| `clearedNodes` | 非根节点，targetMin ≥ 600，且计入的汇总秒数 ≥ 目标 |
| `fullyAllocatedMasteries` | 根节点既没有超配也没有未规划的分钟，并且有 4 个以上、每个目标时长 ≥ 6,000 分钟的未删除子节点，其中至少 4 个 `origin = 'user'` |
| `benchmarksCreated` | 创建过的里程碑数（含墓碑） |
| `benchmarksBeaten` | 被超越 (beaten) 的里程碑数（2.6） |
| `bestDaySec` | 单日最高的计入秒数 |
| `longestTimerSegmentSec` | 最长的单个计时器计时段（秒） |
| `restTokensUsed` | 已消耗的休息券数 |
| `honestPageOpened` | `marks['seen:honest']` |
| `roosterSessions` | 本地时间 05:00-06:59 开始、时长 ≥ 30 分钟的计入记录数 |
| `comebacks` | 相邻两个练习日之间相隔 31 天以上的次数 |
| `pivots` | 已归档且计入秒数 ≥ 36,000 的目标，并且在其 `archivedAt` 之后又创建了新目标 |
| `planBlocksCreated` | 曾经创建过的计划块数（含墓碑） |
| `planDaysKept` | 满足 `planDayKept` 的天数（5.10） |

`evaluate(ledger, metrics, now)` 会对 `getDefinitions(RULES)` 里每个（包括仅限游戏内的，见 7.4）“不在账本中、且 `metrics[d.metric] >= d.threshold`”的成就定义，返回一条新的 `UnlockRecord {key, unlockedAt: now, metric, value, steamSyncedAt: null, origin: 'local'}`；`nextHighWater` 是旧值与 `steamStatsFrom(metrics)` 逐项取最大。二者都是幂等的，并在每次变更之后、启动时、合并之后以及 Steam 就绪时运行；同时越过的多个阈值会一起解锁。启动时的 `reconcileDerived()` 用来修复“练习记录已提交、但崩溃发生在对应解锁之前”的情形。面向 Steam 的规则只使用固定常量加 `dayStartHour`，绝不使用用户的其他设置。

### 5.6 里程碑、段位与完成检测

Store 在每次变更前后探测每个节点的 `rolledSec`。只有当一次本机发起、增加了时间的变更使段位超过 `marks['rankCelebrated:<id>']` 时才触发 `RankUp`，随后该标记上升；本机越过 100% 时触发 `NodeCompleted`；合并与导入只静默地抬高状态，已有经验的 baseline 小时（`session.addBaseline`、`mastery.create` 的 `baselineMin`）也一样：它们只设置段位标记，不举行仪式。

### 5.7 合并、修复与守恒校验

沿用 research-3 第 7 节的 `mergeSaves` 和 `repair`，统一折叠进一个幂等的 `applyEntity` reducer：

- 节点、练习记录、里程碑和计划块保留 `(updatedAt, updatedBy)` 较大的那个版本（较晚的编辑会让墓碑复活）。
- 解锁记录按 key 取并集（`unlockedAt` 取最小，非空的 `steamSyncedAt` 取最小）。
- `highWater` 和 `marks` 逐 key 取最大值；设置采用“最后写入者胜”；`devices` 取并集；`clock` 取最大值；`stamp() = max(wallNow, clock + 1)`。
- 修复 (repair) 会把孤儿（挂在已打墓碑的节点上的练习记录、里程碑和计划块）移到最近的未删除祖先下（如果没有就让根节点复活），并断开环，使用的 stamp 为 `clock + 1`、`updatedBy = 'repair'`。

`assertNoLoss(inputs, output)` 检查两件事：

- **ID 存活：** 在至少一个输入中未删除、且在所有输入中都没被打上墓碑的节点、练习记录、里程碑或计划块，在输出里必须仍是未删除。
- **取值保真：** 对输出中的每个 id，其 `durationSec`、`nodeId`、`startedAt`（计划块则是 `nodeId`、`day`、`startMin` 和 `plannedMin`）必须与输入里 `(updatedAt, updatedBy)` 最大的那个版本一致（被 `repair` 移动的字段除外），所以“最后写入者”合法地缩短或编辑一条记录是能通过的；没有“总秒数不能减少”这样的汇总条款。

守卫失败时，中止写入、保留之前的文件，并以只读方式打开。它包裹在“外部文件折叠”、“合并式导入”和“迁移”的外面（单一输入，要求完全相等）；“替换式导入”和“恢复备份”本来就会合理地减少数据，所以改靠键入确认 (typed confirmation) 和 `pre-destructive` 备份。

### 5.8 计时器状态机

纯函数 `step(state, event, clock, cfg) -> {state, effects}`，状态为 idle / running / paused：

- 事件：start、pause、resume、stop、tick、suspend、powerResume、answerPrompt、recover。
- 副作用：`CommitSegment`、`PersistTimerFile`、`Prompt`、`Notify`。

提交时 `durationSec = floor(elapsedMs/1000)`，不足 5 秒则丢弃。tick 守卫原样采用 research-3 第 3 节的 `applyTick`：墙钟增量与单调增量相差在 2 秒内时采用墙钟增量；墙钟被改动时信任单调增量，并截断到 120 秒；两者的增量都超过 120 秒则以 `gap` 为由暂停。`recoverFromFile` 把仍在运行的文件按其最后一次心跳恰好提交一次。

### 5.9 契约骨架（有约束力）

T01a 把这段骨架原样抄进 `src/shared` 并补上 schema；编排者在第 2 波之前审查结果。之后的修改只能是追加式的，只能由第 12 节点名的负责人来做，并记录在 `docs/dev/contract-log/`。单位：练习记录用秒，目标时长用分钟，时间点用 epoch 毫秒。

```ts
// 随你的回答（14）或 Valve 的限制而变的规则：只改这些字面量；文案、测试、统计和“实话实说”页面都会跟着变
interface Rules { restTokens: { enabled: boolean; every: number; cap: number };
  credit: { manualWindowH: number | null; manualMaxH: number }; practiceDaySec: number; dayCapSec: number;
  steamStreakMaxDays: number; steamAchievementCap: number }
export const RULES: Rules = {
  restTokens: { enabled: true, every: 6, cap: 3 },   // enabled:false = 严格连续天数；去掉 REST_WELL（共 110 个定义，其中 Steam 92 个）
  credit: { manualWindowH: 72, manualMaxH: 12 },     // 结束于 72 小时之内的手动记录计入；0 = 仅计时器；null = 所有手动记录
  practiceDaySec: 900, dayCapSec: 57_600,            // 导入、baseline、重叠、未来日期、时钟偏差的记录：永不计入
  steamStreakMaxDays: 1000,                          // 超过这个天数的 STREAK 档仅限游戏内（7.8）；Valve 放开上限后改为 10000
  steamAchievementCap: 100 }                         // Valve 对新应用的上限：`steam:export` 和 T01b 的一项测试会拒绝更多的 `onSteam` 定义（7.8）

type StatName = 'STAT_PEAK_MASTERY_MIN' | 'STAT_TOTAL_MIN' | 'STAT_BEST_STREAK_DAYS' | 'STAT_PRACTICE_DAYS' | 'STAT_BENCH_HIT'
type Metrics = Record<MetricName, number>              // MetricName：5.5 的 20 个名字，定义在 types.ts
type Result<T> = { ok: true; value: T } | { ok: false; code: ErrorCode; detail?: Record<string, string | number> }
interface Ctx { now(): EpochMs; newId(): Id; deviceId: Id; stamp(): EpochMs; clockSkewed(): boolean; tzOffsetMin(at: EpochMs): number }   // 该时刻相对 UTC 向东的分钟数
interface DocState { deviceId: Id; clock: EpochMs; nodes: Map<Id, GoalNode>; sessions: Map<Id, Session>; benchmarks: Map<Id, Benchmark>; planBlocks: Map<Id, PlanBlock>; unlocks: Map<string, UnlockRecord>;
  highWater: Partial<Record<StatName, number>>; marks: Record<string, number>; settings: Settings; devices: SaveData['devices'] }
interface DocPatch { nodes?: GoalNode[]; sessions?: Session[]; benchmarks?: Benchmark[]; planBlocks?: PlanBlock[]; unlocks?: UnlockRecord[]; highWater?: Partial<Record<StatName, number>>;
  marks?: Record<string, number>; settings?: Settings; devices?: SaveData['devices'] }   // 以整个实体为单位的 upsert；删除 = 带 deletedAt 的 upsert

type StoreCommand =
  | { t: 'mastery.create'; title: string; color?: string; templateId?: string; lang: 'en' | 'zh-CN'; baselineMin?: number; why?: string }
  | { t: 'node.create'; parentId: Id; title: string; targetMin?: number; note?: string; color?: string | null; afterId?: Id | null }
  | { t: 'node.update'; id: Id; title?: string; note?: string; targetMin?: number; color?: string | null }   // 根节点：改名、改色、why（= note）；绝不能改 targetMin
  | { t: 'node.move'; id: Id; parentId: Id; afterId?: Id | null } | { t: 'node.reorder'; id: Id; afterId: Id | null }
  | { t: 'node.archive'; id: Id; archived: boolean } | { t: 'node.setDone'; id: Id; done: boolean }
  | { t: 'node.delete'; id: Id; mode: 'reassign' | 'cascade'; confirmTitle?: string } | { t: 'node.restore'; batch: EpochMs }   // batch = 共享的 deletedAt
  | { t: 'session.addManual'; nodeId: Id; startedAt: EpochMs; durationSec: number; note?: string }
  | { t: 'session.addBaseline'; nodeId: Id; durationSec: number; note?: string }
  | { t: 'session.update'; id: Id; nodeId?: Id; startedAt?: EpochMs; durationSec?: number; note?: string }
  | { t: 'session.delete'; id: Id } | { t: 'session.restore'; id: Id }
  | { t: 'benchmark.create'; nodeId: Id; label: string; thresholdMin: number; targetDate?: DayKey | null }
  | { t: 'benchmark.update'; id: Id; label?: string; thresholdMin?: number; targetDate?: DayKey | null }
  | { t: 'benchmark.delete'; id: Id } | { t: 'benchmark.restore'; id: Id }
  | { t: 'plan.create'; nodeId: Id; day: DayKey; startMin?: number | null; plannedMin: number; note?: string }
  | { t: 'plan.update'; id: Id; nodeId?: Id; day?: DayKey; startMin?: number | null; plannedMin?: number; note?: string; done?: boolean }   // done: true 把 doneAt 设为当前时间，false 则清除
  | { t: 'plan.delete'; id: Id } | { t: 'plan.restore'; ids: Id[] }                                                                         // 1-100 个已打墓碑的 id
  | { t: 'plan.createRepeated'; nodeId: Id; fromDay: DayKey; weekdays: (1 | 2 | 3 | 4 | 5 | 6 | 7)[]; weeks: number; startMin?: number | null; plannedMin: number; note?: string }   // ISO 星期（星期一 = 1），周数 1-26，共 1-100 个计划块
  | { t: 'plan.deleteBatch'; batchId: Id; fromDay?: DayKey }                                                                                 // 该批次中 fromDay（默认今天）当天及之后的未删除计划块
  | { t: 'settings.update'; dayStartHour?: 0 | 1 | 2 | 3 | 4 | 5 | 6; dailyTargetMin?: number; promptAfterHours?: number } | { t: 'meta.mark'; key: string }
type TimerCommand = { t: 'timer.start'; nodeId: Id; mode: 'stopwatch' | 'countdown'; targetSec?: number } | { t: 'timer.pause' } | { t: 'timer.resume' } | { t: 'timer.stop' }
  | { t: 'timer.answerPrompt'; action: 'keep' | 'stop' | 'stopAt'; at?: EpochMs }
type Command = StoreCommand | TimerCommand | { t: 'prefs.update'; patch: Partial<DevicePrefs> } | { t: 'steam.retry' }   // { t: 'unlock.markSynced'; key; at } 仅限主进程内部

type DomainEvent = { t: 'SessionCommitted'; sessionId: Id; nodeId: Id; masteryId: Id; sec: number; credited: boolean } | { t: 'NodeCompleted'; nodeId: Id }
  | { t: 'BenchmarkReached'; benchmarkIds: Id[] } | { t: 'RankUp'; masteryId: Id; from: number; to: number } | { t: 'DailyTargetMet'; day: DayKey }
  | { t: 'PracticeDayCompleted'; day: DayKey; chain: number } | { t: 'RestToken'; kind: 'earned' | 'used'; tokens: number } | { t: 'AchievementUnlocked'; key: string }
interface ChangeSummary { sessionId: Id | null; nodeId: Id; masteryId: Id; addedSec: number; creditedSec: number;
  path: { nodeId: Id; title: string; beforeSec: number; afterSec: number; targetMin: number }[];   // 从该节点一路到根节点，汇总秒数
  day: { beforeSec: number; afterSec: number; targetMin: number }; chain: { before: number; after: number; tokens: number }; rank: { before: number; after: number };
  plan: { day: DayKey; blocks: number; metBefore: number; metAfter: number; plannedSec: number; doneBeforeSec: number; doneAfterSec: number } | null }   // 这条记录所在的练习日；当天没有未删除计划块时为 null
interface Applied { patch: DocPatch; events: DomainEvent[]; summary?: ChangeSummary; durable: boolean; undo?: StoreCommand }   // durable：回复之前先 fsync
type DispatchReply = Result<{ applied: Applied | null; timer: TimerView | null }>
interface CommittedSegment { segmentId: Id; runId: Id; nodeId: Id; startedAt: EpochMs; durationSec: number; tzOffsetMin: number; flags: { recovered?: true; autoCapped?: true; gap?: true } }
type TimerView = { kind: 'idle' } | { kind: 'running' | 'paused'; runId: Id; nodeId: Id; mode: 'stopwatch' | 'countdown'; targetSec: number | null;
  elapsedSec: number; startedAt: EpochMs; pausedReason?: 'user' | 'sleep' | 'gap'; promptDue: boolean }   // 运行中：startedAt 和 elapsedSec 属于进行中的那一段，即下次提交会写入的内容（5.8、5.10）
interface Snapshot { version: number; doc: SaveData; prefs: DevicePrefs; timer: TimerView; steam: SteamStatus; notices: AppNotice[]; readonly: boolean; edition: 'full' | 'demo' }
interface AppNotice { id: string; at: EpochMs; params: Record<string, string | number>;
  kind: 'recovered' | 'slept' | 'missingTime' | 'imported' | 'restored' | 'readonly' | 'storage' | 'clockSkew' | 'cloudDisabled' }
interface SteamStatus { kind: 'real' | 'mock' | 'offline'; available: boolean; reason: string | null; appId: number; pendingUnlocks: number;
  lastSyncAt: EpochMs | null; language: string | null; cloud: { account: boolean; app: boolean } | null }
interface LedgerPort { pending(): UnlockRecord[] /* steamSyncedAt 为 null 且 onSteam */; markSynced(key: string, at: EpochMs): void; addFromSteam(key: string, at: EpochMs): void; highWater(): Partial<Record<StatName, number>> }
interface TimerGuard { canStart(nodeId: Id): Result<void> }        // NODE_DELETED 或 NODE_ARCHIVED；由 T03 的 canStartTimer 实现
interface IwbamApi { invoke<K extends ChannelName>(ch: K, req: ChannelReq<K>): Promise<ChannelRes<K>>; on<E extends EventName>(ev: E, cb: (p: EventPayload<E>) => void): () => void; ping(): Promise<'pong'> }   // ApiTransport = IwbamApi
```

`Store.execute(cmd: StoreCommand, env?: { timer?: { startedAt: EpochMs } }): Result<Applied>`；`Store.commitTimerSegment(seg: CommittedSegment)`；`core:change` 携带 `{version, patch, events, summary?, prefs?}`；zod schema 照这些形状编写。

### 5.10 计划块：进度、分配与兑现日

下列纯函数位于 `src/core/time/plan.ts`（T04），基于 `DocState` 和 `dayStartHour`（简写 `dsh`）；命令位于 `src/core/plan`（T26）。

- **供给 (supply)。** `blockDaySupply(state, {dsh, creditedOnly, live?})` 一次 O(S) 遍历，返回 `Map<DayKey, Map<nodeId, sec>>`：每条未删除、`source` 为 timer 或 manual 的练习记录（绝不包含 baseline 和 import；`creditedOnly` 时还要求 `credit === 'full'`）都经过 `splitByDay(session, dsh)`，每一段累加到它所在的日期和节点上，所以计划块只会计入一条记录落在自己那一天的部分（按该记录的 `tzOffsetMin`）。**进行中的计时段（仅界面）：** `live` 是正在运行的计时器尚未提交的那一段，`{nodeId, startedAt, elapsedSec, tzOffsetMin}`，由各个视图根据运行中的 `TimerView`（5.9）和 `ctx.tzOffsetMin` 构造；暂停或空闲的计时器没有进行中的计时段，因为暂停会把计时段提交（5.8）。它像一条计时器记录那样加入供给，但只加入界面用的供给：`creditedOnly` 时忽略它，也绝不落盘。所以计划块的进度条在它的计时器运行时每秒都在走，而计时段提交时也不会被重复计算。
- **分配 (allocation)。** `allocatePlanDay(state, day, supply, {creditedOnly})` 返回该日所有位于未删除节点上的未删除计划块的 `{blockId, allocatedSec, plannedSec, met}[]`。`sub(n)` 是该日在 n 的子树里的供给（按日汇总，见 5.2），`taken(n)` 是已经服务过的、位于 n 子树里的计划块拿走的总量。计划块的服务顺序是：未勾选的先于已勾选的（`doneAt !== null`；`creditedOnly` 忽略勾选，所以那里每个计划块都算未勾选），然后节点越深越靠前，然后依次按 `planOrderKey(block, dsh) = startMin === null ? Infinity : (startMin - dsh*60 + 1440) % 1440`、`createdAt`、`id`。位于节点 n 的计划块得到 `min(plannedSec, sub(a) - taken(a))`，其中 a 取遍 n 本身及其所有祖先，分配到的量会加到 n 及其所有祖先的 `taken` 上。对未勾选的计划块（按节点由深到浅服务）来说，这个最小值总是出现在 n 自己身上；祖先之所以要看，是因为已勾选的计划块可能比某个已经动用过共享供给的未完成计划块更深。于是：一秒钟的记录最多只计入一个计划块；更具体的计划块先于它祖先节点上更宽泛的计划块得到时间；手动勾选绝不会抢走未完成计划块的时间（已勾选的块本来就算达标，只拿剩下的）；又因为子树是嵌套的，只要存在任何一种分配方式，这个贪心就能让每个未勾选的计划块达标。进度 = `allocatedSec / plannedSec`。
- **达标与状态。** `met = allocatedSec >= plannedSec`，在 `creditedOnly` 之外还可以是 `doneAt !== null`。界面使用全部计时器和手动记录的时间并尊重勾选；成就使用 `creditedOnly`，所以手动勾选、早于计入窗口的手动记录和时钟偏差的记录都不算。`planStatus({day, met, allocatedSec}, today)` 是决定状态措辞的唯一规则：达标则为 `done`；否则 `day` 早于 `today` 为 `notDone`；否则 `allocatedSec > 0` 为 `inProgress`；其余为 `planned`。各个视图把它作为 `status` 下发，界面只负责翻译（已完成 / 进行中 / 待开始 / 未完成）。
- **兑现日 (kept day)。** `planDayKept`：未删除的计划块至少 `PLAN_KEPT_MIN_BLOCKS`（2）个，计划分钟合计达到 `PLAN_KEPT_MIN_PLANNED_MIN`（30）或更多，并且每个块在 `creditedOnly` 分配中都达标。`planDaysKept` 统计这样的日子；`planBlocksCreated` 统计曾经创建过的所有计划块（含墓碑），所以删掉计划块绝不会收回 `PLAN_FIRST`。事后补建的计划块同样算数（防篡改不是目标，2.5）。
- **排序、重叠、重复**（T26）。显示顺序为 `planOrderKey`、`createdAt`、`id`（没有开始时间的排最后）；早于 `dayStartHour` 的开始时间属于结束这个练习日的凌晨时段（星期一计划里的 01:00 指的是星期二 01:00）。`findOverlaps(blocks, dsh)` 找出当天区间 `[start, start + plannedMin)`（从一天的起点算起）相交的计划块对（只是警告）。`expandRepeat(fromDay, weekdays, weeks)` 从 `fromDay` 所在那一周的星期一开始，保留选中的 ISO 星期几（`((dayNum + 3) % 7) + 1`）中不早于 `fromDay` 的日子，结果必须是 1 到 100 天。
- **节点生命周期与上限。** 删除节点时，无论哪种模式，都会用同一个 `deletedAt` 给它名下未删除的计划块打墓碑，`node.restore {batch}` 把它们一并恢复；归档节点则保留计划块（“开始计时”被禁用）。修改 `dayStartHour` 会重新推导进度，已存的 `day` 标签不变。2.8 的上限（每天 24 个未删除计划块、总共 3,000 个）属于各个命令：创建、重复、会移动计划块的更新，以及 `plan.restore`（恢复会超过任一上限时，什么都不应用，并返回 PLAN_LIMIT）。两台设备的合并或节点撤销（`restoreBatch` 不受此限，因为它必须总能把计划块找回来）可能让某一天超过 24 个，界面会列出每一个。

## 6. 持久化与同步

沿用 research-3 第 7 节，并做出以下决定。

### 6.1 文件

在 `ready` 之前调用 `app.setPath('userData', <appData>/IWannaBeAMaster)`：Windows 上是 `%APPDATA%\IWannaBeAMaster`，macOS 上是 `~/Library/Application Support/IWannaBeAMaster`；开发构建会追加 `-dev`；可用 `IWBAM_USER_DATA` 覆盖；Chromium 的 `sessionData` 移到 `<userData>/chromium`，位于任何云存档根目录之外。

`saves/save-<deviceId>.json` 是本设备的 SaveFile，也是**唯一会被同步的路径**；`device.json`、`timer.json`、`backups/`、`corrupt/` 和 `logs/` 永不同步。每台设备一份 JSON 快照，藏在 `Repository` 接口后面（2 万条练习记录 = 7.7 MB）。

### 6.2 写入协议

防抖 (debounce) 300 毫秒（最长等待 2 秒）；对会改变时间的命令，**先同步落盘再回复**；计时器提交、退出、系统休眠和关闭窗口时也要同步落盘。写入步骤：

1. 写 `.tmp-<pid>`，fsync；
2. **重新读回并比对 SHA-256**；
3. 把旧文件复制到 `backups/save.prev`（最多每 5 分钟一次）；
4. rename（遇到 EPERM/EBUSY/EACCES 按 50/150/400 毫秒重试）；
5. 对目录做 fsync（Windows 上不做）。

写前比对 (compare-before-write)：如果目标文件的大小或 mtime 自我们上次写入后发生了变化，先读取并合并。写入失败绝不会改动内存状态，也不会丢掉计时器（4.5）。

### 6.3 加载、恢复与备份

加载流程：解析 → 校验 checksum → zod 校验 → 迁移（6.4，先做 `pre-migrate` 备份）。失败时把文件移入 `corrupt/`，然后依次尝试：`save.prev`、`auto-*`（最新的优先）、其他设备的文件；都不行就以空档案启动，且不覆盖任何东西。界面会告诉你恢复自哪个来源。更新版本的 `schemaVersion` 会以只读方式打开。之后折叠外部设备的文件（6.5）、恢复 `timer.json` 并运行 `reconcileDerived`。

Gzip 备份存放在 `saves/` 之外：

- `save.prev`；
- `auto-YYYY-MM-DD`（保留 14 份）；
- `pre-migrate-v{n}`（保留 3 份）；
- `pre-destructive-{ts}`：在级联删除、替换式导入和恢复备份之前生成（保留 5 份）。

### 6.4 迁移

`MIGRATIONS[n]` 在 zod 校验之前、备份之后，把原始 JSON 从版本 n 升级到 n+1。已发布的迁移及其冻结的夹具 (fixture) `tests/fixtures/saves/save-v{n}.json` 永远不再修改；新增的可选字段使用 zod 默认值；未知字段会被保留（`passthrough`）。`planBlocks` 从一开始就是 schema 1 的一部分（没有任何已发布的存档缺少它），所以 `save-v1.json` 带有计划块。

### 6.5 Steam 云存档与多设备

同一个文件发生冲突时，Steam 会让用户二选一保留一份，所以每台设备只写自己的文件。Auto-Cloud 在启动和退出时同步；启动时 Repository 以只读方式读取所有其他设备的文件，用 `mergeSaves` 和 `repair` 折叠，运行 `assertNoLoss`（5.7），如果结果与自己的文件不同，就重写自己的文件。无法读取、无效或 schema 更新的外部文件会带着警告被跳过，绝不删除。被克隆的档案（相同的 deviceId）无法被检测到；写前比对和备份把损失限制在可控范围内。

### 6.6 导出与导入

JSON 导出就是 SaveFile（含计划块）。CSV 导出为 `sessions.csv` 和 `goals.csv`（RFC 4180，带 BOM；以 `= + - @` 开头的单元格前加一个撇号）；1.0 里计划块没有 CSV。导入分**合并**（默认）和**替换**（需键入确认，并做 `pre-destructive` 备份）；CSV 的行会变成 `source: 'import'`、`credit: 'progress'`，要么全部成功要么全部失败，错误带行号；合并要通过守恒校验。

## 7. Steam 集成

### 7.1 适配器与 mock

```ts
interface SteamAdapter { readonly kind: 'real' | 'mock' | 'offline';
  init(): { ok: boolean; reason?: string };                 // 同步，永不抛异常
  restartIfNeeded(appId: number): boolean;                  // 封装 restartAppIfNecessary；mock 和 offline 返回 false
  isAvailable(): boolean; language(): string | null; serverTimeSec(): number | null; cloud(): { account: boolean; app: boolean } | null;
  unlockAchievement(key: string): boolean; isAchievementUnlocked(key: string): boolean;     // 后者读的是客户端缓存
  getStatInt(name: string): number | null; setStatInt(name: string, value: number): boolean; storeStats(): boolean;
  shutdown(): void }                                        // 只停止我们自己的定时器：steamworks.js 0.4.0 没有 shutdown
```

生产代码中不存在任何“清除 / 重置”方法。`RealSteamAdapter(load = () => require('steamworks.js'))` 是同步的：主进程是 CJS 包，加载器通过注入传入，所以测试可以传入形如 steamworks.js 的桩 (stub)；缺失或无法加载的原生文件会降级为 offline，而不是崩溃。在 0.4.0 的类型声明里，`init(appId)` 返回的客户端包含 `achievement.activate/isActivated`、`stats.getInt/setInt/store`、`apps.currentGameLanguage`、`utils.getServerRealTime` 和云存档标志；`restartAppIfNecessary` 是模块级函数；`achievement.names()` 不存在，所以我们遍历自己的 key。`unlockAchievement` 就是 `activate`（设置加存储）。

`MockSteamAdapter` 把状态保存在内存（测试）或 `steam-mock.json`（开发）里，并支持故障注入（不可用、不稳定、缓慢、时钟偏差、未发布）。`.node` 文件和 Valve 的库是配对的（绝不混用不同版本的 SDK）。

### 7.2 初始化流程与离线行为

1. 模式取自 `IWBAM_STEAM`；App ID 取自 `__STEAM_APP_ID__`；`steam_appid.txt` 永远不创建、不随包发布。
2. 仅当 `__RELEASE__`、已打包、模式不是 mock 且没有 `--no-steam-restart` 时：在单实例锁和任何窗口创建**之前**调用 `adapter.restartIfNeeded(appId)`；返回 true 就立刻退出。开发、测试和本地 `pack:*` 构建中永不执行。
3. 在 try/catch 里调用 `init()`。失败则以 **offline** 运行：解锁留在账本里，`steamSyncedAt = null`；“设置 > Steam”显示原因和“重试”；init 在 10 分钟内每 60 秒重试一次，之后每 5 分钟一次（在真实客户端上重复调用 init 属于 [unverified]）。
4. 反向对账 (reverse reconcile)：我们自己的 `onSteam` key（7.4）中，凡是 Steam 报告已解锁、但账本里没有的，以 `origin: 'steam'`、`unlockedAt = now`、`steamSyncedAt = now` 补入账本，不弹 toast。
5. 我们自己的 toast 总会显示。**1.0 关闭覆盖层**（永不调用 `electronEnableSteamOverlay`）。Rich Presence 放在 v1.1（需主动开启，只显示段位和小时数，需要已发布的 token 文件）。Steam 和游戏必须以同一个非提权用户运行。

### 7.3 同步规则

- **队列** = `steamSyncedAt == null` 且定义为 `onSteam` 的账本记录（仅限游戏内的解锁原封不动地留在账本里，等它们的标记翻转那天才加入队列，见 7.8），加上 high-water 值超过 Steam 当前值的统计。每 1.5 秒处理一个解锁（队列里超过 3 个时改为每 10 秒一个，因为每次 `activate` 也会存储统计，而 StoreStats 有频率限制）：先 `unlockAchievement(key)`，再用 `isAchievementUnlocked(key)` 读回确认，之后才写入 `steamSyncedAt`。这次读取读的是客户端缓存，所以 `steamSyncedAt` 的含义是“已被 Steam 客户端接受”（界面状态：等待中 / 已发送到 Steam / 在 Steam 上找到）。失败后按 30 秒、5 分钟、30 分钟重试；同一个 key 或统计连续失败 5 次后，只在每 5 分钟一次的 tick 上重试，并在 `SteamStatus.reason` 里给出“尚未发布？”的提示。界面从不等待 Steam。
- **统计：** 只有当 `getStatInt` 返回非 null 时（null 表示统计尚未加载），才调用 `setStatInt(name, max(getStatInt(name), derived))`；`storeStats()` 在解锁之后立即调用，其余情况下最多每 5 分钟一次，并在退出时调用；先解锁、后统计。StoreStats 有频率限制（“以分钟计，不是以秒计”）；`RequestCurrentStats`（SDK 1.61 已移除）永不调用。
- 2.5 的时钟校验在启动时以及之后每 30 分钟运行一次。没有任何界面路径会调用 `resetAll` 或 `achievement.clear`；`check:bundle` 会在打包产物里 grep 检查这一点。

### 7.4 成就（默认 `RULES` 下共 111 个定义：首发上 Steam 的 93 个，仅限游戏内的 18 个；其中 5 个隐藏）

`src/shared/achievements.ts` 导出 `getDefinitions(RULES)`（双语名称放在 `achievementData.ts`），它是应用、Steamworks 录入表（`steam:export`）、图标生成器和 `check:i18n` 共用的唯一来源，顺序为 HOURS、TOTAL_HOURS、STREAK、DAYS、PLAN，再接其余 17 个。每个定义都有自己的 `tier`（庆祝档位）、`glyph`（奖章图案）、`metric`、`threshold`，以及可选的 `stat`、`hidden` 和 `onSteam`；名称不超过 30 个字符、描述不超过 120 个字符，文本由 `RULES` 生成，并且单复数正确（N = 1 时读作 “1 hour”；数字带千分位）。关闭休息券会去掉 `REST_WELL`（变为 110 个定义，其中 Steam 92 个），以及连续练习文案里关于休息券的那一句。简体中文文案是 AI 起草的，由你在 `docs/release/zh-CN-review.csv` 里校对。

**Steam 首发集合。** Valve 在新应用通过 Profile Features 门槛之前，只允许它有 100 个成就（research-1），所以 `RULES.steamStreakMaxDays`（1,000）以上的 18 档 STREAK（1500 到 10000 天，每 500 天一档）的 `onSteam` 为 false。它们是**仅限游戏内**的成就：照常评估、写入账本（`steamSyncedAt` 保持 null）、举行庆祝、在成就页上带“仅限游戏内”标记并生成图标，但绝不会被 SteamService 排队、发送或对账，不出现在 `steam:export` 里，也不绑定进度统计。Steam 获得 47 个连续练习 + 24 个小时类 + 3 个练习日 + 17 个其他 + 2 个计划 = 93 个，还剩 7 个名额留给 1.1（`RULES.steamAchievementCap` = 100 在 T01b 的一项测试和 `steam:export` 里限定 `onSteam` 的数量）；以后放开上限，只需改两个 `RULES` 字面量，再在 Steamworks 补录条目（7.8）。

下面几张表里的“档”是庆祝档位（T1-T4，见表后的说明）；加粗的是你最初要求的 100/200/300 小时和 100/200/300 天（合计小时的阶梯里对应的三档同样加粗）。

**单个目标的小时类 `HOURS_<N>`（12 个；N = 1、10、50、100、200、300、500、1000、2500、5000、7500、10000）。** 触发条件：`peakMasterySec >= N*3600`（最好的那个目标，每个目标分别应用每日上限）；统计为 `STAT_PEAK_MASTERY_MIN`，解锁时记录的值为 N*60。描述模板：EN “Practice {N} hours on a single mastery.” ZH “在同一个目标上累计练习 {N} 小时。”

| N | API 名称 | 英文名 | 中文名 | 档 |
|--:|----------|--------|--------|----|
| 1 | `HOURS_1` | The First Hour | 第一小时 | T1 |
| 10 | `HOURS_10` | Warming Up | 热身完毕 | T2 |
| 50 | `HOURS_50` | Getting Serious | 动真格了 | T2 |
| **100** | `HOURS_100` | The First Percent | 百分之一 | T3 |
| **200** | `HOURS_200` | Rain or Shine | 风雨无阻 | T3 |
| **300** | `HOURS_300` | Three Hundred Strong | 三百壮士 | T3 |
| 500 | `HOURS_500` | Half a Thousand | 半千 | T3 |
| 1,000 | `HOURS_1000` | Four Digits | 四位数 | T3 |
| 2,500 | `HOURS_2500` | Quarter-Master | 四分之一大师 | T3 |
| 5,000 | `HOURS_5000` | Halfway Up the Mountain | 半山腰 | T3 |
| 7,500 | `HOURS_7500` | The Last Stretch | 登顶在望 | T3 |
| 10,000 | `HOURS_10000` | I Wanna Be A Master | 我想成为大师 | T4 |

**合计小时类 `TOTAL_HOURS_<N>`（12 个；N 同上）。** 触发条件：`totalCreditedSec >= N*3600`（所有目标合计，即按全局封顶后的每日总量之和）；统计为 `STAT_TOTAL_MIN`，解锁时记录的值为 N*60。描述模板：EN “Practice {N} hours in total, across all your masteries.” ZH “在所有目标上合计练习 {N} 小时。” 名字用水来做比喻，从一滴水到整片海洋。

| N | API 名称 | 英文名 | 中文名 | 档 |
|--:|----------|--------|--------|----|
| 1 | `TOTAL_HOURS_1` | A Drop in the Ocean | 沧海一粟 | T1 |
| 10 | `TOTAL_HOURS_10` | Drop by Drop | 点点滴滴 | T1 |
| 50 | `TOTAL_HOURS_50` | Little by Little | 积少成多 | T1 |
| **100** | `TOTAL_HOURS_100` | A Small Stream | 汇成小溪 | T2 |
| **200** | `TOTAL_HOURS_200` | Steady Flow | 细水长流 | T2 |
| **300** | `TOTAL_HOURS_300` | Rising Water | 水涨船高 | T2 |
| 500 | `TOTAL_HOURS_500` | A Strong Current | 江河奔流 | T2 |
| 1,000 | `TOTAL_HOURS_1000` | Deep Water | 积水成渊 | T2 |
| 2,500 | `TOTAL_HOURS_2500` | Open Water | 海阔天空 | T2 |
| 5,000 | `TOTAL_HOURS_5000` | All Rivers, One Sea | 百川归海 | T2 |
| 7,500 | `TOTAL_HOURS_7500` | Riding the Tide | 乘风破浪 | T2 |
| 10,000 | `TOTAL_HOURS_10000` | The Whole Ocean | 汪洋大海 | T3 |

**连续练习类 `STREAK_<N>`（65 档：1 到 10 天逐天，15 到 100 天每 5 天，150 到 1,000 天每 50 天，外加 365 天，以及 1,500 到 10,000 天每 500 天；原来的 STREAK_14 已取消）。** 触发条件：`bestStreakDays >= N`；统计为 `STAT_BEST_STREAK_DAYS`，解锁时记录的值为 N。EN “Practice {N} days in a row (15+ min each). A Rest Token can cover one missed day, but covered days do not count.” ZH “连续练习 {N} 天，每天至少 15 分钟。休息券能顶掉漏掉的一天，但被顶掉的那天不计入天数。” 分钟数跟随 `RULES.practiceDaySec`；关于休息券的那一句只在启用休息券、且 N 大于 `RULES.restTokens.every`（6）时出现；STREAK_1 读作 “Complete a practice day (15+ minutes).” / “完成一个练习日（至少 15 分钟）。”。其中 19 档有自己的名字；其余 46 档统一用 EN `{N}-Day Chain`、ZH `连续 {N} 天`（数字带千分位，如 `1,500-Day Chain`）。绝大多数小档只触发 T1 的 toast，所以密集的阶梯不会让庆祝仪式泛滥；65 档的档位分布是 T1 29 档、T2 27 档、T3 7 档、T4 2 档。最后一列表示该档是否上 Steam：1,000 天以内的 47 档“是”，1,500 天及以上的 18 档“仅游戏内”。

| N | API 名称 | 英文名 | 中文名 | 档 | Steam |
|--:|----------|--------|--------|----|-------|
| 1 | `STREAK_1` | First Spark | 第一簇火苗 | T1 | 是 |
| 2 | `STREAK_2` | Back to Back | 连着两天 | T1 | 是 |
| 3 | `STREAK_3` | Three in a Row | 连续三天 | T1 | 是 |
| 4 | `STREAK_4` | 4-Day Chain | 连续 4 天 | T1 | 是 |
| 5 | `STREAK_5` | High Five | 击掌五天 | T1 | 是 |
| 6 | `STREAK_6` | 6-Day Chain | 连续 6 天 | T1 | 是 |
| 7 | `STREAK_7` | One Full Week | 整整一周 | T2 | 是 |
| 8 | `STREAK_8` | 8-Day Chain | 连续 8 天 | T1 | 是 |
| 9 | `STREAK_9` | 9-Day Chain | 连续 9 天 | T1 | 是 |
| 10 | `STREAK_10` | Double Digits | 迈入两位数 | T2 | 是 |
| 15 | `STREAK_15` | 15-Day Chain | 连续 15 天 | T1 | 是 |
| 20 | `STREAK_20` | 20-Day Chain | 连续 20 天 | T1 | 是 |
| 25 | `STREAK_25` | 25-Day Chain | 连续 25 天 | T1 | 是 |
| 30 | `STREAK_30` | Thirty Days Strong | 三十而立 | T2 | 是 |
| 35 | `STREAK_35` | 35-Day Chain | 连续 35 天 | T1 | 是 |
| 40 | `STREAK_40` | 40-Day Chain | 连续 40 天 | T1 | 是 |
| 45 | `STREAK_45` | 45-Day Chain | 连续 45 天 | T1 | 是 |
| 50 | `STREAK_50` | Halfway to a Hundred | 百日过半 | T2 | 是 |
| 55 | `STREAK_55` | 55-Day Chain | 连续 55 天 | T1 | 是 |
| 60 | `STREAK_60` | It's Becoming a Habit | 渐成习惯 | T2 | 是 |
| 65 | `STREAK_65` | 65-Day Chain | 连续 65 天 | T1 | 是 |
| 70 | `STREAK_70` | 70-Day Chain | 连续 70 天 | T1 | 是 |
| 75 | `STREAK_75` | 75-Day Chain | 连续 75 天 | T1 | 是 |
| 80 | `STREAK_80` | 80-Day Chain | 连续 80 天 | T1 | 是 |
| 85 | `STREAK_85` | 85-Day Chain | 连续 85 天 | T1 | 是 |
| 90 | `STREAK_90` | A Full Season | 整整一季 | T2 | 是 |
| 95 | `STREAK_95` | 95-Day Chain | 连续 95 天 | T1 | 是 |
| **100** | `STREAK_100` | Hundred-Day Flame | 百日不熄 | T3 | 是 |
| 150 | `STREAK_150` | 150-Day Chain | 连续 150 天 | T2 | 是 |
| **200** | `STREAK_200` | Two-Hundred-Day Flame | 两百日不熄 | T3 | 是 |
| 250 | `STREAK_250` | 250-Day Chain | 连续 250 天 | T1 | 是 |
| **300** | `STREAK_300` | Three-Hundred-Day Flame | 三百日不熄 | T3 | 是 |
| 350 | `STREAK_350` | 350-Day Chain | 连续 350 天 | T1 | 是 |
| 365 | `STREAK_365` | Once Around the Sun | 绕日一周 | T3 | 是 |
| 400 | `STREAK_400` | 400-Day Chain | 连续 400 天 | T2 | 是 |
| 450 | `STREAK_450` | 450-Day Chain | 连续 450 天 | T1 | 是 |
| 500 | `STREAK_500` | Five Hundred Sunrises | 五百个日出 | T3 | 是 |
| 550 | `STREAK_550` | 550-Day Chain | 连续 550 天 | T1 | 是 |
| 600 | `STREAK_600` | 600-Day Chain | 连续 600 天 | T2 | 是 |
| 650 | `STREAK_650` | 650-Day Chain | 连续 650 天 | T1 | 是 |
| 700 | `STREAK_700` | 700-Day Chain | 连续 700 天 | T2 | 是 |
| 750 | `STREAK_750` | 750-Day Chain | 连续 750 天 | T1 | 是 |
| 800 | `STREAK_800` | 800-Day Chain | 连续 800 天 | T2 | 是 |
| 850 | `STREAK_850` | 850-Day Chain | 连续 850 天 | T1 | 是 |
| 900 | `STREAK_900` | 900-Day Chain | 连续 900 天 | T2 | 是 |
| 950 | `STREAK_950` | 950-Day Chain | 连续 950 天 | T1 | 是 |
| 1,000 | `STREAK_1000` | Thousand-Day Flame | 千日不熄 | T4 | 是 |
| 1,500 | `STREAK_1500` | 1,500-Day Chain | 连续 1,500 天 | T2 | 仅游戏内 |
| 2,000 | `STREAK_2000` | The Long Haul | 长路漫漫 | T3 | 仅游戏内 |
| 2,500 | `STREAK_2500` | 2,500-Day Chain | 连续 2,500 天 | T2 | 仅游戏内 |
| 3,000 | `STREAK_3000` | 3,000-Day Chain | 连续 3,000 天 | T2 | 仅游戏内 |
| 3,500 | `STREAK_3500` | 3,500-Day Chain | 连续 3,500 天 | T2 | 仅游戏内 |
| 4,000 | `STREAK_4000` | 4,000-Day Chain | 连续 4,000 天 | T2 | 仅游戏内 |
| 4,500 | `STREAK_4500` | 4,500-Day Chain | 连续 4,500 天 | T2 | 仅游戏内 |
| 5,000 | `STREAK_5000` | Deep Roots | 根深叶茂 | T3 | 仅游戏内 |
| 5,500 | `STREAK_5500` | 5,500-Day Chain | 连续 5,500 天 | T2 | 仅游戏内 |
| 6,000 | `STREAK_6000` | 6,000-Day Chain | 连续 6,000 天 | T2 | 仅游戏内 |
| 6,500 | `STREAK_6500` | 6,500-Day Chain | 连续 6,500 天 | T2 | 仅游戏内 |
| 7,000 | `STREAK_7000` | 7,000-Day Chain | 连续 7,000 天 | T2 | 仅游戏内 |
| 7,500 | `STREAK_7500` | 7,500-Day Chain | 连续 7,500 天 | T2 | 仅游戏内 |
| 8,000 | `STREAK_8000` | 8,000-Day Chain | 连续 8,000 天 | T2 | 仅游戏内 |
| 8,500 | `STREAK_8500` | 8,500-Day Chain | 连续 8,500 天 | T2 | 仅游戏内 |
| 9,000 | `STREAK_9000` | 9,000-Day Chain | 连续 9,000 天 | T2 | 仅游戏内 |
| 9,500 | `STREAK_9500` | 9,500-Day Chain | 连续 9,500 天 | T2 | 仅游戏内 |
| 10,000 | `STREAK_10000` | Ten-Thousand-Day Flame | 万日不熄 | T4 | 仅游戏内 |

**练习日类 `DAYS_<N>`（3 个）。** 触发条件：`practiceDays >= N`；统计为 `STAT_PRACTICE_DAYS`。EN “Practice on {N} different days (15+ minutes each).” ZH “累计 {N} 个练习日（每天至少 15 分钟）。”

| N | API 名称 | 英文名 | 中文名 | 档 |
|--:|----------|--------|--------|----|
| 30 | `DAYS_30` | A Month of Practice | 练满一个月 | T2 |
| 100 | `DAYS_100` | A Hundred Practice Days | 百日之功 | T3 |
| 365 | `DAYS_365` | A Year of Practice | 一年之功 | T3 |

**计划类（2 个；规则见 5.10，数字来自 `PLAN_KEPT_MIN_BLOCKS` 和 `PLAN_KEPT_MIN_PLANNED_MIN`）：**

| API 名称 | 触发 | 英文名：描述 | 中文名：描述 | 档 |
|----------|------|--------------|--------------|----|
| `PLAN_FIRST` | planBlocksCreated ≥ 1 | Penciled In: Schedule your first plan block. | 排上日程：安排你的第一个计划块。 | T1 |
| `PLAN_DAY_KEPT` | planDaysKept ≥ 1 | Just as Planned: Meet every block of a day's plan (2+ blocks, 30+ planned minutes) with credited practice. | 照计划行事：某天的计划块（至少 2 个、合计 30 分钟以上）全部用计入成就的练习练满。 | T2 |

**其余 17 个**（“触发”一栏写的是指标及阈值；“隐藏”表示 Steam 上标记为隐藏成就）：

| API 名称 | 触发 | 英文名：描述 | 中文名：描述 | 档 |
|----------|------|--------------|--------------|----|
| `FIRST_WISH` | masteriesCreated ≥ 1 | I Wanna Be...: Create your first mastery. | 我想成为……：创建你的第一个目标。 | T1 |
| `DAY_ONE` | longestTimerSegmentSec ≥ 900 | Day One: Finish a 15-minute timed session. | 第一天：用计时器完成一次 15 分钟的练习。 | T1 |
| `DIVIDE_CONQUER` | userSubGoals ≥ 3（`origin = 'user'` 的节点） | Divide and Conquer: Add 3 sub-goals of your own. | 分而治之：亲手添加 3 个子目标。 | T1 |
| `TO_THE_MINUTE` | minuteNodesCleared ≥ 1 | Down to the Minute: Fill a sub-goal you planned in under an hour. | 精确到分钟：练满一个计划不足一小时的子目标。 | T1 |
| `NODE_CLEARED` | clearedNodes ≥ 1 | Sub-goal Cleared: Fill the hour budget of a sub-goal (10+ hours). | 关卡通过：练满一个子目标的小时预算（10 小时以上）。 | T2 |
| `ALL_ACCOUNTED` | fullyAllocatedMasteries ≥ 1 | Every Hour Accounted For: Give all 10,000 hours to 4+ sub-goals of your own, 100+ hours each. | 每一小时都有去处：把全部 10,000 小时分给你自己建的 4 个以上子目标，每个不少于 100 小时。 | T2 |
| `OWN_YARDSTICK` | benchmarksCreated ≥ 1 | Your Own Yardstick: Set a custom benchmark. | 自定标尺：设定你的第一个里程碑。 | T1 |
| `BENCHMARK_BEATEN` | benchmarksBeaten ≥ 1 | Benchmark Beaten: Reach a benchmark you set at least 1 hour beyond your hours at the time. | 说到做到：达成一个你自己设定的里程碑（设定时须比当时的进度至少多 1 小时）。 | T1 |
| `MILESTONE_MAKER` | benchmarksBeaten ≥ 5；统计 `STAT_BENCH_HIT` | Milestone Maker: Reach 5 of your own benchmarks (set the same way). | 里程碑收藏家：达成 5 个你自设的里程碑（条件同上）。 | T2 |
| `DAILY_HOUR` | bestDaySec ≥ 3600 | A Solid Hour: Practice 60 minutes in one day. | 扎实一小时：单日练习满 60 分钟。 | T1 |
| `DEEP_DIVE` | longestTimerSegmentSec ≥ 5400 | Deep Dive: Run the timer for 90 minutes without pausing. | 深潜：一次不暂停的 90 分钟计时。 | T1 |
| `REST_WELL` | restTokensUsed ≥ 1（仅在启用休息券时存在） | Rest Is Part of the Plan: A Rest Token saved your chain. | 休息也是计划：休息券守住了你的连续练习。 | T1 |
| `SECRET_FINE_PRINT`（隐藏） | honestPageOpened ≥ 1 | Read the Fine Print: Open the Honest Page. | 细读小字：打开“实话实说”页面。 | T1 |
| `SECRET_ROOSTER`（隐藏） | roosterSessions ≥ 1 | Rooster's Call: Practice 30 minutes in a session that starts 05:00-07:00. | 闻鸡起舞：05:00 到 07:00 之间开始并练满 30 分钟。 | T1 |
| `SECRET_COMEBACK`（隐藏） | comebacks ≥ 1 | Back in the Saddle: Practice again after 30+ days away. | 重整旗鼓：离开 30 天以上后重新开始练习。 | T1 |
| `SECRET_PIVOT`（隐藏） | pivots ≥ 1 | A Wise Pivot: Archive a mastery with 10+ hours and start another. That is not quitting. | 及时转向：归档已练 10 小时以上的目标并开启新目标。这不叫放弃。 | T1 |
| `SECRET_WRONG_UNITS`（隐藏） | peakMasterySec ≥ 600000 | Wrong Unit, Still Counts: Reach 10,000 minutes on one mastery. | 单位错了，也算数：在一个目标上累计 10,000 分钟。 | T1 |

合计 12 + 12 + 65 + 3 + 2 + 17 = 111 个；其中 Steam 93 个（47 + 24 + 3 + 2 + 17），仅限游戏内 18 个。

**庆祝档位**（8.2）：T4 为 HOURS_10000、STREAK_1000 和 STREAK_10000；T3 为 HOURS_100 至 HOURS_7500、TOTAL_HOURS_10000、连续练习表中的 T3 各档、DAYS_100、DAYS_365；T2 为 HOURS_10/50、TOTAL_HOURS_100 至 TOTAL_HOURS_7500、连续练习表中的 T2 各档、DAYS_30、NODE_CLEARED、ALL_ACCOUNTED、MILESTONE_MAKER、PLAN_DAY_KEPT；其余为 T1。TOTAL_HOURS_N 的档位比 HOURS_N 低一档（最低为 T1），因为两者通常同时解锁。**奖章图案：** 时钟（小时）、沙漏（合计小时）、火焰（连续练习）、太阳（练习日）、日历（计划）、树、旗帜、星星（休息）、钥匙（隐藏）。

### 7.5 统计（INT 类型，Increment Only，不设 Max Change）

由 `statsFor(RULES)` 列出共 5 个统计：

| 统计 | 含义 | 对应成就 |
|------|------|----------|
| `STAT_PEAK_MASTERY_MIN` | 最好的那个目标上计入分钟数（向下取整） | HOURS_*（进度统计） |
| `STAT_TOTAL_MIN` | 按全局封顶后的计入分钟数（向下取整） | TOTAL_HOURS_*（进度统计） |
| `STAT_BEST_STREAK_DAYS` | 最佳连续练习天数 | `onSteam` 的 STREAK_* 各档 |
| `STAT_PRACTICE_DAYS` | 练习日数 | DAYS_* |
| `STAT_BENCH_HIT` | 被超越的里程碑数 | MILESTONE_MAKER |

统计值是高水位 (`highWater`)，所以删除数据绝不会让它下降；对仅限游戏内的档位它们也会继续上涨，所以以后绑定时 Steam 能在服务端直接确认。Max Change 保持不设置（行为没有文档说明；离线游玩或合并之后数值会跳变）。进度统计也会让 Steam 在服务端自动解锁；代码仍会调用 `unlockAchievement`，让 toast 和账本保持一致。

### 7.6 云存档配置

先启用 Steam Cloud，再配置 Auto-Cloud：Root 选 `WinAppDataRoaming`，子目录 `IWannaBeAMaster/saves`，匹配模式 `save-*.json`，不递归；macOS 的 Root Override 选 `MacAppSupport`，子目录相同。配额 100 MB 和 50 个文件。保存并发布 (Publish)。用 `testappcloudpaths <AppId>` 和 `cloud_log.txt` 验证。

### 7.7 开发与测试

开发和 CI 使用 mock。`npm run steam:smoke`（`IWBAM_STEAM=real`，App ID 480，Steam 正在运行）会打印 init 结果、语言和服务器时间（只读）；Steam 没开时打印 “unavailable” 并以退出码 0 结束。Spacewar (480) 只有它自己的四个成就，所以要测试我们自己的成就定义，就得使用我们自己的 App ID，并且所有内容都已发布（`IWBAM_STEAM_APP_ID=<id> IWBAM_STEAM=real npm run dev`）。

### 7.8 Steamworks 合作伙伴后台配置

1. 缴纳 $100 费用并完成入驻（税务审核需 10-15 个工作日）；创建应用（类型选 Game）；发行前预留 21-30 天，外加 2 周的 Coming Soon 公示期。
2. 在 `RULES` 最终确定之后（已发布的名称和文本在发行后无法删除），按 `npm run steam:export` 生成的表格（英文和 `schinese`；图标来自 `npm run assets`，生成的 111 组里取这 93 组），严格依照 7.4-7.5 创建 `getDefinitions(RULES)` 所列的统计和 `onSteam` 成就（默认分别是 5 个和 93 个），绑定进度统计，把 5 个标记为隐藏，然后**发布 (Publish)**（未发布的定义会让每次调用都返回 false）。后台没有文档说明的批量导入方式，所以 93 个条目要预留大半天；`steam:export` 会拒绝超过 `RULES.steamAchievementCap`（100 行）的表格。
3. 配置云存档（7.6）；勾选 Visual C++ 2015-2022 可再发行组件；depot：Windows (64-bit) 和 macOS (64-bit, universal)；启动选项 `I Wanna Be A Master.exe` 和 `I Wanna Be A Master.app`；Mac 图标；“App Bundles Are Notarized” 只在确实已经公证之后再勾选。
4. **以后放开上限**（一旦 Valve 的 Profile Features 门槛允许超过 100 个成就）：(a) 把 `RULES.steamStreakMaxDays` 设为 10000，并把 `RULES.steamAchievementCap` 设为新的上限——这是仅有的两处代码改动（名称、文本和图标都已存在；只要上限字面量还写着 100，`steam:export` 和 T01b 的数量测试就会拒绝 111 行，这正是护栏在起作用；可以先用 `npm run steam:export -- --streak-max 10000` 预演这张表）；(b) 此时 `npm run steam:export` 会列出 111 行：录入新增的 18 条（STREAK_1500 到 STREAK_10000），上传它们的图标，绑定 `STAT_BEST_STREAK_DAYS`，**发布**；(c) 发布之后再发版（更早的版本只会记录“尚未发布？”并每 5 分钟重试）。账本里已经有这些仅限游戏内的解锁（`steamSyncedAt = null`），所以 SteamService 会把它们排进队列（受 7.3 的限速），high-water 统计也让 Steam 能确认：已经拿到某一档的玩家无需任何操作就会得到它 [unverified on a real client]。同时更新 7.4 里的数量和商店页文案。

## 8. UX/UI

### 8.1 页面

左侧是侧边栏（首页、计划、目标、成就、统计、里程碑、记录、设置；测试 id 为 `nav-<route>`），顶部是页眉，里面有计时器栏和两个由各功能模块填充的插槽：带休息券小圆点的连续练习火焰（`features/home/header.tsx`）和 Steam 状态指示灯（`features/settings/header.tsx`）。窗口默认 1280x800，最小 960x640。

- **新手引导 (Onboarding)：** “I wanna be a master of ____”（简体中文：我想成为____大师；带示例占位符；用户若在末尾键入“大师”或 “master”，会被自动去掉）；带树预览的模板卡片；折叠起来的“更多选项”（颜色、只提升段位的已有经验小时数、why、每日节奏 15/30/60 分钟，默认 30）；不超过 2 秒的“种下”动画；然后进入首页，首页上有主按钮“开始你的前 15 分钟”，它会在第一个叶子节点上启动计时器：全程不超过 6 次点击、90 秒。
- **首页 (Home)：** 连续练习火焰、休息券、“有断档风险”的提示；每日目标进度环；**今日计划条**（`today-plan`：今天的计划块按开始时间排列，每个都带进度条（块自己的计时器运行时进度条会跟着走）、在该计划块的节点上“开始计时”、勾选完成、“添加计划块”；当天没有安排时是一句安静的邀请）；“继续”按钮；每个目标一张卡片（盆景、段位、小时数 / 10,000、下一段位的 ETA）；接下来可能拿到的成就（每条阶梯的下一档，绝不包含仅限游戏内的）。第一次运行的空档案会被重定向到新手引导。
- **目标工作区：** 页头（盆景、段位、小时数、ETA、连续练习），标签页 **大纲 | 导图 | 小时方格**（Outline | Graph | Mosaic）。
  - 大纲是标准的编辑器（ARIA 树；方向键移动，Enter 编辑）：每行显示标题、进度条和里程碑旗标；侧边栏编辑节点，并提供“在这里开始计时 / 补录时间 / 添加里程碑 / **排进日程**”（`schedule-this`，并列出该节点接下来的几个计划块）；分配条用斜线段显示“未规划”的部分。
  - 导图：基于 d3-hierarchy 的 SVG，带进度环，可平移缩放。
  - 小时方格：100x100 的画布，每个格子代表一小时，按顶层分支着色，另附一张表格作为无障碍替代。
- **计划页 (Plan)：** 过去 7 天（“更早”）和未来 14 天，一次显示一周；每一天列出它的计划块（时间、节点路径、进度条、由 `planStatus` 给出的状态：已完成 / 进行中 / 待开始 / 未完成，绝不说“错过”；进度条会跟着运行中的计时器走）、勾选完成、开始计时（限今天）、编辑、带撤销的删除、对过去未达标的计划块提供“移到今天”，以及重叠徽标。创建 / 编辑对话框（`plan-add`、`plan-editor-save`；可从首页、节点侧栏或本页打开）：节点选择器、日期、可选的开始时间、计划时长（`DurationField`，1-720 分钟）、备注，以及**重复**（星期几按钮、1-26 周、实时显示块数，超过 100 个会被拒绝）。
- **计时器栏**带可搜索的节点选择器（显示完整路径，含最近使用），以及提示、休眠和恢复三类对话框。
- **本次成果 (Results)**：在停止计时或手动录入之后、且确实有事发生时，按 `prefs.resultsMode` 显示；否则只弹一个 “+N 分钟” 的 toast（当天有计划块时带上计划行）。内容是：“+47 分钟”、路径进度条、每日环、连续练习 +1、当这条记录所在的那天有计划块时的一行“今日计划：3 个里 2 个已完成”，然后依次播放排队的庆祝。
- **其余页面：** **记录 (Log)**（按日列出练习记录，带“计入成就” / “仅计进度”徽标）、**里程碑**、**成就**（阶梯以“已获得的各档 + 下一档”显示，仅限游戏内的档位带标记，隐藏成就显示 “???”）、**统计**（371 天热力图、28 天柱状图、通往 10,000 小时之路 “Road to 10,000”）。
- **设置：** 常规（语言、主题、界面缩放 80-200%、减少动效、安静模式、声音、本次成果页面的模式）、练习（日界、每日目标、提示间隔小时数）、数据（导出、导入、备份、校验）、Steam（状态、重试）、关于（版本、日志、致谢 Credits）。
- **实话实说页面 (Honest Page)：** 讲清 10,000 小时的神话（Ericsson 等人 1993 年报告的是平均值；最优秀的那一组里有一半人并没有练到这个数）、计入规则如何运作（由 `RULES` 生成）、隐私、为什么有些成就标为“仅限游戏内”，以及 Steam 上显示的小时数不等于练习小时数。

### 8.2 游戏手感：在结尾庆祝，绝不在练习中途打扰

事件先排队，在“本次成果”页面上播放。`planCelebration(events, ctx): Beat[]` 分配档位：

- **T1 toast**（5 秒）；
- **T2 横幅**（2.5 秒，最多 60 个粒子）；
- **T3 仪式**（4 秒：画面变暗、徽记自己画出来、显示玩家写的 “why”，最多 250 片花瓣）；
- **T4 盛典**（10 秒：盆景变成金色）。

规则：同一时刻只播一个 T3/T4（队列长度 3）；RankUp 与对应的 HOURS 成就合并播放；同一条阶梯（HOURS、TOTAL_HOURS、STREAK）里在同一次评估中解锁的多档，只给最高一档一个 beat，并且 HOURS_N 与 TOTAL_HOURS_N 同时解锁时取 HOURS 的档位，所以补录或密集的阶梯绝不会排出一串仪式；10 秒内超过 3 个 T1/T2 会折叠成一条 Digest；一切都可跳过；开启“减少动效”时显示静态卡片，带 150 毫秒淡入；“安静模式”只显示文字；每秒亮度闪烁不超过 3 次。

文案风格是平实、温暖、用第二人称（“Nice. Ten minutes closer to ten thousand hours.”，即“不错，离一万小时又近了十分钟。”）。`tests/copy-lint.test.ts` 会在 home、results、celebrations、achievements、onboarding 和 plan 这几个命名空间里禁用：英文 “streak lost”、“don't break”、“hurry”、“last chance”、“falling behind”、“you failed”、“grind”，以及中文 断签、最后机会、限时、落后、失败了、内卷；home、results 和 plan 这三个命名空间还禁用英文 “missed” 和 “overdue”，以及中文 错过 和 逾期（没达标的计划块读作“未完成”）。

### 8.3 美术、音频、素材来源与许可

“纸与墨”风格：纸色和月下墨色两套主题，用 CSS 变量实现（纸 #F6F1E7、墨 #1F1B16、朱砂 #C8402B、翡翠 #2F7D6B、金 #C9A227）；目标颜色取自 Okabe-Ito 色板。

所有美术都是程序化生成的：用 L-system 生成的松树盆景，以 hash(masteryId) 为种子（树干粗细 `log10(1+h)/log10(10001)`；一级子目标最多长出 8 根枝条，枝长 `0.35 + 0.65*sqrt(progress)`；已达成的里程碑开花；满 10,000 小时变金色），再加上段位徽记、描边数字的奖章、火焰、小时方格和导图。音效是用 WebAudio 合成的（D 大调五声音阶；界面音效默认开启，1.0 没有环境音乐）。

字体（SIL OFL-1.1，经 @fontsource 引入）：Inter、Noto Sans SC、JetBrains Mono。图标：lucide-react (ISC)。不附带任何第三方美术、音乐或采样；致谢页 (Credits) 列出各项声明。

无障碍目标是 WCAG 2.2 AA：全程可用键盘操作、ARIA 树与对话框模式、计时器与庆祝的 `aria-live` 播报、为进度环和小时方格提供表格替代、减少动效、4.5:1 对比度、界面缩放 80-200%、输入法安全的输入框（合成输入期间忽略 Enter 和 Escape；全角数字会被规范化）。

## 9. 国际化

1.0 支持英文和简体中文（繁体中文、日语、韩语放到 1.1）。使用 i18next + react-i18next。

- 命名空间就是文件 `src/shared/locales/<lng>/<ns>.json`，由 `src/renderer/src/app/i18n-glob.ts` 用 `import.meta.glob` 加载，这样每个功能任务各自添加自己的文件（`src/shared` 保持无 glob，以守住 core 的纯净）；主进程读取 `main.json` 来显示对话框和通知。计划块新增命名空间 `plan`（计划页与编辑器）；今日计划条用 `home`，节点侧栏用 `mastery`，“本次成果”里的计划行用 `results`。
- key 的命名为 `section.element[.state]`；有复数形式的语言用 `_one/_other`（`check:i18n` 用 `Intl.PluralRules` 逐语言比较复数类别；中文只需要 `_other`）；不做字符串拼接。
- **语言选择顺序：** 玩家设置 → Steam（`schinese` = zh-CN）→ 系统区域设置（任何 zh*，包括 zh-TW 和 zh-HK，在繁体中文上线之前都归为 zh-CN）→ en。
- 日期、数字和时长通过 `src/shared/i18n/format.ts` 使用 `Intl`。成就、段位和模板的文本是内联的双语数据。
- `npm run check:i18n` 会在缺 key、占位符不匹配和复数不匹配时失败。
- **语气：** 英文平实而温暖；中文轻松、非正式，用“你”，不灌鸡汤，用大陆用语（引号用“ ”）。`docs/dev/copy-deck.md` 固定语气；`tests/copy-lint.test.ts` 强制执行术语表和禁用词表。

**术语表**（强制执行；“禁用写法”是被禁止的变体）：

| 英文 | 中文 | 禁用写法 |
|------|------|----------|
| Mastery | 目标 | |
| Sub-goal | 子目标 | |
| Benchmark | 里程碑 | 基准线、自订 |
| Rest Token | 休息券 | |
| Rank | 段位 | |
| Chain / streak | 连续练习 | |
| Practice day | 练习日 | |
| Session | 练习记录 | |
| Prior experience | 已有经验 | |
| Counts for Steam | 计入成就 | |
| Progress only | 仅计进度 | |
| Unplanned | 未规划 | |
| Outline | 大纲 | |
| Graph | 导图 | |
| Mosaic | 小时方格 | |
| Bonsai | 盆景 | 盆栽 |
| Honest Page | 实话实说 | 诚实页 |
| Results | 本次成果 | |
| Timer | 计时器 | |
| Daily target | 每日目标 | |
| Cleared | 已练满 | |
| Archive | 归档 | |
| Cloud save | 云存档 | |
| Achievement | 成就 | |
| Flame | 火焰 | |
| Plan block | 计划块 | 时间块 |
| Today's plan | 今日计划 | |

## 10. 测试策略

- **核心单元与属性测试**（vitest、fast-check）：research-3 第 9 节的全部测试 ID，但去掉 SES-06 和 TMR-08（它们随“拆分”和“空闲检测”一起被砍掉）；TMR-03 采用 5 秒下限，TMR-07 采用 2.3 的策略，TMR-09 拆分到 T04、T05 和 T13a 三个任务里，TMR-10 在 T15b。新增：
  - STK-08 第 6 个连续日获得 1 张券；STK-09 被休息券顶掉的一天不改变连续练习的长度（不增不减）；STK-10 券上限为 3；STK-11 没有券则中断；STK-12 券加跨时区跳日；STK-13 补录后券不再被消耗；STK-14 逐日对拍的 oracle（属性测试）；STK-04 按休息券重新表述；
  - CON-01..06 `assertNoLoss`（CON-01..04 分别让有缺陷的合并、迁移、导入和修复中止）；TREE-12；STM-01..06；UST-01（均在 10.1）；
  - GLD-01..03 黄金时间线 (golden timelines)：含漏天的 400 天；向东飞行加夏令时周；T13a 里的三设备合并；
  - DIR-01..09；AUD-01..04；PRT-01..03；BON-01..03；
  - 另有（均在 10.1）：LAD-01..03、PLN-01..09、TREE-13、MRG-07、CON-07、STM-07、UST-02。

  5.9 中 `RULES` 的每一种取值变体，都要对文案、数量和行为做测试（T01b、T04、T10）。
- **门禁 (gates)：** `npm run test:dir -- <dir>` 对某个目录运行测试并检查覆盖率（`scripts/lib/gates.mjs`，报告在 `.coverage/<id>`），`npm run test:coverage` 对整个仓库做同样的事，二者使用相同的阈值：`src/core` 和 `src/shared` 行覆盖 90%、分支覆盖 85%；`src/main` 和 `src/preload` 行覆盖 80%；`src/renderer` 行覆盖 60%。`npm run test:tz` 会在 UTC、Asia/Kolkata、America/Los_Angeles 和 Pacific/Auckland 四个时区下重跑 `src/core/time`、`src/core/plan`、`src/core/progress` 和 `tests/tz`；其他所有测试都在 TZ=UTC 下运行，没有任何测试依赖宿主机时区。
- **性能预算**写在 `*.perf.test.ts` 里（独立的 vitest project，断言留 5 倍余量，由 T22 用 `npm run test:perf` 单独运行），并记录在 `docs/dev/PERF.md`：2 万条练习记录重建派生数据 < 100 毫秒、保存 < 150 毫秒；500 个节点的布局 < 50 毫秒；空闲 CPU < 3%、内存 < 600 MB。
- **故障注入：** 持久化和原子写入器运行在 `MemFs` 上（T07b 中的耐久性模型：EPERM/ENOSPC/EIO、撕裂写入 (torn write)、第 N 次调用后崩溃）；崩溃点枚举会断言“旧文件或新文件必有其一完好，且没有任何已确认的秒数丢失”。**组件测试**（jsdom、RTL、关闭颜色对比度检查的 axe-core）通过 `createTestCore` 使用真实的 Store。**无头自检 (selftest)：** `IWBAM_SELFTEST=1` 让主进程输出 `SELFTEST {json}` 行（schema 在 T00a），无窗口、无 Steam，退出码为 0；也可以从打包后的应用以 `cwd=/` 运行。
- **E2E**（Playwright `_electron`，在隔离的未打包构建上运行）：
  - 从 AI 模板完成首次运行，不超过 6 次点击、90 秒；
  - `IWBAM_TIME_SCALE=60` 下的计时器会显示“本次成果”；
  - 预置存档加一条手动录入，会解锁 HOURS_100 并弹出 toast；
  - 切换到 zh-CN；
  - 导出后再合并式导入；
  - 计时中途 SIGKILL，再启动时显示“已恢复”通知；
  - 损坏的存档会回退到备份；
  - 标题里键入的中文被原样保存；
  - 今天已安排的计划块从今日计划条启动计时，停止后“本次成果”页面显示计划行。
- **测试 id：** `nav-<route>`、`timer-start|pause|stop|elapsed`、`mastery-card-<id>`、`node-row-<id>`、`node-add`、`manual-entry-open|save`、`achievement-toast`、`rank-up-dialog`、`results-screen`、`benchmark-add`、`settings-language`、`onboarding-template-<id>`、`today-plan`、`plan-add`、`plan-block-<id>`、`plan-start-<id>`、`plan-done-<id>`、`plan-editor-save`、`schedule-this`。

### 10.1 新增测试 ID 的规格行

- **STM-01** 给定 Steam 不可用且有两个解锁，则两者都留在账本中且 `steamSyncedAt = null`，并且不调用任何适配器方法；当 init 之后成功时，每个 key 只被激活一次（按 `unlockedAt` 从早到晚，相同则按 key 排序），并且只有在读回为 true 之后才标记已同步。
- **STM-02** 给定 `unlockAchievement` 返回 false 或抛异常，则每个 key 按 30 秒、5 分钟、30 分钟重试，且不阻塞其他 key；连续失败 5 次后，该 key 只在每 5 分钟一次的 tick 上重试，并在 `SteamStatus.reason` 里给出“尚未发布？”的提示。
- **STM-03** 给定 `unlockAchievement` 返回 true 但 `isAchievementUnlocked` 一直为 false，则 `steamSyncedAt` 保持 null，并重试该 key。
- **STM-04** 给定 Steam 报告了一个账本中没有的已解锁 key，则以 `origin: 'steam'`、`unlockedAt = now`、`steamSyncedAt = now` 补入，不弹 toast，也不重新激活。
- **STM-05** 给定 high-water 为 120 而 `getStatInt` 返回 100（或 150），则写入 120（或保持 150 不动）；读到 null 时不推送任何内容；`storeStats` 在解锁之后立即调用，其余情况下最多每 5 分钟一次，并在退出时调用。
- **STM-06** 给定同一份调用脚本，则 `MockSteamAdapter` 与形如 steamworks.js 的桩表现一致（同一套契约测试）。
- **CON-05** 给定设备 A 上的练习记录 X 为 3600 秒（updatedAt 10），设备 B 上为 1800 秒（updatedAt 20），当 A 折叠 B 的文件时，守卫通过，且 X 为 1800 秒。
- **CON-06** 给定替换式导入或恢复备份，则不应用守卫，但需要过键入确认，并且存在一份 `pre-destructive` 备份。
- **TREE-12** 给定一次转移式删除，随后执行 `node.restore {batch}`，则自那以后没被动过的练习记录回到原来的节点，总量等于删除前的总量；原节点已不是未删除状态的练习记录留在原处。
- **STK-04** 券数为 0 时：同一时区内漏掉一天会使连续练习中断，不足 22 小时的向东跳日会被衔接，而 23 小时的夏令时日不会被衔接。
- **UST-01**（用户故事）从模板创建 AI 目标：存在 Math 60,000 分钟和 Computer Science 90,000 分钟；添加一个 90 分钟的叶子和一个 100 小时的里程碑；依次计入 100、200、300 小时：HOURS_100/200/300 和 TOTAL_HOURS_100/200/300 各解锁一次，BenchmarkReached 合并为一条，`LedgerPort.pending()` 按解锁顺序列出它们（mock Steam 那一半由 T07a 和 T23 断言）；一条含两次休息券衔接的 300 天连续练习，使 32 档连续练习成就（STREAK_1 到 STREAK_300）各按顺序解锁一次；切换到 zh-CN 时显示本地化名称。
- **UST-02**（用户故事，Store 层面）创建 AI 目标，为今天在线性代数和它的父节点 Math 上各安排一个 15 分钟的计划块，然后依次在两者上各跑 15 分钟计时器（前 15 分钟先满足更深的那个计划块）：第一条记录之后 `ChangeSummary.plan` 为 `{blocks: 2, metBefore: 0, metAfter: 1}`，第二条之后为 `{blocks: 2, metBefore: 1, metAfter: 2}`；PLAN_FIRST 在创建第一个计划块时解锁，PLAN_DAY_KEPT 在第二条记录时解锁且只解锁一次。换一个全新的档案：把两个计划块都手动勾选完成、却不记录任何时间，这一天不算兑现（账本只增不减，所以不能与第一个档案共用）。“本次成果”页面上的“3 个里 2 个已完成”这类文字，在屏幕存在的地方断言（PLN-09 对 `resultsView`、T19b、T23）。
- **LAD-01** 默认 `RULES` 给出 111 个互不重复的定义（12 个 HOURS、12 个 TOTAL_HOURS、按 7.4 的 65 个 STREAK、3 个 DAYS、2 个 PLAN、17 个其他），其中 93 个 `onSteam`（除了 1000 天以上的 STREAK 档之外全部），在 `steamAchievementCap`（100）之内，还剩 7 个名额；`steamStreakMaxDays` 设为 10000 会让全部 111 个 `onSteam`，比 100 的上限多（放开上限需要同时调高 `steamAchievementCap`；200 就够）；档位等于 7.4 的各表；没有 STREAK_14，也没有 `hoursScope`。
- **LAD-02** 一个目标有 100 计入小时时，HOURS_100 和 TOTAL_HOURS_100 一起解锁；两个目标各 60 小时时，只解锁 TOTAL_HOURS_100；SECRET_WRONG_UNITS 跟随单个目标。
- **LAD-03** 连续练习增长到 12 天时，STREAK_1 到 STREAK_10 各在自己那天解锁一次；一次补录把最佳连续练习从 9 天推到 21 天时，STREAK_10、15 和 20 在同一次评估中一起解锁。
- **STM-07** 账本里有 STREAK_1500（仅限游戏内）和 STREAK_100 时，只有 STREAK_100 被排队并发送，`pendingUnlocks` 为 1，反向对账也绝不向 Steam 询问 STREAK_1500；一旦 `steamStreakMaxDays` 设为 10000，它带着原来的 `unlockedAt` 加入队列并只发送一次。
- **DIR-09** STREAK_1 到 STREAK_5 一起解锁时只给出 STREAK_5 的一个 beat；一次 RankUp 带着 HOURS_100 和 TOTAL_HOURS_100 时只给出一个 beat，档位取 HOURS 的档位；STREAK_100 与 DAYS_100 一起则给出两个。
- **PLN-01** 在未删除、未归档的节点上 `plan.create` 会生成一个计划块（`doneAt`、`batchId` 为 null；不持久化落盘），并接受开始时间重叠；plannedMin 为 0 或 721、startMin 为 1440、日期不合法、日期早于昨天（PLAN_PAST）、节点已删除或已归档（NODE_DELETED、NODE_ARCHIVED）、某天的第 25 个未删除计划块（PLAN_LIMIT）都会被拒绝。
- **PLN-02** `plan.update {done}` 把 `doneAt` 设置一次或清除，对过去的计划块同样适用；把计划块移到昨天之前会被拒绝；对已打墓碑的 id 返回 INVALID_INPUT。
- **PLN-03** `plan.delete` 和 `plan.deleteBatch {batchId, fromDay}`（`fromDay` 当天及之后的计划块，默认今天；更早的保留）会打墓碑；它们的 `undo`（`plan.restore {ids}`）恰好恢复这些计划块；恢复到已删除的节点上返回 NODE_DELETED；而一次会让某天出现第 25 个未删除计划块、或总数达到第 3,001 个的恢复，返回 PLAN_LIMIT 且什么都不应用（节点撤销 `restoreBatch` 不受此限）。
- **PLN-04** 从星期三 2026-10-07 起、星期一/三/五、持续 2 周的 `plan.createRepeated` 得到 10-07、10-09、10-12、10-14、10-16，共享同一个 `batchId`；0 个或 101 个以上的块、周数为 0 或 27、星期几超出 1-7、或某天超过上限，都会让整个调用被拒绝；`undo` 会移除整个批次。
- **PLN-05** `dayStartHour` 为 4 时，一条 03:00-04:30 的计时器记录，把 3,600 秒分给前一天、1,800 秒分给后一天（按该记录的 `tzOffsetMin`）；手动记录和后代节点上的记录会被计入；baseline、import、已打墓碑和兄弟节点上的记录不会；`live` 进行中的计时段只计入界面用的供给，绝不计入 `creditedOnly` 的供给。
- **PLN-06** 在 Math 和它的子节点线性代数上各有一个 30 分钟的计划块，线性代数上记了 30 分钟时，只有线性代数的计划块达标；同一个节点上有两个 30 分钟的计划块、记了 40 分钟时，分别得到 30 和 10；属性测试：分配永远不会超过供给或计划块自己的计划时长。
- **PLN-07** 一个已记 10 分钟（计划 30 分钟）的计划块未达标；手动勾选后，对界面算达标，对 `creditedOnly` 不算；早于 72 小时的手动记录或时钟偏差的记录只对界面算数；同一个节点上有两个 30 分钟的计划块，08:00 的已手动勾选、20:00 的未完成，记了 30 分钟时：未完成的那个得到全部 30 分钟并达标，已勾选的得到 0 但仍算达标（在 `creditedOnly` 里则反过来，先服务 08:00 的那个）；Math 上一个未完成的 30 分钟计划块、它的子节点线性代数上一个已勾选的 30 分钟计划块，线性代数上记了 30 分钟时：未完成的得到 30，已勾选的子节点得到 0，同样的分钟数绝不会被算两次；`planStatus` 在达标时为 `done`，更早日期里未达标的块为 `notDone`（即使记过一些分钟），今天或之后记过分钟但未达标的为 `inProgress`，其余为 `planned`。
- **PLN-08** `planDayKept` 在只有一个计划块时为 false，在两个块合计 25 分钟时为 false，在两个 15 分钟的块只有一个靠手动勾选时为 false，在计时器记录让两个块都达标时为 true；`PLAN_FIRST` 在删除它那个计划块后依然保留；`PLAN_DAY_KEPT` 只解锁一次，在最后一个块达标时。
- **PLN-09** `todayPlanView` 按 `planOrderKey` 排序（01:00 排在 23:00 之后，“不限时间”排最后），并带有分配结果、`met`、`checked`、`status`、`overlaps` 和 `nodeArchived`；某个计划块的节点上有 `live` 进行中的计时段时，视图里它的 `allocatedSec` 会加上这些秒数、`status` 变为 `inProgress`，而 `creditedOnly` 的结果不变；`planView` 返回 7 个过去的日子和 14 个未来的日子；`nodePlanView` 返回该节点接下来的三个计划块；`resultsView` 返回计划行（没有计划块时为 null）。
- **TREE-13** 删除一个节点（任一模式）会用这次删除的 `deletedAt` 给它名下未删除的计划块打墓碑（已经被删除的计划块保留自己的）；`node.restore {batch}` 恰好恢复这些计划块，即使那一天现在已经满了。
- **MRG-07** 一个计划块在设备 A 上被编辑（updatedAt 20）、在设备 B 上被删除（10），则保持被编辑的状态，反过来较晚的删除则保持已删除；节点在别处被打墓碑时，其下的计划块会被 `repair` 移到最近的未删除祖先；合并满足交换律、结合律和幂等性。
- **CON-07** 如果输出丢掉了某个未删除的计划块，或者相对“最后写入者”的版本改变了它的 `nodeId`、`day`、`startMin` 或 `plannedMin`，`assertNoLoss` 会失败。

## 11. 构建、打包与发布

### 11.1 命令（T00a、T00b）

没有任何脚本使用内联的 `VAR=value`：凡是需要环境变量的，都做成 `node scripts/<name>.mjs` 启动器，在 child_process 里设置 `env`，并移除 `ELECTRON_RUN_AS_NODE` 和 `VSCODE_*`，所以每个脚本在 Windows 的 CI shell 里也能用。

| 命令 | 作用 |
|------|------|
| `dev` | 开发模式运行应用 |
| `build` | 构建，输出到 `out/` |
| `build:check` | 在隔离目录里构建，构建后删除 |
| `typecheck` | `tsc -b` |
| `check:scope -- <paths>` | 只检查指定路径内的类型和 lint 诊断 |
| `lint`、`format` | ESLint、Prettier |
| `test` | 运行 node 和 renderer 两个 vitest project |
| `test:dir -- <paths>` | 对指定目录运行测试并检查第 10 节的覆盖率门禁 |
| `test:coverage`、`test:perf`、`test:tz`、`test:e2e` | 全仓库覆盖率、性能预算、多时区重跑、Playwright 端到端 |
| `selftest` | 无头自检 |
| `shot -- <route[?query]> <name>` | 对某条路由截图 |
| `assets` | 生成图标与成就 PNG |
| `check:i18n [-- --ns a,b]` | 检查翻译 key、占位符和复数 |
| `check:bundle` | 检查打包产物（例如 grep 确认没有 `resetAll` / `achievement.clear`） |
| `steam:smoke`、`steam:export` | 真实 Steam 冒烟测试（只读）；导出 Steamworks 录入表 |
| `store-art`、`export:copy` | 生成商店美术；导出文案审阅 CSV |
| `pack:mac`（arm64 目录）、`pack:mac:universal`、`pack:win`（x64 目录，在 Mac 上不借助 wine 交叉构建） | 本地打包 |
| `dist:mac`、`dist:win` | 发行构建（`IWBAM_RELEASE=1`） |
| `clean` | 清理产物 |
| `verify` | typecheck、lint、test、build、selftest |

`selftest`、`shot`、`build:check` 和 `test:e2e` 都构建到私有的 `.out/<id>-<pid>` 目录（electron-vite 的 `--outDir`），用完即删；截图放在 `.shots/<id>/`，覆盖率放在 `.coverage/<id>/`，Playwright 输出放在 `.pw/<id>/`（`IWBAM_TASK` 给任务命名）。磁盘紧张（9 GB）：每次验证之后都要删掉 `dist/` 和 `out/`；universal 版应用有 519 MB。

### 11.2 electron-builder

使用 `dir` 目标。配置取自 research-4 4.6，外加按平台设置的语言：

- `mac.electronLanguages: [en, zh_CN]`（因为 macOS 的文件夹叫 `zh_CN.lproj`）；
- `win.electronLanguages: [en-US, zh-CN]`（保留 en-US，因为去掉它会导致 Windows 窗口一片空白；`pack-verify` 会断言这两项）；
- `asarUnpack: node_modules/steamworks.js/dist/**`；`npmRebuild: false`；
- 按平台设置的 `files` 排除规则（平台规则先于全局规则求值）；
- `mac.x64ArchFiles: '**/*.node'`；
- 不带 `steam_appid.txt`；不使用 electron-updater；
- 仅发行构建启用 fuses（如果会破坏打包后的 selftest 就放宽）。

### 11.3 签名

macOS：使用 Developer ID Application 证书，启用 hardened runtime，做公证 (notarization) 和装订 (stapling)；entitlements 为 `allow-jit`、`allow-unsigned-executable-memory`、`disable-library-validation`、`allow-dyld-environment-variables`；不启用 App Sandbox；对第三方 `.node` 和 `libsteam_api.dylib` 重新签名；最低 macOS 13。虽然 Valve 只有一个页面是“建议”公证，我们仍然公证。Windows：1.0 不签名（Valve 不要求）。

### 11.4 SteamPipe

一个应用；depot：Windows (64-bit) 和**一个 universal 的 macOS depot**（架构选项只有 32/64 位 [unverified for 2026]）；先把 `beta` 分支 `SetLive`（脚本无法设置 `default` 分支）。**macOS depot 必须在 Mac 上用 steamcmd 上传**：zip、从 Windows 主机上传或用图形界面上传，都会把 framework 的符号链接压平，应用会崩溃并报 “Library not loaded: Electron Framework”。steamcmd 在 macOS 上的引导程序只有 x86_64 版本（需要 Rosetta；真实上传属于 [unverified]）。在一台干净的 Mac 上安装 beta 分支来验证。

### 11.5 CI 与版本号

GitHub Actions，Node 24：ubuntu 运行 typecheck、lint、test、test:tz、build、check:bundle；macOS 和 Windows 运行 build、selftest、`pack:*` 以及打包后的 selftest；`release.yml` 手动触发；macOS 产物用 tar 传递（zip 会丢符号链接）。最初的几个版本都在开发者自己的 Mac 上构建并上传。使用 SemVer；Steam 构建描述写作 `v<version>+<git sha>`。

## 12. 实现任务图

### 12.0 通用规则

1. **波次与归属。** 同一波次的任务同时在同一个工作树里运行，各自独占互不相交的路径（Owns；`tasks.json` 里已展开花括号分组）；包含两个及以上任务的波次称为*并行波次*。同一个路径在不同波次里可以属于不同任务（T00a 的桩由它的最终负责人替换）。只修改你的 Owns；任何文件都可以读；如果你需要改动冻结文件或别人的文件，请在最终消息里说明。本文档优先于任务描述。代理从不执行 `git commit`（第一次提交由 T00a 完成；之后由编排者按波次提交）。
2. **并行波次中的门禁。** 工作树只写了一半，所以只评判你自己的路径：`IWBAM_TASK=<id> npm run check:scope -- <paths>`（只看这些路径内的类型和 lint 诊断；别人路径上的问题只报告、不修复）和 `IWBAM_TASK=<id> npm run test:dir -- <paths>`（测试加第 10 节的覆盖率门禁）。构建类命令（`shot`、`selftest`、`build:check`、`test:e2e`）也会编译同波次兄弟任务尚未写完的代码：如果错误出在别人的路径上，等 30 秒再重试，最多 5 次，然后继续并在报告里说明。单任务波次（0、7、8）可以运行全仓库范围的 `typecheck`、`lint` 和 `test`。
3. **并行波次中禁止：** `npm run build|pack:*|dist:*|format|clean|verify|typecheck|lint|test:coverage`、`eslint --fix` 或 `--cache`、全仓库范围的 prettier（请用 `npx prettier --write <自己拥有的路径>`）。输出只能写到由工具创建并删除的各任务私有目录（`.out/`、`.coverage/<id>`、`.shots/<id>`、`.pw/<id>`）；`out/` 和 `dist/` 归 T00a、T00b、T24 和编排者所有。
4. **代码规范。** TypeScript strict，禁止 `any`，单个文件不超过约 400 行，测试与代码放在一起，命名为 `*.test.ts(x)` 并按规格 ID 命名，含计时的断言只能写在 `*.perf.test.ts` 里（由 T22 运行），不联网，时钟和 id 都通过注入，不依赖宿主机时区。UI 任务另有要求：字符串只能通过 i18n key（en 与 zh-CN 的 key 完全一致；`npm run check:i18n -- --ns <你的命名空间>`）、使用第 10 节规定的测试 id、遵循 `docs/dev/copy-deck.md` 的语气、使用 T02 提供的输入法安全的按键处理、使用 `@renderer/data/testing` 里的辅助函数、不得修改 `ui/` 或 `styles/`、用 `npm run shot -- "<route>?demo=1" <name>` 做一次视觉自检（不是门禁）。
5. **冻结文件。** 第 1 波之后冻结：`package.json`、lockfile、`tsconfig*.json`、`eslint.config.mjs`、`electron.vite.config.mts`、`vitest.config.mts`、`playwright.config.ts`、`scripts/lib/aliases.mjs`（只有 T24 可以改 `electron-builder.yml` 和 `README.md`）。`src/shared` 里的契约在编排者审查完 T01a 之后冻结，只有 T13a、T14a 和 T22 可以做追加式修改，并记录在 `docs/dev/contract-log/<task>.md`。其他任何修改请在最终消息里提出，由编排者在两个波次之间统一应用。
6. **波次之间（编排者）。** 运行 `tsc -b`、`lint`、`test`、`build` 和 `selftest`；提交；派发修复任务。
   - 第 0 波之后：阅读 T00a 的 diff 并做冒烟检查（每个源码树里都能发现占位测试、preload 是 CJS、`check:scope` 的过滤、CSP meta 标签）。
   - 第 1 波之后：对照 5.9 阅读 T01a 的 diff（每个 Command 都能解析）并冻结它。
   - 第 2 波之后：检查 `getDefinitions()` 返回 111 个定义、其中 93 个 `onSteam`（在 `RULES.steamAchievementCap` 之内），并且 `statsFor` 列出 5 个统计。
   - 第 6 波之后：运行垂直切片门禁（`build`、`selftest`、冒烟 e2e、对九条演示路由（含计划页）`shot` 截图），并在第 7 波之前修好。
   - 你的回答（第 14 节）已经落实在 `RULES`（5.9）和下面的任务里。

### 12.1 任务总表与波次一览

波次一览（同一行的任务并行执行；共 10 个波次、36 个任务）：

```
波次 0   T00a
波次 1   T00b  T01a
波次 2   T01b  T02  T03  T04  T05  T06  T07b
波次 3   T07a  T08  T09  T10  T11  T12  T26
波次 4   T13a  T13b  T14a
波次 5   T14b  T15a
波次 6   T15b  T16  T17  T18a  T18b  T19a  T19b  T20  T21  T27
波次 7   T22                      (单任务，全仓库门禁)
波次 8   T23                      (单任务)
波次 9   T24  T25                 (T25 可选，最先砍)
```

每个任务的完整正文（描述和验收标准）在 `tasks.json` 里，本文不重复；本节和 12.2 是索引，其中的 id、波次、依赖和 Owns 必须与 `tasks.json` 保持一致（下表的 Owns 为精简写法，完整清单见 12.2）。

| 波次 | ID | 标题 | 依赖 | 独占路径 (Owns) |
|:----:|----|------|------|-----------------|
| 0 | T00a | 脚手架、工具链与仓库（地基） | 无 | 仓库根配置（`package.json`、lockfile、`tsconfig*.json`、各工具配置、`README.md` 等）；`scripts/lib/*`；`scripts/*.mjs`（含 14 个桩）；`src/main/{index,selftest}.ts`；`src/preload/index.ts`；`src/renderer/index.html`、`src/renderer/src/{main,App}.tsx`；`src/shared/buildInfo.ts`；`steam/app-ids.json`；`tests/{setup-renderer,global-setup,smoke.test}.ts`；`docs/dev/DEPENDENCIES.md` |
| 1 | T00b | 开发工具与打包检查 | T00a | `scripts/{shot,run-tz,test-e2e,pack,make-placeholder-icon}.mjs`；`scripts/lib/load-ts.mjs`；`electron-builder.yml`；`build/{icon.png,entitlements.mac.plist}`；`e2e/{boot.spec.ts,support/launch.ts}`；`tests/{tz,scripts}/**` |
| 1 | T01a | 共享契约：类型、schema、IPC、测试辅助 | T00a | `src/shared/{types,constants,result,schema,contract,ipc,steam,ids,edition,testing}.ts`；`src/shared/locales/*/errors.json`；`src/shared/contract.test.ts`；`docs/dev/contract-log/T01a.md` |
| 2 | T01b | 数据表：成就、统计、段位、模板 | T00a, T01a | `src/shared/{achievements,achievementData,stats,ranks}.ts`；`src/shared/templates/**`；`src/shared/tables.test.ts` |
| 2 | T02 | 渲染进程基础：设计系统、i18n、路由、外壳 | T00a, T00b, T01a | `src/renderer/src/{app,ui,styles}/**`；`features/*/index.tsx`；`features/timer/TimerBar.tsx`；`features/celebrations/CelebrationHost.tsx`；`src/renderer/src/{main,App}.tsx`；`src/renderer/index.html`；`src/shared/i18n/**`；`src/shared/locales/*/{common,nav}.json`；`tests/i18n/**`；`tests/copy-lint.test.ts`；`scripts/check-i18n.mjs`；`docs/dev/copy-deck.md` |
| 2 | T03 | 目标树领域逻辑 | T01a | `src/core/tree/**` |
| 2 | T04 | 时间领域：日界、计入、练习记录、连续练习 | T01a | `src/core/time/**` |
| 2 | T05 | 计时器状态机 | T01a | `src/core/timer/**` |
| 2 | T06 | 同步：合并、修复、迁移、CSV | T01a | `src/core/sync/**`；`tests/fixtures/saves/**` |
| 2 | T07b | 平台工具：路径、日志、FsPort、原子写入 | T01a | `src/main/platform/**` |
| 3 | T07a | Steam 适配器与服务 | T01a, T01b | `src/main/steam/**` |
| 3 | T08 | 手感引擎：庆祝导演、音频、粒子 | T01a, T01b | `src/core/celebration/**`；`src/renderer/src/{audio,feel}/**` |
| 3 | T09 | 视觉套件与资源生成器 | T01a, T01b, T02 | `src/renderer/src/visuals/**`；`steam/art/achievements/**`；`scripts/gen-assets.mjs`；`build/icon.png` |
| 3 | T10 | 进度领域：里程碑、段位、指标、成就、统计 | T01a, T01b, T03, T04 | `src/core/progress/**`；`tests/fixtures/timelines/**` |
| 3 | T11 | 持久化仓库 (Repository) | T01a, T06, T07b | `src/main/persistence/**` |
| 3 | T12 | 计时器服务 | T01a, T05, T07b | `src/main/timer/**` |
| 3 | T26 | 计划领域：计划块命令、重复、重叠 | T01a, T03, T04 | `src/core/plan/**` |
| 4 | T13a | Store：命令执行与进度流水线 | T01a, T01b, T03, T04, T06, T10, T26 | `src/core/store/**`；`src/shared/{contract,types,constants,steam,result,ipc}.ts`（仅追加）；`docs/dev/contract-log/T13a.md` |
| 4 | T13b | 确定性演示世界 | T01a, T01b, T03, T04 | `src/core/demo/**` |
| 4 | T14a | 视图模型 | T01a, T01b, T03, T04, T10, T26 | `src/core/views/**`；`src/shared/views.ts`；`docs/dev/contract-log/T14a.md` |
| 5 | T14b | 渲染进程数据层、内存传输与测试脚手架 | T01a, T02, T05, T13a, T13b, T14a | `src/renderer/src/{data,dev}/**`；`src/renderer/src/app/providers.tsx`；`src/renderer/src/main.tsx`；`docs/dev/contract-log/T14b.md` |
| 5 | T15a | IPC 处理器与 preload | T01a, T07a, T07b, T11, T12, T13a | `src/main/ipc/**`；`src/preload/**` |
| 6 | T15b | 主进程启动、窗口、安全与 selftest | T01a, T07a, T07b, T11, T12, T13a, T14b, T15a | `src/main/app/**`；`src/main/{index,selftest}.ts`；`scripts/steam-smoke.mjs`；`e2e/smoke.spec.ts`；`e2e/support/**`；`src/shared/locales/*/main.json` |
| 6 | T16 | 首页与新手引导 | T02, T09, T14a, T14b | `features/{home,onboarding}/**`；`src/shared/locales/*/{home,onboarding}.json` |
| 6 | T17 | 目标列表与目标工作区 | T02, T09, T14a, T14b | `features/{masteries,mastery}/**`；`src/shared/locales/*/{masteries,mastery}.json` |
| 6 | T18a | 计时器栏、节点选择器与提示 | T02, T08, T14a, T14b | `features/timer/**`；`src/shared/locales/*/timer.json` |
| 6 | T18b | 记录页、手动录入与已有经验 | T02, T14a, T14b | `features/log/**`；`src/shared/locales/*/log.json` |
| 6 | T19a | 成就页 | T02, T09, T14a, T14b | `features/achievements/**`；`src/shared/locales/*/achievements.json` |
| 6 | T19b | 庆祝与“本次成果”页面 | T02, T08, T09, T14a, T14b | `features/{celebrations,results}/**`；`src/shared/locales/*/{celebrations,results}.json` |
| 6 | T20 | 里程碑与统计 | T02, T09, T14a, T14b | `features/{benchmarks,stats}/**`；`src/shared/locales/*/{benchmarks,stats}.json` |
| 6 | T21 | 设置、数据、实话实说页面与关于 | T02, T14a, T14b | `features/{settings,honest,about}/**`；`src/shared/locales/*/{settings,honest,about}.json` |
| 6 | T27 | 计划页与计划编辑器 | T02, T14a, T14b, T26 | `features/plan/**`；`src/shared/locales/*/plan.json` |
| 7 | T22 | 集成、打磨、无障碍、性能与评审包 | T15b, T16, T17, T18a, T18b, T19a, T19b, T20, T21, T27 | `src/**`；`tests/{a11y,integration}/**`；`docs/dev/{PERF.md,contract-log/T22.md}`；`docs/release/{REVIEW.md,zh-CN-review.csv}`；`docs/release/review/**`；`scripts/export-copy.mjs` |
| 8 | T23 | 端到端测试与 selftest 场景 | T22 | `e2e/**`；`tests/seed/**`；`scripts/seed-save.mjs`；`src/main/selftest.ts` |
| 9 | T24 | 打包、SteamPipe、CI 与发布文档 | T22, T23 | `.github/**`；`steam/*.tmpl`；`steam/README.md`；`scripts/release/**`；`scripts/{check-bundle,pack-verify,steam-export}.mjs`；`electron-builder.yml`；`build/entitlements.mac.plist`；`README.md`；`docs/dev/{PACKAGING,CI}.md`；`docs/release/{CHECKLIST,STEAMWORKS,SIGNING,WINDOWS}.md` |
| 9 | T25 | 可选：商店美术与商店页草稿 | T09, T22 | `scripts/gen-store-art.mjs`；`steam/art/store/**`；`docs/release/{store-page.en.md,store-page.zh-CN.md,screenshots.md}` |

表中 `features/…` 均指 `src/renderer/src/features/…`。

### 12.2 各波次任务说明

#### 第 0 波（单任务）

**T00a：脚手架、工具链与仓库（地基）** | 依赖：无

Owns：`{package.json,package-lock.json,.npmrc,.nvmrc,.gitignore,.editorconfig,.prettierrc.json,eslint.config.mjs,electron.vite.config.mts,vitest.config.mts,playwright.config.ts,README.md}`、`tsconfig{,.node,.web,.core,.test}.json`、`docs/dev/DEPENDENCIES.md`、`steam/app-ids.json`、`scripts/lib/{aliases,build-iso,gates,electron-env,selftest-parse,load-ts}.mjs`、`scripts/{check-scope,test-dir,build-check,selftest,clean,shot,run-tz,test-e2e,pack,make-placeholder-icon,gen-assets,steam-export,steam-smoke,check-i18n,check-bundle,pack-verify,seed-save,gen-store-art,export-copy}.mjs`（后 14 个是留给 T00b、T09、T24、T15b、T02、T23、T25、T22 的桩）、`src/main/{index,selftest}.ts`、`src/preload/index.ts`、`src/renderer/index.html`、`src/renderer/src/{main,App}.tsx`、`src/shared/buildInfo.ts`、`tests/{setup-renderer.ts,global-setup.ts,smoke.test.ts}`

所有其他任务都依赖、且无法自行修复的地基：版本锁定与脚本（无内联环境变量，`package.json` 无 `type` 字段）、唯一的 alias 来源、各 tsconfig、vitest 的几个 project（node、renderer、perf）、带纯净性规则的类型化 ESLint、meta 形式的 CSP、一个最小的安全应用、`SELFTEST` 的 schema、隔离构建、`check:scope`、带门禁表的 `test:dir`、所有其他脚本的桩，最后做第一次提交。编排者会阅读这份 diff。

#### 第 1 波

**T00b：开发工具与打包检查** | 依赖：T00a

Owns：`scripts/{shot,run-tz,test-e2e,pack,make-placeholder-icon}.mjs`、`scripts/lib/load-ts.mjs`、`electron-builder.yml`、`build/{icon.png,entitlements.mac.plist}`、`e2e/{boot.spec.ts,support/launch.ts}`、`tests/{tz,scripts}/**`

替换桩的工具：`shot`、`test:tz`、`loadTs`、带 boot spec 的 `test:e2e`、配合 `electron-builder.yml` 的 `pack:*`、占位图标。验证 `pack:mac`、`pack:win` 和打包后的 selftest。第 1 波里只有它可以使用 `out/` 和 `dist/`。

**T01a：共享契约：类型、schema、IPC、测试辅助** | 依赖：T00a

Owns：`src/shared/{types,constants,result,schema,contract,ipc,steam,ids,edition,testing}.ts`、`src/shared/locales/*/errors.json`、`src/shared/contract.test.ts`、`docs/dev/contract-log/T01a.md`

抄录 5.9 的骨架并补上 schema（5.1 的取值边界，含计划块）、`RULES` 常量（含 Steam 的两个上限）、错误文本和共享的 `testing.ts`；编排者对照 5.9 审查后，契约即被冻结。

#### 第 2 波

**T01b：数据表：成就、统计、段位、模板** | 依赖：T00a, T01a

Owns：`src/shared/{achievements,achievementData,stats,ranks}.ts`、`src/shared/templates/**`、`src/shared/tables.test.ts`

`getDefinitions(RULES)`（默认 111 个，其中 93 个 `onSteam`）、`statsFor`（5 个统计）、12 个段位和 6 个模板（AI：Math 1,000 小时、Computer Science 1,500 小时、一个 90 分钟的叶子）。

**T02：渲染进程基础：设计系统、i18n、路由、外壳** | 依赖：T00a, T00b, T01a

Owns：`src/renderer/src/{app,ui,styles}/**`、`src/renderer/src/features/*/index.tsx`、`src/renderer/src/features/timer/TimerBar.tsx`、`src/renderer/src/features/celebrations/CelebrationHost.tsx`、`src/renderer/src/{main,App}.tsx`、`src/renderer/index.html`、`src/shared/i18n/**`、`src/shared/locales/*/{common,nav}.json`、`tests/i18n/**`、`tests/copy-lint.test.ts`、`scripts/check-i18n.mjs`、`docs/dev/copy-deck.md`

设计 token、基础组件（带单位下拉的 DurationField、输入法安全的 ComboBox、撤销 toast）、带 `HeaderSlots` 和 `DialogHosts` 的外壳、路由表可注入的哈希路由（含 `plan` 路由）、i18n（仅渲染进程的 glob 加载器、`resolveLanguage`）、`check-i18n`、`copy-lint`、文案手册 (copy deck)。没有数据层。

**T03：目标树领域逻辑** | 依赖：T01a

Owns：`src/core/tree/**`

返回 `Result<DocPatch>` 的纯树函数，包括带 `flags.reassign` 的删除（计划块跟着删除批次走）、`restoreBatch`、`canStartTimer`、`fillUnplanned`、`distributeEvenly`。

**T04：时间领域：日界、计入、练习记录、连续练习** | 依赖：T01a

Owns：`src/core/time/**`

`days.ts`（含 `wallToEpoch`）、`tz.ts`、`credit.ts` 和 `streaks.ts`（二者都读取 `RULES`）、`sessions.ts`（含运行中计时器占用的时间区间）、`plan.ts`（计划供给与进行中的计时段、分配、`planStatus` 与兑现日，5.10）。

**T05：计时器状态机** | 依赖：T01a

Owns：`src/core/timer/**`

带副作用输出的纯函数 `step()`、`applyTick`、`recoverFromFile`、`toView`、`reservedInterval`、`Clock` 以及假时钟 (fake clock)。

**T06：同步：合并、修复、迁移、CSV** | 依赖：T01a

Owns：`src/core/sync/**`、`tests/fixtures/saves/**`

`applyEntity`、`mergeSaves`、`repair`、重写后的 `assertNoLoss`（都覆盖计划块）、迁移、checksum、CSV、`planJsonImport`。

**T07b：平台工具：路径、日志、FsPort、原子写入** | 依赖：T01a

Owns：`src/main/platform/**`

路径解析、滚动日志、带 `NodeFs` 和两层 `MemFs`（崩溃、撕裂写入、故障）的 `FsPort`、`writeFileAtomic`、gzip 备份、备份清理 (pruning)。

#### 第 3 波

**T07a：Steam 适配器与服务** | 依赖：T01a, T01b

Owns：`src/main/steam/**`

Mock、Real（注入式加载器、同步 `init`、`restartIfNeeded`、`cloud`）和 Offline 三种适配器、`createAdapter`、`SteamService`（重试、反向对账、解锁队列、统计推送、时钟校验；只处理 `onSteam` 的定义）；没有重置方法。

**T08：手感引擎：庆祝导演、音频、粒子** | 依赖：T01a, T01b

Owns：`src/core/celebration/**`、`src/renderer/src/{audio,feel}/**`

纯函数 `planCelebration`（档位取自 7.4，含阶梯合并）；带合成音效的 `AudioEngine`、`ParticleSystem`、`Confetti`、`useReducedMotion`。

**T09：视觉套件与资源生成器** | 依赖：T01a, T01b, T02

Owns：`src/renderer/src/visuals/**`、`steam/art/achievements/**`、`scripts/gen-assets.mjs`、`build/icon.png`

纯函数的 SVG 构建器及其 React 包装（RankSigil、Medal、Flame、Bonsai、TreeGraph、HourMosaic），接收已解析好的调色板；`gen-assets` 生成图标和 222 张成就 PNG（全部 111 个定义，仅限游戏内的也生成）。

**T10：进度领域：里程碑、段位、指标、成就、统计** | 依赖：T01a, T01b, T03, T04

Owns：`src/core/progress/**`、`tests/fixtures/timelines/**`

里程碑、段位、`computeMetrics(..., rules)`（20 个指标，计划类指标通过 T04 的计划函数计算）、`evaluate`、统计与预测、黄金时间线 (golden timelines)。

**T11：持久化仓库 (Repository)** | 依赖：T01a, T06, T07b

Owns：`src/main/persistence/**`

带加载顺序与回退的 `Repository.open`、带守卫的外部文件折叠、带 `flushSync` 的防抖保存、写前比对、备份、`preDestructiveBackup`、`device.json`、导出 / 导入的 I/O。

**T12：计时器服务** | 依赖：T01a, T05, T07b

Owns：`src/main/timer/**`

`TimerService`：1 Hz tick、15 秒心跳、恢复、`PowerPort`、只传 key 的 `NotificationPort`（`TIMER_MESSAGE_KEYS`）、`createClock`、运行中再启动、`reservedInterval`。

**T26：计划领域：计划块命令、重复、重叠** | 依赖：T01a, T03, T04

Owns：`src/core/plan/**`

纯函数的 `plan.*` 命令（创建、更新、删除、恢复、重复创建、按批次删除），带 2.8 的校验（恢复超过上限会被拒绝）和用于撤销的逆命令，另有 `expandRepeat`、`weekdayOf` 和 `findOverlaps`。

#### 第 4 波

**T13a：Store：命令执行与进度流水线** | 依赖：T01a, T01b, T03, T04, T06, T10, T26

Owns：`src/core/store/**`、`src/shared/{contract,types,constants,steam,result,ipc}.ts`（只做追加式修改并记录）、`docs/dev/contract-log/T13a.md`

带 `execute(cmd, env?)`（含 `plan.*`）的 `createStore`、`Applied`（含 `undo`）、`commitTimerSegment`、`mergeIn`、`reconcileDerived` 以及流水线（baseline 对段位标记静默处理、`ChangeSummary` 的计划行）。门禁：路由表、到 100 小时的 HOURS 与 TOTAL_HOURS 阶梯、密集的连续练习阶梯、计划类解锁、GLD-03、TMR-09a、UST-01、UST-02。负责最终的契约文件（只做追加式修改）。

**T13b：确定性演示世界** | 依赖：T01a, T01b, T03, T04

Owns：`src/core/demo/**`

`createDemoWorld({lang, now, scale})`：一份确定性的、不含解锁记录的 `DocState`，含 3 个目标、约 400 个节点、18 个月的数据，id 为 `demo-m1..m3`，在 `now` 前后约有 20 个计划块，另有 2 万条记录的规模档位和一个哨兵字符串 (sentinel string)。

**T14a：视图模型** | 依赖：T01a, T01b, T03, T04, T10, T26

Owns：`src/core/views/**`、`src/shared/views.ts`、`docs/dev/contract-log/T14a.md`

以 `@shared/views`（在此任务中编写）为类型的纯视图构建函数：home、header、mastery、tree、mosaic、log、stats、achievements（阶梯分组、仅限游戏内的标记）、benchmarks、results（含计划行）、`todayPlanView`、`planView` 和 `nodePlanView`（每行带 `status`；运行中的计时器用 `live`）以及 `nodePickerView`。

#### 第 5 波

**T14b：渲染进程数据层、内存传输与测试脚手架** | 依赖：T01a, T02, T05, T13a, T13b, T14a

Owns：`src/renderer/src/{data,dev}/**`、`src/renderer/src/app/providers.tsx`、`src/renderer/src/main.tsx`、`docs/dev/contract-log/T14b.md`

`electronTransport`、镜像、`CoreProvider`、hooks、意图总线 (intent bus，含 `planEditor`)；基于真实 Store、带内存计时器驱动的内存传输 (memory transport)；`data/testing.ts`（`createTestCore`、`renderWithCore`、axe 辅助函数）；`main.tsx` 里的传输选择（demo 优先，且发行构建中可整体剔除该分支）。

**T15a：IPC 处理器与 preload** | 依赖：T01a, T07a, T07b, T11, T12, T13a

Owns：`src/main/ipc/**`、`src/preload/**`

`registerIpc(deps)`：带 zod 校验的处理器与 4.4 的路由（`plan.*` 交给 Store，从不持久化落盘）、回复前先持久化落盘、级联删除前先做 pre-destructive 备份、藏在端口 (port) 后面的 `data:*` 与 `system:*`、发送方检查、广播；以及实现 `IwbamApi` 的 preload。共享契约文件在此任务中只读。

#### 第 6 波

**T15b：主进程启动、窗口、安全与 selftest** | 依赖：T01a, T07a, T07b, T11, T12, T13a, T14b, T15a

Owns：`src/main/app/**`、`src/main/{index,selftest}.ts`、`scripts/steam-smoke.mjs`、`e2e/smoke.spec.ts`、`e2e/support/**`、`src/shared/locales/*/main.json`

启动顺序（路径 → `restartIfNeeded` → 单实例锁 → ready → AUMID）、服务装配、窗口、菜单、安全、退出处理、带主进程侧 i18n 和 `NotificationPort` 的 `main.json`、扩展的 selftest、`steam:smoke`、e2e 冒烟测试。

**T16：首页与新手引导** | 依赖：T02, T09, T14a, T14b

Owns：`src/renderer/src/features/{home,onboarding}/**`、`src/shared/locales/*/{home,onboarding}.json`

首页（页眉的 ChainBadge 插槽、断档风险的邀请式提示、每日环、今日计划条、继续、卡片、首次运行重定向）和按 8.1 首次运行脚本编写的新手引导向导。

**T17：目标列表与目标工作区** | 依赖：T02, T09, T14a, T14b

Owns：`src/renderer/src/features/{masteries,mastery}/**`、`src/shared/locales/*/{masteries,mastery}.json`

目标列表与工作区：带明确键盘映射的大纲 ARIA 树、侧边栏（DurationField、填满未规划、平均分配、移动、归档、可撤销并恢复小时数的删除、带该节点后续计划块的“排进日程”）、分配条、导图与小时方格两个标签页。

**T18a：计时器栏、节点选择器与提示** | 依赖：T02, T08, T14a, T14b

Owns：`src/renderer/src/features/timer/**`、`src/shared/locales/*/timer.json`

计时器栏：可搜索的节点选择器、模式、开始 / 暂停 / 停止、运行中再启动即切换，以及“还在练习吗”提示、休眠、恢复、达成目标和缺失时间等对话框。

**T18b：记录页、手动录入与已有经验** | 依赖：T02, T14a, T14b

Owns：`src/renderer/src/features/log/**`、`src/shared/locales/*/log.json`

记录页，以及由 `features/log/host.tsx` 承载的手动录入对话框（`wallToEpoch`、由 RULES 驱动的警告）和已有经验对话框。

**T19a：成就页** | 依赖：T02, T09, T14a, T14b

Owns：`src/renderer/src/features/achievements/**`、`src/shared/locales/*/achievements.json`

成就页：阶梯显示为“已获得的各档 + 下一档”、仅限游戏内的标记、隐藏成就、依据 `highWater` 的进度、Steam 同步状态标签。

**T19b：庆祝与“本次成果”页面** | 依赖：T02, T08, T09, T14a, T14b

Owns：`src/renderer/src/features/{celebrations,results}/**`、`src/shared/locales/*/{celebrations,results}.json`

CelebrationHost（从 T1 toast 到 T4 盛典、Digest、减少动效、安静模式）以及带计划行和 `resultsMode` 的本次成果页面。

**T20：里程碑与统计** | 依赖：T02, T09, T14a, T14b

Owns：`src/renderer/src/features/{benchmarks,stats}/**`、`src/shared/locales/*/{benchmarks,stats}.json`

里程碑页与编辑器（是否计入 Steam 及其原因、关联的 HOURS 阶梯）和统计页（热力图、柱状图、平均值、通往 10,000 小时之路、预测的限制条件）。

**T21：设置、数据、实话实说页面与关于** | 依赖：T02, T14a, T14b

Owns：`src/renderer/src/features/{settings,honest,about}/**`、`src/shared/locales/*/{settings,honest,about}.json`

设置（含本次成果页面模式）、页眉的 Steam 状态灯插槽、横幅、实话实说页面（计入规则的文案由 `RULES` 生成，另含计划和“仅限游戏内”的说明）以及关于页。

**T27：计划页与计划编辑器** | 依赖：T02, T14a, T14b, T26

Owns：`src/renderer/src/features/plan/**`、`src/shared/locales/*/plan.json`

计划页（日程、勾选完成、开始计时、撤销、移到今天）和承载 `planEditor` 的对话框宿主，含重复、重叠警告和按系列删除。

#### 第 7 波（单任务）

**T22：集成、打磨、无障碍、性能与评审包** | 依赖：T15b, T16, T17, T18a, T18b, T19a, T19b, T20, T21, T27

Owns：`src/**`、`tests/{a11y,integration}/**`、`docs/dev/{PERF.md,contract-log/T22.md}`、`docs/release/{REVIEW.md,zh-CN-review.csv}`、`docs/release/review/**`、`scripts/export-copy.mjs`

第 7 波里只有它一个任务，可使用全仓库范围的门禁：集成、无障碍与对比度、把 `test:perf` 的数字记入 `PERF.md`、简体中文审阅 CSV，以及评审包（26 张截图和“试玩脚本” try-this script）。

#### 第 8 波（单任务）

**T23：端到端测试与 selftest 场景** | 依赖：T22

Owns：`e2e/**`、`tests/seed/**`、`scripts/seed-save.mjs`、`src/main/selftest.ts`

第 8 波里只有它一个任务：`seed-save`、九个 Playwright 场景（首次运行的点击与时间预算、中文输入、一个计划块）以及扩展的 selftest（100 小时、离线队列、杀进程后重载、UST-01、UST-02、仅限游戏内的连续练习档位绝不发送）。

#### 第 9 波

**T24：打包、SteamPipe、CI 与发布文档** | 依赖：T22, T23

Owns：`.github/**`、`steam/*.tmpl`、`steam/README.md`、`scripts/release/**`、`scripts/{check-bundle,pack-verify,steam-export}.mjs`、`electron-builder.yml`、`build/entitlements.mac.plist`、`README.md`、`docs/dev/{PACKAGING,CI}.md`、`docs/release/{CHECKLIST,STEAMWORKS,SIGNING,WINDOWS}.md`

定稿第 11 节：带 fuses 与公证环境变量的 builder 配置、`pack-verify`、`check-bundle`、`steam-export`（93 行，在 `RULES.steamAchievementCap` 上设护栏，带预演参数）、VDF 文件、steamcmd 上传、工作流 (workflows)、含放开上限步骤的给人看的清单。第 9 波中只有它使用 `out/` 和 `dist/`；只新增文档。

**T25：可选：商店美术与商店页草稿** | 依赖：T09, T22

Owns：`scripts/gen-store-art.mjs`、`steam/art/store/**`、`docs/release/{store-page.en.md,store-page.zh-CN.md,screenshots.md}`

可选，最先砍：用程序化美术生成 Steam 各尺寸的胶囊图候选、16 张截图，以及中英文商店页文案草稿。未经审阅，什么都不会上传。

## 13. 风险与应对

- **真实的 Steam 行为尚未验证**（在真实客户端上的 init、activate、统计、云存档）：适配器隔离、只读的 `steam:smoke`、在商店页上线之前先用我们自己的 App ID 开 `beta` 分支、Pipelab 别名、ffi-node 应急退路。
- **进度：** 入驻流程是关键路径（6-8 周）；现在就开始办手续，开发则用 App ID 480 和 mock。
- **Windows 在这台 Mac 上永远跑不起来（而它覆盖约 95% 的 Steam 用户）：** `windows-latest` CI、第 1 波之后和 T22 之后的 Windows 冒烟测试、在一台干净的 Windows 11 上测试 beta。**macOS 签名、公证、符号链接：** 在 Mac 上用 steamcmd 构建并上传、`pack-verify`、在第二台 Mac 上安装 beta。
- **数据丢失是最糟的 bug：** 经过验证的原子写入、回复前先 fsync、备份、隔离区 (quarantine)、带守恒校验且经属性测试的合并、导出按钮。
- **范围与集成：** 范围分级与砍减顺序（2.1）、经过审查的 5.9 骨架、互不相交的归属、限定范围的门禁和私有构建目录（12.0）、波次之间的测试。
- **质量缺口：** 做商店美术之前，先由人工审查程序化美术；简体中文用户约占 Steam 用户的 31%，所以中文措辞和输入法输入要尽早测试（T02、T23），并由你校对审阅 CSV（有母语编辑最好，否则要声明）；为名称做商标检索。
- **Steam 政策：** 类型选 Game 且要有真实的系统（审核会驳回勾选了却未实现的特性）、AI 本地化披露、100 个成就的上限（首发用 93 个；另有 18 档连续练习在上限放开之前只在游戏内，见 7.8）。
- **游玩时长与退款：** Steam 按进程运行时间计时，所以应用随窗口一起退出，FAQ 也会说明 Steam 上的小时数不等于练习小时数。**体积**（300-520 MB）：宣传时只主张离线、无需账号、无遥测（不要宣称体积小）。

## 14. 你已做出的决定

**已于 2026-10-04 回答（有约束力；已落实在 2.8、5.9、5.10、7.4 和第 12 节）。**

1. **技术栈。** Electron + React + TypeScript，按原方案。后果照旧：两个系统上都没有 Steam 覆盖层，也没有 Steam 原生的弹窗（我们自己画 toast）；安装体积 300-520 MB；Windows 版本从未真正跑过。
2. **连续练习。** 休息券保持开启（`RULES.restTokens`：每 6 个练习日 1 张，上限 3 张；1 张券顶掉漏掉的一天但不增加天数，所以一条 100 天的连续练习可能跨约 116 个日历日；一个练习日 = 15 分钟）。连续练习成就是一条密集的阶梯（65 档，7.4）；Valve 的 100 个上限使 1,000 天以上的 18 档在首发时仅限游戏内（Steam 上 93 个；7.8）。
3. **小时类成就。** 两条阶梯都要：`HOURS_N` 看最好的单个目标，`TOTAL_HOURS_N` 看所有目标合计，阈值相同、各 12 档；`hoursScope` 开关已删除。
4. **“计划到分钟”。** 两种都要：每个节点的分钟级预算，加上 1.0 里就有的按日期安排的计划块（2.8、5.10），另有两个计入上限之内的成就。

**已按默认值定下的事项**（在括号里写明的位置修改）：计入的时间是计时器记录，加上结束于 72 小时之内、单条不超过 12 小时的手动记录，其余只推进段位和图表（`RULES.credit`）；每天计入上限 16 小时（`dayCapSec`）；每日目标 30 分钟（`DEFAULT_DAILY_TARGET_MIN`）；定价 $9.99，v1.1 提供免费 demo（12 月 15 日前决定：2027 年 2 月 22 日至 3 月 1 日的新品节须在 2027 年 1 月 10 日前报名，否则只能等到 2027 年 6 月）；简体中文文案由 AI 起草：你校对 `docs/release/zh-CN-review.csv`，发行前请母语编辑复核，否则商店页要声明；现在就加入 Apple Developer Program，Windows 版首发不签名；盆景作为主视觉（砍减顺序里靠前，见 2.1）；1.0 没有托盘、迷你计时器、全局热键和提醒。

**发行后不可更改：** App ID、文件夹名 `IWannaBeAMaster`、云存档路径、成就 API 名称，以及（一旦发布）成就文本。T24 之前请确认最终的开发者或公司名称；进入 Steamworks 录入之前，`RULES` 必须最终确定（15.2）。

## 15. 编码完成后你要做的清单

1. **今天就做：** 注册 Steamworks 账号、缴 $100 费用、完成身份、银行、税务信息；加入 Apple Developer Program；做商标检索；准备一台 Windows 11 电脑或虚拟机。创建应用（类型选 Game），把它的 App ID 填进 `steam/app-ids.json`，在 Steam 打开的状态下运行 `npm run steam:smoke`。**Windows 冒烟测试 1**：第 1 波一结束，就把 `pack:win` 产出的文件夹拷到 Windows 上，检查窗口能打开、中文输入正常、selftest 通过；**冒烟测试 2** 在 T22 之后。
2. **配置：** 在 `RULES` 最终确定之后，按 7.8 操作：根据 `npm run steam:export` 输出的表格手工录入 5 个统计和 93 个成就（要花大半天），上传该表各行对应的图标（来自 `steam/art/achievements/`，推荐 256x256 [unverified]；该文件夹里有全部 111 组图标），绑定进度统计，**发布 (Publish)**；然后配置云存档、可再发行组件、depot、启动选项、Mac 图标（约半天）。
3. **校对中文：** 校对 `docs/release/zh-CN-review.csv`；发行前请母语编辑复核，否则声明使用了 AI 本地化。在 Windows 上手动试一遍在标题里用中文输入法打字。
4. **构建：** `npm run dist:mac`（签名、公证、装订）和 `npm run dist:win`；在 Mac 上用 steamcmd 把两个 depot 都上传到 `beta` 分支。
5. **从 `beta` 分支测试：** 在干净的 Mac 和 Windows 11 电脑上分别验证：从 Steam 启动、解锁、先离线后联网同步、计时中强制退出、两台机器之间的云存档同步。要重复测试解锁，请用 Steam 控制台（`reset_all_stats <appid>`、`achievement_clear <appid> <API_NAME>`）并删除本地存档；应用本身没有任何重置代码。
6. **商店页：** 素材见 research-1 第 6 节（如果 T25 跑过，就用它的草稿和胶囊图候选）、内容调查问卷、定价；提交商店页和构建（各约 7 个工作日审核），Coming Soon 公开至少 2 周，然后正式发行 (Release)；之后是 v1.0.1 和带 demo 的 v1.1。
7. **以后：放开成就上限。** 一旦 Steamworks 允许超过 100 个成就，照 7.8 的步骤操作（改两个 `RULES` 字面量，再录入那 18 个条目）。

## 16. 评审轮次变更记录

编号说明：N 为编排者的备注，TECH 和 REQ 分别是技术评审和需求评审的意见，D 是你的回答，V 是独立核对提出的问题；A = 采纳 (accepted)，M = 修改后采纳 (modified)，R = 驳回 (rejected)。

- **N1a/TECH-01 M：** 并行波次只通过 `check:scope` 评判自己拥有的路径（tsc 带 `--composite false --incremental false`，因为光用 `--noEmit` 仍会写 tsbuildinfo）；`tsc -b` 仍是编排者的门禁。
- **N1b-c/TECH-02 A：** 通过 electron-vite 的 `--outDir` 使用私有的 `.out/<id>-<pid>` 构建目录（不新增环境变量），以及 `.coverage/<id>`、`.shots/<id>`、`.pw/<id>`；不使用 ESLint 缓存。
- **N2/TECH-08 A：** T15b 负责 `main.json` 和主进程侧的加载器；T12 获得只传 key 的 `NotificationPort`；glob 加载器移到渲染进程。
- **N3/TECH-03 M：** 共十个波次；T14 拆分，使数据层 (T14b) 排在 T13a/T13b/T14a 之后；内存传输自带一个内存计时器。
- **N4/TECH-07 A：** 把 T00、T01、T07、T13、T14、T15、T18 各拆成两个：共 33 个任务。
- **N5 A：** 每条验收命令都由更早的任务或同一个任务负责。
- **N6/TECH-11 M：** 统一为一个 `RULES` 对象（5.9）；HOURS_10000 仍按单个目标计；单独设 `STAT_TOTAL_MIN`。
- **TECH-04 A：** 增加 5.9 契约骨架，T01a 完成后由编排者审查。
- **TECH-05 A：** `assertNoLoss` = ID 存活 + 取值保真；替换和恢复除外。
- **TECH-06 A：** T00a 清单（alias、vitest project、define、TZ、无 `type` 字段、meta CSP）；各 tsconfig 之间互不引用。
- **TECH-09 A：** 同步的 `init` 配合注入式加载器、`restartIfNeeded`、`cloud()`；队列超过 3 个时放慢处理速度。
- **TECH-10 M：** `demo=1` 优先于 preload 桥；增加 `IWBAM_START_HASH`；用哨兵字符串（压缩会改写标识符名）证明发行包不含演示代码。
- **TECH-12 M：** 门禁表；性能测试放在独立的 project 里，由 T22 运行；T22 可以修复任何目录（因为它独占自己的波次）。
- **TECH-13 A：** STK-04；GLD-03 归 T13a；MRG-06 和文件 IO-01 归 T11；RankUp 的措辞；STM 系列规格行。
- **TECH-14 A：** 增加 `flags.reassign`，使撤销能恢复小时数。
- **TECH-15 A：** `env.timer`、`TimerGuard`、运行中再启动、路由表。
- **TECH-16 A：** 页眉插槽、`cloud` 状态、首次运行重定向、`benchmark.restore`、`node.archive {archived}`。
- **TECH-17 A：** 用启动器代替内联环境变量，并清理环境变量。
- **TECH-18 A：** 冻结文件清单；`ipc.ts` 归 T13a；T24 只新增文档。
- **TECH-19 M：** 默认 TZ 为 UTC，加上带注入偏移量的 `wallToEpoch`。
- **TECH-20 A：** T02 放在第 2 波，并采用可注入的路由表。
- **TECH-21 A：** zod 取值边界（5.1）。
- **TECH-22 A：** 按平台设置 `electronLanguages`。
- **TECH-23 M：** selftest 的 `ok` 表示检查通过；init 另用 `initialized` 单独汇报。
- **TECH-24 A：** `senderFrame` 判空、AUMID、启动顺序、`sessionData`。
- **TECH-25 A：** polyfill 放在 T00a，辅助函数放在 T14b。
- **TECH-26 A：** 连续失败 5 次后的停止规则。
- **TECH-27 A：** 编排者的审查点（12.0）。
- **REQ-01 M：** 保留技术栈（并披露覆盖层的限制）、连续练习与小时数这几个问题；把“哪些时间计入”换成“计划到分钟”；计入时间改为明示的默认值。
- **REQ-02 M：** 写明了对“计划到分钟”的理解；计划块留在 1.1，除非第 4 个问题的答案另有说法（答案确实另有说法：见 D4）。
- **REQ-03 A：** 补充“Steam 成就清单固定”的说明、HOURS 阶梯的说明（T20）；以连续天数为目标的里程碑推到 1.1。
- **REQ-04 A：** `GoalNode.origin`、ALL_ACCOUNTED 的规则与文案。
- **REQ-05 A：** 单复数正确的文案；DAY_ONE 为 900 秒。
- **REQ-06 A：** 简体中文措辞修正。
- **REQ-07 A：** 段位名称。
- **REQ-08 M：** 25 个术语的术语表、文案手册、复数类别、zh* 回退、后缀去除、由 T22 导出审阅 CSV（在打包之前）。
- **REQ-09 A：** 输入法安全的按键处理、NFKC 规范化、中日韩单位。
- **REQ-10 A：** 回显、单位下拉、填满与平均分配。
- **REQ-11 M：** 首次运行脚本、baseline 静默标记、断言 AI 模板的数字、每日节奏默认 30。
- **REQ-12 M：** 可搜索的选择器：要；紧凑计时器：不做（放到 1.1）。
- **REQ-13 M：** `resultsMode`、50 年上限、温和文案：采纳；提醒（需要常驻进程）和 12 小时上限：不采纳。
- **REQ-14 M：** 增加可选的 T25（胶囊图、商店页草稿），最先砍。
- **REQ-15 A：** Windows 冒烟测试、中日韩路径测试、用 Steam 控制台重置。
- **REQ-16 A：** 把假设写进第 14 节。
- **REQ-17 R：** demo 仍放在 1.1。
- **REQ-18 A：** UST-01。
- **REQ-19 M：** 新的砍减顺序、由 T22 生成评审包、垂直切片门禁。

**按你的回答所做的修订，2026-10-04：**

- **D1 A：** 技术栈不变。
- **D2 M：** 休息券不变；连续练习成就改为 65 档（原来的 STREAK_14 变为 15），其中 19 档有专属名字，绝大多数小档只触发 T1 toast；1,000 天以上的 18 档仅限游戏内（`onSteam`、`RULES.steamStreakMaxDays`），以守住 Valve 的上限：Steam 上 93 个，放开上限的步骤见 7.8。
- **D3 A：** `HOURS_N` 按单个目标，`TOTAL_HOURS_N` 按合计；删除 `RULES.hoursScope` 和 `hoursSec`；启用 `STAT_TOTAL_MIN`（共 5 个统计）。
- **D4 A：** 计划块进入 1.0（2.8、5.10）：`PlanBlock` 属于 schema 1、6 个 `plan.*` 命令、绝不把一秒钟的记录算两次的分配、今日计划条、计划页、“本次成果”里的计划行、`PLAN_FIRST` 和 `PLAN_DAY_KEPT`；术语表增加 计划块 和 今日计划。
- **结构：** 新增 T26（计划命令）和 T27（计划页），T19 拆成 T19a 和 T19b：共 36 个任务。

**一轮独立核对之后的定稿，2026-10-04**（核对者提出的 V1-V9，全部采纳，其中 V2 和 V5 经修改）：

- **V1：** Steam 的上限成为具名字面量 `RULES.steamAchievementCap`（100），由 `steam:export` 和 T01b 的一项测试读取；放开上限只需改两个字面量（`steamStreakMaxDays`、`steamAchievementCap`）；`--streak-max` 用来预演，`--cap` 用来测试护栏。
- **V2 M：** 界面用的分配把已勾选的计划块排在未完成的之后，所以手动勾选绝不会饿死未完成的计划块（PLN-07）；每次分配同时受该块所在节点及其所有祖先的限制，否则排在未完成父块之后的已勾选子块会把父块的分钟再算一遍（通过模拟发现）。
- **V3：** `plan.restore` 超过上限时返回 PLAN_LIMIT；节点撤销（`restoreBatch`）不受此限；T26 的属性测试只覆盖单一状态下的命令序列。
- **V4：** `planStatus`（T04）是“已完成 / 进行中 / 待开始 / 未完成”措辞的唯一规则；各个计划视图带 `status`。
- **V5 M：** 计划块的进度条跟着运行中的计时器走：视图接受一个可选的 `live` 计时段（只加入界面用的供给，绝不加入 `creditedOnly`）；`TimerView.startedAt` 和 `elapsedSec` 明确定义为进行中的那一段（5.9）。
- **V6：** 每个计划块的行或卡片根节点带 `plan-block-<id>`（T16、T27）。
- **V7：** `test:tz` 也会重跑 `src/core/plan`（T00b、10）。
- **V8：** UST-01、UST-02 和 T27 的重复示例改成在各自所在的波次里可以运行（用账本顺序代替 Steam 服务，用 `ChangeSummary.plan` 代替“本次成果”页面，用星期一起算得到 12 个块）。
- **V9：** 本中文版按这一版英文方案重写。
