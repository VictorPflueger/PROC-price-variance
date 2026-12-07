// The presenter on Vici 2.0's screen: five steps over one case, in the shell js/shell.js wires (the band's
// stepper, the key figures, the case menu, the decision bar and the live-run dialog). The simulation plays
// the case's script at once through the agent's live tools (js/simulation.js at full speed), so every step
// is ready the moment the person asks for it; Run it live starts the same five steps with Claude on the
// visitor's key (js/live.js, loaded on demand). Both emit the same events, which js/run.js digests,
// js/story.js words and js/view.js draws.
//
// Nothing moves on by itself. Each step shows at once and waits: the decision bar says in words what to do
// next and holds the one action, Next names the step it opens, and only a click, a key or a clicker moves
// on. A live run never moves the page either: when the agent reaches a step, the bar offers it. Keys: the
// arrow keys, a clicker's PageDown and PageUp, 1 to 5 and Home. Links: ?case=gloves&step=gap opens a step.

import { createShell, getParam, setParam } from "./shell.js";
import { bus, newRunId } from "./events.js";
import { createSimulationPlayer } from "./simulation.js";
import { DEFAULTS } from "./params.js";
import { MODELS, DEFAULT_MODEL } from "./config.js";
import { digest, STEP_IDS } from "./run.js";
import { story, STEPS } from "./story.js";
import { renderStep, renderLog } from "./view.js";
import { writeOut } from "./glossary.js";
import { playHeadless, estimateCost } from "./estimate.js";
import { money } from "./plain.js";

const W = window.WORLD;
const FX = window.FX;
const CASES = window.SCENARIOS;
const SCRIPTS = window.SIM_RUNS;
const slug = (c) => c.short.toLowerCase();
const $ = (id) => document.getElementById(id);
// The data calls the gloves case "Gloves at three sites", but its orders come from four plants, as step 1
// says; the page names it by what the visitor sees. The data stays as 1.0.0 wrote it (tests/fingerprint.mjs).
const TITLES = { "SC-GLOVES": "Gloves at four plants" };
const title = (c) => TITLES[c.id] || c.title;
const modelName = (id) => MODELS.find((m) => m.id === id)?.label || id;
const NUDGE_MS = 6000;

const player = createSimulationPlayer({ getSpeed: () => Infinity, getWorld: () => W, getFx: () => FX, getParams: () => DEFAULTS });
/** The live-run estimate of each case: { per: { [model id]: { eur, calls } }, sonnet, events }. */
const estimates = new Map();
const S = { scenario: null, step: 0, mode: "simulation", model: DEFAULT_MODEL, runId: null, events: [], view: null, run: null, live: null, frame: 0, clockOn: false };
let shell = null;
let clock = null;

export async function start() {
  const guide = $("guide");
  shell = createShell({
    steps: STEPS,
    onStep(id, how) {
      S.step = STEP_IDS.indexOf(id);
      render();
      const shown = S.view.steps[S.step];
      if (how !== "code") {
        shell.announce(`Step ${S.step + 1} of 5, ${shown.label}: ${shown.claim.text}.${shown.turn ? ` Your turn: ${shown.turn}` : ""}`);
        $("claim").focus({ preventScroll: true });
      }
      quiet();
    },
    onLive: (opts) => startLive(opts),
    onCase: (s) => { openCase(CASES.find((c) => slug(c) === s) || CASES[0]); },
    estimate: (modelId) => {
      const e = estimates.get(S.scenario?.id)?.per[modelId];
      return e ? `Estimate for this case with ${modelName(modelId)}: about ${money(e.eur)}.` : "";
    },
    checkKey: async (key) => (await import("./live.js")).checkKey(key),
    modeTips: {
      simulation: "A replay of the agent's run through its live tools: the engine computes every figure and no model is called. Run it live offers a live run.",
      live: "A live run: Claude works on your key, the engine computes every figure, and nothing is sent without your approval."
    }
  });
  // Tip to decision: from the tip on screen (the guide closed) to the person's decision. The decision stops
  // it, and Vici.figure draws the highlighter across the time it stopped at: every decision moves it.
  clock = shell.createClock((text, running) => shell.setKpi("Tip to decision", { value: text.replace(/^0(\d:)/, "$1"), mark: !running && clock?.elapsedMs() > 0 }));

  bus.onAny((ev) => {
    if (!ev.run_id || ev.run_id !== S.runId) return;
    S.events.push(ev);
    schedule();
  });
  for (const t of ["pointerdown", "keydown", "wheel"]) document.addEventListener(t, () => { if (S.view) requestAnimationFrame(quiet); }, { capture: true, passive: true });
  // The clock starts when the guide closes, with the tip on screen. Closing the guide moves nothing.
  guide.addEventListener("vc:guideclose", () => {
    startClock();
    if (document.activeElement === document.body) $("main").focus({ preventScroll: true });
  });

  const first = CASES.find((c) => slug(c) === getParam("case")) || CASES.find((c) => c.start_here) || CASES[0];
  const asked = STEP_IDS.includes(getParam("step")) ? getParam("step") : null;
  const status = $("boot-status");
  if (status) status.textContent = `Comparing the ${first.short.toLowerCase()}' prices…`;
  await fillGuide();
  openCase(first, { keepAddress: true });
  await rested();
  render();
  // A link to a step opens it once the run has come that far, or the furthest step it reached.
  if (asked) {
    const i = Math.min(STEP_IDS.indexOf(asked), S.view.steps.findLastIndex((st) => st.ready));
    shell.go(STEP_IDS[i], "code");
  }
}

