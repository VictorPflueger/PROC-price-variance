// Gate oracle G12 for the Vici 2.0 rebuild (taken over from Rebate Hunter 3.0.0): no test was skipped or deleted
// to get green. It compares this tree with 2.1.0, the base in history/base.txt (git show <base>:…):
//   files   every test file of 2.1.0 is still here;
//   suites  every suite tests/run-all.mjs ran is still run;
//   cases   every named case of the browser suites is still there, or replaced by the one named in REPLACED
//           with the reason (a case for a control that 3.0.0 removes on purpose);
//   skips   no test file gains a skip (test.skip, it.skip, describe.skip, a "SKIP" line, process.exit(0) early)
//           beyond what 2.1.0 had.
// Control: the same comparison against a tree with a file, a suite and a case removed must fail.
// Prints NO TEST DROPPED. Usage: node history/no-test-dropped.mjs [base ref, default main]
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.argv[2] || readFileSync(path.join(ROOT, "history", "base.txt"), "utf8").trim();
const git = (...a) => execFileSync("git", a, { cwd: ROOT, encoding: "utf8" });
const REPLACED = { "showcase:play": { by: "showcase:still", why: "Play is removed on purpose (Vici 2.0: nothing moves on by itself); still proves no step moves and the keys do" } };

const was = {
  files: git("ls-tree", "-r", "--name-only", BASE, "tests").split("\n").filter(Boolean),
  read: (f) => { try { return git("show", `${BASE}:${f}`); } catch { return ""; } }
};
const now = {
  files: (function walk(d) { return readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`])); })("tests"),
  read: (f) => (existsSync(path.join(ROOT, f)) ? readFileSync(path.join(ROOT, f), "utf8") : "")
};
const suites = (src) => [...src.matchAll(/\{ id: "([a-z-]+)"/g)].map((m) => m[1]);
const cases = (suite, src) => [...src.matchAll(/if \(wanted\("([a-z]+)"\)\)/g)].map((m) => `${suite}:${m[1]}`);
const SKIPS = /\b(?:test|it|describe)\.skip\b|^\s*console\.log\(`?["']?SKIP|process\.exit\(0\)/gm;
const skips = (src) => (src.match(SKIPS) || []).length;

function compare(before, after) {
  const out = [];
  for (const f of before.files) if (!after.files.includes(f)) out.push(`test file removed: ${f}`);
  const sb = suites(before.read("tests/run-all.mjs"));
  const sa = suites(after.read("tests/run-all.mjs"));
  for (const s of sb) if (!sa.includes(s)) out.push(`suite no longer run: ${s}`);
  for (const suite of ["showcase", "live"]) {
    const cb = cases(suite, before.read(`tests/${suite}.mjs`));
    const ca = cases(suite, after.read(`tests/${suite}.mjs`));
    for (const c of cb) if (!ca.includes(c) && !(REPLACED[c] && ca.includes(REPLACED[c].by))) out.push(`case removed: ${c}`);
  }
  for (const f of before.files.filter((x) => x.endsWith(".mjs"))) if (skips(after.read(f)) > skips(before.read(f))) out.push(`${f} gains a skip (${skips(before.read(f))} → ${skips(after.read(f))})`);
  return out;
}

// Control: a tree without tests/hexagon.mjs, without the live suite and without showcase:steps must fail.
const broken = {
  files: now.files.filter((f) => f !== "tests/hexagon.mjs"),
  read: (f) => now.read(f).replace(/\{ id: "live"[^\n]*\n/, "").replace('if (wanted("steps"))', 'if (false)').concat(f === "tests/unit.mjs" ? "\nit.skip('x');\n" : "")
};
const caught = compare(was, broken);
const want = ["test file removed: tests/hexagon.mjs", "suite no longer run: live", "case removed: showcase:steps", "tests/unit.mjs gains a skip"];
const missed = want.filter((w) => !caught.some((c) => c.startsWith(w)));
if (missed.length) { console.log(`FAIL  control: not caught: ${missed.join("; ")}`); process.exit(1); }
console.log(`PASS  control: a removed file, suite and case and an added skip are all caught`);

const problems = compare(was, now);
for (const [c, r] of Object.entries(REPLACED)) console.log(`REPLACED  ${c} by ${r.by}: ${r.why}`);
for (const p of problems) console.log(`FAIL  ${p}`);
if (problems.length) process.exit(1);
console.log(`${was.files.length} test files of ${BASE} all here, ${suites(now.read("tests/run-all.mjs")).length} suites run, no case dropped, no skip added.`);
console.log("NO TEST DROPPED");
