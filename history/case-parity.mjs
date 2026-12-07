// Gate oracle G9 for the Vici 2.0 rebuild: the case is unchanged. For every case of data/scenarios.js, along
// every decision path tests/vici.mjs walks, and at every stage of the run (before the decision, at the end), it
// collects each figure the presenter shows: every money amount, percentage and day count in the steps' stage
// data and the key figures, plus the engine's own numbers (the gap, the bar, each option's savings, one-off cost
// and residual). history/case-before.json holds them as 2.1.0 (bb50124) showed them, captured before any change.
// The gate passes when every path shows the same engine numbers and every figure the old page showed, and the
// new page shows no figure the old one did not.
// Control: a planted change to one option's savings must be caught.
// Usage: node history/case-parity.mjs           compare with history/case-before.json, prints CASE UNCHANGED OK
//        node history/case-parity.mjs --capture  write history/case-before.json from the code as it is
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GOLDEN = path.join(ROOT, "history", "case-before.json");
const read = (f) => readFileSync(path.join(ROOT, f), "utf8");
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of ["fx.js", "world.js", "scenarios.js", "sim_runs.js"]) vm.runInContext(read(`data/${f}`), sandbox);
const { WORLD, FX, SCENARIOS, SIM_RUNS } = sandbox.window;
const { DEFAULTS } = await import("../js/params.js");
const { playPath } = await import("../js/sim_check.js");
const { playHeadless } = await import("../js/estimate.js");
const { digest } = await import("../js/run.js");
const { story } = await import("../js/story.js");

const FIG = /(?:[€£$]\s?-?[\d,]+(?:\.\d+)?(?:\s?(?:k|M|bn))?|[+-]?\d+(?:\.\d+)?\s?%|\b\d+ days?\b)/g;
const figures = (v, out = new Set()) => {
  if (typeof v === "string") { for (const m of v.match(FIG) || []) out.add(m.replace(/\s+/g, " ").trim()); return out; }
  if (Array.isArray(v)) { v.forEach((x) => figures(x, out)); return out; }
  if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) if (!["id", "kind", "at"].includes(k)) figures(x, out);
  return out;
};
const r6 = (x) => (typeof x === "number" ? Math.round(x * 1e6) / 1e6 : x ?? null);
const engine = (run) => ({
  opportunity: r6(run.compare?.opportunity), justified: r6(run.compare?.justified), spread: r6(run.compare?.spread),
  bar: r6(run.compare?.benchmark?.price), flagged: run.compare ? !!run.compare.flagged : null,
  options: (run.options?.options || []).map((o) => [o.id, r6(o.savings), r6(o.one_off), r6(o.residual), o.days_to_first_saving ?? null]),
  recommended: run.options?.recommended ?? null, decision: run.decision?.option_id ?? null,
  drafts: run.drafts.map((d) => [d.type, d.status || "pending"])
});

const OPTION_PLANS = ["recommended", "other:0", "other:1", "reject-then-approve", "reject-all-then-accept", "accept"];
const CONFIRM_PLANS = ["confirmed", "confirmed:other-unit", "split:0", "rejected"];
const now = {};
for (const sc of SCENARIOS) {
  const def = SIM_RUNS[sc.id];
  const runs = [["as played", { events: await playHeadless({ world: WORLD, fx: FX, params: DEFAULTS, def }) }]];
  const confirms = JSON.stringify(def.steps).includes("\"confirm\"") ? CONFIRM_PLANS : [null];
  for (const confirm of confirms) for (const option of OPTION_PLANS) runs.push([`${confirm || "-"}/${option}`, await playPath(WORLD, FX, DEFAULTS, def, { confirm, option })]);
  for (const [name, r] of runs) {
    const cut = [r.events.findIndex((e) => e.type === "option_decision"), r.events.length].filter((i) => i > 0);
    for (const n of cut) {
      const run = digest(r.events.slice(0, n));
      const v = story({ world: WORLD, scenario: sc, run, params: DEFAULTS });
      const shown = figures([v.steps.map((s) => s.stage), v.kpis]);
      now[`${sc.id} ${name} @${n === r.events.length ? "end" : "decision"}`] = { engine: engine(run), figures: [...shown].sort() };
    }
  }
}

if (process.argv.includes("--capture")) {
  writeFileSync(GOLDEN, `${JSON.stringify({ base: read("history/base.txt").trim(), captured: new Date().toISOString().slice(0, 10), paths: now }, null, 1)}\n`);
  console.log(`Captured ${Object.keys(now).length} path stages to history/case-before.json.`);
  process.exit(0);
}

const before = JSON.parse(readFileSync(GOLDEN, "utf8")).paths;
function compare(a, b) {
  const problems = [];
  for (const k of Object.keys(a)) {
    if (!b[k]) { problems.push(`${k}: missing now`); continue; }
    if (JSON.stringify(a[k].engine) !== JSON.stringify(b[k].engine)) problems.push(`${k}: the engine's numbers differ`);
    const was = new Set(a[k].figures), is = new Set(b[k].figures);
    const lost = [...was].filter((f) => !is.has(f)), added = [...is].filter((f) => !was.has(f));
    if (lost.length) problems.push(`${k}: no longer shows ${lost.join(", ")}`);
    if (added.length) problems.push(`${k}: shows new figures ${added.join(", ")}`);
  }
  for (const k of Object.keys(b)) if (!a[k]) problems.push(`${k}: a path stage the old page did not have`);
  return problems;
}
// Control: one option's savings changed by €1 must be caught.
const planted = structuredClone(now);
const victim = Object.values(planted).find((p) => p.engine.options.length);
victim.engine.options[0][1] += 1;
if (!compare(before, planted).length) { console.log("FAIL  control: a changed saving was not caught; the oracle cannot be trusted"); process.exit(1); }
console.log("PASS  control: a changed saving is caught");
const problems = compare(before, now);
if (problems.length) { for (const p of problems.slice(0, 40)) console.log(`FAIL  ${p}`); console.log(`${problems.length} difference(s).`); process.exit(1); }
console.log(`PASS  ${Object.keys(now).length} path stages of ${SCENARIOS.length} cases show the same engine numbers and figures as ${read("history/base.txt").trim().slice(0, 7)}`);
console.log("CASE UNCHANGED OK");
