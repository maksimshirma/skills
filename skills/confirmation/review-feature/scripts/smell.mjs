#!/usr/bin/env node
// Saves a smell scan (duplication + complexity) as a machine artifact docs/<feature>/smell.txt.
// Usage: node smell.mjs <docs/<feature>> [-- <scanner command and args...>]
// The scanner comes from the project: an explicit command after `--`, or autodetected jscpd
// (.jscpd.json or a "jscpd" key in package.json, run through the local install only).
// No scanner: the artifact records a loud skip. Never blocks: exit 0 once the artifact is written,
// 2 only on a usage error. Findings are refactor task candidates for the report, not verdict input.

import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const argv = process.argv.slice(2);
const dd = argv.indexOf("--");
const cmdLine = dd === -1 ? [] : argv.splice(dd).slice(1);
const feature = argv[0];

if (!feature || !existsSync(resolve(feature))) {
  console.error("usage: node smell.mjs <docs/<feature>> [-- <scanner command and args...>]");
  process.exit(2);
}

function detect() {
  if (existsSync(".jscpd.json")) return { cmd: "npx", args: ["--no-install", "jscpd", "."] };
  try {
    const pkg = JSON.parse(readFileSync("package.json", "utf8"));
    if (pkg.jscpd) return { cmd: "npx", args: ["--no-install", "jscpd", "."] };
  } catch {}
  return null;
}

const scanner = cmdLine.length ? { cmd: cmdLine[0], args: cmdLine.slice(1) } : detect();
const runAt = new Date().toISOString();
const lines = [`run at: ${runAt}`];

if (!scanner) {
  lines.push("smell scan: no scanner configured, skipped");
} else {
  lines.push(`command: ${[scanner.cmd, ...scanner.args].join(" ")}`);
  const res = spawnSync(scanner.cmd, scanner.args, { encoding: "utf8" });
  if (res.error) {
    lines.push("scanner not runnable:", String(res.error.message));
  } else {
    lines.push(`exit code: ${res.status ?? "?"}`);
    lines.push("");
    lines.push((res.stdout ?? "") + (res.stderr ?? ""));
  }
}

const artifact = join(resolve(feature), "smell.txt");
writeFileSync(artifact, `${lines.join("\n").trim()}\n`);
console.log(`smell artifact: ${artifact}`);
for (const l of lines.filter((x) => x && x !== "")) console.log(`  ${l}`);
