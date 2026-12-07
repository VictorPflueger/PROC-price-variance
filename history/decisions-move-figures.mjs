// Gate oracle G8 for the Vici 2.0 rebuild: every decision the person takes on a case moves at least one
// key figure, through Vici.figure. The decisions are the case's own: the consultants' confirmation
// (same service, or not) and, in every case with options, each option approved and the gap accepted with a
// reason. A moved figure is a call of Vici.figure, which the oracle wraps to watch, that changes a tile's
// value or draws the highlighter across it (mark): the decision stops Tip to decision and marks the time
// it stopped at, so accepting the gap, which leaves Unexplained a year as it was, moves that figure. An
// option decision also keeps Unexplained a year's old value struck through (s.vc-stat__was) and marks the
// new one. Clock ticks without a mark do not count. Approving or rejecting a draft is logged in the decision log and moves no figure:
// the key figures measure the gap and the time to decide, not the drafts.
// Control: with Vici.figure made a no-op, the same option decision must report no figure moved.
// The oracle's waits give the clock time to tick; a decision taken within the first second stops it at
// 0:00, which still counts once marked.
// Prints DECISIONS MOVE FIGURES OK. Usage: NODE_PATH=<global modules> node history/decisions-move-figures.mjs
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { APP_ROOT, launchBrowser, serveStatic, openApp } from "../tests/lib/harness.mjs";

const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(readFileSync(path.join(APP_ROOT, "data", "scenarios.js"), "utf8"), sandbox);
const { SCENARIOS } = sandbox.window;
const slug = (sc) => sc.short.toLowerCase();
const { base, close } = await serveStatic(APP_ROOT, 0);
const browser = await launchBrowser();
const problems = [];
let decisions = 0;

/** Wraps Vici.figure: every call that changes a tile's value is listed in window.__moved (the tile's name). */
const watch = (p, { broken = false } = {}) => p.evaluate((broken) => {
  window.__moved = [];
  const real = window.Vici.figure;
  window.Vici.figure = function (tile, text, opts) {
    const before = tile.querySelector(".vc-stat__value")?.textContent;
    const out = broken ? undefined : real.call(this, tile, text, opts);
    const changed = tile.querySelector(".vc-stat__value")?.textContent !== before;
    const tick = tile.dataset.vcKpi === "Tip to decision" && !opts?.mark;
    // Drawn: the highlighter is on the tile now (a mark element in its value), not merely asked for.
    const drawn = opts?.mark === true && !!tile.querySelector(".vc-stat__value mark");
    if ((changed || drawn) && !tick) window.__moved.push({ name: tile.dataset.vcKpi, was: !!tile.querySelector(".vc-stat__was"), mark: drawn });
    return out;
  };
}, broken);
const moved = (p) => p.waitForFunction(() => window.__moved.length > 0, null, { timeout: 8000 }).then(() => p.evaluate(() => window.__moved), () => []);

async function decide(sc, way, { broken = false } = {}) {
  const p = await openApp(browser, base, { query: `?case=${slug(sc)}&guide=0` });
  try {
    if (way === "same" || way === "not-same") {
      await p.click('#steps .vc-step[data-step="compare"] .vc-step__button');
      await p.waitForSelector(`#move #${way}`, { timeout: 15000 });
      await watch(p, { broken });
      await p.click(`#move #${way}`);
      return { m: await moved(p), option: false };
    }
    if (sc.id === "SC-CONSULT") {
      await p.click('#steps .vc-step[data-step="compare"] .vc-step__button');
      await p.waitForSelector("#move #same", { timeout: 15000 });
      await p.click("#move #same");
    }
    await p.waitForSelector('#steps .vc-step[data-step="decide"] .vc-step__button:not([disabled])', { timeout: 15000 });
    await p.click('#steps .vc-step[data-step="decide"] .vc-step__button');
    await watch(p, { broken });
    if (way === "accept") {
      await p.selectOption("#accept-reason", { index: 1 });
      await p.click(".option--accept .vc-button");
    } else await p.click(`.option[data-option="${way}"] .option-approve`);
    return { m: await moved(p), option: true };
  } finally {
    await p.context().close();
  }
}

// Control first.
const gloves = SCENARIOS.find((c) => c.id === "SC-GLOVES");
const control = await decide(gloves, "H", { broken: true });
if (control.m.length) problems.push("control: with Vici.figure a no-op the oracle still saw a figure move");

for (const sc of SCENARIOS) {
  const ways = [];
  if (sc.id === "SC-CONSULT") ways.push("same", "not-same");
  const p = await openApp(browser, base, { query: `?case=${slug(sc)}&guide=0` });
  if (sc.id === "SC-CONSULT") { await p.click('#steps .vc-step[data-step="compare"] .vc-step__button'); await p.waitForSelector("#move #same", { timeout: 15000 }); await p.click("#move #same"); }
  await p.waitForSelector('#steps .vc-step[data-step="decide"] .vc-step__button:not([disabled])', { timeout: 15000 });
  await p.click('#steps .vc-step[data-step="decide"] .vc-step__button');
  const opts = await p.$$eval(".option[data-option]", (rows) => rows.map((r) => r.dataset.option));
  await p.context().close();
  ways.push(...opts);
  for (const way of ways) {
    decisions += 1;
    const { m, option } = await decide(sc, way);
    if (!m.length) problems.push(`${slug(sc)} ${way}: no key figure moved`);
    else if (option && way !== "accept" && !m.some((x) => x.name === "Unexplained a year" && x.was && x.mark)) problems.push(`${slug(sc)} ${way}: ${m.map((x) => x.name).join(", ")} moved without the old value struck through and the new one marked`);
  }
}
await browser.close();
await close();
for (const p of problems) console.log(`FAIL  ${p}`);
if (problems.length) process.exit(1);
console.log(`${decisions} decisions on ${SCENARIOS.length} cases, each moved a key figure through Vici.figure (control caught).\nDECISIONS MOVE FIGURES OK`);
