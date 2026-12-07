// Gate oracle G10 for the Vici 2.0 rebuild (taken over from Rebate Hunter 9.0.0): Vici's own checks on every screen the page draws, not only on
// index.html as written. check-page.mjs reads the file; it cannot see what the scripts write while the
// case runs. So this opens each case in Chromium, walks it on every decision path, takes the rendered
// markup of each step (before and after the decision, and the end), and runs Vici's pure functions on it:
//   exhibits     numbered caption, source line, one point at most          (exhibit.mjs)
//   counts       a count opens what it counts                              (counts.mjs)
//   byline       the byline's standard                                     (byline.mjs)
//   writing      no dashes as punctuation, no stock words                  (writing.mjs)
//   panels       each panel labelled, their relation said once             (panels.mjs)
//   short forms  every short form written out, step by step: the claim, its sentence, the exhibits and
//                the bar; the case picker is chrome, like the band, and names cases as the data does (shortforms.mjs)
//   names        names, not record ids                                     (ids.mjs)
//   live dialog  the parts of vc-live in order                             (live.mjs)
//   no advance   nothing that walks the steps by itself                    (advance.mjs)
//   storage      what the browser keeps after a full run and a key typed   (storage.mjs, storedKeyProblems)
// Every check first fails on a planted mistake; if one does not, the oracle fails.
// Prints RUN CHECKS OK. Usage: NODE_PATH=<global modules> node history/run-checks.mjs [--vici <clone>]
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { pathToFileURL } from "node:url";
import { APP_ROOT, launchBrowser, serveStatic, openApp, viciDir, MOCK_KEY } from "../tests/lib/harness.mjs";

const at = process.argv.indexOf("--vici");
const VICI = at > 0 ? path.resolve(process.argv[at + 1]) : viciDir();
if (!VICI) { console.log("FAIL  no ViciDesign checkout (../ViciDesign, VICI_DIR or --vici)"); process.exit(1); }
const lib = async (f) => import(pathToFileURL(path.join(VICI, "scripts", "lib", f)).href);
const { exhibitProblems } = await lib("exhibit.mjs");
const { countProblems } = await lib("counts.mjs");
const { bylineProblems } = await lib("byline.mjs");
const { writingProblems } = await lib("writing.mjs");
const { panelProblems } = await lib("panels.mjs");
const { shortFormProblems } = await lib("shortforms.mjs");
const { recordIdProblems } = await lib("ids.mjs");
const { liveDialogProblems } = await lib("live.mjs");
const { autoAdvanceProblems } = await lib("advance.mjs");
const { storedKeyProblems } = await lib("storage.mjs");
const { SHORT_FORM_ALLOW } = await lib("shortforms.mjs");
// The prototype's glossary (js/glossary.js): short forms written out, and company names passed as names.
const { GLOSSARY, NAMES } = await import(pathToFileURL(path.join(APP_ROOT, "js", "glossary.js")).href);
const glossary = GLOSSARY.map((g) => g.term);
const allow = [...SHORT_FORM_ALLOW, ...NAMES.map((n) => n.term)];

// The ids of the company's records: every id and code field of the world.
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of ["world.js", "scenarios.js"]) vm.runInContext(readFileSync(path.join(APP_ROOT, "data", f), "utf8"), sandbox);
const { WORLD, SCENARIOS } = sandbox.window;
const IDS = new Set();
for (const [k, list] of Object.entries(WORLD)) if (Array.isArray(list)) for (const x of list) for (const f of ["id", "code", "order", "mpn"]) if (x[f]) IDS.add(String(x[f]));
const ids = [...IDS].filter((s) => s.length >= 4);
const slug = (sc) => sc.short.toLowerCase();
const noComments = (html) => html.replace(/<!--[\s\S]*?-->/g, "");

/** Every check on one rendered screen: [name, problems]. The step's own markup goes to the short-form check. */
function checks(html, stepHtml) {
  return [
    ["exhibits", exhibitProblems(html)], ["counts", countProblems(html)], ["byline", bylineProblems(html)],
    ["writing", writingProblems(html)], ["panels", panelProblems(html)], ["short forms", shortFormProblems(stepHtml, glossary, { allow })],
    ["names", recordIdProblems(html, ids)], ["live dialog", liveDialogProblems(html)], ["no advance", autoAdvanceProblems(html)]
  ];
}

