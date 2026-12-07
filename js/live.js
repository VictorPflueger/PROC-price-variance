// Run it live: the visitor's key, checked with Anthropic's free models call, and the unchanged live agent
// (js/agent.js) on the case's tip. Loaded only when Vici's live-run dialog asks for it. Its events reach the
// page on the bus, as the simulation's do.

import { createLiveAgent } from "./agent.js";
import { checkKey as askAnthropic } from "./anthropic.js";
import { AGENT } from "./config.js";
import { forgetKey } from "./keystore.js";

/** Checks the key with GET /v1/models, which uses no tokens: { ok } or { ok: false, error } in words. */
export async function checkKey(key) {
  const framed = (() => { try { return window.top !== window.self; } catch { return true; } })();
  if (framed) return { ok: false, error: "Open the prototype in its own tab to run it live; inside another page a key could be misused." };
  const r = await askAnthropic(key);
  if (r.ok) return { ok: true };
  if (r.status === 0) return { ok: false, error: `api.anthropic.com could not be reached (${r.error?.message || "network"}). Try another network, or use the simulation.` };
  if (r.status === 401) return { ok: false, error: "Anthropic rejected this key (401). Check that it is active and copied completely." };
  return { ok: false, error: `Anthropic answered ${r.status}: ${r.error?.message || r.error?.type || "unknown error"}.` };
}

/** The agent's own limit per run, as config.js sets it, read once: a run's cap never becomes the default. */
const BASE_CAP = AGENT.budgetEur;
let latest = 0;

/**
 * Starts the agent on the case's tip; onEnd runs when it stops for any reason. capEur, the dialog's budget
 * cap, replaces the agent's €3 limit for this run (at most €3): the agent reads its limit from AGENT. Only
 * the latest run puts the limit back, so a stopped run finishing late cannot lift a new run's cap.
 */
export function startAgent({ world, fx, params, scenario, modelId, capEur, onEnd }) {
  const me = ++latest;
  AGENT.budgetEur = Number.isFinite(capEur) && capEur > 0 ? Math.min(capEur, BASE_CAP) : BASE_CAP;
  const agent = createLiveAgent({ getWorld: () => world, getFx: () => fx, getParams: () => params, onKeyRejected: () => forgetKey() });
  agent.run({ entry: "scenario", scenario, modelId }).finally(() => { if (me === latest) AGENT.budgetEur = BASE_CAP; onEnd?.(); });
  return { abort: (reason) => agent.abort(reason), isActive: () => agent.isActive() };
}
