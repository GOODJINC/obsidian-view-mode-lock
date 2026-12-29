# View Mode Lock

English | [한국어](https://github.com/GOODJINC/obsidian-view-mode-lock/blob/main/README.ko.md)

Lock Obsidian notes to Reading, Live Preview, or Source mode.

## Features

- Lock every Markdown note to Reading view.
- Choose separate locking behavior for desktop, tablet, and phone.
- Create rules by folder, tag, or property value.
- Override rules for individual notes.
- Works on desktop, mobile, and tablet.
- Supports English, Korean and Simplified Chinese.
- Uses Obsidian's metadata cache to stay lightweight.

## Usage

Open **Settings → View Mode Lock**.

- Enable **Lock all Markdown notes** to make Reading view the default for every note.
- Choose whether each device follows the rules, always uses Reading view, or disables locking.
- Add a rule to select a folder, tag, or property value and its locked view mode.
- Suggested folders, tags, properties, and property values appear while typing.

New installations start with no rules. Use **+** beside **Lock rules** to add one. Untouched blank folder rules are discarded.

Enable **Apply on open only** to choose the initial view and allow manual changes until you navigate away. Strict locking is the default. The device setting **Always use Reading view** still enforces Reading view. When you navigate to an unlocked note in the same tab, the plugin restores the previous mode if its own change is still active.

Folder rules include subfolders. If multiple rules match, the first matching rule is used.

### Device behavior

Configure desktop, tablet, and phone independently:

| Option | Result |
| --- | --- |
| Follow existing rules | Use note overrides, rules, and the global lock |
| Always use Reading view | Lock every note to Reading view on this device |
| Disable locking | Allow view mode changes on this device |

## Language

View Mode Lock follows the language selected in **Obsidian → Settings → General → Language**. Korean and Simplified Chinese are available. Other languages fall back to English. The system language is not used.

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
| `off` | Exempt the note from general rules when the device follows existing rules |

Use a dedicated lock property. You can change its name in settings. The note command leaves unrecognized values untouched. A value such as `reading` or `off` is treated as a lock setting.

### Priority

1. Device behavior
2. Note-level override when following existing rules
3. Folder, tag, and property rules
4. Global Reading lock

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
npm test
npm run build
npm run lint
```

## License

[MIT](LICENSE) © 2026 GOODJINC
