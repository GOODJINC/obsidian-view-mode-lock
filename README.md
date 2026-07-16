# View Mode Lock

An Obsidian plugin that keeps Markdown notes in Reading view with minimal background work.

## Commands

- **View Mode Lock: Toggle lock for current note** — writes the configured note-level override.
- **View Mode Lock: Toggle global reading lock** — enables or disables the global fallback policy.

Assign shortcuts in **Settings → Hotkeys**; no default shortcut is assigned, preventing conflicts on desktop and mobile keyboards.

## Policy order

1. The note-level override property (default: `view-mode-lock`)
   - `reading`: lock this note.
   - `off`: exempt this note from global, folder, tag, and property rules.
2. Ordered folder, tag, and frontmatter-property rules.
3. The global reading lock.

For example:

```yaml
view-mode-lock: reading
```

or, to exempt a published note that normally matches a tag rule:

```yaml
view-mode-lock: off
```

## Development

```bash
npm install
npm run build
```

Copy `main.js` and `manifest.json` into a vault's `.obsidian/plugins/view-mode-lock/` directory for local testing.
