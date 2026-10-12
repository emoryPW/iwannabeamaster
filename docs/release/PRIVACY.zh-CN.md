# 隐私说明（简体中文）

> 草稿：开发者名称由所有者确认；如果 Steamworks 要求提供隐私政策网址，由所有者托管本页（见 docs/release/HANDOFF.md）。英文版是 `PRIVACY.md`。两个版本都与游戏内“坦白页”（`honest.json` 的 `privacy` 一节）一致。简体中文文本尚未经母语者校对。

**《我想成为大师》** 把你的练习数据保存在你自己的电脑上。

## 游戏收集什么

什么都不收集。没有账号，不需要登录，没有数据统计，没有崩溃上报，也没有广告。开发者不会从游戏收到任何数据。

## 网络使用

游戏自身不发起任何网络连接。唯一的对外联系是 Steam，经由你本来就在运行的 Steam 客户端：

- Steam 运行时，游戏会告诉 Steam 你解锁了哪些成就，以及背后的几个累计数字（最长连续天数、练习天数等共五项）。Steam 按自己的隐私政策处理这些信息。
- 如果你的账号和本游戏都开启了 Steam 云存档，Steam 会在你自己的多台电脑之间复制存档文件。
- 只有当你点击链接时，游戏才会在你的默认浏览器中打开网页，并且只限 `store.steampowered.com` 或 `steamcommunity.com`。
- 没有 Steam 时，游戏以离线模式启动，功能照常，只是没有成就和云存档。

## 保存在你电脑上的内容

游戏文件夹是应用数据目录中的 `IWannaBeAMaster`：

| 内容                                                    | Windows                              | macOS                                                    |
| ------------------------------------------------------- | ------------------------------------ | -------------------------------------------------------- |
| 存档（`saves/save-*.json`：目标、练习记录、备注、设置） | `%APPDATA%\IWannaBeAMaster\saves`    | `~/Library/Application Support/IWannaBeAMaster/saves`    |
| 自动备份（`backups/`）与损坏文件副本（`corrupt/`）      | `%APPDATA%\IWannaBeAMaster\`         | `~/Library/Application Support/IWannaBeAMaster/`         |
| 日志（`logs/app.log`，三个轮换文件，每个约 1 MB）       | `%APPDATA%\IWannaBeAMaster\logs`     | `~/Library/Application Support/IWannaBeAMaster/logs`     |
| 浏览器引擎缓存（`chromium/`）                           | `%APPDATA%\IWannaBeAMaster\chromium` | `~/Library/Application Support/IWannaBeAMaster/chromium` |

日志只记录技术性信息（例如某个文件读取失败），保存在你的电脑上。“关于”页有一个按钮可以打开该文件夹，方便你在反馈问题时附上日志。

## Steam 云存档副本

只同步存档文件（`save-*.json`），存放在本游戏的 Steam 云文件夹中。你可以在 Steam 客户端里为本游戏关闭云存档（右键游戏，属性，通用）。

## 你的数据由你掌控

- **导出：** 设置中的“数据”可导出完整存档（JSON），或导出练习记录和目标（CSV）。
- **删除：** 先退出游戏，再删除上表中的 `IWannaBeAMaster` 文件夹。若也要删除 Steam 云端副本，请在 Steam 中为本游戏关闭云存档，并在你的 Steam 账号的云存储页面删除对应的远程文件。已解锁的成就属于你的 Steam 账号，游戏无法重置它们。
- 在 Steam 中**卸载**游戏不会删除上述文件夹，需要手动删除。

## 儿童与联系方式

游戏没有在线功能、没有聊天，也没有购买。隐私问题的联系方式：[所有者：发售前填写支持邮箱或 Steam 社区中心链接]。
