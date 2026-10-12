# 中文文案复核报告（2026-10-12）

流程：Opus 5.5（medium）逐命名空间审计 -> 每条被选中的文案单独交给 Gemini 3.8 Flash high（reasoning_effort=xhigh）翻译 -> 再单独交给 Opus 5.5（medium）核对语义、占位符与自然度 -> 通过才写入。占位符另有脚本机械校验；被驳回的条目带反馈重试，最多 2 次，仍不过则保留原文。

- 共享与皮肤 JSON（25 个命名空间）：审计 1287 条，选中 138 条，已改 116 条，核对后无需改 10 条，驳回保留原文 1 条，11 条为中文不用的复数形式（已删除）。
- 代码内硬编码中文（成就、段位、区域、模板、演示数据、商店页）：审计 276 条，选中 32 条，已改 29 条，无需改 3 条，驳回 0 条。
- 逐条记录（原文、候选、核对意见、模型、源文哈希）：`copy-review.json`、`copy-review-extra.json`。
- 脚本：`scripts/copy-review.mjs`、`scripts/copy-review-extra.mjs`、`scripts/copy-recheck.mjs`（`--dry` 不写任何文件）。
- 新手向调整：目标与徽章档位、等级与段位分开表述；不暗示“保证精通”。像素原版美术未改动。

## 复核补充（2026-10-12，复检）

- 现状计数：共享与皮肤 JSON 审计 1287 条（选中 138：已改 116、无需改 10、驳回保留原文 1、不用的复数形式已删除 11；未选中 1149）；硬编码中文与商店页审计 276 条（选中 32：已改 29、无需改 3；未选中 244）。已改共 145 条。“约 1563 条”是上面两个数字之和（1287 + 276）。
- 孤儿检查：145 条已改文案，每一条的当前文本都等于 `copy-review*.json` 中某次被 Opus 批准的 Gemini 候选；没有孤儿改动。
- 全量新复检：`scripts/copy-recheck.mjs` 对这 145 条当前文本逐条重新调用 Opus 5.5（medium），每条记录绑定英文原文、键或源码位置、当前中文，并在检查时计算 `bindHash`，写入 `copy-recheck.json`。文本一变，哈希对不上，复检就算作废。
- 复检发现 9 条语义问题（四条“计入 Steam”被擅自加了“成就”、`pausedSleep` 把“睡眠”写成“休眠”、“经验小时”与“点经验”混淆、`CROSS_MASTERY` 丢了主语、`scaleSmall` 语义偏窄、浮世绘站名 Cloud Pass 的“岭”不表示关隘；其中 `honest.credit.progressOnly` 修了两轮）。每条都按“Gemini 3.8 Flash high（xhigh）只改这一条 -> Opus 5.5 medium 只查这一条 -> 通过才写入”的流程改正，新的候选作为新尝试追加在原记录里（`origin: recheck-correction`），原 Gemini 回应一字未动。修正后全部 145 条复检通过。
- 源文哈希的出处：旧记录里的 `hash` 字段是事后用记录的旧文本补算的，不是当时留下的证据，已逐条标注 `hashProvenance`（“backfilled-after-the-fact … not contemporaneous evidence”）；今后由脚本在运行时写入的哈希标 `live`。我们不据此声称有当时的证据，证据以原始 Gemini 候选记录与本次复检为准。
- `--dry` 现在确实不写任何文件（语言文件和记录文件都不写），由 `tests/scripts/copy-review-dry.test.ts` 用临时目录和模拟网关验证；脚本在批准后先落记录再写语言文件，中途中断后再运行会识别“语言文件已是已批准候选”并补记，而不是重新翻译。
- 段位名称（Expert=专家、Master=大师等）是对应小时门槛的游戏内称号，按英文原词直译；“实话实说”页已说明段位只是固定小时数的标记，商店页写明一万小时不保证成为大师。
- 复检使用的模型：claude-opus-5-5（medium）。纠正使用：gemini-3.8-flash-high（reasoning_effort=xhigh）。记录里不含任何令牌。

## 二次纠正（2026-10-12，字体、术语、段位、断点续跑）

- 字体：两个字符收集器（`docs/design/pixel-quest/tools/collect-chars.mjs`、`tests/skins/collectChars.ts`）漏掉了 `src/shared/regions.ts`（段位轨道显示区域名），四套 CJK 子集缺 20 多个汉字（镇村城庄铁匠铺湖林堡桥殿塔盔帽杖盾冠等）。现在两者都遍历 `src/shared` 与 `src/core` 下全部非测试 TS 源码，并新增 `tests/skins/fonts.cmap.test.ts`：直接读 WOFF2 的 cmap 断言真实覆盖（含植入汉字回归、两个收集器一致性、像素字体 Fusion Pixel 覆盖，像素字体文件未改动）。四套子集已用原脚本和固定版本的 LXGW 文楷（v1.522，`/tmp/cr/lxgw-dl`）重新生成，既有字形轮廓不变。
- 产品名：设置里的开关名恢复为作者命名的“炫彩模式”，描述仍写“金属光泽的轮廓”。
- Steam 术语：英文是泛称的 “Counts for Steam / not for Steam”，中文统一为“计入 Steam / 不计入 Steam”，不再缩窄成“成就”；只有英文明说 “Steam achievement(s)” 的句子才写“Steam 成就”；英文 “credited time” 在成就句子里写“计入 Steam 的时间”。共改 9 条本地化文案和 1 条代码内文案，逐条走“Gemini 3.8 Flash high（xhigh）-> Opus 5.5 medium -> 写入”。
- 段位阶梯：整条阶梯（12 档英文、小时门槛、原中文）整体交给 Gemini，再由 Opus 整体复核，两轮修订后统一为平实的人物称号并保持由低到高：新手、探路者、入门者、学徒、熟手、工匠、能手、行家、专家、妙手、名家、大师。档位、门槛、英文均未改；最终整条阶梯复核记录见 `rank-ladder.json`（Opus 5.5 medium，通过）。段位只是游戏内称号，不是认证。
- 断点续跑：`scripts/lib/copy-txn.mjs` 统一事务：先落记录（意图 `apply:{from,to}` + 已批准候选），再原子写入语言文件或源码行，最后把记录改为 `changed`。重启时只看当前文本：等于旧文本则补写，等于候选则补记录，二者都不是则标 `stale` 并拒绝覆盖。续跑不调用任何模型。测试 `tests/scripts/copy-review-resume.test.ts` 在每个写入边界注入崩溃（`COPY_CRASH_AT`）并重启验证。
- 计数诚实：审计之后新增或重做的条目（`origin: post-review-correction`，或原来“未选中”的段位行）单独统计（`correctionsOutsideAudit`、`changedFromNotSelected`），不改变“审计 / 选中 / 未选中”数字。旧哈希仍标“事后补算，不是当时的证据”，新增候选带运行时写入的 `sourceHash`（`live`）。
- 复检：只对新改动的条目重新调用 Opus（绑定当前文本哈希），原有 145 条记录未重跑；现在共 153 条已改文案全部通过，无孤儿改动。
