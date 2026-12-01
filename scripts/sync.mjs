#!/usr/bin/env node
// Copies each script listed in scripts/copies.json into the scripts/ folder of every skill that uses it.
// Usage: node scripts/sync.mjs            copy sources over the copies
//        node scripts/sync.mjs --check    only report copies that differ or are missing (exit 1)
// The root scripts/ holds the only source; edit it, then run sync.

import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

export function loadManifest(root = repoRoot) {
  return JSON.parse(readFileSync(join(root, "scripts/copies.json"), "utf8"));
}

export function copyPaths(root = repoRoot) {
  const out = [];
  for (const [script, skills] of Object.entries(loadManifest(root))) {
    for (const skill of skills) {
      out.push({ script, source: join(root, "scripts", script), copy: join(root, skill, "scripts", script) });
    }
  }
  return out;
}

export function differing(root = repoRoot) {
  return copyPaths(root).filter(
    ({ source, copy }) => !existsSync(copy) || !readFileSync(source).equals(readFileSync(copy)),
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const checkOnly = process.argv.includes("--check");
  const bad = differing();
  if (checkOnly) {
    for (const { copy } of bad) console.log(`differs: ${copy}`);
    process.exit(bad.length ? 1 : 0);
  }
  for (const { source, copy } of bad) {
    mkdirSync(dirname(copy), { recursive: true });
    copyFileSync(source, copy);
    console.log(`synced: ${copy}`);
  }
  if (!bad.length) console.log("all copies are up to date");
}
