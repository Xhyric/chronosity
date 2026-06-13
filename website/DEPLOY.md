# Deploy Chronosity website (with downloads)

Your site is static files in `website/dist/`. Installers live at `/downloads/...`.

## What’s already done on this machine

- Windows installers built (`.exe` + `.msi`)
- Copied into `website/public/downloads/`
- Production site built → `website/dist/`

## 1. Test on your laptop (before going live)

```bash
npm run website:preview
```

Open **http://localhost:4173**, scroll to **Download**, click **Download for Windows**.  
You should get `Chronosity_0.1.0_x64-setup.exe` (~2.3 MB).

## 2. Deploy to the internet

Pick one host and point it at the **`website`** folder.

### Vercel (recommended)

1. Push this repo to GitHub (or connect the folder in Vercel).
2. Import project → **Root Directory**: `website`
3. **Build command**: `npm run build`
4. **Output directory**: `dist`
5. Deploy.

Or from the repo root (requires [Vercel CLI](https://vercel.com/docs/cli)):

```bash
cd website
npx vercel --prod
```

### Netlify

- **Base directory**: `website`
- **Build command**: `npm run build`
- **Publish directory**: `website/dist`

Or drag-and-drop the **`website/dist`** folder into [Netlify Drop](https://app.netlify.com/drop).

### Any static host

Upload everything inside **`website/dist/`** (including the `downloads/` folder).

## 3. Future releases

On Windows (after code changes):

```bash
scripts\build-windows.bat
npm run release:website
```

Then redeploy `website/dist/`.

macOS/Linux installers must be built **on those OSes** (`npm run app:build`), copied into `website/public/downloads/`, and `manifest.json` updated if filenames change.

## Troubleshooting

| Problem | Fix |
|--------|-----|
| Download 404 on live site | Redeploy; ensure `dist/downloads/*.exe` was uploaded |
| macOS/Linux buttons 404 | Only Windows build exists so far — build on those platforms |
| SmartScreen warning | Normal for unsigned apps — “More info” → “Run anyway” |
| Site works, app won’t install | Run the `.exe`, allow firewall on **Private** networks |
