# View Mode Lock

**English** · [한국어](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/README.ko.md) · [简体中文](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/README.zh-CN.md)

[![Release](https://img.shields.io/github/v/release/GOODJINC/obsidian-view-mode-lock)](https://github.com/GOODJINC/obsidian-view-mode-lock/releases/latest) [![Obsidian downloads](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fraw.githubusercontent.com%2Fobsidianmd%2Fobsidian-releases%2Fmaster%2Fcommunity-plugin-stats.json&query=%24%5B%27view-mode-lock%27%5D.downloads&label=Obsidian%20downloads&color=7c3aed)](https://community.obsidian.md/plugins/view-mode-lock) [![MIT](https://img.shields.io/github/license/GOODJINC/obsidian-view-mode-lock)](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/LICENSE)

Choose how Markdown notes open in Obsidian. Keep a dashboard in **Reading**, write drafts in **Live Preview**, or open templates in **Source**. Lock the mode or apply it only when a note opens.

[**Install via Obsidian**](https://community.obsidian.md/plugins/view-mode-lock) · [Release notes](https://github.com/GOODJINC/obsidian-view-mode-lock/releases/latest) · [Report an issue](https://github.com/GOODJINC/obsidian-view-mode-lock/issues)

Requires Obsidian 1.8.7 or later on desktop, tablet or phone. The interface follows Obsidian’s language setting and supports English, Korean and Simplified Chinese. Other languages use English.

## Try it with a dashboard

1. Install and enable **View Mode Lock** under **Settings → Community plugins**.
2. Open **Settings → View Mode Lock**. A fresh install has no rules.
3. Click **+** beside **Lock rules**, choose **Folder** and **Reading**, then select your dashboard folder.
4. Open a note in that folder. To edit occasionally, turn on **Default rules → Apply on open only**. You can then switch modes manually until you leave the note.

By default, the plugin keeps the selected mode active. It controls the view, not file permissions. When you navigate to an unlocked note in the same tab, it restores the previous mode if its own change is still active.

## How rules work

The first matching enabled rule wins. Put specific exceptions before broader rules. For example, use these rules in this order.

| Order | Condition | Mode |
| --- | --- | --- |
| 1 | Tag `#draft` | Live Preview |
| 2 | Property `status` equals `published` | Reading |
| 3 | Folder `Templates` | Source |

A template tagged `#draft` opens in Live Preview. Folder rules include subfolders. Tags work with or without `#`. Suggestions come from the vault. Untouched blank folder rules are discarded.

### Which setting wins?

1. **Device behavior** — choose separately for desktop, tablet and phone. **Always use Reading view** enforces Reading even with **Apply on open only** enabled. **Disable locking** skips all locks. **Follow existing rules** continues below.
2. **Note-level override** — a recognized property value overrides the rules below.
3. **Lock rules** — the first match in the list.
4. **Lock all Markdown notes** — use Reading if nothing above applies. When off, unmatched notes are free to switch modes.

## Override one note

Add the following property at the top of the note. If it already has a properties block, add only the middle line inside it.

```yaml
---
view-mode-lock: "off"
---
```

| Value | Result |
| --- | --- |
| `reading` | Reading |
| `live-preview` | Live Preview |
| `source` | Source |
| `off` | Skip general rules and the global lock |

Remove the property to follow the rules again. **Note-level override property** lets you rename the field. Reserve it for this plugin. The note command preserves unrecognized values but can replace any supported value.

## Commands and hotkeys

- **Toggle lock for current note** writes `off` if the rules currently select Reading, or `reading` otherwise.
- **Toggle global reading lock** switches the fallback on or off.

Device settings still take priority. Assign shortcuts in **Settings → Hotkeys**. None are assigned by default.

## Manual installation

Download `main.js`, `manifest.json` and `styles.css` from the [latest release](https://github.com/GOODJINC/obsidian-view-mode-lock/releases/latest). Copy them into `.obsidian/plugins/view-mode-lock/` in your vault, reload Obsidian and enable the plugin. Keep `data.json` when upgrading to preserve your settings.

## Development

```bash
npm ci
npm test
npm run build
npm run lint
```

[MIT](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/LICENSE) © 2026 GOODJINC
