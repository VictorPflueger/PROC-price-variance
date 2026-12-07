// The presenter's shell on Vici 2.0's screen: the run's steps in the band (by click, the arrow keys, a
// clicker's PageDown and PageUp, 1 to 5, Home and ?step=), the key figures top right, the mode tag, the
// case menu, the decision clock, the decision bar (vc-turn) that asks for every interaction in words, and
// Vici's live-run dialog with the session key. Nothing here moves a step on by itself: every move forward
// is a click or a key.
//
// The page's markup holds the fixed words; this module wires it. It expects #steps (li[data-step] with a
// .vc-step__button), tiles marked data-vc-kpi, #move with #move-title, #move-text and #move-actions,
// #announce, #mode-tag, #case-button and #case-menu, and the live-run dialog #live.

import { getKey, setKey, forgetKey, looksLikeKey, maskKey } from "./keystore.js";
import { clock } from "./format.js";

const $ = (id) => document.getElementById(id);

/**
 * options: { steps: [{ id, label }], onStep(id, how), onLive({ modelId, capEur }), onCase(slug), estimate(modelId),
 * checkKey(key) → { ok, error }, modeTips: { simulation, live } }.
 * estimate(modelId) returns the live-run estimate in words for the case on screen, or "".
 */
export function createShell(o) {
  const ids = o.steps.map((s) => s.id);
  const items = new Map([...document.querySelectorAll("#steps [data-step]")].map((li) => [li.dataset.step, li]));
  let current = ids[0];
  let reached = ids[ids.length - 1];

  // ---- steps -------------------------------------------------------------------------------------
  for (const [id, li] of items) li.querySelector("button").addEventListener("click", () => go(id, "click"));

  /** Shows a step: the stepper's state, the address, and the caller's view. */
  function go(id, how = "code") {
    if (!ids.includes(id) || ids.indexOf(id) > ids.indexOf(reached)) return false;
    current = id;
    const at = ids.indexOf(id);
    for (const [sid, li] of items) {
      const k = ids.indexOf(sid);
      li.classList.toggle("vc-step--done", k < at);
      li.classList.toggle("vc-step--current", k === at);
      const b = li.querySelector("button");
      if (k === at) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
      b.disabled = k > ids.indexOf(reached);
    }
    setParam("step", id === ids[0] ? null : id);
    o.onStep(id, how);
    return true;
  }

  /** In a live run the agent decides how far the steps go; a replay opens them as it reaches them. */
  function setReached(id) {
    reached = id;
    for (const [sid, li] of items) li.querySelector("button").disabled = ids.indexOf(sid) > ids.indexOf(reached);
  }

  const step = (delta) => go(ids[Math.max(0, Math.min(ids.length - 1, ids.indexOf(current) + delta))], "key");

  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest?.("input, textarea, select, [contenteditable], dialog[open], .vc-menu")) return;
    if (document.querySelector("dialog[open]")) return;
    const n = Number(e.key);
    if (e.key === "ArrowRight" || e.key === "PageDown") step(1);
    else if (e.key === "ArrowLeft" || e.key === "PageUp") step(-1);
    else if (e.key === "Home") go(ids[0], "key");
    else if (Number.isInteger(n) && n >= 1 && n <= ids.length) go(ids[n - 1], "key");
    else return;
    e.preventDefault();
  });

  // ---- the decision bar ----------------------------------------------------------------------------
  let shownMove = "";
  /**
   * Fills the decision bar: who is to act (title), what to do or what happens, in words, and the actions.
   * tone: "move" (your turn), "working" (the agent's) or "done".
   * actions: [{ id, label, icon, kind: "primary" | "secondary" | "ghost" | "danger", attention, onClick }];
   * attention marks the one action the page waits for.
   */
  function setMove({ tone = "move", title = "Your turn", text = "", actions = [] } = {}) {
    const key = JSON.stringify([tone, title, text, actions.map((a) => [a.id, a.label, a.kind, !!a.attention])]);
    if (key === shownMove) return;
    shownMove = key;
    const box = $("move");
    const hadFocus = box.contains(document.activeElement);
    box.dataset.tone = tone;
    $("move-title").textContent = title;
    $("move-text").textContent = text;
    $("move-actions").replaceChildren(...actions.map((a) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `vc-button${a.kind && a.kind !== "primary" ? ` vc-button--${a.kind}` : ""}`;
      if (a.id) b.id = a.id;
      if (a.attention) b.dataset.attention = "";
      if (a.icon) {
        const i = document.createElement("span");
        i.className = `vc-icon vc-icon--${a.icon}`;
        i.setAttribute("aria-hidden", "true");
        b.append(i);
      }
      b.append(a.label);
      b.addEventListener("click", a.onClick);
      return b;
    }));
    if (hadFocus) (box.querySelector("[data-attention]") || box.querySelector("button"))?.focus({ preventScroll: true });
    if (tone !== "working") announce(`${title}. ${text}`);
  }

  // ---- the case menu ------------------------------------------------------------------------------
  const menuButton = $("case-button");
  const menu = $("case-menu");
  const closeMenu = () => { menu.hidden = true; menuButton.setAttribute("aria-expanded", "false"); };
  const openMenu = () => {
    menu.hidden = false;
    menuButton.setAttribute("aria-expanded", "true");
    (menu.querySelector('[aria-checked="true"]') || menu.querySelector("button"))?.focus();
  };
  menuButton.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
  menu.addEventListener("keydown", (e) => {
    const all = [...menu.querySelectorAll("button")];
    const i = all.indexOf(document.activeElement);
    if (e.key === "ArrowDown") all[(i + 1) % all.length].focus();
    else if (e.key === "ArrowUp") all[(i - 1 + all.length) % all.length].focus();
    else if (e.key === "Escape") { closeMenu(); menuButton.focus(); } else return;
    e.preventDefault();
  });
  document.addEventListener("pointerdown", (e) => { if (!menu.hidden && !e.target.closest(".case-pick")) closeMenu(); });

  /** Fills the case menu: [{ slug, title, hint }], the current one checked. */
  function setCases(list, slug) {
    menu.replaceChildren(...list.map((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vc-menu__item";
      b.setAttribute("role", "menuitemradio");
      b.setAttribute("aria-checked", String(c.slug === slug));
      const t = document.createElement("span");
      t.textContent = c.title;
      const h = document.createElement("span");
      h.className = "menu-hint";
      h.textContent = c.hint;
      b.append(t, h);
      b.addEventListener("click", () => { closeMenu(); menuButton.focus(); o.onCase(c.slug); });
      return b;
    }));
    $("case-name").textContent = list.find((c) => c.slug === slug)?.short || "";
  }

  // ---- key figures ------------------------------------------------------------------------------
  const shown = new Map();
  /**
   * Sets the tile marked data-vc-kpi="name": its label, value and note. A value a decision moved keeps the one it
   * replaced in view, struck through (s.vc-stat__was), and Vici.figure() draws the highlighter across the new one;
   * a value that only follows the clock or the case is set without a mark.
   */
  function setKpi(name, { label, value, was, note, mark = false } = {}) {
    const tile = document.querySelector(`[data-vc-kpi="${name}"]`);
    if (!tile) return;
    if (label !== undefined) tile.querySelector(".vc-stat__label").textContent = label;
    if (note !== undefined) tile.querySelector(".vc-stat__note").textContent = note;
    if (value === undefined) return;
    const el = tile.querySelector(".vc-stat__value");
    // A mark counts: a clock a decision stops keeps its time, and the highlighter still shows it stopped.
    const key = JSON.stringify([value, was || null, !!mark]);
    if (shown.get(name) === key) return;
    const first = !shown.has(name);
    shown.set(name, key);
    let s = el.querySelector(".vc-stat__was");
    if (was) {
      if (!s) { s = document.createElement("s"); s.className = "vc-stat__was"; el.prepend(s); }
      s.textContent = was;
    } else s?.remove();
    // "31 days": the number in the figure, the unit beside it in the text face.
    const m = /^(.*?\d[\d.,:]*[A-Za-z]?)\s+(days?)$/.exec(value);
    let unit = el.querySelector(".vc-stat__unit");
    if (m) {
      if (!unit) { unit = document.createElement("span"); unit.className = "vc-stat__unit"; el.append(unit); }
      unit.textContent = m[2];
    } else unit?.remove();
    const number = m ? m[1] : value;
    if (window.Vici?.figure) window.Vici.figure(tile, number, { mark: mark && !first });
    else {
      for (const n of [...el.childNodes]) if (n !== s && n !== unit) n.remove();
      el.insertBefore(document.createTextNode(number), unit || null);
    }
  }

  /** The decision clock: runs from start() to stop(); onTick gets the elapsed time as m:ss. */
  function createClock(onTick) {
    let t0 = null, t1 = null, timer = null;
    const tick = () => onTick(clock((t1 ?? performance.now()) - (t0 ?? performance.now())), t0 !== null && t1 === null);
    return {
      start() { if (t0 !== null) return; t0 = performance.now(); t1 = null; timer = setInterval(tick, 500); tick(); },
      stop() { if (t0 === null || t1 !== null) return; t1 = performance.now(); clearInterval(timer); tick(); },
      reset() { clearInterval(timer); t0 = t1 = null; tick(); },
      running: () => t0 !== null && t1 === null,
      elapsedMs: () => (t0 === null ? 0 : (t1 ?? performance.now()) - t0)
    };
  }

  // ---- mode, notices -------------------------------------------------------------------------------
  function setMode(mode) {
    $("mode-tag").dataset.mode = mode;
    $("mode-text").textContent = mode === "live" ? "LIVE" : "SIMULATION";
    $("tip-mode").textContent = o.modeTips[mode === "live" ? "live" : "simulation"];
  }
  function announce(text) {
    const a = $("announce");
    a.textContent = "";
    setTimeout(() => { a.textContent = text; }, 30);
  }

  // ---- Run it live: Vici's live-run dialog, the key in this tab's memory -----------------------------
  const dialog = $("live");
  const keyInput = $("live-key");
  const keyError = $("live-key-error");
  const ack = $("live-ack");
  const startButton = $("live-start");
  const cap = $("live-cap");
  const modelId = () => dialog.querySelector('input[name="live-model"]:checked')?.value;
  const capText = () => `€${Number(cap.value).toFixed(2)}`;
  const ready = () => !!(looksLikeKey(keyInput.value) || (!keyInput.value.trim() && getKey())) && ack.checked;
  const fail = (text) => { keyError.textContent = text; keyError.hidden = false; keyInput.focus(); };
  function refresh() {
    const key = getKey();
    $("live-current").hidden = !key;
    $("live-masked").textContent = key ? maskKey(key) : "";
    $("live-cap-value").textContent = capText();
    startButton.disabled = !ready();
    const est = o.estimate?.(modelId()) || "";
    const line = $("live-estimate");
    const text = est || "Estimate for this case: worked out when the page has played it once.";
    if (line.textContent !== text) line.textContent = text;
  }
  $("run-live").addEventListener("click", () => {
    keyError.hidden = true;
    keyInput.value = "";
    keyInput.type = "password";
    $("live-key-show").setAttribute("aria-pressed", "false");
    ack.checked = false;
    refresh();
    dialog.showModal();
    keyInput.focus();
  });
  for (const el of [keyInput, ack, cap, ...dialog.querySelectorAll('input[name="live-model"]')]) el.addEventListener("input", refresh);
  ack.addEventListener("change", refresh);
  $("live-key-show").addEventListener("click", (e) => {
    const show = keyInput.type === "password";
    keyInput.type = show ? "text" : "password";
    e.currentTarget.setAttribute("aria-pressed", String(show));
    e.currentTarget.setAttribute("aria-label", show ? "Hide key" : "Show key");
  });
  $("live-forget").addEventListener("click", () => { forgetKey(); refresh(); keyInput.focus(); });
  startButton.addEventListener("click", async () => {
    keyError.hidden = true;
    const typed = keyInput.value.trim();
    const key = typed || getKey();
    if (!key) return fail("Paste your Anthropic API key first. It starts with sk-ant-.");
    if (!looksLikeKey(key)) return fail("That doesn't look like an Anthropic API key, which starts with sk-ant-.");
    startButton.disabled = true;
    const checked = await o.checkKey(key);
    startButton.disabled = false;
    if (!checked.ok) return fail(checked.error);
    setKey(key);
    keyInput.value = "";
    dialog.close();
    o.onLive({ modelId: modelId(), capEur: Number(cap.value) });
  });

  return { go, setReached, current: () => current, setCases, setKpi, createClock, setMode, setMove, announce, openCases: openMenu, refreshLive: refresh };
}

/** Reads or writes one address parameter without reloading the page. */
export function getParam(name) {
  return new URL(location.href).searchParams.get(name);
}
export function setParam(name, value) {
  const u = new URL(location.href);
  if (value === null || value === undefined) u.searchParams.delete(name); else u.searchParams.set(name, value);
  history.replaceState(null, "", u);
}
