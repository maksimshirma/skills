// Tests for retro-log.mjs. Run: node --test scripts/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  appendLine, baseDir, begin, gitInfo, normalizeRemote, projectKey, prune, read, readLines, run, serialize,
  tagCounts, ulid, ulidTime, validateMiss, validateRetroRun, add, foreignPending, InputError,
} from "./retro-log.mjs";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "retro-log.mjs");
const tmp = (p) => mkdtempSync(join(tmpdir(), p));
const DAY = 24 * 3600 * 1000;

function sh(cwd, ...args) {
  const r = spawnSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
}

function repo(remote) {
  const dir = tmp("repo-");
  sh(dir, "init", "-q");
  if (remote) sh(dir, "remote", "add", "origin", remote);
  return dir;
}

function cli(cwd, home, args, input) {
  return spawnSync("node", [SCRIPT, ...args], {
    cwd, input, encoding: "utf8", env: { ...process.env, AGENT_RETRO_HOME: home },
  });
}

const flags = (over = {}) => ({
  stage: "tests", source: "manual", kind: "missing-context", tags: "use-router-standard",
  summary: "Used the stock router", expected: "Use the project router", "caught-by": "user", ...over,
});

const runInput = (over = {}) => ({
  clusters: [{ name: "router-unknown", match: { kind: "missing-context", tags: ["use-router-standard"] }, count: 2 }],
  fixes: [{ cluster: "router-unknown", target: "AGENTS.md", summary: "Added the routing section" }],
  declined: [],
  deferred: [],
  ...over,
});

// ---- T3: storage core ------------------------------------------------------

test("baseDir: env override, XDG state, home fallback, Windows", () => {
  assert.equal(baseDir({ AGENT_RETRO_HOME: "/x" }, "linux", "/h"), "/x");
  assert.equal(baseDir({ XDG_STATE_HOME: "/s" }, "linux", "/h"), join("/s", "agent-retro"));
  assert.equal(baseDir({}, "linux", "/h"), join("/h", ".local", "state", "agent-retro"));
  assert.equal(baseDir({ LOCALAPPDATA: "C:\\L" }, "win32", "C:\\h"), join("C:\\L", "agent-retro"));
  assert.equal(baseDir({ AGENT_RETRO_HOME: "/x", LOCALAPPDATA: "C:\\L" }, "win32", "C:\\h"), "/x");
});

test("normalizeRemote: ssh and https of one repository give one value", () => {
  const forms = [
    "git@github.com:me/repo.git",
    "https://github.com/me/repo",
    "https://user:secret@GitHub.com/me/repo.git",
    "ssh://git@github.com:22/me/repo.git",
    "https://github.com/me/repo/",
  ];
  for (const f of forms) assert.equal(normalizeRemote(f), "github.com/me/repo", f);
  assert.equal(normalizeRemote(""), null);
  assert.equal(normalizeRemote(null), null);
});

test("projectKey: remote wins over path, commonDir is the fallback", () => {
  const a = projectKey({ remote: "git@github.com:me/repo.git", commonDir: "/one/repo/.git" });
  const b = projectKey({ remote: "https://github.com/me/repo", commonDir: "/two/else/.git" });
  assert.equal(a, b);
  assert.match(a, /^repo-[0-9a-f]{12}$/);
  const c = projectKey({ remote: null, commonDir: "/one/My Repo/.git" });
  assert.match(c, /^my-repo-[0-9a-f]{12}$/);
  assert.notEqual(c, projectKey({ remote: null, commonDir: "/two/My Repo/.git" }));
});

test("worktrees of one repository share a project key", () => {
  const main = repo();
  sh(main, "commit", "-q", "--allow-empty", "-m", "init");
  const wt = join(tmp("wt-"), "tree");
  sh(main, "worktree", "add", "-q", "-b", "feat/x", wt);
  assert.equal(projectKey(gitInfo(main)), projectKey(gitInfo(wt)));
  assert.notEqual(projectKey(gitInfo(main)), projectKey(gitInfo(repo())));
});

