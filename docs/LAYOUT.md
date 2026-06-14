# README update — PROJECT LAYOUT

```
chronosity/
├── src/              Desktop app UI (React + Vite — runs inside Tauri window)
├── src-tauri/        Desktop app engine (Rust — sync, pairing, indexing)
├── web/              Business website (Next.js — marketing, checkout, affiliates)
├── website/          Old Vite landing page (being replaced by web/ — do not edit)
├── docs/
│   ├── ARCHITECTURE.md   Full map of both products and cloud services
│   ├── protocol.md       Sync protocol specification
│   └── OWNER_CHECKLIST.md  Your personal manual steps checklist
└── scripts/          Build and release helpers
```
