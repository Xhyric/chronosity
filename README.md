# Chronosity

Offline-first, LAN-only peer-to-peer file sync for Windows, macOS, and Linux.
No cloud in the sync path. Files travel directly between your machines over Wi-Fi.

## This repository contains two products

| Folder | Product | Stack |
|--------|---------|-------|
| `src/` + `src-tauri/` | Desktop app | Tauri 2 (Rust) + React + Vite |
| `web/` | Business website | Next.js 15 + Neon + Stripe |

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the full map.

## Desktop app

### Prerequisites

- [Node.js](https://nodejs.org/) 18+ and npm
- [Rust](https://www.rust-lang.org/tools/install) 1.86+
- Platform toolchain for Tauri: MSVC build tools on Windows, Xcode CLI on macOS,
  `webkit2gtk` on Linux ([Tauri prerequisites](https://tauri.app/start/prerequisites/))

### Run in dev mode

```bash
npm install
npm run app
```

### Build an installer

```bash
scripts\build-windows.bat   # Windows
npm run app:build           # any OS
```

Artifacts land in `src-tauri/target/release/bundle/`.

### Tests

```bash
npm run build              # TypeScript check + Vite build
cd src-tauri && cargo test # Rust unit + integration tests
```

## Business website (`web/`)

### Run in dev mode

```bash
cd web && npm install
npm run web:dev
```

### Deploy

See [`web/DEPLOY.md`](web/DEPLOY.md). Root directory: `web`, Framework: Next.js.

## Project status

**Desktop app v0.1** — sync engine complete, Windows installer available.

**Business website** — Next.js + Stripe + Neon + affiliate program.
