# Copy deck

The voice of the game. UI tasks imitate these strings; they are not translation keys themselves.
Rules: PLAN 8.2 (tone, ban lists), PLAN 9 (glossary), `tests/copy-lint.test.ts` (enforced).

- **EN:** dry and warm, second person, short. Say what happened, then what it adds up to. No exclamation marks, no pressure.
- **ZH (zh-CN):** relaxed and informal 你, no 鸡汤, mainland usage, quotes are “ ”. Glossary terms exactly as in PLAN 9.
- Numbers and durations go through `src/shared/i18n/format.ts`, never string concatenation. `{{x}}` marks a placeholder.
- An unmet plan block reads "Not done" / 未完成, never anything harsher. A broken chain is a fresh start, not a loss.

## Glossary (Pixel Quest additions)

| EN                    | ZH       |
| --------------------- | -------- |
| Level                 | 等级     |
| XP                    | 点经验   |
| Region                | 区域     |
| Outfit                | 装备     |
| Camp                  | 营地     |
| Overworld             | 大地图   |
| Skills                | 技能     |
| Items                 | 物品     |
| Quest board           | 任务板   |
| Signpost              | 路牌     |
| Practice level        | 练习等级 |
| Rank                  | 段位     |
| Practice badge        | 练习徽章 |
| Material (badge tier) | 材质     |

## Identity

| Moment          | EN                                               | ZH                             |
| --------------- | ------------------------------------------------ | ------------------------------ |
| Title           | I Wanna Be A Master                              | 我想成为大师                   |
| Tagline         | Ten thousand hours, one honest minute at a time. | 一万小时，从诚实的一分钟开始。 |
| Tagline (short) | Practice counts. So does rest.                   | 练习算数，休息也算。           |
| Loading         | Loading                                          | 加载中                         |

## Onboarding

| Moment                 | EN                                                                    | ZH                                                   |
| ---------------------- | --------------------------------------------------------------------- | ---------------------------------------------------- |
| The sentence           | I wanna be a master of ____                                           | 我想成为____大师                                     |
| Placeholder examples   | piano, Go, watercolour, Rust                                          | 钢琴、围棋、水彩、Rust                               |
| Trailing word stripped | Typed "piano master"? We'll keep "piano".                             | 输入“钢琴大师”？我们只留“钢琴”。                     |
| More options           | More options                                                          | 更多选项                                             |
| Prior experience       | Hours you already have. They raise your rank and level, nothing else. | 你已有的练习小时数。只会提高段位和等级，不影响别的。 |
| First action           | Start your first 15 minutes                                           | 开始你的第一个 15 分钟                               |
| Starting               | Setting up camp                                                       | 正在搭建营地                                         |

Notes on the Pixel Quest vocabulary:

- **Level** counts every logged hour, prior experience included (`等级`, `Lv`); **rank** (`段位`) is the 12-step title. The onboarding and log hints say "rank and level" / 段位和等级.
- **XP** is 1 minute of practice (`点经验`). Never write it as 经验值.
- **Region** (`区域`) is the Overworld area that belongs to a rank; the **Overworld** page is 大地图. The **signpost** is the small board in the Camp that names the next rank and the time to it.
- **Outfit** is the character's gear (`装备`) shown in the Character sheet; **Items** (`物品`) is the achievements wall, **Skills** (`技能`) the sub-goal list.
- **Quest board** (`任务板`) is the week strip on the Plan page. The page heading stays "Plan" / 计划.
- Bonsai and 盆景 survive only in classic-only keys (`celebrations.grand.bonsai`, `mastery.header.bonsai`); no pixel-visible string uses them.
- Percent in zh-CN is written with a space before the sign (`51.6 %`, `2.7 %`, `不到 0.1 %`) on purpose: DESIGN-SYSTEM.md section on number formats and IMPLEMENTATION.md fix `formatPercentSpaced(lang, fraction, 1)` for both languages, in the same style as `273.0 h` and `1,022 / 1,980 XP`. No pixel-font legibility reason is recorded; it is a consistency choice. Mainland usage often omits the space, so the native review may ask to drop it for zh-CN (a change in `format.ts`, not in strings).
- Practice badge materials: Silver 银, Gold 金, Diamond 钻石, Obsidian 黑曜, Crystal 晶钻, Starlight 星耀, Master 大师, Grand Master 宗师, Legend 传奇, Myth 神话, Eternal 永恒 (see `materials.json`). Open: the material 大师 shares a word with the rank 大师 (see findings R8a).

