// Gate oracle G17 for the Vici 2.0 rebuild: every check on the pull request's head is green. Reads the
// head commit of this branch (git rev-parse HEAD, which must equal the remote branch's), then GitHub's
// check runs for it through the gh CLI (REST). Green: at least one check run, every one completed, each
// concluded success, neutral or skipped; the tests workflow's job (it names the engine) among them.
// Control: the same rule on a planted failed run must say no.
// Prints CI GREEN OK. Usage: node history/ci-green.mjs [sha]
import { execFileSync } from "node:child_process";

const REPO = "VictorPflueger/PROC-price-variance";
const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const sha = process.argv[2] || git("rev-parse", "HEAD");
const branch = git("rev-parse", "--abbrev-ref", "HEAD");
const green = (runs) => runs.length > 0 && runs.every((r) => r.status === "completed" && ["success", "neutral", "skipped"].includes(r.conclusion));
const problems = [];
if (green([{ name: "tests", status: "completed", conclusion: "success" }, { name: "x", status: "completed", conclusion: "failure" }])) problems.push("control: a failed run passed the rule");
if (!process.argv[2]) {
  const remote = JSON.parse(execFileSync("gh", ["api", `repos/${REPO}/branches/${branch}`], { encoding: "utf8" })).commit.sha;
  if (remote !== sha) problems.push(`the remote branch is at ${remote.slice(0, 7)}, not ${sha.slice(0, 7)}: push first`);
}
const runs = JSON.parse(execFileSync("gh", ["api", `repos/${REPO}/commits/${sha}/check-runs?per_page=100`], { encoding: "utf8" })).check_runs
  .map((r) => ({ name: r.name, status: r.status, conclusion: r.conclusion }));
if (!green(runs)) problems.push(`not green: ${runs.map((r) => `${r.name} ${r.status}/${r.conclusion}`).join(", ") || "no check runs yet"}`);
if (!runs.some((r) => /test|engine/i.test(r.name))) problems.push(`no tests run among ${runs.map((r) => r.name).join(", ")}`);
for (const p of problems) console.log(`FAIL  ${p}`);
if (problems.length) process.exit(1);
console.log(`${sha.slice(0, 7)}: ${runs.map((r) => `${r.name} ${r.conclusion}`).join(", ")}\nCI GREEN OK`);