test("ulid: 26 chars, carries its time, unique", () => {
  const id = ulid(1_700_000_000_000);
  assert.match(id, /^[0-9A-HJKMNP-TV-Z]{26}$/);
  assert.equal(ulidTime(id), 1_700_000_000_000);
  assert.notEqual(ulid(), ulid());
});

test("validateMiss: accepts a full record, names every problem", () => {
  const dir = tmp("log-");
  const { id } = add(dir, flags());
  const rec = readLines(join(dir, "open.jsonl"))[0];
  assert.equal(rec.id, id);
  assert.deepEqual(validateMiss(rec), []);
  const bad = validateMiss({ ...rec, kind: "nope", caughtBy: "me", summary: "", tags: [] });
  assert.equal(bad.length, 4);
});

test("tags: shape, word count and number are checked", () => {
  const dir = tmp("log-");
  for (const tags of ["Use-Router", "a-b-c-d-e", "under_score", "a,b,c,d,e,f"]) {
    assert.throws(() => add(dir, flags({ tags })), InputError, tags);
  }
  assert.doesNotThrow(() => add(dir, flags({ tags: "use-router-standard-x,router,skip-test-failing" })));
});

test("line limits: miss 4 KB, retro-run 64 KB", () => {
  const rec = { type: "miss", pad: "x".repeat(4100) };
  assert.throws(() => serialize(rec), /limit is 4096/);
  assert.doesNotThrow(() => serialize({ type: "retro-run", pad: "x".repeat(60_000) }));
  assert.throws(() => serialize({ type: "retro-run", pad: "x".repeat(70_000) }), /limit is 65536/);
});

test("appendLine only appends: earlier content survives", () => {
  const dir = tmp("log-");
  const file = join(dir, "open.jsonl");
  add(dir, flags({ summary: "first" }));
  const before = readFileSync(file, "utf8");
  add(dir, flags({ summary: "second" }));
  const after = readFileSync(file, "utf8");
  assert.ok(after.startsWith(before));
  assert.equal(readLines(file).length, 2);
  appendLine(join(dir, "other.jsonl"), { type: "miss" });
  assert.ok(existsSync(join(dir, "other.jsonl")));
});

// ---- T4: lifecycle ---------------------------------------------------------

test("begin moves open.jsonl to pending and nothing else", () => {
  const dir = tmp("log-");
  add(dir, flags());
  add(dir, flags());
  const { code, result } = begin(dir);
  assert.equal(code, 0);
  assert.equal(result.entries, 2);
  assert.ok(existsSync(join(dir, "pending", `${result.retroId}.jsonl`)));
  assert.ok(!existsSync(join(dir, "open.jsonl")));
});

test("begin with an empty log creates no pending", () => {
  const dir = tmp("log-");
  const { code, result } = begin(dir);
  assert.equal(code, 0);
  assert.equal(result.retroId, null);
  assert.ok(!existsSync(join(dir, "pending")));
});

test("begin deletes expired sealed files before anything else", () => {
  const dir = tmp("log-");
  add(dir, flags());
  const first = begin(dir, { now: Date.now() - 200 * DAY }).result;
  run(dir, first.retroId, runInput(), Date.now() - 200 * DAY);
  add(dir, flags());
  const second = begin(dir, { now: Date.now() - 100 * DAY }).result;
  run(dir, second.retroId, runInput(), Date.now() - 10 * DAY);
  assert.equal(readdirSync(join(dir, "sealed")).length, 2);
  add(dir, flags());
  const { result } = begin(dir);
  assert.equal(result.expiredDeleted, 1);
  assert.deepEqual(readdirSync(join(dir, "sealed")), [`${second.retroId}.jsonl`]);
});