const { base, close } = await serveStatic(APP_ROOT, 0);
const browser = await launchBrowser();
const snap = (p) => p.evaluate(() => {
  const doc = document.documentElement.cloneNode(true);
  doc.querySelectorAll("script, #boot").forEach((x) => x.remove());
  // The step as the room sees it: the claim, the sentence, the exhibits and the decision bar.
  const seen = (sel) => { const el = document.querySelector(sel)?.cloneNode(true); if (!el) return ""; el.querySelectorAll("[hidden], dialog:not([open]), .head-actions").forEach((x) => x.remove()); return el.outerHTML; };
  const step = [".vc-screen__head", ".vc-screen__body", "#move"].map(seen).join("\n");
  return { html: `<!doctype html>${doc.outerHTML}`, step };
});

// ---- controls: each check fails on a planted mistake in a real screen ------------------------------------
const controls = [];
{
  const p = await openApp(browser, base, { query: "?guide=0&step=gap" });
  const { html, step } = await snap(p);
  const plant = (name, bad, fn) => controls.push([name, fn(bad).length > 0]);
  plant("exhibits: an exhibit without its source line", html.replace(/<p class="vc-exhibit__source"[^>]*>[\s\S]*?<\/p>/, ""), exhibitProblems);
  plant("counts: a count that opens nothing", html.replace("</main>", '<button type="button" class="vc-count">3</button></main>'), countProblems);
  plant("byline: a byline without the website link", html.replace(/href="https:\/\/victorpflueger\.github\.io\/VIP\/index\.html"/, 'href="#"'), bylineProblems);
  plant("writing: an em dash", html.replace("</main>", "<p>Lyon pays more — much more.</p></main>"), writingProblems);
  plant("panels: a panel without its label", html.replace(/<p class="vc-panel-label"[^>]*>[\s\S]*?<\/p>/, ""), panelProblems);
  plant("short forms: MRO never written out nor in the glossary", step.replace("</h1>", " MRO</h1>"), (h) => shortFormProblems(h, glossary, { allow }));
  plant("short forms: ECB in the glossary but not written out", step.replace("</h1>", " ECB</h1>"), (h) => shortFormProblems(h, glossary, { allow }));
  plant("names: a supplier number on screen", html.replace("</main>", `<p>Supplier ${WORLD.supplier[2].id} is missing.</p></main>`), (h) => recordIdProblems(h, ids));
  plant("live dialog: a start button that is not disabled", html.replace(/(id="live-start"[^>]*) disabled/, "$1"), liveDialogProblems);
  plant("no advance: a Play button", html.replace("</main>", '<button type="button">Play</button></main>'), autoAdvanceProblems);
  plant("storage: the API key left in session storage", { session: ["pv.anthropic.key"], local: ["vc-theme"] }, (s) => storedKeyProblems(s, { prefix: "pv" }));
  await p.context().close();
}
for (const [what, ok] of controls) console.log(`${ok ? "PASS" : "FAIL"}  control: ${what}`);
if (controls.some(([, ok]) => !ok)) { await browser.close(); await close(); console.log("\nA check did not fail on its planted mistake: the oracle cannot be trusted."); process.exit(1); }
console.log("CONTROLS OK\n");