## Empty states

| Moment              | EN                                                       | ZH                                           |
| ------------------- | -------------------------------------------------------- | -------------------------------------------- |
| No masteries        | Nothing here yet. Pick something you want to be good at. | 这里还空着。选一件你想练好的事吧。           |
| No sessions         | No practice logged yet. Ten minutes is plenty to begin.  | 还没有练习记录。十分钟就够开个头。           |
| No achievements     | Your first one is closer than it looks.                  | 第一个成就比你想的要近。                     |
| No benchmarks       | Add a benchmark to mark a point worth reaching.          | 添加一个里程碑，给自己标出一个值得到达的点。 |
| Today's plan, empty | Nothing planned today. Add a block if it helps.          | 今天还没有计划。需要的话，添加一个计划块。   |

## Plan

| Moment               | EN                                              | ZH                                             |
| -------------------- | ----------------------------------------------- | ---------------------------------------------- |
| Today's plan heading | Today's plan                                    | 今日计划                                       |
| Status: not started  | Planned                                         | 已计划                                         |
| Status: running      | In progress                                     | 进行中                                         |
| Status: finished     | Done                                            | 已完成                                         |
| Status: unmet        | Not done                                        | 未完成                                         |
| Move an unmet block  | Move to today                                   | 移到今天                                       |
| Plan line on Results | Today's plan: {{done}} of {{total}} blocks done | 今日计划：已完成 {{done}} / {{total}} 个计划块 |

## Results and celebrations

| Moment            | EN                                                          | ZH                                                    |
| ----------------- | ----------------------------------------------------------- | ----------------------------------------------------- |
| Results line      | Nice. {{minutes}} closer to ten thousand hours.             | 不错。离一万小时又近了 {{minutes}}。                  |
| Results heading   | This session                                                | 本次成果                                              |
| Rank-up           | You reached {{rank}}. That took {{hours}} of real practice. | 你到达了“{{rank}}”。这是 {{hours}} 的真实练习换来的。 |
| Achievement toast | Unlocked: {{name}}                                          | 解锁成就：{{name}}                                    |
| Welcome back      | Welcome back. Pick up where you left off.                   | 欢迎回来。从上次停下的地方接着来。                    |

## Chain and Rest Tokens

| Moment             | EN                                                          | ZH                                           |
| ------------------ | ----------------------------------------------------------- | -------------------------------------------- |
| At-risk invitation | A few minutes today keeps your chain going.                 | 今天练几分钟，连续练习就能接着走。           |
| Token earned       | You earned a Rest Token. Rest days are part of the work.    | 你得到了一张休息券。休息日也是练习的一部分。 |
| Token used         | A Rest Token covered yesterday. Your chain carries on.      | 一张休息券补上了昨天。你的连续练习没有中断。 |
| Chain restarts     | New chain, day 1. The hours you logged are all still yours. | 新的连续练习，第 1 天。你记下的小时都还在。  |

## Honest Page

| Moment                | EN                                       | ZH                             |
| --------------------- | ---------------------------------------- | ------------------------------ |
| Page title            | The honest page                          | 实话实说                       |
| Heading: the myth     | Ten thousand hours is not a rule         | 一万小时不是定律               |
| Heading: credit       | How credit works                         | 练习时间怎么计入               |
| Heading: privacy      | What stays on your machine               | 哪些数据只留在你的电脑里       |
| Heading: in-game only | Why some achievements say "in-game only" | 为什么有些成就标着“仅限游戏内” |
| Heading: Steam hours  | Steam hours are not practice hours       | Steam 游戏时长不等于练习时长   |

## Errors and toasts

| Moment        | EN                                                      | ZH                                           |
| ------------- | ------------------------------------------------------- | -------------------------------------------- |
| Error toast   | Couldn't save that. We'll try again; your time is safe. | 没能保存。我们会重试，你的练习时间是安全的。 |
| Undo toast    | Deleted. Undo                                           | 已删除。撤销                                 |
| Page error    | Something went wrong on this page.                      | 这个页面出了点问题。                         |
| Duration hint | That's {{full}}. Did you mean hours?                    | 这是 {{full}}。你是想填小时吗？              |
