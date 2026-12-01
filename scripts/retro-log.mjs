#!/usr/bin/env node
// Append-only log of an agent's misses, one log per project, kept outside the repo.
// Only this script writes the log. Commands:
//   add --stage S --source X --kind K --tags a,b --summary "..." --expected "..." --caught-by W [--caught-stage S] [--ref R]
//   tags                          the project's tags with counts
//   begin [--inherit]             prune expired data, start a retrospective (JSON on stdout)
//   run [--retro ID]              seal a retrospective; its retro-run JSON comes on stdin
//   prune                         delete sealed retrospectives older than 180 days
//   read [--retro ID]             JSON: pending misses and earlier retro-run records with recurrences
// Exit codes: 0 ok, 2 invalid input, 3 foreign pending retrospective.

import { createHash, randomBytes } from "node:crypto";
import {
  appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync,
} from "node:fs";
import { spawnSync } from "node:child_process";
import { homedir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const MISS_LIMIT = 4 * 1024;
export const RUN_LIMIT = 64 * 1024;
export const EXPIRE_DAYS = 180;
export const KINDS = [
  "missing-context", "misread-requirement", "process-violation", "instruction-ambiguity",
  "tool-failure", "quality-defect", "other",
];
export const CAUGHT_BY = ["user", "review", "test", "gate", "self", "tool"];
const TAG_SHAPE = /^[a-z0-9]+(-[a-z0-9]+){0,3}$/;
const MAX_TAGS = 5;
const MAX_TEXT = 300;
const MAX_NAME = 100;

export class InputError extends Error {}

// ---- paths and project key -------------------------------------------------

export function baseDir(env = process.env, platform = process.platform, home = homedir()) {
  if (env.AGENT_RETRO_HOME) return env.AGENT_RETRO_HOME;
  if (platform === "win32" && env.LOCALAPPDATA) return join(env.LOCALAPPDATA, "agent-retro");
  if (env.XDG_STATE_HOME) return join(env.XDG_STATE_HOME, "agent-retro");
  return join(home, ".local", "state", "agent-retro");
}

// ssh and https forms of one repository give the same "host/path".
export function normalizeRemote(url) {
  if (typeof url !== "string" || !url.trim()) return null;
  const text = url.trim();
  let host;
  let path;
  const scp = text.match(/^(?:[^@/\s]+@)?([^:/\s]+):(?!\/\/)(.+)$/);
  if (scp && !/^[a-z][a-z0-9+.-]*:\/\//i.test(text)) {
    host = scp[1];
    path = scp[2];
  } else {
    try {
      const u = new URL(text);
      if (!u.hostname) return null;
      host = u.hostname;
      path = u.pathname;
    } catch {
      return null;
    }
  }
  path = path.replace(/^\/+/, "").replace(/\/+$/, "").replace(/\.git$/, "");
  if (!path) return null;
  return `${host.toLowerCase()}/${path}`;
}

export function kebab(text) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "project";
}

export function projectKey({ remote, commonDir }) {
  const norm = normalizeRemote(remote);
  const id = norm ?? resolve(commonDir);
  const hash = createHash("sha256").update(id).digest("hex").slice(0, 12);
  let name;
  if (norm) name = norm.split("/").pop();
  else {
    const dir = resolve(commonDir);
    name = basename(dir) === ".git" ? basename(dirname(dir)) : basename(dir).replace(/\.git$/, "");
  }
  return `${kebab(name)}-${hash}`;
}

function git(cwd, ...args) {
  const run = spawnSync("git", args, { cwd, encoding: "utf8" });
  return run.status === 0 ? run.stdout.trim() : null;
}

// Worktrees share the common dir and the remote, so they share one key.
export function gitInfo(cwd) {
  const common = git(cwd, "rev-parse", "--git-common-dir");
  const real = (p) => {
    try {
      return realpathSync(p);
    } catch {
      return resolve(p);
    }
  };
  if (common === null) return { remote: null, commonDir: real(cwd) };
  return { remote: git(cwd, "config", "--get", "remote.origin.url"), commonDir: real(resolve(cwd, common)) };
}

export function projectDir(env = process.env, cwd = process.cwd()) {
  return join(baseDir(env), "projects", projectKey(gitInfo(cwd)));
}

// ---- ids and records -------------------------------------------------------

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export function ulid(now = Date.now()) {
  let time = "";
  let t = BigInt(now);
  for (let i = 0; i < 10; i++) {
    time = CROCKFORD[Number(t % 32n)] + time;
    t /= 32n;
  }
  let r = BigInt(`0x${randomBytes(10).toString("hex")}`);
  let rand = "";
  for (let i = 0; i < 16; i++) {
    rand = CROCKFORD[Number(r % 32n)] + rand;
    r /= 32n;
  }
  return time + rand;
}