// ---- every case, every decision path, every screen -----------------------------------------------------
const problems = [];
let screens = 0;
const record = (where, { html, step }) => {
  screens += 1;
  for (const [name, found] of checks(html, step)) for (const f of found) problems.push(`${where}: ${name}: ${f}`);
};
const STEP_IDS = ["tip", "compare", "gap", "decide", "drafts"];
const walk = async (p, where) => {
  for (const [i, id] of STEP_IDS.entries()) {
    const b = p.locator(`#steps .vc-step:nth-child(${i + 1}) .vc-step__button`);
    if (await b.isDisabled()) break;
    await b.click();
    await p.waitForTimeout(120);
    record(`${where}, ${id}`, await snap(p));
  }
};
for (const sc of SCENARIOS) {
  // A case that asks the person to confirm a cluster first: both answers.
  const probe = await openApp(browser, base, { query: `?guide=0&case=${slug(sc)}&step=compare` });
  const confirms = (await probe.locator("#move #same").count()) ? ["same", "not-same"] : [null];
  await probe.context().close();
  for (const confirm of confirms) {
    let choices = [null];
    for (let c = 0; c < choices.length; c++) {
      const p = await openApp(browser, base, { query: `?guide=0&case=${slug(sc)}` });
      if (confirm) {
        await p.click('#steps [data-step="compare"] .vc-step__button');
        await p.waitForTimeout(150);
        record(`${sc.short}, before the confirmation`, await snap(p));
        await p.click(`#move #${confirm}`);
        await p.waitForTimeout(400);
      }
      await walk(p, `${sc.short}${confirm ? `, ${confirm}` : ""}`);
      const options = await p.locator(".option[data-option]").evaluateAll((els) => els.map((e) => e.dataset.option));
      if (c === 0 && options.length) choices = [...options, "accept"];
      const choice = choices[c];
      const where = `${sc.short}${confirm ? `, ${confirm}` : ""}, ${choice || "no decision"}`;
      if (choice) {
        await p.click('#steps [data-step="decide"] .vc-step__button');
        if (choice === "accept") { await p.selectOption("#accept-reason", { index: 1 }); await p.click(".option--accept button"); }
        else await p.click(`.option[data-option="${choice}"] .option-approve`);
        await p.waitForTimeout(300);
        record(`${where}, decided`, await snap(p));
        const next = p.locator("#move #go");
        if (await next.count()) {
          await next.click();
          await p.waitForFunction(() => document.querySelector("#steps .vc-step--current")?.dataset.step === "drafts", null, { timeout: 10000 });
          record(`${where}, drafts`, await snap(p));
        }
        for (let k = 0; k < 3; k++) { const a = p.locator("#move #approve-all"); if (!(await a.count())) break; await a.first().click(); await p.waitForTimeout(300); }
      }
      await p.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; }));
      record(`${where}, the end`, await snap(p));
      if (p.errors.length) problems.push(`${where}: page errors ${p.errors.join(" | ")}`);
      await p.context().close();
    }
  }
}
// The guide open, the live dialog open with a key typed: what the browser keeps then.
{
  const p = await openApp(browser, base, {});
  record("the guide, open", await snap(p));
  await p.keyboard.press("Escape");
  await p.click("#run-live");
  await p.waitForSelector("#live[open]");
  record("the live dialog, open", await snap(p));
  await p.fill("#live-key", MOCK_KEY);
  await p.check("#live-ack");

  await p.reload();
  await p.waitForSelector('html[data-boot="ready"]');
  const kept = await p.evaluate(async () => ({
    local: Object.keys(localStorage), session: Object.keys(sessionStorage), cookie: document.cookie,
    databases: (await (indexedDB.databases?.() || Promise.resolve([]))).map((d) => d.name), caches: "caches" in self ? await caches.keys() : []
  }));
  for (const f of storedKeyProblems(kept, { prefix: "pv" })) problems.push(`storage after a run and a key typed: ${f}`);
  const all = await p.evaluate(() => [...Object.values(localStorage), ...Object.values(sessionStorage)].join(" "));
  if (all.includes(MOCK_KEY)) problems.push("storage: the key typed is kept");
  console.log(`storage kept: ${JSON.stringify(kept)}`);
  await p.context().close();
}
await browser.close();
await close();

const unique = [...new Set(problems)];
const shown = process.argv.includes("--all") ? unique.length : 60;
for (const x of unique.slice(0, shown)) console.log(`FAIL  ${x}`);
if (unique.length > shown) console.log(`… and ${unique.length - shown} more (--all lists them)`);
console.log(`\n${screens} screens of ${SCENARIOS.length} cases on every decision path, the guide and the live dialog: ${unique.length} problem(s).`);
if (unique.length) process.exit(1);
console.log("RUN CHECKS OK");
