# R5x 前的真实应用截图

这是 2026-10-09 本轮编码前生成并实际查看的基线，不是修补后的验收材料。

- `before-settings.png`：1280×800，grain 1，zh-CN；从首页点击设置后等待 800 ms，确认导航后的 lazy route 已显示。
- `before-compact.png`：960×640，grain 2，zh-CN；文件名保留初次捕获的名称，但实际为 **Tight** 布局。可见连续练习 HUD 超出右侧，底部缺少可见的暂停/停止/选项入口。这正是 R5x 要修补的范围。

二者使用 demo、`now=2026-10-05T14:20:00Z`、`tz=0`。对应源码树快照为 `bec249c011f75d12b4d6d5d25f3302ba4d8b82a1`。

本轮中途发现的布局失败证据也保留在这里，均为历史诊断，**不是最终验收图**：

- `medium-goals-before-fix.{png,json}`：960×640、grain 1、en。目标筹码曾出现纵向 61>56、rank 横向 72>56。
- `compact-rail-before-fix.{png,json}`：1280×800、grain 2、en。展示尚未约束外框的 Compact 导航及被错误 SVG 选择器影响的火焰，JSON 保留当时几何。
- `compact-resume-before-fix.{png,json}`：暂停状态的英文 Resume 曾发生 74>64 横向裁切；后来仅扩大相应控制槽位，未缩写或隐藏标签。

最终通过材料放在 CP2 的 `R5x/` 目录，不以这里的失败图判定当前实现。