const startClock = () => { if (S.clockOn || $("guide").open) return; S.clockOn = true; clock.start(); };

/** Resolves once the run waits for the person or has ended, so the first screen shows every figure. */
function rested(limit = 10000) {
  const t0 = Date.now();
  return new Promise((resolve) => {
    const check = () => {
      const r = digest(S.events);
      if (r.options || (r.confirmation && !r.confirmed) || r.end || Date.now() - t0 > limit) resolve();
      else setTimeout(check, 20);
    };
    check();
  });
}

// ---- a case ---------------------------------------------------------------------------------------

function openCase(scenario, { keepAddress = false } = {}) {
  stopRun();
  S.scenario = scenario;
  S.mode = "simulation";
  S.events = [];
  S.step = 0;
  shell.setMode("simulation");
  $("agent-note").textContent = "replayed, not live";
  shell.setCases(CASES.map((c) => ({ slug: slug(c), title: title(c), short: title(c), hint: c.seed })), slug(scenario));
  if (!keepAddress) setParam("case", slug(scenario));
  S.runId = newRunId();
  bus.beginRun({ run_id: S.runId, mode: "simulation" });
  bus.emit("run_start", { run_id: S.runId, mode: "simulation", entry: "scenario", scenario_id: scenario.id, title: scenario.title, seed: scenario.seed, sim_source: SCRIPTS[scenario.id].source });
  player.play(SCRIPTS[scenario.id], { scenario });
  estimateFor(scenario).then(() => { shell.refreshLive(); schedule(); });
  clock.reset();
  S.clockOn = false;
  startClock();
  render();
  shell.go(STEP_IDS[0], "code");
}

function stopRun() {
  if (player.isActive()) player.abort("Another case was opened.");
  if (S.live?.isActive()) S.live.abort("Back to the simulation.");
  S.live = null;
  bus.endRun();
}

function schedule() {
  if (S.frame) return;
  S.frame = requestAnimationFrame(() => { S.frame = 0; render(); });
}

// ---- drawing ----------------------------------------------------------------------------------------

function render() {
  const run = digest(S.events);
  const view = story({ world: W, scenario: S.scenario, run, mode: S.mode, params: DEFAULTS });
  S.run = run;
  S.view = view;
  // The clock stops at the person's decision, or at the agent's answer when there is nothing to decide.
  if (S.clockOn && clock.running() && (run.decision || (run.report && !run.options) || (run.confirmed?.decision === "rejected"))) clock.stop();
  shell.setReached(STEP_IDS[Math.max(0, view.steps.findLastIndex((s) => s.ready))]);
  view.steps.forEach((st) => { document.querySelector(`#steps [data-step="${st.id}"]`).dataset.waits = String(!!st.waits); });
  const step = view.steps[S.step];
  renderStep(step, { approve, accept, draft, mode: S.mode }, S.step);
  renderLog(S.step >= 3 ? view.log : []);
  const alert = $("story-alert");
  alert.hidden = !view.ended;
  alert.textContent = view.ended ? `The live run stopped. ${view.ended.text}` : "";
  $("story-working").hidden = !step.working;
  $("story-working-text").textContent = step.working || "";
  kpis(view, run);
  document.body.dataset.step = step.id;
  drawMove();
}

