#!/usr/bin/env node
/**
 * Print the Tauri bundle artifact paths so you can upload them to a
 * GitHub Release. Use this after `npm run app:build`.
 *
 * Usage (from repo root):
 *   npm run app:build
 *   npm run website:sync-downloads
 *
 * The script lists found installer files. Upload them to your GitHub Release,
 * then update DOWNLOAD_URL_WINDOWS_SETUP and DOWNLOAD_URL_WINDOWS_MSI in
 * your Vercel environment variables.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const BUNDLE_CANDIDATES = [
  path.join(root, "src-tauri", "target", "release", "bundle"),
  process.env.CARGO_TARGET_DIR
    ? path.join(process.env.CARGO_TARGET_DIR, "release", "bundle")
    : null,
].filter(Boolean);

const SUBDIRS = ["nsis", "msi", "dmg", "appimage", "deb"];

function main() {
  const bundleRoot = BUNDLE_CANDIDATES.find((p) => fs.existsSync(p));
  if (!bundleRoot) {
    console.error("Bundle folder not found. Tried:");
    for (const p of BUNDLE_CANDIDATES) console.error(`  ${p}`);
    console.error('\nRun "npm run app:build" first (or scripts\\build-windows.bat on Windows).');
    process.exit(1);
  }
  console.log(`Bundle found: ${bundleRoot}\n`);
  console.log("Installer files ready to upload to GitHub Releases:");

  let found = 0;
  for (const sub of SUBDIRS) {
    const dir = path.join(bundleRoot, sub);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      const full = path.join(dir, file);
      if (!fs.statSync(full).isFile()) continue;
      console.log(`  ${full}`);
      found++;
    }
  }

  if (found === 0) {
    console.warn("No installer files found. Expected subfolders: nsis, msi, dmg, appimage, deb");
    process.exit(1);
  }

  console.log(`\nNext steps:`);
  console.log("  1. Create a GitHub Release for the new version.");
  console.log("  2. Upload the files listed above as release assets.");
  console.log("  3. Copy the download URLs for the .exe and .msi files.");
  console.log("  4. Update DOWNLOAD_URL_WINDOWS_SETUP and DOWNLOAD_URL_WINDOWS_MSI");
  console.log("     in your Vercel project environment variables.");
}

main();
