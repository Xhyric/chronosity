#!/usr/bin/env node
/**
 * Prepare the website for deployment: sync installers + production build.
 *
 * Usage: npm run release:website
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function run(label, cmd, args) {
  console.log(`\n→ ${label}`);
  const r = spawnSync(cmd, args, { cwd: root, stdio: "inherit", shell: true });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const downloads = path.join(root, "website", "public", "downloads");
const hasInstaller = fs.existsSync(downloads) &&
  fs.readdirSync(downloads).some((f) => /\.(exe|msi|dmg|AppImage|deb)$/i.test(f));

if (!hasInstaller) {
  console.log("No installers in website/public/downloads yet.");
  console.log("Build the desktop app first:");
  console.log("  Windows: scripts\\build-windows.bat");
  console.log("  Any OS:  npm run app:build");
  console.log("\nThen re-run: npm run release:website\n");
  process.exit(1);
}

run("Sync download artifacts", "node", ["scripts/sync-downloads.mjs"]);
run("Build website", "npm", ["run", "website:build"]);

const dist = path.join(root, "website", "dist");
const files = fs.readdirSync(path.join(dist, "downloads")).filter((f) =>
  /\.(exe|msi|dmg|AppImage|deb)$/i.test(f)
);

console.log("\n✓ Ready to deploy");
console.log(`  Folder: ${dist}`);
console.log(`  Installers: ${files.join(", ")}`);
console.log("\nNext steps:");
console.log("  1. Test locally:  npm run website:preview  →  http://localhost:4173");
console.log("  2. Deploy website/dist to Vercel, Netlify, or your host");
console.log("  3. Visit your live URL and download the .exe on your laptop\n");
