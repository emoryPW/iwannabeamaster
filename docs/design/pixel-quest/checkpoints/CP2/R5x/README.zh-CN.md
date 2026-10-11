# CP2：R5x 收尾材料

这是实际 Electron 窗口的 72 张 PNG 与逐图 JSON 几何记录。时间固定为 `2026-10-05T14:20:00Z`，时区偏移 0，使用 demo 与 mock Steam；不是 Steam 客户端实测或 Windows 真机实测。

## 推荐先看

- [中文 Full 首页](matrix-home-1280x800-g1-zh-CN.png)
- [中文 Medium 首页](matrix-home-960x640-g1-zh-CN.png)
- [中文 Compact 练习选项](extra-compact-options-open-zh-CN.png)
- [中文 Tight 练习选项](extra-tight-options-open-zh-CN.png)
- [英文暂停与完整 Resume](extra-compact-timer-paused-en.png)
- [中文 Readable 首页与 Today](extra-readable-home-1280x800-zh-CN.png)
- [Windows 150% 等效 DPR 1.5 中文整屏](dpr-home-1280x800-dpr1_5-zh-CN.png)
- [Windows 125% 等效 DPR 1.25 中文整屏](dpr-home-1280x800-dpr1_25-zh-CN.png)

## 覆盖范围

| 文件前缀 | 数量 | 内容 |
|---|---:|---|
| `matrix-` | 32 | 首页、目标详情、成就、设置；1280×800/960×640；grain 1/2；en/zh-CN |
| `dpr-` | 8 | 首页/成就；DPR 1.25/1.5；en/zh-CN；物理 PNG 分别为 1600×1000、1920×1200 |
| `extra-` | 16 | 导航 focus/hover 提示、Compact/Tight 面板、运行/暂停、Readable 中英文 |
| `kit-scale-` | 16 | HUD 与 bar 裁剪样张；1、1.25、1.5、2 档；en/zh-CN |

Kit 样张是明确标注的 CSS 人工缩放，用来检查边框/字体；它们不是 grain 引擎的真实系统缩放结果。DPR 整屏图才是物理尺寸验证。

页面主体仍是 R6/R7 之前的旧布局。这份材料验证新 shell 与计时条，不代表 17 个页面改版已经完成。旧主体在窄窗中换行或滚动不作为本批新增缺陷。

## 当前已验证

- `verify`（typecheck、lint、单元测试、build、selftest）、i18n 与 icons/frames freshness 通过。
- 单元测试：202 文件，2704 项通过，4 项跳过。
- 端到端：45 项通过，包括中英文各档布局、Readable 100%/125%、Master 文本、可访问按钮名称、内部导航滚动、DPR 启动与 today/bar 碰撞。
- 核心 performance：2 文件、4 项通过。
- 每张 PNG 均生成后实际查看。逐图 JSON 保留实际 tier、尺寸、数量、边界、字段状态；普通应用图通过严格 capture 检查，Today 可见时额外检查其 bottom 不超过 bar 的 y。
- 最后中文 Readable 1280×800 的 Today bottom=696、bonus 完整可见、bar top=704；此前 bottom=718 的重叠已消失，菜单改为内部滚动。

JSON 的绝对 `pngPath` / `jsonPath` 记录原始临时捕获位置，用作来源记录；查看本目录中的同名文件即可。`summary.json` 列出全部 72 张。

## 仍须用户确认的 CP2 设计判断

文字与数字是否足够清楚、像素颗粒是否合适、Windows 150% 的 Medium 布局是否接受，以及 D6“段位与等级”的文案。Medium Master 的文本以真实段位名呈现，完整 Top rank 含义保留在 title/aria，可在本检查点确认视觉措辞。

真实 Windows 显示/IME、Steam 客户端、签名与包装仍未验证。没有据此批准 CP2、进入 R6 或新皮肤，也没有提交或推送代码。修补前及失败诊断图在相邻 `R5x-before/`，不可作为当前验收图。
