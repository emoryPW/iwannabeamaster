# Research 2: Product, Market and Game Design - "I Wanna Be A Master"

Date 2026-10-04. Method: live Steam store, review and stat-page endpoints (US prices), Steamworks docs, license pages, GitHub SPDX data, web search. "(sec.)" = secondary source; unconfirmed items are listed at the end.

## 0. Decisions at a glance

1. **Ship as a Steam "Game"** (genres Casual/Indie/Simulation; tags Utilities, Time Management, Idler). All 24 comparables I checked are typed `game`, even bare timers, and Next Fest docs address games.
2. **Lane:** the long-horizon mastery tracker (goal tree, rank ladder, honest 10,000 h meme), not another cozy pomodoro room.
3. **$9.99 one-time**, cosmetic-only DLC, permanent free demo (required for Next Fest).
4. **English + Simplified Chinese at 1.0:** zh-Hans is 31% of Steam users and 41-68% of reviews on three of nine comparables.
5. **12 ranks** (0 to 10,000 h), **41 achievements** (5 hidden), streak = chain of practice days with earned Rest Tokens, no paid repair.
6. **Honesty rule:** only *verified* hours (timer or same-day log, 16 h/day cap) feed Steam stats; imported history moves rank only.
7. **Calendar:** October 2026 Next Fest closed (registration ended 31 Aug). Realistic: 22 Feb-1 Mar 2027 (register by 10 Jan) or 14-21 Jun 2027.
8. **Draw our own achievement toast:** the Steam overlay in Electron on macOS is unreliable (sec.).

## 1. Comparable products

**Steam, live data.**

| Title | US price | Reviews (positive) | Ach. | Notes |
|---|---|---|---|---|
| Spirit City: Lofi Sessions (2024) | $11.99; 6 DLC $4.99-7.99 | 16,873 (98%) | 34 | Category leader. To-do, timer, habits, journal, collectible spirits; Cloud, cards, macOS, 10 languages |
| Chill with You: Lo-Fi Story | $11.99 | 12,839 (98%) | 23 | Virtual co-worker; 68% of reviews in zh-Hans |
| gogh | $11.99 | 5,486 (91%) | 78 | Avatar rooms, co-working; no mobile sync, stability complaints |
| On-Together | $9.99 | 1,517 (94%) | 128 | Multiplayer; memory-leak and GPU complaints |
| Virtual Cottage 2 / 1 | $7.99 / F2P | 693 (97%) / 11,109 (98%) | 27 / 8 | Minimal companion; free original precedes the sequel |
| Mini Cozy Room: Lo-Fi | $4.99 + small $1.5-2 packs | 3,791 (97%) | 14 | Windows only; 28% Korean, 24% zh-Hans reviews |
| Chill Pulse | $4.99 | 4,840 (95%) | 17 | 64% zh-Hans reviews |
| PacaPomo, Unity Pomodoro, Chill Corner | F2P | 68 (85%), 123 (96%), 9,667 (90%) | 22, 8, 34 | Free utilities monetize weakly |

Common tags: Cozy, Relaxing, Idler, Utilities, Time Management. Six of the ten titles whose platforms I checked ship macOS. Achievement counts run 8-128 (median 25). An OP Game Marketing study (Feb 2026, Gamalytic estimates, sec.) found 9 of 34 productivity games above 500 reviews and 3 above $1M, driven by DLC, bundles and steady updates.

**Reviewers love:** lo-fi ambience and a "someone is with me" feeling ("tricked my brain into focusing"), customization, steady updates, low price; completionists chase achievements (one Spirit City reviewer: level 174, every achievement). **They hate:** DLC creep (compared to Sims-style DLC), shallow tools ("hilariously primitive"), resource hogging (GPU, laptop must stay plugged in, memory leaks), forced account and data collection (Chill with You), no mobile sync (gogh), multiplayer mods and toxicity.