export function ulidTime(id) {
  let t = 0n;
  for (const ch of id.slice(0, 10)) t = t * 32n + BigInt(CROCKFORD.indexOf(ch));
  return Number(t);
}

const isText = (v, max = MAX_NAME) => typeof v === "string" && v.trim().length > 0 && [...v].length <= max;

export function validateMiss(rec) {
  const e = [];
  if (!rec || typeof rec !== "object") return ["miss is not an object"];
  if (rec.type !== "miss") e.push('type must be "miss"');
  if (rec.v !== 1) e.push("v must be 1");
  if (typeof rec.id !== "string" || !/^[0-9A-HJKMNP-TV-Z]{26}$/.test(rec.id)) e.push("id must be a ULID");
  if (typeof rec.ts !== "string" || Number.isNaN(Date.parse(rec.ts))) e.push("ts must be an ISO date");
  if (!isText(rec.stage)) e.push("stage must be a non-empty string");
  if (!isText(rec.source)) e.push("source must be a non-empty string");
  if (!KINDS.includes(rec.kind)) e.push(`kind must be one of ${KINDS.join(", ")}`);
  e.push(...tagErrors(rec.tags));
  for (const f of ["summary", "expected"]) {
    if (!isText(rec[f], MAX_TEXT)) e.push(`${f} must be a non-empty string up to ${MAX_TEXT} chars`);
  }
  if (!CAUGHT_BY.includes(rec.caughtBy)) e.push(`caughtBy must be one of ${CAUGHT_BY.join(", ")}`);
  for (const f of ["caughtStage", "ref"]) {
    if (rec[f] !== undefined && !isText(rec[f])) e.push(`${f} must be a non-empty string`);
  }
  return e;
}

export function tagErrors(tags) {
  if (!Array.isArray(tags) || tags.length === 0) return ["tags must be a non-empty list"];
  const e = [];
  if (tags.length > MAX_TAGS) e.push(`at most ${MAX_TAGS} tags, got ${tags.length}`);
  for (const t of tags) {
    if (typeof t !== "string" || !TAG_SHAPE.test(t)) {
      e.push(`tag "${t}" must be 1-4 lower-case words joined by "-"`);
    }
  }
  return e;
}

export function validateRetroRun(rec) {
  const e = [];
  if (!rec || typeof rec !== "object") return ["retro-run is not an object"];
  if (rec.type !== "retro-run") e.push('type must be "retro-run"');
  if (rec.v !== 1) e.push("v must be 1");
  if (typeof rec.id !== "string" || !rec.id) e.push("id must be a non-empty string");
  if (typeof rec.ts !== "string" || Number.isNaN(Date.parse(rec.ts))) e.push("ts must be an ISO date");
  if (!Number.isInteger(rec.entriesRead) || rec.entriesRead < 0) e.push("entriesRead must be a non-negative integer");
  const list = (name, check) => {
    if (!Array.isArray(rec[name])) return e.push(`${name} must be a list`);
    rec[name].forEach((x, i) => {
      if (!x || typeof x !== "object") return e.push(`${name}[${i}] is not an object`);
      for (const msg of check(x)) e.push(`${name}[${i}]: ${msg}`);
    });
  };
  const named = (x) => (isText(x.cluster ?? x.name) ? [] : ["cluster name is missing"]);
  list("clusters", (c) => {
    const out = [];
    if (!isText(c.name)) out.push("name is missing");
    if (!c.match || !KINDS.includes(c.match.kind)) out.push("match.kind is not a known kind");
    if (!Array.isArray(c.match?.tags)) out.push("match.tags must be a list");
    if (!Number.isInteger(c.count) || c.count < 0) out.push("count must be a non-negative integer");
    return out;
  });
  list("fixes", (f) => [
    ...named(f),
    ...(isText(f.target, 300) ? [] : ["target is missing"]),
    ...(isText(f.summary, 300) ? [] : ["summary is missing"]),
    ...(typeof f.fixedAt === "string" && !Number.isNaN(Date.parse(f.fixedAt)) ? [] : ["fixedAt must be an ISO date"]),
  ]);
  list("declined", (d) => [...named(d), ...(isText(d.reason, 300) ? [] : ["reason is missing"])]);
  list("deferred", named);
  return e;
}

// ---- files -----------------------------------------------------------------

export function serialize(rec) {
  const line = JSON.stringify(rec);
  const limit = rec.type === "retro-run" ? RUN_LIMIT : MISS_LIMIT;
  const size = Buffer.byteLength(line);
  if (size > limit) throw new InputError(`${rec.type} line is ${size} bytes, the limit is ${limit}`);
  return `${line}\n`;
}

// The only write primitive for open.jsonl: append, never truncate or rewrite.
export function appendLine(file, rec) {
  mkdirSync(dirname(file), { recursive: true });
  appendFileSync(file, serialize(rec));
}

