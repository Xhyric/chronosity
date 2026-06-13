# Chronosity

Offline-first, LAN-only peer-to-peer file syncing dashboard. Chronosity keeps a
desktop and laptop (or a small mesh of devices) in sync directly over the local
Wi-Fi network, with no external cloud servers in the sync path.

## Core principles

- **Local-first**: the filesystem on each device is the source of truth. SQLite
  stores only sync metadata (file index, event log, peers, queue, conflicts).
- **LAN-only P2P**: peers discover each other over the local network and sync
  directly, peer-to-peer.
- **Non-blocking conflicts**: simultaneous offline edits auto-resolve by keeping
  the most recently modified file; the loser is preserved with a `.conflict`
  marker. The UI never blocks with manual prompts.
- **Mesh-ready**: per-file version vectors detect concurrent edits across 3+
  devices; multiple sync folders are supported.

## Tech stack

- **Shell / core**: [Tauri 2](https://tauri.app/) (Rust)
- **Frontend**: React 19 + TypeScript + Vite + Tailwind CSS v4
- **Local storage**: SQLite (via `rusqlite`, bundled)

## Prerequisites

- [Node.js](https://nodejs.org/) 18+ and npm
- [Rust](https://www.rust-lang.org/tools/install) 1.86+
- Platform toolchain for Tauri (see the
  [Tauri prerequisites](https://tauri.app/start/prerequisites/)).
  On Windows this means the **MSVC C++ build tools**; on Linux the usual
  `webkit2gtk`/`libsoup` packages; on macOS the Xcode command-line tools.

## Getting started

```bash
npm install
npm run app     # runs the Tauri desktop app in dev mode
```

Other scripts:

```bash
npm run dev        # frontend only (Vite) in the browser
npm run build      # type-check + build the frontend bundle
npm run app:build  # build a distributable desktop binary
npm run website    # marketing / download site (port 5173)
```

## Website (downloads)

The `website/` folder is a separate static landing page where users download
Chronosity for Windows, macOS, and Linux. It auto-detects the visitor's OS and
highlights the right installer.

```bash
cd website && npm install   # first time only
npm run website             # dev server at http://localhost:5173
npm run website:build       # production build → website/dist/
```

After building desktop installers, copy them into the site:

```bash
npm run app:build
npm run website:sync-downloads
npm run website:build
```

Deploy `website/dist` to Vercel, Netlify, or GitHub Pages. See `website/README.md`.

## Building installers

Installers are produced by Tauri's bundler. Run on each target OS (cross-OS
bundling is not supported by Tauri):

```bash
npm run app:build
```

Artifacts land in `src-tauri/target/release/bundle/`:

- **Windows**: `.msi` (WiX) and `.exe` (NSIS, per-machine install).
- **macOS**: `.app` and `.dmg` (minimum macOS 10.15).
- **Linux**: `.deb` and `.AppImage`.

Code signing is configured per platform via the standard Tauri signing
environment variables (Apple notarization, Windows Authenticode); leave them
unset for unsigned local builds.

## Testing

```bash
# Frontend type-check + build
npm run build

# Rust unit + integration tests (sync protocol, TLS, conflicts, settings)
cd src-tauri && cargo test
```

### Stress / soak matrix

Validate v0.1 against this matrix before shipping (run two or three real
instances on the same LAN):

- **10k small files**: bulk-copy into a sync folder; confirm convergence and a
  responsive browser (listings are paginated/virtualization-friendly).
- **1 GB single file**: confirm chunked transfer (4 MiB frames) completes and
  the BLAKE3 hash matches on both ends.
- **Sleep / wake**: suspend a device mid-sync; on wake the mesh auto-reconnects
  and resumes.
- **Wi-Fi drop**: pull the network briefly; the connector loop re-dials and
  sync continues without manual action.
- **3-device concurrent edits**: edit the same file on three devices while
  offline; on reconnect the newest mtime wins and losers are kept as
  `.conflict` sidecars with no modal prompts.

## Project layout

```
src/                 React dashboard (desktop app UI)
website/             Marketing + download landing page
  public/downloads/  Installer files + manifest.json
src-tauri/           Rust core
docs/protocol.md     Sync protocol spec
scripts/             Release helpers (sync-downloads)
```

## Status

**v0.1** — all build phases are complete:

- **Phase 0**: Tauri + React foundation, SQLite migrations, multi-folder browser.
- **Phase 1**: filesystem watcher, BLAKE3 indexing, version vectors, status badges.
- **Phase 2**: Ed25519 identity, mDNS discovery, pairing, mutual TLS sessions.
- **Phase 3**: per-folder manifest exchange, chunked transfer, LWW + `.conflict`
  sidecars, tombstone deletes, auto-reconnect (see `docs/protocol.md`).
- **Phase 4**: activity feed, transfer logging, per-folder share-sets, excluded
  patterns + bandwidth setting, and installer packaging for all three OSes.
