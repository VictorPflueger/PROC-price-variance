// Gate oracle G21 for the Vici 2.0 rebuild: the FX snapshot workflow (.github/workflows/fx-snapshot.yml)
// still works. Its file and the three tools it runs are the base's (history/base.txt), byte for byte; the
// workflow parses as YAML with the steps the tools need; tools/build_world.mjs --check rebuilds the world
// from the snapshot in data/fx.js and finds data/ as committed; tools/check_world.mjs and
// tests/engine.mjs pass on it. build_fx.mjs itself needs the ECB and Frankfurter, which the workflow
// reaches and this sandbox does not, so it is only checked to parse.
// Control: a world file with one changed byte must fail the rebuild check.
// Prints FX SNAPSHOT OK. Usage: node history/fx-snapshot.mjs
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = readFileSync(path.join(ROOT, "history", "base.txt"), "utf8").trim();
const problems = [];
const FILES = [".github/workflows/fx-snapshot.yml", "tools/build_fx.mjs", "tools/build_world.mjs", "tools/check_world.mjs"];
for (const f of FILES) {
  const before = execFileSync("git", ["show", `${base}:${f}`], { cwd: ROOT });
  if (!before.equals(readFileSync(path.join(ROOT, f)))) problems.push(`${f} differs from ${base.slice(0, 7)}`);
}
const yaml = spawnSync("python3", ["-c", "import sys, yaml, json; print(json.dumps(yaml.safe_load(open(sys.argv[1]))))", path.join(ROOT, FILES[0])], { encoding: "utf8" });
if (yaml.status !== 0) problems.push(`the workflow does not parse: ${yaml.stderr.trim().split("\n").at(-1)}`);
else {
  const wf = JSON.parse(yaml.stdout);
  const runs = (wf.jobs?.snapshot?.steps || []).map((s) => s.run || "").join("\n");
  for (const t of ["node tools/build_fx.mjs", "node tools/build_world.mjs", "node tools/check_world.mjs", "node tests/engine.mjs"]) if (!runs.includes(t)) problems.push(`the workflow no longer runs ${t}`);
}
const node = (args) => spawnSync(process.execPath, args, { cwd: ROOT, encoding: "utf8" });
const parse = node(["--check", "tools/build_fx.mjs"]);
if (parse.status !== 0) problems.push(`tools/build_fx.mjs does not parse: ${parse.stderr.trim().split("\n")[0]}`);
// Control: one changed byte in the world must make the rebuild check fail.
const worldPath = path.join(ROOT, "data", "world.js");
const world = readFileSync(worldPath);
try {
  writeFileSync(worldPath, Buffer.concat([world, Buffer.from(" ")]));
  if (node(["tools/build_world.mjs", "--check"]).status === 0) problems.push("control: the rebuild check missed a changed world file");
} finally {
  writeFileSync(worldPath, world);
}
const rebuilt = node(["tools/build_world.mjs", "--check"]);
if (rebuilt.status !== 0) problems.push(`tools/build_world.mjs --check: ${(rebuilt.stdout + rebuilt.stderr).trim().split("\n").slice(-2).join(" | ")}`);
const checked = node(["tools/check_world.mjs"]);
if (checked.status !== 0 || !/WORLD OK/.test(checked.stdout)) problems.push(`tools/check_world.mjs: ${checked.stdout.trim().split("\n").at(-1)}`);
const engine = node(["tests/engine.mjs"]);
if (engine.status !== 0 || !/ENGINE OK/.test(engine.stdout)) problems.push(`tests/engine.mjs: ${engine.stdout.trim().split("\n").at(-1)}`);
for (const p of problems) console.log(`FAIL  ${p}`);
if (problems.length) process.exit(1);
console.log(`The workflow and its ${FILES.length - 1} tools are ${base.slice(0, 7)}'s, it parses, the world rebuilds from data/fx.js as committed, the world and the engine pass.\nFX SNAPSHOT OK`);
