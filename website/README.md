# Chronosity website

Marketing and download landing page for Chronosity. Deploy separately from the
desktop app — static files only, no backend required (Neon/accounts can be added
later).

## Develop

```bash
cd website
npm install
npm run dev
```

Opens at http://localhost:5173

From the repo root:

```bash
npm run website
```

## Build

```bash
npm run website:build
```

Output: `website/dist/`

## Publishing downloads

1. Build installers on each target OS:

   ```bash
   npm run app:build
   ```

2. Copy artifacts into the website:

   ```bash
   npm run website:sync-downloads
   ```

3. If filenames changed, edit `public/downloads/manifest.json`.

4. Build and deploy:

   ```bash
   npm run website:build
   ```

Installers live in `public/downloads/` and are served at `/downloads/...`.

## Deploy

Deploy `website/dist` to any static host:

- **Vercel**: set root directory to `website`, build command `npm run build`, output `dist`
- **Netlify**: same settings
- **GitHub Pages**: upload `dist` contents

`vercel.json` is included for SPA fallback routing.