export function readLines(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8").split("\n").filter(Boolean).flatMap((l) => {
    try {
      return [JSON.parse(l)];
    } catch {
      return [];
    }
  });
}

const open = (dir) => join(dir, "open.jsonl");
const pendingDir = (dir) => join(dir, "pending");
const sealedDir = (dir) => join(dir, "sealed");
const jsonl = (d) => (existsSync(d) ? readdirSync(d).filter((f) => f.endsWith(".jsonl")).sort() : []);

// "<id>.jsonl" belongs to retrospective <id>, "<id>.inherited-<x>.jsonl" too.
const groupOf = (file) => file.replace(/\.jsonl$/, "").split(".inherited-")[0];

export function foreignPending(dir) {
  const groups = new Map();
  for (const f of jsonl(pendingDir(dir))) {
    const id = groupOf(f);
    const g = groups.get(id) ?? { id, startedAt: new Date(ulidTime(id)).toISOString(), entries: 0, files: [] };
    g.entries += readLines(join(pendingDir(dir), f)).filter((r) => r.type === "miss").length;
    g.files.push(f);
    groups.set(id, g);
  }
  return [...groups.values()];
}

// ---- lifecycle -------------------------------------------------------------

export function prune(dir, now = Date.now(), days = EXPIRE_DAYS) {
  let deleted = 0;
  const limit = now - days * 24 * 3600 * 1000;
  for (const f of jsonl(sealedDir(dir))) {
    const file = join(sealedDir(dir), f);
    const run = readLines(file).filter((r) => r.type === "retro-run").pop();
    if (run && Date.parse(run.ts) < limit) {
      unlinkSync(file);
      deleted++;
    }
  }
  return deleted;
}

export function begin(dir, { inherit = false, now = Date.now() } = {}) {
  const expiredDeleted = prune(dir, now);
  const foreign = foreignPending(dir);
  if (foreign.length && !inherit) {
    return { code: 3, result: { retroId: null, expiredDeleted, foreignPending: foreign, entries: 0 } };
  }
  const hasOpen = existsSync(open(dir)) && statSync(open(dir)).size > 0;
  if (!hasOpen && !foreign.length) {
    return { code: 0, result: { retroId: null, expiredDeleted, foreignPending: [], entries: 0 } };
  }
  const retroId = ulid(now);
  mkdirSync(pendingDir(dir), { recursive: true });
  for (const g of foreign) {
    for (const f of g.files) {
      const tail = f.replace(/\.jsonl$/, "").replace(/\./g, "_");
      renameSync(join(pendingDir(dir), f), join(pendingDir(dir), `${retroId}.inherited-${tail}.jsonl`));
    }
  }
  if (hasOpen) renameSync(open(dir), join(pendingDir(dir), `${retroId}.jsonl`));
  const own = jsonl(pendingDir(dir)).filter((f) => groupOf(f) === retroId);
  const entries = own.reduce((n, f) => n + readLines(join(pendingDir(dir), f)).filter((r) => r.type === "miss").length, 0);
  return { code: 0, result: { retroId, expiredDeleted, foreignPending: foreign, entries } };
}

export function run(dir, retroId, input, now = Date.now()) {
  const files = jsonl(pendingDir(dir)).filter((f) => groupOf(f) === retroId);
  if (!retroId || !files.length) {
    throw new InputError(
      `no pending retrospective ${retroId ?? "(no id)"}: it was never started or another retrospective inherited it`,
    );
  }
  const sealed = join(sealedDir(dir), `${retroId}.jsonl`);
  if (existsSync(sealed)) throw new InputError(`retrospective ${retroId} is already sealed`);
  const lines = files.flatMap((f) => readLines(join(pendingDir(dir), f)));
  const rec = {
    ...input,
    type: "retro-run",
    v: 1,
    id: retroId,
    ts: new Date(now).toISOString(),
    entriesRead: lines.filter((r) => r.type === "miss").length,
  };
  delete rec.retroId;
  const ts = rec.ts;
  rec.fixes = (rec.fixes ?? []).map((f) => ({ fixedAt: ts, ...f }));
  for (const k of ["clusters", "declined", "deferred"]) rec[k] ??= [];
  const errors = validateRetroRun(rec);
  if (errors.length) throw new InputError(errors.join("; "));
  const body = [...lines.map((r) => JSON.stringify(r)), JSON.stringify(rec)];
  const last = serialize(rec);
  mkdirSync(sealedDir(dir), { recursive: true });
  writeFileSync(sealed, `${body.slice(0, -1).map((l) => `${l}\n`).join("")}${last}`, { flag: "wx" });
  for (const f of files) unlinkSync(join(pendingDir(dir), f));
  return rec;
}

// ---- reading ---------------------------------------------------------------

