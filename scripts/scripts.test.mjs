// Guards for the script copies. Run: node --test scripts/*.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import { copyPaths, differing, loadManifest, repoRoot } from "./sync.mjs";

const AGENT_BINDING = /\.claude\b|CLAUDE_[A-Z_]+|\.cursor\b|\.codex\b|\.gemini\b|COPILOT_[A-Z_]+|ANTHROPIC_[A-Z_]+/;

function skillDirs(root = repoRoot) {
  const out = [];
  const skillsRoot = join(root, "skills");
  if (!existsSync(skillsRoot)) return out;
  for (const set of readdirSync(skillsRoot)) {
    for (const skill of readdirSync(join(skillsRoot, set))) {
      if (existsSync(join(skillsRoot, set, skill, "SKILL.md"))) out.push(`skills/${set}/${skill}`);
    }
  }
  return out;
}

// Skills that hold or mention a manifest script but are not listed for it.
function unlisted(root = repoRoot) {
  const manifest = loadManifest(root);
  const bad = [];
  for (const dir of skillDirs(root)) {
    const md = readFileSync(join(root, dir, "SKILL.md"), "utf8");
    for (const [script, listed] of Object.entries(manifest)) {
      const uses = existsSync(join(root, dir, "scripts", script)) || md.includes(script);
      if (uses && !listed.includes(dir)) bad.push(`${dir} uses ${script}`);
    }
  }
  return bad;
}

function scriptSources(root = repoRoot) {
  return readdirSync(join(root, "scripts")).filter((f) => f.endsWith(".mjs") && !f.endsWith(".test.mjs"));
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "copies-"));
  mkdirSync(join(root, "scripts"));
  mkdirSync(join(root, "skills/set/skill-a/scripts"), { recursive: true });
  writeFileSync(join(root, "scripts/tool.mjs"), "console.log('ok');\n");
  writeFileSync(join(root, "scripts/copies.json"), JSON.stringify({ "tool.mjs": ["skills/set/skill-a"] }));
  writeFileSync(join(root, "skills/set/skill-a/SKILL.md"), "---\nname: skill-a\n---\n");
  cpSync(join(root, "scripts/tool.mjs"), join(root, "skills/set/skill-a/scripts/tool.mjs"));
  return root;
}

test("every copy is byte-identical to its source", () => {
  assert.deepEqual(differing().map((d) => d.copy), []);
});

test("equality check fails when a copy differs or is missing", () => {
  const root = fixture();
  assert.equal(differing(root).length, 0);
  writeFileSync(join(root, "skills/set/skill-a/scripts/tool.mjs"), "console.log('changed');\n");
  assert.equal(differing(root).length, 1);
  mkdirSync(join(root, "skills/set/skill-b"), { recursive: true });
  writeFileSync(join(root, "scripts/copies.json"), JSON.stringify({ "tool.mjs": ["skills/set/skill-a", "skills/set/skill-b"] }));
  assert.equal(differing(root).length, 2);
});

test("every skill that uses a script is in the manifest", () => {
  assert.deepEqual(unlisted(), []);
});

test("manifest check fails for a skill that uses a script without a listing", () => {
  const root = fixture();
  assert.deepEqual(unlisted(root), []);
  mkdirSync(join(root, "skills/set/skill-b"), { recursive: true });
  writeFileSync(join(root, "skills/set/skill-b/SKILL.md"), "Run scripts/tool.mjs here.\n");
  assert.deepEqual(unlisted(root), ["skills/set/skill-b uses tool.mjs"]);
});

test("scripts know nothing about the agent environment", () => {
  for (const file of scriptSources()) {
    const text = readFileSync(join(repoRoot, "scripts", file), "utf8");
    assert.doesNotMatch(text, AGENT_BINDING, `${file} mentions an agent-specific path or variable`);
  }
});

test("agent-binding pattern catches agent paths and variables", () => {
  for (const bad of ["~/.claude/x", "process.env.CLAUDE_PLUGIN_ROOT", ".cursor/rules", "ANTHROPIC_API_KEY"]) {
    assert.match(bad, AGENT_BINDING);
  }
  assert.doesNotMatch("console.log('plain script')", AGENT_BINDING);
});

test("a skill folder copied alone runs its script", () => {
  for (const { script, copy } of copyPaths()) {
    const alone = mkdtempSync(join(tmpdir(), "alone-"));
    const skill = dirname(dirname(copy));
    cpSync(skill, join(alone, basename(skill)), { recursive: true });
    const run = spawnSync("node", [join(alone, basename(skill), "scripts", script)], { encoding: "utf8" });
    assert.doesNotMatch(run.stderr, /Cannot find module|ERR_MODULE_NOT_FOUND/, `${script} in ${skill}`);
    assert.ok([0, 1, 2].includes(run.status), `${script} in ${skill} exited ${run.status}`);
  }
});

test("sections embedded in check.mjs equal the template headings", () => {
  const headings = (file) =>
    readFileSync(join(repoRoot, file), "utf8").split("\n").filter((l) => l.startsWith("## ")).map((l) => l.slice(3).trim());
  const source = readFileSync(join(repoRoot, "scripts/check.mjs"), "utf8");
  for (const file of ["skills/spec-driven/spec-write/templates/spec.md", "skills/spec-driven/spec-slice/templates/slice.md"]) {
    const literal = `sections: [${headings(file).map((n) => JSON.stringify(n)).join(", ")}]`;
    assert.ok(source.includes(literal), `check.mjs sections differ from ${file}`);
  }
});