test("a foreign pending is reported and not taken", () => {
  const dir = tmp("log-");
  add(dir, flags());
  const first = begin(dir).result;
  add(dir, flags());
  const { code, result } = begin(dir);
  assert.equal(code, 3);
  assert.equal(result.foreignPending[0].id, first.retroId);
  assert.equal(result.foreignPending[0].entries, 1);
  assert.ok(existsSync(join(dir, "open.jsonl")), "open.jsonl untouched");
  assert.ok(existsSync(join(dir, "pending", `${first.retroId}.jsonl`)), "foreign pending untouched");
});

test("inherit: files renamed, run merges them, the old run fails", () => {
  const dir = tmp("log-");
  add(dir, flags({ summary: "old" }));
  const old = begin(dir).result;
  add(dir, flags({ summary: "new" }));
  const { code, result } = begin(dir, { inherit: true });
  assert.equal(code, 0);
  assert.equal(result.entries, 2);
  const files = readdirSync(join(dir, "pending"));
  assert.ok(files.includes(`${result.retroId}.jsonl`));
  assert.ok(files.some((f) => f.startsWith(`${result.retroId}.inherited-`)));
  assert.throws(() => run(dir, old.retroId, runInput()), /inherited it/);
  const rec = run(dir, result.retroId, runInput());
  assert.equal(rec.entriesRead, 2);
  assert.deepEqual(readdirSync(join(dir, "pending")), []);
  const sealed = readLines(join(dir, "sealed", `${result.retroId}.jsonl`));
  assert.equal(sealed.filter((r) => r.type === "miss").length, 2);
  assert.equal(sealed.at(-1).type, "retro-run");
});

test("run seals the cycle, deferred and declined count as processed", () => {
  const dir = tmp("log-");
  add(dir, flags());
  const { retroId } = begin(dir).result;
  const rec = run(dir, retroId, runInput({ deferred: [{ cluster: "later" }], declined: [{ cluster: "x", reason: "one-off" }] }));
  assert.equal(rec.type, "retro-run");
  assert.deepEqual(validateRetroRun(rec), []);
  assert.equal(foreignPending(dir).length, 0);
  assert.throws(() => run(dir, retroId, runInput()), InputError);
});

test("run rejects an invalid retro-run and leaves pending intact", () => {
  const dir = tmp("log-");
  add(dir, flags());
  const { retroId } = begin(dir).result;
  assert.throws(() => run(dir, retroId, { clusters: [{ name: "a", match: { kind: "bad", tags: [] }, count: 1 }] }), InputError);
  assert.ok(existsSync(join(dir, "pending", `${retroId}.jsonl`)));
});

test("prune deletes only sealed files whose retro-run is older than 180 days", () => {
  const dir = tmp("log-");
  add(dir, flags());
  const { retroId } = begin(dir, { now: 1_000_000_000_000 }).result;
  run(dir, retroId, runInput(), 1_000_000_000_000);
  assert.equal(prune(dir, 1_000_000_000_000 + 179 * DAY), 0);
  assert.equal(prune(dir, 1_000_000_000_000 + 181 * DAY), 1);
  assert.equal(readdirSync(join(dir, "sealed")).length, 0);
});

// ---- T5, T6: command line --------------------------------------------------

test("cli add: appends a miss, lists new tags, tags counts them", () => {
  const cwd = repo("git@github.com:me/cli.git");
  const home = tmp("home-");
  const args = ["add", "--stage", "tests", "--source", "manual", "--kind", "missing-context", "--tags", "use-router-standard,router-custom",
    "--summary", "Used the stock router", "--expected", "Use the project router", "--caught-by", "user"];
  const first = cli(cwd, home, args);
  assert.equal(first.status, 0, first.stderr);
  assert.match(first.stdout, /new tags: use-router-standard, router-custom/);
  const second = cli(cwd, home, args);
  assert.match(second.stdout, /new tags: none/);
  const tags = cli(cwd, home, ["tags"]);
  assert.match(tags.stdout, /router-custom \(2\)/);
  assert.match(tags.stdout, /use-router-standard \(2\)/);
});