function allMisses(dir) {
  const out = [...readLines(open(dir))];
  for (const f of jsonl(pendingDir(dir))) out.push(...readLines(join(pendingDir(dir), f)));
  for (const f of jsonl(sealedDir(dir))) out.push(...readLines(join(sealedDir(dir), f)));
  return out.filter((r) => r.type === "miss");
}

export function tagCounts(dir) {
  const counts = new Map();
  for (const m of allMisses(dir)) for (const t of m.tags ?? []) counts.set(t, (counts.get(t) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function read(dir, retroId = null) {
  const misses = [];
  for (const f of jsonl(pendingDir(dir))) {
    if (retroId && groupOf(f) !== retroId) continue;
    misses.push(...readLines(join(pendingDir(dir), f)).filter((r) => r.type === "miss"));
  }
  const everything = allMisses(dir);
  const runs = [];
  for (const f of jsonl(sealedDir(dir))) {
    const rec = readLines(join(sealedDir(dir), f)).filter((r) => r.type === "retro-run").pop();
    if (!rec) continue;
    const fixes = (rec.fixes ?? []).map((fix) => {
      const cluster = (rec.clusters ?? []).find((c) => c.name === fix.cluster);
      const since = Date.parse(fix.fixedAt);
      const recurrences = cluster
        ? everything.filter(
            (m) =>
              Date.parse(m.ts) > since &&
              m.kind === cluster.match.kind &&
              cluster.match.tags.every((t) => (m.tags ?? []).includes(t)),
          ).length
        : 0;
      return { ...fix, recurrences };
    });
    runs.push({ ...rec, fixes });
  }
  runs.sort((a, b) => a.ts.localeCompare(b.ts));
  return { misses, runs };
}

export function add(dir, flags, now = Date.now()) {
  const known = new Set(tagCounts(dir).map(([t]) => t));
  const rec = {
    type: "miss",
    v: 1,
    id: ulid(now),
    ts: new Date(now).toISOString(),
    stage: flags.stage,
    source: flags.source,
    kind: flags.kind,
    tags: (flags.tags ?? "").split(",").map((t) => t.trim()).filter(Boolean),
    summary: flags.summary,
    expected: flags.expected,
    caughtBy: flags["caught-by"],
  };
  if (flags["caught-stage"] !== undefined) rec.caughtStage = flags["caught-stage"];
  if (flags.ref !== undefined) rec.ref = flags.ref;
  const errors = validateMiss(rec);
  if (errors.length) throw new InputError(errors.join("; "));
  appendLine(open(dir), rec);
  return { id: rec.id, newTags: rec.tags.filter((t) => !known.has(t)) };
}

// ---- command line ----------------------------------------------------------

export function parseArgs(argv) {
  const [command, ...rest] = argv;
  const flags = {};
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (!a.startsWith("--")) throw new InputError(`unexpected argument "${a}"`);
    const name = a.slice(2);
    const next = rest[i + 1];
    if (next === undefined || next.startsWith("--")) flags[name] = true;
    else {
      flags[name] = next;
      i++;
    }
  }
  return { command, flags };
}

function readStdin() {
  try {
    return readFileSync(0, "utf8");
  } catch {
    return "";
  }
}

export function main(argv, env = process.env, cwd = process.cwd()) {
  const out = (x) => process.stdout.write(`${typeof x === "string" ? x : JSON.stringify(x)}\n`);
  try {
    const { command, flags } = parseArgs(argv);
    const dir = projectDir(env, cwd);
    switch (command) {
      case "add": {
        const { id, newTags } = add(dir, flags);
        out(`added ${id}`);
        out(`new tags: ${newTags.length ? newTags.join(", ") : "none"}`);
        return 0;
      }
      case "tags":
        for (const [t, n] of tagCounts(dir)) out(`${t} (${n})`);
        return 0;
      case "begin": {
        const { code, result } = begin(dir, { inherit: flags.inherit === true });
        out(result);
        if (code === 3) console.error("a foreign pending retrospective exists; ask the user, then repeat with --inherit");
        return code;
      }
      case "run": {
        let input;
        try {
          input = JSON.parse(readStdin() || "{}");
        } catch (e) {
          throw new InputError(`stdin is not valid JSON: ${e.message}`);
        }
        const id = typeof flags.retro === "string" ? flags.retro : input.retroId;
        out(run(dir, id, input));
        return 0;
      }
      case "prune":
        out({ expiredDeleted: prune(dir) });
        return 0;
      case "read":
        out(read(dir, typeof flags.retro === "string" ? flags.retro : null));
        return 0;
      default:
        throw new InputError("usage: retro-log <add|tags|begin|run|prune|read> [flags]");
    }
  } catch (e) {
    if (e instanceof InputError) {
      console.error(`error: ${e.message}`);
      return 2;
    }
    throw e;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
