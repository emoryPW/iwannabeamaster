# 角色外貌与挂件：证据说明（2026-10-10）

## 功能（与代码一致）

- 免费外貌：脸型 6 种、发型 4 种、肤色 3 种，共 72 种组合。默认：柔和脸、侧分发、暖调肤色；挂件默认为无。
- 挂件：7 种加“无”。累计所需点数 0/1/3/7/14/30/60（“无”和布结为 0），只用于解锁，不扣点。
- 点数规则：按每条记录保存的时区和当前设置的练习日开始时刻（默认4:00）分日；同一游戏练习日、跨专精的合格已保存full练习秒数相加，合计达到900秒（15分钟）计1credit。单条记录不必满15分钟。休息券、baseline和import/progress-only不增加合格时间。每个不同练习日只计一次。
- 没有单条记录门槛，没有新的最高水位计数，没有现金，也不声称点数永久：编辑、删除记录或合并 eligible JSON 都可能重新计算。导入模式、CSV progress-only、baseline、休息券不产生合格时间。
- 未知挂件 id 会被规范化；已保存但被锁定的选择保留，实际生效为无；“清除为无”已修复。保存失败如实提示。
- 数据：DevicePrefs 新增 4 个本地外貌字段，向后兼容，schema 补默认值，不加入 defaults 补丁；不改 gameSaveData 格式，没有计数器或货币。原有核心小时、段位、连续天数、计时器、Steam 均未改动。界面保存为设备本地。

## 图片（均存在，主线已逐张读取）

- ![脸型与挂件](faces-and-accessories.png)：真实生产的原创精灵图库。
- ![设置页角色](settings-character-demo.png)：实际 Electron，1280x800，grain 1，中文，选择明朗（bright）脸型；仍为深色像素皮肤。
- ![紧凑布局](settings-character-tight-demo.png)：实际960×640，grain 2，Tight＋Short；正常点击平静（calm）脸型按钮成功，无遮挡。
- ![挂件目录](settings-accessories-demo.png)：实际 1280 宽的礼品目录，水晶星为预览，未购买。

均为 DemoWorld 的模拟 Steam，固定 now 为 2026-10-05T14:20:00Z，时区 UTC+0；不声称任何真实用户进度。

## 预览页

脸型与点数数据由生成器从真实网格生成；页面使用 UTF-8 charset 与 viewport，位于最前 1024 字节内。Chromium 断言 UTF-8、h1 为中文、段位脚本为 Master。做过一次桌面 1024 与手机 400 的查看并交互（脸型、发型、模拟第 1 天、叶针装备），无控制台错误，中文显示正确。本地 HTML，没有在线 Artifact 或发布 URL，认证未改动；不声称检查过原生 Safari 编码（不是自动化的 Safari）。图片说明中的名称与实际 JSON 对齐，没有编造阈值或日规则。

## 修复记录

Tight与Short同时生效时，横向导航父容器错误继承通用Short侧栏的bottom/overflow，透明区域延伸到main而拦截点击。修复将通用Short侧栏规则排除Tight，并将Tight＋Short主区top 48→56。E2E撤销CSS修复必失败，修复后常规点击通过。另有 Tight、中文、200% 缩放的真实点击回归。

早先一次默认全量失败于一个已存在的双花园 AXE 5 秒用例：规划者与执行者保留完整的 371 格单一 AXE，仅把 dual symbol-isolation 夹具改为 14 格乘 2、含全部 5 级，并加上每个 href 对应自身 symbol 的断言；没有跳过、超时、配置或规则豁免。4 worker 诊断全量也通过。

## 验证

- 默认全量：215 个文件，2850 通过、4 跳过；49 个真实 Electron E2E 全部通过（含脸型持久化、锁定装备、Tight 中文 200% 真实点击）。
- 全新通过：typecheck、lint、build、selftest 1810ms、build:check、i18n、生成器新鲜度。
- 覆盖率（行/分支）：shared 98.91/98.37，core views 100/88.54，persistence 96.4/83.55，settings 94.22/85.71，skins 95.79/89.54。
- core perf 4 个测试与 TZ 每时区 478 项通过，但那是最后一次仅 shell CSS 修复之前。
- 构建仍有已知的大 chunk、静态/动态导入警告。

## 未验证与边界

实时 Steam、真实 Windows、IME、签名、空闲 GUI CPU 未验证。没有消费钱包、随机抽取、现金交易或练习数据加成；控件仅用已有 CSS。外部参考只借鉴原则（Stardew、CrossCode 官方页），没有拷贝素材，来源 URL 保留在 CHARACTER-CREDITS.zh-CN.md。不声称全部 R6 已完成。无提交、推送、配置修改。