function kpis(view, run) {
  const k = view.kpis;
  const u = k.unexplained;
  shell.setKpi("Unexplained a year", u
    ? { value: u.after || u.value, was: u.after ? u.value : undefined, note: u.note, mark: !!u.after }
    : { value: k.empty, note: k.waiting || "the agent is checking" });
  shell.setKpi("Highest vs best price", k.highest ? { value: k.highest.value, note: k.highest.note } : { value: k.empty, note: k.waiting || "the agent is checking" });
  shell.setKpi("Tip to decision", { note: !S.clockOn ? "starts with the tip" : k.clockNote });
  if (S.mode === "live") {
    shell.setKpi("Session cost", { label: "Session cost", value: money(run.cost?.eur || 0), note: `measured, ${modelName(S.model)}` });
  } else {
    const est = estimates.get(S.scenario.id);
    shell.setKpi("Session cost", { label: "Session cost", value: est ? `≈ ${money(est.sonnet.eur)}` : "…", note: "a live run; this replay: €0" });
  }
}

// ---- the decision bar ---------------------------------------------------------------------------------

/** What the bar says and offers; the one action the page waits for draws the eye. */
function moveFor() {
  const v = S.view;
  const run = S.run;
  const here = v.steps[S.step];
  const next = v.steps[S.step + 1];
  const live = S.mode === "live";
  const goTo = (i, label, extra = {}) => ({ id: "go", label, icon: i < S.step ? "chevron-left" : "chevron-right", onClick: () => goStep(i), ...extra });
  if (live && !run.end) {
    const wait = v.steps.findIndex((s) => s.waits);
    if (wait >= 0 && wait !== S.step) return { tone: "move", text: `Claude waits for your ${wait === 3 ? "decision" : wait === 1 ? "answer" : "approval"} in step ${wait + 1}.`, actions: [goTo(wait, `Go to step ${wait + 1}`, { attention: "now" })] };
    if (wait < 0) {
      const at = Math.min(run.reached, 4);
      const stop = { id: "stop", label: "Stop the live run", icon: "stop", kind: "secondary", onClick: () => S.live?.abort("You stopped the live run.") };
      const ahead = Math.min(run.reached, v.steps.findLastIndex((s) => s.ready));
      if (ahead > S.step) return { tone: "working", title: "Claude is working", text: `Claude reached step ${ahead + 1}, ${STEPS[ahead].label}: ${STEPS[ahead].doing}.`, actions: [goTo(ahead, `Go to step ${ahead + 1}: ${STEPS[ahead].label}`, { attention: "now" }), stop] };
      return { tone: "working", title: "Claude is working", text: `Step ${at + 1}, ${STEPS[at].label}: ${STEPS[at].doing}.`, actions: [stop] };
    }
  }
  if (live && run.end && !here.waits && !(next && next.ready)) {
    const ok = ["done", "no_findings"].includes(run.end.status);
    return { tone: "done", title: ok ? "Done" : "The live run stopped", text: ok ? "Nothing was sent. The simulation is one click away." : `${v.ended?.text || "It ended early."}`,
      actions: [{ id: "replay", label: "Back to the simulation", icon: "refresh", kind: "secondary", onClick: () => openCase(S.scenario) }] };
  }
  if (!run.compare && !run.confirmation && !run.end && !live && S.events.length < 5) return { tone: "working", title: "Starting", text: "The agent reads the tip.", actions: [] };
  if (here.waits && here.id === "compare") {
    return { tone: "move", text: here.turn, actions: [
      { id: "same", label: "Same service", icon: "check", attention: "now", onClick: () => confirm(true) },
      { id: "not-same", label: "Not the same", kind: "secondary", onClick: () => confirm(false) }] };
  }
  if (here.waits && here.id === "decide") {
    const rec = here.stage.cards?.find((c) => c.recommended && c.status === "open");
    return { tone: "move", text: here.turn, actions: [rec
      ? { id: "approve-recommended", label: "Approve the recommended option", icon: "check", attention: "now", onClick: () => approve(rec.id) }
      : { id: "choose-reason", label: "Choose a reason to accept", icon: "chevron-up", attention: "now", onClick: () => $("accept-reason")?.focus() }] };
  }
  if (here.waits && here.id === "drafts") {
    const drafts = run.drafts;
    const open = drafts.filter((d) => (d.status || "pending") === "pending").length;
    const label = open === drafts.length ? (open === 2 ? "Approve both" : open === 1 ? "Approve the draft" : "Approve all") : `Approve the other ${open}`;
    return { tone: "move", text: here.turn, actions: [{ id: "approve-all", label, icon: "check", attention: "now", onClick: approveAll }] };
  }
  if (here.id === "drafts" && !run.decision && run.options) {
    return { tone: "move", text: "The agent drafts only for an option you approve. Decide in step 4 first.", actions: [goTo(3, "Back to step 4: Your decision", { attention: "now" })] };
  }
  if (next && next.ready) {
    const decided = (here.id === "decide" && run.decision) || (here.id === "compare" && run.confirmed);
    const text = decided ? `Decided. Next, step ${S.step + 2}: ${next.next}.` : `Next, step ${S.step + 2}: ${next.next}.`;
    return { tone: "move", text, actions: [goTo(S.step + 1, `Next: ${next.label}`, { attention: decided ? "now" : "nudge" })] };
  }
  if (!next || here.id === "drafts" || v.finished) {
    const elapsed = clock.running() || !clock.elapsedMs() ? "" : document.querySelector('[data-vc-kpi="Tip to decision"] .vc-stat__value')?.textContent.trim() || "";
    const accepted = run.decision?.option_id === "accept";
    return { tone: "done", title: "Done", text: `${elapsed && run.decision ? `Tip to decision in ${elapsed}. ` : ""}${accepted ? "You accepted the gap with its reason; nothing goes to the suppliers." : "Nothing was sent."}`,
      actions: [{ id: "cases", label: "Another case", icon: "chevron-down", kind: "secondary", onClick: () => shell.openCases() },
        { id: "again", label: "Start this case again", icon: "refresh", kind: "ghost", onClick: () => openCase(S.scenario) }] };
  }
  return { tone: "working", title: "The agent is working", text: `Step ${S.step + 2}, ${next.label}, opens when it is ready.`, actions: [] };
}

