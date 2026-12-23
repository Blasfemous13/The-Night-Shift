#!/usr/bin/env node
/**
 * sync-www.mjs — copy the web game into www/ for Capacitor.
 *
 * The repository root stays the single source of truth (GitHub Pages serves
 * index.html from there, which opens the 3D game directly). The store build
 * ships the 3D game only: the archived 2D version (legado2d.html) stays on
 * the web and is deliberately NOT copied into www/. www/ is a generated copy: it is
 * git-ignored, wiped and rebuilt on every run, and must never be edited
 * by hand. Edit the root files, then re-run `npm run sync:www`.
 */
import { cpSync, existsSync, mkdirSync, rmSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { prepareAndroidCi } from "./launcher-icons.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const www = join(root, "www");

// Every file the game needs at runtime. Add new root assets here —
// if it is not listed, it will not ship inside the Android app.
const ASSETS = [
  "index.html",
  "prototipo3d.html",
  "vendor/three.min.js",
  "vendor/THREE-LICENSE.txt",
  "manifest.json",
  "sw.js",
  "icon.svg",
  "icon-maskable.svg",
];

const missing = ASSETS.filter((name) => !existsSync(join(root, name)));
if (missing.length > 0) {
  console.error(`sync-www: missing source file(s): ${missing.join(", ")}`);
  console.error("Run this from a full checkout of the repository.");
  process.exit(1);
}

rmSync(www, { recursive: true, force: true });
mkdirSync(www, { recursive: true });

let total = 0;
for (const name of ASSETS) {
  mkdirSync(dirname(join(www, name)), { recursive: true });
  cpSync(join(root, name), join(www, name));
  const size = statSync(join(www, name)).size;
  total += size;
  console.log(`  www/${name} (${size} bytes)`);
}
console.log(`sync-www: ${ASSETS.length} files, ${total} bytes -> www/`);

// CI only: launcher-icon shim + VERSION_NAME from package.json + VERSION_CODE floor 4 + SDK levels (min 24, target 36) (see
// launcher-icons.mjs for why this lives here and not in the workflow).
prepareAndroidCi(root);
