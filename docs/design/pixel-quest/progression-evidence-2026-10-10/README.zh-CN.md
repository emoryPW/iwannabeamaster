# 高段位与热力图：证据说明（2026-10-10）

区分两类画面：生产画面（来自实际生产代码）与示意原型（独立动画预览，不是生产美术的证明）。

## 生产画面

- ![高段位礼装](high-ranks.png)：实际 MasteryPortrait，使用类型化 demo 夹具，图中标注为标签；展示登峰造极（7500 小时）、出神入化（9000 小时）、大师（10000 小时）。
- ![统计页 demo（中文）](stats-demo-zh-CN.png)：实际 Electron demo，固定 now 为 2026-10-05T14:20:00Z，时区 UTC+0；先按键盘 ArrowLeft，再按普通 Tab。
- ![统计页 demo（可读性）](stats-demo-readable-zh-CN.png)：同一 demo，点击 listbox 后按 ArrowLeft，没有按 Tab。
- ![大师 Tight 布局](master-tight-layout.png)：实际生产 Stage，渲染在诊断用 MD 对话框包装内，960x640、grain 3；不是真实玩家的大师事件。检查结果：舞台 630px 适配约 756 的内容，数字 72 方形可见。不代表任何历史或未持久化的虚构用户进度。

## 示意原型

- [独立动画预览](../progression-preview/index.html)：示意性的原型，计数是模拟的五材质预览，没有真实重复计数、存档、新 Steam ID 或共享类型变更。Artifact 发布失败（当前会话为 ANTHROPIC_AUTH_TOKEN，非 claude.ai 登录），所以无在线 URL，请本地打开。

## 未验证

真实 Windows、IME、实时 Steam、签名；没有实测空闲 GUI CPU。
