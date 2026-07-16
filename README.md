# View Mode Lock

English | [한국어](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/README.ko.md)

Lock Obsidian notes to Reading, Live Preview, or Source mode.

## Features

- Lock every Markdown note to Reading view.
- Create rules by folder, tag, or property value.
- Override rules for individual notes.
- Works on desktop, mobile, and tablet.
- Uses Obsidian's metadata cache to stay lightweight.

## Usage

Open **Settings → View Mode Lock**.

- Enable **Lock all Markdown notes** to make Reading view the default for every note.
- Add a rule to select a folder, tag, or property value and its locked view mode.
- Suggested folders, tags, properties, and property values appear while typing.

Folder rules include subfolders. If multiple rules match, the first matching rule is used.

### Note-level override

Add `view-mode-lock` to a note's properties:

```yaml
view-mode-lock: reading
```

Supported values:

| Value | Result |
| --- | --- |
| `reading` | Lock to Reading view |
| `live-preview` | Lock to Live Preview |
| `source` | Lock to Source mode |
| `off` | Exempt the note from all rules |

The property name can be changed in the plugin settings.

### Priority

1. Note-level override
2. Folder, tag, and property rules
3. Global Reading lock

## Commands

- **Toggle lock for current note**: switches the current note between `reading` and `off`.
- **Toggle global reading lock**: enables or disables the global lock.

Assign shortcuts in **Settings → Hotkeys**. No default shortcuts are included.

## Manual installation

Copy these files into `.obsidian/plugins/view-mode-lock/`:

- `main.js`
- `manifest.json`
- `styles.css`

Then reload Obsidian and enable **View Mode Lock** under Community plugins.

## Development

```bash
npm install
npm run build
```
