// Gate oracle G5 for the Vici 2.0 rebuild (taken over from Rebate Hunter 9.0.0): nothing moves on by itself. Each state the presenter can leave the
// page in is opened in its own browser page and left alone for 30 s (IDLE_MS): the guide open on start, steps
// 1 to 4 before the decision, a link to step 5, step 4 just decided, step 5 with the drafts waiting, the end, the
// consultants' case waiting for the person's confirmation, and the live-run dialog open. Before and
// after, it reads the current step, the claim, the open dialog and the bar's words; any change fails the gate.
// It also fails on a Play control or a countdown on any of them. The states wait side by side, so the whole
// run takes about 30 s more than opening them.
// Control: a page whose script presses Next after 5 s must be caught, or the oracle fails.
// Prints IDLE GATE OK. Usage: NODE_PATH=<global modules> node history/idle-gate.mjs
import { APP_ROOT, launchBrowser, serveStatic, openApp } from "../tests/lib/harness.mjs";

const IDLE_MS = Number(process.env.IDLE_MS || 30000);
const { base, close } = await serveStatic(APP_ROOT, 0);
const browser = await launchBrowser();
const read = (p) => p.evaluate(() => ({
  step: document.querySelector("#steps .vc-step--current")?.dataset.step,
  claim: document.querySelector("#claim")?.innerText.trim(),
  dialog: [...document.querySelectorAll("dialog[open]")].map((d) => d.id).join(","),
  bar: document.querySelector("#move")?.innerText.replace(/\s+/g, " ").trim(),
  play: !!document.querySelector("#play, [data-play]") || [...document.querySelectorAll("button")].some((b) => /^(play|pause|resume|replay)$/i.test(b.innerText.trim())),
  countdown: /\bin \d+ ?s\b|next in/i.test(document.body.innerText)
}));
const decide = async (p) => { await p.click("#move button.vc-attention"); await p.waitForTimeout(300); };
const STATES = [
  ["the guide open on start", "", null],
  ...["tip", "compare", "gap", "decide"].map((id, i) => [`step ${i + 1}, ${id}, before the decision`, `?guide=0&step=${id}`, null]),
  ["a link to step 5 before the decision (it opens step 4, where the decision waits)", "?guide=0&step=drafts", null],
  ["step 4, just decided", "?guide=0&step=decide", decide],
  ["step 5, the drafts waiting", "?guide=0&step=decide", async (p) => { await decide(p); await p.click("#move button.vc-attention"); await p.waitForTimeout(300); }],
  ["the end, both drafts approved", "?guide=0&step=decide", async (p) => { await decide(p); await p.click("#move button.vc-attention"); await p.waitForTimeout(300); await p.click("#move button.vc-attention"); await p.waitForTimeout(300); }],
  ["the consultants' case, waiting for the person's confirmation", "?guide=0&case=consultants&step=compare", null],
  ["another case's end, the gap accepted", "?guide=0&case=hoses&step=decide", async (p) => { await p.selectOption("#accept-reason", { index: 1 }); await p.click(".option--accept button"); await p.waitForTimeout(300); }],
  ["the live-run dialog open", "?guide=0", async (p) => { await p.click("#run-live"); await p.waitForSelector("#live[open]"); }]
];

async function hold(name, query, prepare, sabotage = false) {
  const p = await openApp(browser, base, { query });
  if (prepare) await prepare(p);
  if (sabotage) await p.evaluate(() => setTimeout(() => document.querySelector("#move button")?.click(), 5000));
  await p.mouse.move(5, 5);
  const before = await read(p);
  await p.waitForTimeout(IDLE_MS);
  const after = await read(p);
  const problems = [];
  for (const k of ["step", "claim", "dialog", "bar"]) if (before[k] !== after[k]) problems.push(`${k} changed: "${before[k]}" → "${after[k]}"`);
  if (after.play) problems.push("a Play, Pause, Resume or Replay control");
  if (after.countdown) problems.push("a countdown on the page");
  if (p.errors.length) problems.push(`page errors: ${p.errors.join(" | ")}`);
  await p.context().close();
  return { name, before, problems };
}

const [control, ...results] = await Promise.all([
  hold("control: a script presses Next after 5 s", "?guide=0&step=tip", null, true),
  ...STATES.map(([name, q, prep]) => hold(name, q, prep))
]);
await browser.close();
await close();
if (!control.problems.length) { console.log("FAIL  control: a page that moves by itself was not caught; the oracle cannot be trusted"); process.exit(1); }
console.log(`PASS  control: caught (${control.problems[0]})`);
let failed = 0;
for (const r of results) {
  console.log(`${r.problems.length ? "FAIL" : "PASS"}  ${r.name}: held ${IDLE_MS / 1000} s on "${r.before.step}"${r.before.dialog ? ` with ${r.before.dialog} open` : ""}`);
  for (const x of r.problems) console.log(`        - ${x}`);
  failed += r.problems.length ? 1 : 0;
}
if (failed) { console.log(`\n${failed} of ${results.length} states moved.`); process.exit(1); }
console.log(`\n${results.length} states held ${IDLE_MS / 1000} s each with nothing moving.`);
console.log("IDLE GATE OK");
