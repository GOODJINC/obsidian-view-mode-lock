# View Mode Lock

[English](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/README.md) · [한국어](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/README.ko.md) · **简体中文**

[![Release](https://img.shields.io/github/v/release/GOODJINC/obsidian-view-mode-lock)](https://github.com/GOODJINC/obsidian-view-mode-lock/releases/latest) [![Obsidian downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24%5B%27view-mode-lock%27%5D.downloads&label=Obsidian%20downloads&color=7c3aed)](https://community.obsidian.md/plugins/view-mode-lock) [![MIT](https://img.shields.io/github/license/GOODJINC/obsidian-view-mode-lock)](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/LICENSE)

在 Obsidian 中，用**阅读视图**打开仪表盘，用**实时预览**撰写草稿，用**源码模式**编辑模板。你可以持续锁定视图，也可以仅在打开笔记时应用指定模式。

[**在 Obsidian 中安装**](https://community.obsidian.md/plugins/view-mode-lock) · [更新日志](https://github.com/GOODJINC/obsidian-view-mode-lock/releases/latest) · [反馈问题](https://github.com/GOODJINC/obsidian-view-mode-lock/issues)

支持桌面端、平板电脑和手机上的 Obsidian 1.8.7 及以上版本。界面跟随 Obsidian 的语言设置，支持简体中文、韩语和英语。其他语言默认显示英语。

## 为仪表盘文件夹创建第一条规则

1. 在 Obsidian 的第三方插件设置中安装并启用 **View Mode Lock**。
2. 打开 **设置 → View Mode Lock**。首次安装时规则列表为空。
3. 点击**锁定规则**旁的 **+**，选择**文件夹**和**阅读视图**，再指定仪表盘所在的文件夹。
4. 打开该文件夹中的笔记。如果偶尔需要编辑，开启 **默认规则 → 仅打开时应用**，即可在打开笔记后手动切换视图。

默认情况下，插件会持续锁定指定的视图模式。此功能不会限制文件的写入权限。在同一标签页中切换到未锁定的笔记时，只有当前视图仍处于插件设置的模式，才会恢复之前的模式。

## 规则示例

插件从上到下应用第一条匹配的已启用规则。请把特殊情况放在通用规则之前。

| 顺序 | 条件 | 视图模式 |
| --- | --- | --- |
| 1 | 标签 `#草稿` | 实时预览 |
| 2 | 属性 `状态` 的值为 `已发布` | 阅读视图 |
| 3 | 文件夹 `模板` | 源码模式 |

例如，`模板` 文件夹中带有 `#草稿` 标签的笔记会按第一条规则以实时预览打开。文件夹规则包含子文件夹。输入标签时可省略 `#`。插件会根据当前仓库的内容提供输入建议，未填写的默认文件夹规则不会保存。

### 哪项设置优先？

1. **设备行为** — 可分别设置桌面端、平板电脑和手机。选择**始终使用阅读视图**后，即使启用**仅打开时应用**，也会持续锁定阅读视图。**禁用锁定**会跳过所有锁定。选择**遵循现有规则**后，将按以下顺序判断。
2. **单篇笔记设置** — 如果笔记属性中包含支持的值，优先应用该值。
3. **锁定规则** — 应用列表中第一条匹配的规则。
4. **锁定所有 Markdown 笔记** — 若以上设置均不适用，则使用阅读视图。关闭此选项后，未匹配的笔记可自由切换视图。

## 为单篇笔记设置例外

在笔记顶部添加以下属性。如果已有属性区，只需在其中添加中间一行。

```yaml
---
view-mode-lock: "off"
---
```

| 属性值 | 效果 |
| --- | --- |
| `reading` | 阅读视图 |
| `live-preview` | 实时预览 |
| `source` | 源码模式 |
| `off` | 跳过常规规则和全局锁定 |

删除该属性即可重新遵循规则。可在**单篇笔记覆盖属性**中更改属性名。建议使用专用属性。笔记锁定命令不会覆盖无法识别的值，但可能修改上表中的值。

## 命令与快捷键

- **切换当前笔记的视图锁定**：如果规则指定阅读视图，则写入 `off`，否则写入 `reading`。
- **切换全局阅读视图锁定**：开启或关闭默认阅读锁定。

设备设置仍然优先。默认未分配快捷键，可在 **设置 → 快捷键** 中自行设置。

## 手动安装

从[最新版本](https://github.com/GOODJINC/obsidian-view-mode-lock/releases/latest)下载 `main.js`、`manifest.json` 和 `styles.css`，复制到仓库的 `.obsidian/plugins/view-mode-lock/` 文件夹中。重新加载 Obsidian 并启用插件。升级时请保留存有原设置的 `data.json`。

## 开发

```bash
npm ci
npm test
npm run build
npm run lint
```

[MIT](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/LICENSE) © 2026 GOODJINC
