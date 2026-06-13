#!/usr/bin/env node
/**
 * Copy Tauri release artifacts into website/public/downloads for hosting.
 *
 * Usage (from repo root):
 *   npm run app:build
 *   npm run website:sync-downloads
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

const dest = path.join(root, "website", "public", "downloads");

const SUBDIRS = ["nsis", "msi", "dmg", "appimage", "deb"];

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function copyFile(src, name) {
  const target = path.join(dest, name);
  fs.copyFileSync(src, target);
  console.log(`  copied ${name}`);
}

function main() {
  const bundleRoot = BUNDLE_CANDIDATES.find((p) => fs.existsSync(p));
  if (!bundleRoot) {
    console.error("Bundle folder not found. Tried:");
    for (const p of BUNDLE_CANDIDATES) console.error(`  ${p}`);
    console.error('\nRun "npm run app:build" first (or scripts\\build-windows.bat on Windows).');
    process.exit(1);
  }
  console.log(`Using bundle: ${bundleRoot}`);

  ensureDir(dest);
  let copied = 0;

  for (const sub of SUBDIRS) {
    const dir = path.join(bundleRoot, sub);
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      const full = path.join(dir, file);
      if (!fs.statSync(full).isFile()) continue;
      copyFile(full, file);
      copied++;
    }
  }

  if (copied === 0) {
    console.warn("No installer files found under bundle/. Nothing copied.");
    console.warn("Expected subfolders: nsis, msi, dmg, appimage, deb");
    process.exit(1);
  }

  console.log(`\nDone — ${copied} file(s) in website/public/downloads/`);
  console.log("Verify filenames match website/public/downloads/manifest.json");
}

main();
