// Gate oracle G6 for the Vici 2.0 rebuild (taken over from Rebate Hunter 9.0.0): the screen as Vici's layout guideline sets it, for every case on every
// decision path. At 1280 × 720 (a projector) and 1024 × 768, in light and dark:
//   - the band keeps one row, and the page neither scrolls nor runs wider than the window;
//   - the claim takes two lines at most, with its figure marked;
//   - the decision bar and the byline are in view, and the exhibits end above the bar (they scroll inside
//     the body, as Vici's own starters do);
//   - at 1280 × 720, at the decision and just after it, every option, doing nothing included, stands in full
//     above the bar.
// Control: the same probe on a page whose options are made taller must report options under the bar.
// Prints LAYOUT OK. Usage: NODE_PATH=<global modules> node history/layout.mjs
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { APP_ROOT, launchBrowser, serveStatic, openApp } from "../tests/lib/harness.mjs";

const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(readFileSync(path.join(APP_ROOT, "data", "scenarios.js"), "utf8"), sandbox);
const { SCENARIOS } = sandbox.window;
const slug = (sc) => sc.short.toLowerCase();

/** Runs in the page: the layout's problems as they stand. */
const probe = (options) => {
  const out = [];
  const root = document.documentElement;
  if (root.scrollWidth > innerWidth + 1) out.push(`the page is ${root.scrollWidth} px wide`);
  if (root.scrollHeight > innerHeight + 1) out.push(`the page scrolls to ${root.scrollHeight} px`);
  const mids = [".vc-header__brand", "#mode-tag", "#steps", "[data-vc-guide-open]", "[data-vc-theme-toggle]"].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return (r.top + r.bottom) / 2; });
  if (Math.max(...mids) - Math.min(...mids) > 16) out.push("the band runs to a second row");
  const claim = document.querySelector("#claim");
  const lines = Math.round(claim.getBoundingClientRect().height / parseFloat(getComputedStyle(claim).lineHeight));
  if (lines > 2) out.push(`the claim takes ${lines} lines ("${claim.innerText.trim()}")`);
  const mark = claim.querySelector("mark");
  if (mark && !claim.innerText.includes(mark.innerText)) out.push("the claim's mark is not in its words");
  const bar = document.querySelector("#move").getBoundingClientRect();
  const foot = document.querySelector(".vc-screen__foot").getBoundingClientRect();
  if (bar.top < 0 || bar.bottom > innerHeight + 1) out.push("the decision bar is out of view");
  if (foot.bottom > innerHeight + 1) out.push("the byline is out of view");
  const body = document.querySelector(".vc-screen__body").getBoundingClientRect();
  if (body.bottom > bar.top + 1) out.push("the exhibits run under the bar");
  if (options) {
    const opts = [...document.querySelectorAll(".option")];
    const low = opts.filter((o) => o.getBoundingClientRect().bottom > bar.top + 1 || o.getBoundingClientRect().top < body.top - 1);
    if (!opts.length) out.push("no options at the decision");
    if (low.length) out.push(`${low.length} of ${opts.length} options not in full above the bar (${low.map((o) => o.dataset.option).join(", ")})`);
  }
  return out;
};

const { base, close } = await serveStatic(APP_ROOT, 0);
const browser = await launchBrowser();
// Control: taller options must be caught under the bar.
{
  const p = await openApp(browser, base, { query: "?guide=0&step=decide" });
  await p.addStyleTag({ content: ".option { height: 9rem; }" }).catch(async () => p.evaluate(() => document.querySelectorAll(".option").forEach((o) => { o.style.height = "9rem"; })));
  await p.evaluate(() => document.querySelectorAll(".option").forEach((o) => { o.style.height = "9rem"; }));
  const found = await p.evaluate(probe, true);
  await p.context().close();
  if (!found.some((x) => /options not in full/.test(x))) { console.log(`FAIL  control: taller options were not caught (${found.join("; ")})`); process.exit(1); }
  console.log("PASS  control: taller options are caught under the bar");
}
const problems = [];
let screens = 0;
// The paths: each case, with each answer to a confirmation it asks for, and each option, accepting the gap included.
const paths = [];
{
  const p = await openApp(browser, base, { query: "?guide=0" });
  for (const sc of SCENARIOS) {
    await p.goto(`${base}?guide=0&case=${slug(sc)}&step=decide`);
    await p.waitForSelector('html[data-boot="ready"]');
    const confirm = await p.locator("#move #same").count();
    if (confirm) { await p.click("#move #same"); await p.waitForTimeout(400); await p.click('#steps [data-step="decide"] .vc-step__button'); await p.waitForTimeout(150); }
    const opts = await p.locator(".option[data-option]").evaluateAll((els) => els.map((e) => e.dataset.option));
    const choices = opts.length ? [...opts, "accept"] : [null];
    for (const c of confirm ? ["same", "not-same"] : [null]) for (const o of c === "not-same" ? [null] : choices) paths.push([sc, c, o]);
  }
  await p.context().close();
}
for (const [width, height] of [[1280, 720], [1024, 768]]) {
  for (const dark of [false, true]) {
    for (const [sc, confirm, choice] of paths) {
      const at = `${width}×${height} ${dark ? "dark" : "light"}, ${sc.short}${confirm ? `, ${confirm}` : ""}, ${choice || "no decision"}`;
      const p = await openApp(browser, base, { width, height, dark, query: `?guide=0&case=${slug(sc)}` });
      const look = async (where, options = false) => { screens += 1; for (const x of await p.evaluate(probe, options && width === 1280)) problems.push(`${at}, ${where}: ${x}`); };
      if (confirm) {
        await p.click('#steps [data-step="compare"] .vc-step__button');
        await p.waitForTimeout(150);
        await look("before the confirmation");
        await p.click(`#move #${confirm}`);
        await p.waitForTimeout(400);
      }
      for (const [i, id] of ["tip", "compare", "gap", "decide"].entries()) {
        const b = p.locator(`#steps .vc-step:nth-child(${i + 1}) .vc-step__button`);
        if (await b.isDisabled()) break;
        await b.click();
        await p.waitForTimeout(150);
        await look(id, id === "decide" && !!choice);
      }
      if (choice) {
        if (choice === "accept") { await p.selectOption("#accept-reason", { index: 1 }); await p.click(".option--accept button"); }
        else await p.click(`.option[data-option="${choice}"] .option-approve`);
        await p.waitForTimeout(250);
        await look("decided", true);
        await p.click("#move #go");
        await p.waitForTimeout(300);
        await look("drafts");
        for (let k = 0; k < 3; k++) { const a = p.locator("#move #approve-all"); if (!(await a.count())) break; await a.first().click(); await p.waitForTimeout(250); }
        await look("the end");
      }
      if (p.errors.length) problems.push(`${at}: page errors ${p.errors.join(" | ")}`);
      await p.context().close();
    }
  }
}
await browser.close();
await close();
const unique = [...new Set(problems)];
for (const x of unique.slice(0, 80)) console.log(`FAIL  ${x}`);
if (unique.length > 80) console.log(`… and ${unique.length - 80} more`);
console.log(`\n${screens} screens at 1280 × 720 and 1024 × 768, light and dark, ${SCENARIOS.length} cases on every path: ${unique.length} problem(s).`);
if (unique.length) process.exit(1);
console.log("LAYOUT OK");