/** The bar, through the shell; then Vici's vc-attention on the action the page waits for: at once where the
 * person decides or approves, after six quiet seconds where Next is all that is left. It only draws the eye:
 * nothing presses the button but the person. */
let idle = 0;
function drawMove() {
  const m = moveFor();
  shell.setMove({ ...m, title: m.title || "Your turn", actions: m.actions.map((a) => ({ ...a, attention: !!a.attention })) });
  // Every short form written out where it first appears on the step: the claim, the exhibits, then the bar.
  writeOut([document.querySelector(".vc-screen__head"), document.querySelector(".vc-screen__body"), $("move")]);
  const want = m.actions.find((a) => a.attention);
  const button = document.querySelector("#move [data-attention]");
  if (!button || !want) return;
  if (want.attention === "now") button.classList.add("vc-attention");
  else if (!button.classList.contains("vc-attention") && !idle) {
    idle = setTimeout(() => { idle = 0; if (!covered()) document.querySelector("#move [data-attention]")?.classList.add("vc-attention"); }, NUDGE_MS);
  }
}
/** A click, a key or a scroll starts the six seconds again. */
function quiet() {
  clearTimeout(idle);
  idle = 0;
  if (moveFor().actions.find((a) => a.attention)?.attention === "nudge") document.querySelector("#move [data-attention]")?.classList.remove("vc-attention");
  drawMove();
}
const covered = () => !!document.querySelector("dialog[open]") || !$("case-menu").hidden;

function goStep(i) {
  const id = STEP_IDS[Math.max(0, Math.min(4, i))];
  if (!shell.go(id, "click")) render();
}

// ---- the person's decisions, on the bus as the old console sent them -----------------------------