**How they use achievements:** firsts, collectibles (24 of Spirit City's 34 are "Discovered <spirit>") and time-in-app (gogh: 1/10/100 h per timer type; Chill with You: 10/100 h). **Real unlock rates (calibrate ours):** first session 30-85%; 10 h of timer 40% (Chill with You) or 13% (gogh); **100 h = 0.7-7.6%** (Hocus Focus 0.7%, gogh 2.2%, Chill with You 7.6%); 7-day streak 8%, 30-day habit streak 3.2%, 60-day login streak 0.5%; Spirit City level 10/30/50 = 60/26/10%. The 100/200/300 h and day targets are legend-tier by design, so we need 8-12 on-ramp achievements reachable in the first hours.

**Off-Steam references (all sec.)**

| Product | Model | Lesson |
|---|---|---|
| Forest | Free since Dec 2025, Plus about $5.99/mo (was one-time) | One metaphor (tree dies) plus real-tree payoff |
| Habitica | Free; $4.99/mo or $47.99/yr | Party damage when others miss is the classic guilt trap |
| Duolingo | Free + subscription | Streaks drive retention; freezes lifted DAU; share of DAU with 7+ day streaks rose about 3x |
| Finch | Free; Plus $9.99/mo or $69.99/yr, cosmetic | Gentle by design: no penalties, no leaderboards |
| LifeUp (Android) | One-time about $1-5, offline-first | Skills, attributes, custom shop |
| Toggl Track / Focus To-Do | Free; $9/user/mo / $11.99 lifetime | Start/stop and manual-entry conventions |
| 10,000-hour trackers (iOS/Android) | Small utilities: 6 levels (Beginner 800 h to Master 10,000 h), or 15 levels with 150+ collectible artworks | Concept validated, unglamorous. Steam store search for "10000 hours", "skill tracker", "mastery tracker" found nothing (shallow check) |

**Takeaways:** buyers pay $5-12 for a ritual, not a spreadsheet; win on depth, honesty and zero bloat; cosmetic DLC works if clearly optional; Chinese-speaking players dominate this niche.

## 2. Positioning and hook

**Name risk.** "I Wanna Be ..." is the pattern of the *I Wanna Be the Guy* fangame family, and Steam search for it lists them. Mitigate with a subtitle ("10,000-Hour Mastery Tracker"), utility tags (never Platformer/Difficult) and a wink ("No spikes. Probably."). Run a trademark search (US/EU/CN) before paying for capsule art.

**Taglines.** EN: "Everyone says it takes 10,000 hours. Find out, one honest hour at a time." ZH: "都说一万小时成就大师。那就从第一小时开始。" Honest variant, EN: "The 10,000-hour rule is a myth. Make it your game anyway." ZH: "「一万小时定律」不是魔法，但很适合当一场长期游戏。"

**Pillars:** (1) *Long game:* one yardstick, 10,000 h, for every goal. (2) *Your tree:* sub-goals with hour budgets down to minute-precise plan blocks, plus your own benchmarks. (3) *Honest:* an in-app Honest Page. (4) *Gentle:* Rest Tokens, no guilt copy, no default notifications. (5) *Light and private:* offline-first, no account, no telemetry, near-zero idle CPU, which answers the top review complaints.

**Honest stance (reuse in store FAQ).** Gladwell's number comes from Ericsson, Krampe and Tesch-Romer (1993, violin students). It was an *average* for the best group at age 20, and half that group had not reached it. Ericsson: "nothing special or magical about ten thousand hours"; what counts is deliberate practice (beyond comfort, expert-designed tasks, feedback). A 2014 meta-analysis (Macnamara, Hambrick, Oswald) found practice explained 26% of performance variance in games, 21% music, 18% sports, 4% education, under 1% professions (Ericsson disputes their definition of "deliberate"). We sell a yardstick and a journey, never a promise: no "guaranteed" or "science-proven". Optional per-session intention and 1-5 focus rating; time counts, quality is shown not enforced.

**Screenshot-worthy:** (1) *Bonsai Skill Tree*: trunk thickness = hours, branches = sub-goals, blossoms = reached benchmarks (procedural SVG L-system; echoes the proverb 十年树木, "ten years to grow a tree"). (2) *Hour Mosaic*: 100x100 grid, one cell per hour, colored by sub-goal. (3) Rank-up ceremony. (4) *Road to 10,000* chart with pace what-ifs. (5) Shareable Mastery Card PNG.

## 3. Game design

### 3.1 Rank ladder (per mastery; loosely after the Dreyfus novice-to-master model, two ranks per band)

| # | Hours | EN | 简体中文 | At 1 h/day | At 3 h/day |
|---|---|---|---|---|---|
| 1 | 0 | Newcomer | 初出茅庐 | start | start |
| 2 | 10 | Curious | 初窥门径 | 10 d | 3 d |
| 3 | 50 | Learner | 渐入佳境 | 7 wk | 17 d |
| 4 | 100 | Apprentice | 小有所成 | 3.3 mo | 33 d |
| 5 | 250 | Practitioner | 登堂入室 | 8 mo | 2.8 mo |
| 6 | 500 | Journeyman | 驾轻就熟 | 1.4 y | 5.5 mo |
| 7 | 1,000 | Adept | 融会贯通 | 2.7 y | 11 mo |
| 8 | 2,500 | Expert | 得心应手 | 6.8 y | 2.3 y |
| 9 | 5,000 | Veteran | 炉火纯青 | 13.7 y | 4.6 y |
| 10 | 7,500 | Virtuoso | 登峰造极 | 20.5 y | 6.8 y |
| 11 | 9,000 | Luminary | 出神入化 | 24.7 y | 8.2 y |
| 12 | 10,000 | Master | 大师 | 27.4 y | 9.1 y |

After 10,000 h the mastery turns gold and keeps counting ("Master +N h"; 返璞归真 as flavor text). Ten years is about 2.7 h/day.

### 3.2 Skill-tree visualization
Canonical editor = keyboard-friendly outline tree (ARIA `tree`). The graph is a visualization with click-to-focus: node-link layout (d3-hierarchy; @xyflow/react optional), each node a progress ring (hours/budget), edges glow along completed paths, cleared nodes gold, bonsai skin. Root fixed at 10,000 h; child budgets sum to at most the parent (remainder = "free practice"); time rolls up; leaves hold minute-precise plan blocks. Target 500+ nodes at 60 fps.

### 3.3 Juice (rare, skippable, honors Reduce Motion and Mute)
Session end: minutes count up, "+47 min" floats, Mosaic cells pop in. Daily target: ring closes with a chime. **Rank-up** (only 12): 3-4 s ceremony, badge draws itself stroke by stroke, particle burst (canvas-confetti ISC / tsParticles MIT), rising jingle, the user's own "why" text. Benchmark: a flag raises and a blossom opens. Node cleared: gold light pulses up the edges to the root. No flashing above 3 per second (WCAG 2.3.1); stingers under 1.5 s; Quiet mode leaves text only.

### 3.4 Streaks (decision)
A *practice day* = at least 10 verified minutes (users may raise the bar, never lower it for Steam), rollover 04:00 local (editable 00:00-06:00). **Rest Tokens:** earn 1 per 6 practice days (cap 3); a token auto-bridges one missed day and that day adds nothing to the count. **Vacation mode** pauses the chain (for Steam, at most 14 vacation days per rolling year bridge it). No repair purchases, no "streak lost" modal; after a break: "Welcome back. Your best (N days) is still yours."
*Pros:* avoids the "what-the-hell" spiral after one lapse; one missed day does not derail habit formation (Lally et al.: median 66 days to automaticity); Duolingo's freezes lifted DAU. *Cons:* more rules; "100 days" must read "100 practice days in a chain"; clock tampering. *Steam interplay:* streak achievements use fixed 10-minute days and `GetServerRealTime` when online (days from a skewed clock are marked unverified); offline unlocks queue. *Rejected:* hard reset (anxiety, quitting at day 99), paid freezes (pay-to-win), social streak pressure.

### 3.5 Daily goal, projections, weekly review
**Daily goal:** *Minimum* (default 10 min, keeps the streak) and *Target* (default 60; presets 15/30/60/120/custom); meeting Target earns the day's star. **Projection:** pace = trailing 28-day mean of tracked minutes/day (zeros included), shown after 14 days of data. Lead with the next rank's ETA, then Master; what-if slider (1/2/3/4/6 h/day = 27.4/13.7/9.1/6.8/4.6 y); band from weekly P25-P75; cap at "50+ years"; never red. Copy: "At this pace: Journeyman in 5 months, Master in 18 years, or 9 at 3 h/day. Plans change; so do paces." **Weekly review** (day configurable): 60-second card with hours vs last week, best day, top 3 nodes, planned vs actual %; prompts Keep / Drop / Try; sets next week's target (default = median of last 4 weeks).

### 3.6 Starter templates (JSON with i18n keys; each sums to 10,000 h; illustrative, not scientific)
**AI:** Math 1,000 (linear algebra 250, calculus/optimization 250, probability/statistics 300, discrete/information theory 200) | Computer Science 1,500 (programming 500, algorithms 400, systems/GPU 300, software engineering 300) | Machine Learning 2,000 | Applied projects 2,500 | Research reading/reproduction 1,000 | Data/MLOps 700 | Domain specialty 800 | Communication/teaching 500.
**Software engineer:** fundamentals 800, DS&A 700, systems 800, languages/frameworks 1,500, projects 3,000, architecture 1,000, testing/tooling 700, collaboration 500, specialty 1,000. **Language:** listening 3,000, reading 2,500, speaking 2,000, vocabulary/grammar 1,000, writing 1,000, culture 500. **Music:** technique 2,500, repertoire 3,000, theory/ear 1,500, sight-reading 1,000, performance 1,000, improv 1,000. **Drawing:** fundamentals 2,000, figure 2,000, color/light 1,500, composition 1,000, digital tools 1,000, portfolio 2,500. **Chess:** tactics 2,500, endgames 1,500, openings 1,500, strategy 1,500, games/analysis 2,500, fitness 500.

### 3.7 Guardrails and accessibility
**No:** FOMO timers, loot boxes, leaderboards at 1.0, default notifications (opt-in, at most 1/day, neutral copy), guilt copy, paid boosts, accounts, ads, telemetry (opt-in crash reports only). **Yes:** JSON/CSV export and delete, break nudge after 90 min, warning above 10 h/day. **Accessibility (WCAG 2.2 AA):** full keyboard use; screen-reader table alternative for ring and Mosaic; Reduce Motion; mute; contrast 4.5:1; color never the only signal (Okabe-Ito goal colors); UI scale 80-200%; CJK-safe line height; Atkinson Hyperlegible option (OFL, not re-checked); 24 px minimum targets.

## 4. Achievements

**Steam constraints.** New apps are capped at 100 achievements until they pass Valve's "Profile Features" threshold, and unverified apps' achievements may not count toward profile totals (Kotaku, sec.), so do not advertise profile value. Text is localizable in Steamworks and must be all-ages. *Hidden* = absent from the Community page until earned. A *progress stat* draws a bar and auto-unlocks at its unlock value; stats have Min, Max, Increment Only and Max Change. Icons up to 256x256 (sec.): generate 41 locked/unlocked pairs from one SVG medal template.

**Principles.** 41 entries (genre median 25): 11 on-ramp, 16 mid, 9 long-tail, 5 hidden. No timer-type multiplication (gogh has three separate 100 h awards). Nothing rewards marathon days or lost sleep. **Stats** (INT, Increment Only; Max Change 600 for minute stats, flush offline backlogs in chunks; deleting a goal never lowers a stat): `STAT_PEAK_GOAL_MIN` (600000), `STAT_BEST_STREAK` (1000), `STAT_DAILY_GOAL_DAYS` (30), `STAT_BENCH_HIT` (5), `STAT_WEEKLY_REVIEWS` (12), `STAT_GOALS_AT_50H` (3), `STAT_BRANCHES_LOGGED` (10).

**Hours ladder** (`HOURS_<N>`, progress stat `STAT_PEAK_GOAL_MIN` = peak verified minutes on any one mastery, unlock value N x 60). EN "Log {N} hours on a single mastery." ZH "在同一个目标上累计 {N} 小时。" Flags F2 F4.

| N | EN name | ZH name |
|---|---|---|
| 10 | Warming Up | 热身完毕 |
| 50 | Getting Serious | 动真格了 |
| 100 | The First Percent | 百分之一 |
| 200 | Rain or Shine | 风雨无阻 |
| 300 | Three Hundred Strong | 三百壮士 |
| 500 | Half a Thousand | 半千 |
| 1000 | Four Digits | 四位数 |
| 2500 | Quarter-Master | 四分之一大师 |
| 5000 | Halfway Up the Mountain | 半山腰 |
| 10000 | I Wanna Be A Master | 我想成为大师 |

**Streak ladder** (`STREAK_<N>`, progress `STAT_BEST_STREAK`). EN "Practice {N} days in a chain (Rest Tokens bridge gaps but add nothing)." ZH "连续练习 {N} 天（休息券可续链，但不计天数）。" Flags F3 F4.

| N | EN name | ZH name |
|---|---|---|
| 7 | One Full Week | 整整一周 |
| 30 | Thirty Days Strong | 三十而立 |
| 100 | Hundred-Day Flame | 百日不辍 |
| 200 | Two-Hundred-Day Flame | 二百日不辍 |
| 300 | Three-Hundred-Day Flame | 三百日不辍 |
| 365 | Once Around the Sun | 绕日一周 |
| 1000 | Thousand-Day Flame | 千日不辍 |

**Other 24** (P = progress stat; H = hidden; F1 cheap data entry, F2 idle timer, F3 clock, F4 manual/backfill).

| API name | EN | ZH | Rule | Flags |
|---|---|---|---|---|
| `FIRST_WISH` | I Wanna Be...: Create your first mastery. | 我想成为……：创建你的第一个目标。 | Root goal, title 2+ chars | F1 |
| `DAY_ONE` | Day One: Finish a 10-minute session. | 第一天：完成一次 10 分钟练习。 | First verified session 10+ min | |
| `DIVIDE_CONQUER` | Divide and Conquer: Split a goal into sub-goals. | 分而治之：把目标拆成子目标。 | User-made (non-template) node gets 2+ children | F1 |
| `OWN_YARDSTICK` | Your Own Yardstick: Set a custom benchmark. | 自订标尺：设定自己的基准线。 | Create benchmark | F1 |
| `BENCHMARK_BEATEN` | Benchmark Beaten: Reach a benchmark you set. | 达标：达成你自己设定的基准线。 | Target was 1+ h beyond hours at creation | |
| `DAILY_DOSE` | Daily Dose: Meet your daily Target. | 今日份：完成当天的每日目标。 | First day at Target (15+ min) | |
| `DEEP_DIVE` | Deep Dive: One 90-minute session, check-ins confirmed. | 深潜：90 分钟不中断，且全部确认在场。 | Session 90+ min, all prompts confirmed | F2 |
| `DAILY_GOAL_30` | Thirty Good Days: Meet Target on 30 days. | 三十个好日子：30 天达成每日目标。 | P `STAT_DAILY_GOAL_DAYS` | F4 |
| `REST_WELL` | Rest Is Part of the Plan: A Rest Token saves your chain. | 休息也是计划：休息券守住了连续练习。 | Token bridges a missed day | |
| `TREE_DEPTH_3` | Three Levels Deep: Grow a 3-level tree and log time on a leaf. | 深耕三层：培育三层目标树并在叶子上记录时间。 | Leaf at depth 3 with 30+ verified min | |
| `TREE_BRANCHES_10` | Fully Branched: Log time in 10 sub-goals of one mastery. | 枝繁叶茂：在同一目标的 10 个子目标中记录时间。 | P `STAT_BRANCHES_LOGGED`; 10 nodes with 10+ min each | |
| `PLAN_TO_MINUTE` | Plan to the Minute: Complete a block you scheduled to the minute. | 精确到分钟：完成一个精确到分钟的计划块。 | Block 10+ min, 80%+ logged within window | F1 |
| `NODE_CLEARED` | Node Cleared: Fill a sub-goal's hour budget. | 关卡通过：用满一个子目标的小时预算。 | Budget 10+ h reached by verified time | F1 |
| `ALL_ACCOUNTED` | Every Hour Accounted For: Allocate all 10,000 h to sub-goals. | 每一小时都有去处：把 10,000 小时全部分配给子目标。 | 4+ children of 100+ h summing to 10,000 | F1 |
| `MILESTONE_MAKER` | Milestone Maker: Reach 5 of your benchmarks. | 里程碑收藏家：达成 5 个自设基准线。 | P `STAT_BENCH_HIT` | |
| `AHEAD_OF_PLAN` | Ahead of Plan: Beat a benchmark before its date. | 提前完成：在目标日期前达成基准线。 | Date set 7+ days earlier | F3 |
| `LOOKING_BACK` | Looking Back: Finish a weekly review. | 回头看：完成第一次每周回顾。 | Needs 1+ h that week | |
| `TWELVE_WEEKS` | Twelve-Week Rhythm: Finish 12 weekly reviews. | 十二周复盘：完成 12 次每周回顾。 | P `STAT_WEEKLY_REVIEWS`, distinct weeks | F1 |
| `MANY_PATHS` | Many Paths: 50 h in each of 3 masteries. | 多线并进：在 3 个目标上各累计 50 小时。 | P `STAT_GOALS_AT_50H` | |
| `SECRET_FINE_PRINT` (H) | Read the Fine Print: Open the Honest Page. | 细读小字：打开"诚实页"。 | Open page | F1 |
| `SECRET_ROOSTER` (H) | Rooster's Call: A 30-minute session begun 05:00-07:00. | 闻鸡起舞：05:00-07:00 开始并练满 30 分钟。 | Local start time | F3 |
| `SECRET_NEW_YEAR` (H) | New Year, Same Practice: 10 minutes on 1 Jan or Lunar New Year. | 新年也练习：元旦或春节练习 10 分钟。 | Hard-coded Lunar New Year table | F3 |
| `SECRET_COMEBACK` (H) | Back in the Saddle: Return after 30+ days away. | 重整旗鼓：离开 30 天以上后回来练习。 | First verified session after 30-day gap | F3 |
| `SECRET_PIVOT` (H) | A Wise Pivot: Archive a 10+ h goal and start another. That is not quitting. | 及时转向：归档一个 10 小时以上的目标并开启新目标。这不叫放弃。 | Archive then create | F1 |

**Keeping them honest.** *Verified minutes* = timer, or manual entries made within 24 h (8 h per entry max). *Imported/backfilled* history counts for rank and charts but never feeds Steam stats (confirm with the developer). Daily cap 16 verified h across goals. A "Still practicing?" check-in every 90 minutes: no answer ends the session at the last confirmation. Minimums: sessions 10 min, budgets 10 h, plan blocks 10 min; template-created nodes are excluded from creation awards. Day boundaries use Steam server time when online. Expect 300 h, 300 days and 10,000 h to stay near zero unlock rates for years; say on the store page that 100% completion is a multi-year commitment.

## 5. Localization

**Data.** Steam survey Sept 2026: English 34.2%, zh-Hans 31.4%, Russian 9.1%, Spanish 4.1%, pt-BR 3.7%, German 2.5%, Japanese 2.4%, French 2.1%, Polish 1.5%, Korean 1.4%, zh-Hant 1.3%, Turkish 1.1%; Windows 95.0%, macOS 1.9%. Single months swing (Feb 2026 showed zh-Hans 54.6%, Mar 2026 22.8%); 2024 annual: zh-Hans 33.7%, English 33.5% (sec.). Share of reviews written in zh-Hans across nine comparables: 68, 64, 41, 24, 15, 14, 14, 9, 5%; Japanese 8-13% on two; Korean 28% on one.

**Plan.** 1.0: **English + zh-Hans**, both fully native-quality (Steam store page, capsule text, achievements localized in Steamworks). Fast-follow within about 3 months: zh-Hant (OpenCC draft + review), Japanese, Korean; then Russian, Spanish, pt-BR, German, French, Turkish. Engineering: i18next with ICU plurals, `Intl` for dates and numbers, no string concatenation, pseudo-localization test, CJK fonts bundled.

**Tone.** *EN:* dry, warm, self-aware, second person ("Nice. Ten minutes closer to ten thousand hours."); no hustle slang ("grind", "crush it"). *ZH:* relaxed and restrained, informal 你, no 鸡汤 or 成功学 preaching, no 内卷 pressure; 休息券 is a selling point. Rank-up ZH: "晋升：驾轻就熟。500 小时，实打实的功夫。" Return ZH: "欢迎回来。你的最长连续记录（42 天）依然是你的。" Later languages keep the same voice (polite-casual in ja/ko); translate idioms by meaning.

**AI disclosure.** Valve's Content Survey lists "artwork, sound, narrative, localization"; if shipped strings, art or audio are AI-made, disclose. Code assistants and efficiency tools are exempt.

## 6. Pricing and business

**Price.** Comparables cluster at $4.99, $7.99-9.99 and $11.99 (leaders). Launch at **$9.99** (about 15-20% off in launch week). Regional: Steam's CNY ladder in comparables is $7.99 = 33 yuan, $11.99 = 39-45 yuan, so use about 33-38 yuan. **DLC (cosmetic only, never touches hours, streaks or achievements):** theme packs $2.99 (Pixel Dojo, Ink Wash 水墨, Midnight Library), Soundscapes $2.99, Supporter Pack $4.99. Promise free core updates in writing; DLC creep is the leader's most-cited complaint. Never sell freezes, boosts, XP or templates that unlock mechanics.

**Demo.** Separate demo app: all views, 1 mastery, 3 tree levels, 25 tracked hours, export file that imports into the full game, wishlist button on the limit screen. Prefer the permanent demo plus seasonal sales (New Year, back-to-school, exam seasons) over free weekends.

**Calendar (Steamworks docs).** $100 fee per app (recoupable after $1,000 revenue), 21 days from payment to earliest release, tax/bank verification 10-15 business days, Coming Soon page live 2+ weeks, reviews 1-5 days. Next Fest needs a public store page and a playable demo, each game appears in only one fest, and release must follow the fest. **22 Feb-1 Mar 2027:** register by 10 Jan, press-preview items by 25 Jan, everything by 8 Feb. **14-21 Jun 2027:** register by 25 Apr (sec.). Wishlist heuristics (sec.): about 7k risky, 10k healthy, day-one conversion near 12%; for utility demos most wishlists come from people who never play the demo, so store page and trailer matter most.

**Beats.** Pay the fee now; Coming Soon page with trailer (rank-up, tree growth, Mosaic) 3-4 months out; Discord with a "Show your tree" channel; Chinese channels (Bilibili self-study creators, Xiaohongshu, Zhihu, Weibo); English study-with-me creators on YouTube/TikTok (cozy creators beat streamers in this genre, OP) and skill subreddits with genuine participation; Next Fest; launch 4-8 weeks later.

## 7. Art and audio without an artist or composer

**Direction: "paper and ink dojo".** Warm paper/charcoal themes, ink-wash gradients, SVG `feTurbulence` grain, user goal colors from the Okabe-Ito palette. Everything procedural: L-system bonsai, parametric rank sigils (petals, rings, gems grow with rank), Mosaic, auto-generated achievement icons and capsule art from the same renderer. Avoid WebGL (battery); use CSS/SVG/Canvas and `motion`. No mascot at 1.0 (the tree is the character).

| Need | Source | License and how verified |
|---|---|---|
| Latin UI + timers | Inter, JetBrains Mono (tabular numerals) via @fontsource | OFL-1.1 (npm) |
| Simplified Chinese UI | Noto Sans SC via @fontsource-variable/noto-sans-sc 5.3.0 (about 4.9 MB unpacked); Noto Serif SC | OFL-1.1 (npm); self-host, never the Google CDN |
| Chinese display / journal | LXGW WenKai (WenKai Lite for embedding) | OFL-1.1; README allows embedding, forbids selling the font file |
| Pixel theme DLC | Fusion Pixel Font, Ark Pixel Font (cover Simplified Chinese) | Fonts OFL-1.1 (repo code MIT) |
| **Avoid** | Zpix | $1,000 per commercial product (README) |
| Icons | Lucide (ISC), Phosphor (MIT), Tabler (MIT) | LICENSE file / GitHub SPDX |
| UI SFX, stingers | ZzFX 1.4.0 (procedural, 30 KB); Kenney Music Jingles (85 files), Interface and Impact Sounds | MIT (npm); CC0, no attribution (kenney.nl/support) |
| Big SFX library (optional) | Sonniss GDC Game Audio Bundle | Royalty-free commercial, no attribution; no standalone resale; no AI/ML training (sonniss.com) |
| Music | 1.0: generative ambient (Tone.js 15.1.22 MIT; pads, rain and brown noise via Web Audio) + CC0 samples (VCSL, SPDX CC0-1.0). Later: licensed lo-fi album | Fallback Kevin MacLeod CC BY 4.0 with credit (known, not re-checked) |

Ship `OFL.txt` and notices in `/licenses` plus a Credits screen. Subsetting makes a modified font: check Reserved Font Name clauses. Default audio: UI sounds on, ambient off.

## 8. MVP vs post-launch

| Tier | Scope |
|---|---|
| **P0 (1.0)** | Goal tree (outline editor + bonsai graph, budgets, minute plan blocks); timer (stopwatch, countdown, tray/mini window, global hotkey, crash-safe autosave, pause on sleep) and manual log with source flag (timer/manual/imported); daily Minimum/Target; streak with Rest Tokens and Vacation; 12 ranks and ceremonies; benchmarks; projections; weekly review; Hour Mosaic; 41 achievements with stats, own toast, offline queue, mock Steam adapter; EN + zh-Hans; 6 templates; 3 themes; accessibility basics; Steam Cloud, JSON/CSV export/import; free demo |
| **P1 (0-3 months)** | zh-Hant, ja, ko, then ru/es/pt-BR/de/fr/tr; more templates; sunburst/treemap view; Mastery Card PNG; calendar heatmap; deliberate-practice analytics; opt-in reminders; pomodoro intervals; theme/sound DLC; generative ambient; Rich Presence; cards if the profile threshold is met |
| **P2 (later)** | Workshop template sharing; graph drag-reparenting; personal reward shop; optional friends view; opt-in AI tree suggestions |
| **Never** | Leaderboards, paid freezes/boosts, loot boxes, forced accounts, ads |

## 9. Risks, open decisions, architecture handoff

1. Confirm: imported hours move rank but not Steam achievements.
2. Name and trademark check; subtitle in store listing.
3. Own toasts for achievements; verify overlay behavior on Windows and macOS builds.
4. Performance is a feature: idle CPU under 1%, RAM under 300 MB (Electron baseline is the risk); throttle when hidden.
5. Lunar New Year: Node 26 ICU says 2027-02-07, the official date is 2027-02-06; hard-code a table.
6. macOS is 1.9% of Steam: ship universal, no mac-specific marketing.
7. **Data-model invariants:** `TimeEntry{source, start, end, goalId}` is an immutable log; stats, ranks, streaks and achievements are pure functions of the log plus settings, so they can be tested headlessly against a mock Steam adapter. Root budget fixed at 600,000 min; child budgets at most the parent. Ranks, achievements and templates are data files, not code. Time uses wall clock, monotonic clock and Steam server time.

## Sources

Steamworks docs: partner.steamgames.com/doc/features/achievements, /doc/api/ISteamUtils, /doc/gettingstarted/onboarding, /doc/gettingstarted/contentsurvey, /doc/marketing/upcoming_events/nextfest/2026october and /feb_2027. Steam store, review and community-stats endpoints (queried 2026-10-04) and store.steampowered.com/hwsurvey. opgamemarketing.substack.com/p/the-rise-of-productivity-games-on; lennysnewsletter.com/p/how-duolingo-reignited-user-growth; salon.com (Ericsson 2016); doi.org/10.1037/0033-295X.100.3.363; doi.org/10.1002/ejsp.674; journals.sagepub.com/doi/abs/10.1177/0956797614535810; kotaku.com (achievement limits). kenney.nl/support; sonniss.com/gameaudiogdc; github.com/lxgw/LxgwWenKai, TakWolf/fusion-pixel-font, SolidZORO/zpix-pixel-font, sgossner/VCSL. Off-Steam pricing via web search (sec.).

**Unconfirmed:** Next Fest June 2027 deadline; wishlist benchmarks; 256x256 icon size; Kotaku-reported profile rules; Kevin MacLeod, Atkinson and Okabe-Ito licensing; macOS overlay behavior; trademark status; native review of all Chinese copy (AI-written, needs the developer's edit).