test("cli add: bad tag shape, too many tags and unknown kind exit with 2", () => {
  const cwd = repo();
  const home = tmp("home-");
  const base = ["add", "--stage", "s", "--source", "manual", "--summary", "a", "--expected", "b", "--caught-by", "user"];
  for (const extra of [
    ["--kind", "other", "--tags", "Bad_Tag"],
    ["--kind", "other", "--tags", "a,b,c,d,e,f"],
    ["--kind", "nope", "--tags", "a"],
  ]) {
    const r = cli(cwd, home, [...base, ...extra]);
    assert.equal(r.status, 2, extra.join(" "));
    assert.match(r.stderr, /^error:/);
  }
  assert.equal(cli(cwd, home, ["tags"]).stdout, "");
});

test("cli begin: exit 3 on a foreign pending, --inherit after the user's ok", () => {
  const cwd = repo();
  const home = tmp("home-");
  const add1 = ["add", "--stage", "s", "--source", "manual", "--kind", "other", "--tags", "a", "--summary", "x", "--expected", "y", "--caught-by", "self"];
  cli(cwd, home, add1);
  const first = JSON.parse(cli(cwd, home, ["begin"]).stdout);
  assert.ok(first.retroId);
  cli(cwd, home, add1);
  const blocked = cli(cwd, home, ["begin"]);
  assert.equal(blocked.status, 3);
  assert.equal(JSON.parse(blocked.stdout).foreignPending[0].id, first.retroId);
  const taken = cli(cwd, home, ["begin", "--inherit"]);
  assert.equal(taken.status, 0);
  const second = JSON.parse(taken.stdout);
  assert.equal(second.entries, 2);
  const oldRun = cli(cwd, home, ["run", "--retro", first.retroId], JSON.stringify(runInput()));
  assert.equal(oldRun.status, 2);
  assert.match(oldRun.stderr, /inherited/);
});

test("cli run and read: sealing, prune and recurrences", () => {
  const cwd = repo();
  const home = tmp("home-");
  const add1 = (tags) => ["add", "--stage", "s", "--source", "manual", "--kind", "missing-context", "--tags", tags, "--summary", "x", "--expected", "y", "--caught-by", "user"];
  cli(cwd, home, add1("use-router-standard"));
  const { retroId } = JSON.parse(cli(cwd, home, ["begin"]).stdout);
  const runResult = cli(cwd, home, ["run"], JSON.stringify({ retroId, ...runInput() }));
  assert.equal(runResult.status, 0, runResult.stderr);
  assert.equal(JSON.parse(runResult.stdout).entriesRead, 1);
  let state = JSON.parse(cli(cwd, home, ["read"]).stdout);
  assert.equal(state.misses.length, 0);
  assert.equal(state.runs[0].fixes[0].recurrences, 0);
  cli(cwd, home, add1("use-router-standard,other-thing"));
  cli(cwd, home, add1("something-else"));
  state = JSON.parse(cli(cwd, home, ["read"]).stdout);
  assert.equal(state.runs[0].fixes[0].recurrences, 1);
  const pruned = JSON.parse(cli(cwd, home, ["prune"]).stdout);
  assert.equal(pruned.expiredDeleted, 0);
});

test("read: pending misses of one retrospective", () => {
  const dir = tmp("log-");
  add(dir, flags());
  const { retroId } = begin(dir).result;
  assert.equal(read(dir).misses.length, 1);
  assert.equal(read(dir, retroId).misses.length, 1);
  assert.equal(read(dir, "OTHER").misses.length, 0);
  assert.equal(tagCounts(dir)[0][0], "use-router-standard");
});

test("cli: unknown command and bad stdin exit with 2", () => {
  const cwd = repo();
  const home = tmp("home-");
  assert.equal(cli(cwd, home, ["nope"]).status, 2);
  assert.equal(cli(cwd, home, ["run", "--retro", "X"], "not json").status, 2);
});