function approve(optionId) {
  const o = S.run?.options;
  if (!o || S.run.decision) return;
  const opt = o.options.find((x) => x.id === optionId);
  bus.emit("option_decision", { options_seq: o.options_seq, option_id: optionId, option_label: opt?.title, decision: "approved", by: "user" });
  shell.announce("You approved the option. The agent drafts what it allows.");
}
function accept(reason) {
  const o = S.run?.options;
  if (!o || S.run.decision) return;
  bus.emit("option_decision", { options_seq: o.options_seq, option_id: "accept", option_label: "Accept the variance", decision: "approved", reason, by: "user" });
  shell.announce("You accepted the gap with its reason.");
}
function draft(actionId, decision) {
  bus.emit("action_decision", { action_id: actionId, decision, by: "user" });
}
function approveAll() {
  for (const d of S.run?.drafts || []) if ((d.status || "pending") === "pending") draft(d.action_id, "approved");
  shell.announce("You approved every draft. Nothing was sent.");
}
function confirm(same) {
  const c = S.run?.confirmation;
  if (!c || S.run.confirmed) return;
  bus.emit("confirmation_decision", same ? { request_id: c.request_id, decision: "confirmed", base_unit: c.proposed_base_unit } : { request_id: c.request_id, decision: "rejected" });
  shell.announce(same ? "You confirmed the orders are one service." : "You said the orders are not one service.");
}

// ---- estimates and the guide's figures ----------------------------------------------------------------

async function estimateFor(scenario) {
  if (estimates.has(scenario.id)) return estimates.get(scenario.id);
  const events = await playHeadless({ world: W, fx: FX, params: DEFAULTS, def: SCRIPTS[scenario.id] });
  const per = Object.fromEntries(MODELS.map((m) => [m.id, estimateCost({ events, world: W, fx: FX, params: DEFAULTS, scenario, modelId: m.id })]));
  const e = { per, sonnet: per[DEFAULT_MODEL], events };
  estimates.set(scenario.id, e);
  return e;
}

/** The guide's figures: the gloves case, from the engine. */
async function fillGuide() {
  const gloves = CASES.find((c) => c.start_here) || CASES[0];
  const e = await estimateFor(gloves);
  const v = story({ world: W, scenario: gloves, run: digest(e.events), params: DEFAULTS });
  const a = digest(e.events).compare;
  const s2 = v.steps[1].stage;
  const rec = v.steps[3].stage.cards?.find((c) => c.recommended);
  const figs = {
    tip: `“${gloves.seed}”`, orders: String(a.lines.length + a.excluded.length), plants: String(new Set(a.pairs.map((p) => p.plant)).size),
    unexplained: v.kpis.unexplained.value, left: rec ? `€${Math.round(rec.residual).toLocaleString("en-GB")}` : "", spread: v.kpis.highest.value,
    "highest-plant": v.kpis.highest.note.split(" ")[0], options: String((v.steps[3].stage.cards || []).length - 1),
    cost: money(e.sonnet.eur),
    "world-plants": String(W.plant.length), "world-suppliers": W.supplier.length.toLocaleString("en-GB"), "world-orders": W.po_line.length.toLocaleString("en-GB"),
    booked: s2.card?.rows[1].value || "", delivered: s2.card?.rows.at(-1).value || "",
    best: money(a.benchmark.price * a.display_quantity), highest: money(a.highest.price * a.display_quantity),
    savings: rec ? `€${Math.round(rec.savings).toLocaleString("en-GB")}` : "", days: rec ? String(rec.days) : ""
  };
  document.querySelectorAll("#guide [data-fig]").forEach((el) => { if (figs[el.dataset.fig] !== undefined) el.textContent = figs[el.dataset.fig]; });
}

// ---- a live run on the visitor's key ----------------------------------------------------------------

async function startLive({ modelId = DEFAULT_MODEL, capEur } = {}) {
  stopRun();
  const live = await import("./live.js");
  S.mode = "live";
  S.model = modelId;
  S.events = [];
  S.run = null;
  S.runId = newRunId();
  shell.setMode("live");
  $("agent-note").textContent = `live, Claude ${modelName(modelId)}`;
  bus.beginRun({ run_id: S.runId, mode: "live" });
  bus.emit("run_start", { run_id: S.runId, mode: "live", entry: "scenario", scenario_id: S.scenario.id, title: S.scenario.title, seed: S.scenario.seed, model: modelId });
  clock.reset();
  S.clockOn = false;
  startClock();
  S.step = 0;
  render();
  shell.go(STEP_IDS[0], "code");
  shell.announce("The live run started. You are interacting with an AI system.");
  S.live = live.startAgent({ world: W, fx: FX, params: DEFAULTS, scenario: S.scenario, modelId, capEur, onEnd: () => schedule() });
  render();
}
