#!/usr/bin/env node
// UserPromptSubmit hook of the plugin: keeps retro-capture visible while the agent works.
import { spawnSync } from "node:child_process";

const git = spawnSync("git", ["rev-parse", "--is-inside-work-tree"], { stdio: "ignore" });
if (git.status !== 0) process.exit(0);

process.stdout.write(
  "retro-capture reminder: when the user's message or the ongoing work corrects the agent, sends work back, fails a gate or check, or blocks a task, invoke the retro-capture skill now, then continue.\n"
);
