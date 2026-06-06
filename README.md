# App Screens

A browser-based tool for designing pixel-exact App Store and Google Play screenshots — drop in a screenshot, frame it in a device, add text and a background, and export at each store's required resolution.

Fully client-side: no backend, no accounts. Projects autosave to the browser and can be exported/imported as a single JSON file.

## Develop

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm test     # unit tests (Vitest)
pnpm build    # static export to ./out
```

## Deploy

`output: 'export'` produces a fully static site in `out/`, served by Cloudflare Workers Static Assets (configured in `wrangler.jsonc`).

```bash
pnpm preview  # next build && wrangler dev     — serve the production export locally
pnpm deploy   # next build && wrangler deploy   — publish to Cloudflare
```

A first-time deploy needs Cloudflare auth: run `npx wrangler login` (or set `CLOUDFLARE_API_TOKEN`) once.

## Architecture

- **Model** (`lib/model/types.ts`) — `Project → Scene[] → Layer[]`. Layer geometry is stored **normalized** (as fractions of the canvas) so a design is resolution-independent and survives switching export presets. Image sources are inlined as data URLs so a project is self-contained.
- **State** (`lib/store/editorStore.ts`) — Zustand store with `zundo` for undo/redo.
- **Rendering** — the on-screen editor uses `react-konva`; only the active scene mounts a live stage, while the others render as cached raster thumbnails. Export reuses the same scene description through an offscreen Konva render (`lib/render/renderScene.ts`) for pixel-identical output.
- **Export** (`lib/export/`) — a single PNG, or a ZIP of every scene at a chosen preset (`jszip` + `file-saver`).
- **Persistence** (`lib/persist/projectIO.ts`) — localStorage autosave plus JSON import/export, validated and migrated through `normalizeProject` (keyed on `schemaVersion`).

## Notes

- Konva's Node build is stubbed out at build time (`canvas` → `lib/empty.js`), since all rendering happens in the browser. This is configured for both Turbopack and webpack in `next.config.mjs`.
- Fonts are loaded from Google Fonts.
