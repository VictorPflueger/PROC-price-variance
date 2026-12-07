# Rebate Hunter's map, applied to Price Variance Agent 3.0.0

Rebate Hunter's `history/MAPPING.md` (pilot branch, ViciDesign `bc5a0e6`) maps the shared 1.x presenter to
Vici 2.0. Each of its rows is followed here, or marked n/a with the reason. `history/mapping-applied.mjs`
checks that every row of the pilot's map has a line here.

## The frame

- `body.app-shell`: followed. `body.vc-screen` with the band, `main.vc-screen__main` and `footer.vc-screen__foot`.
- `header.app-header` with `.brand`, `.header-actions`, `.kpis`: followed. `header.vc-header`, the key figures beside the claim.
- `.brand` with `span.vc-cell.vc-cell--lilac > .vc-icon--search` and `.brand-name`: followed with this card's icon, `vc-icon--trend-down`; the favicon is trend-down on the merlot tile.
- `.kpis > .kpi.vc-stat` with `.kpi-value`, `.kpi-note`, `data-tone`: followed. `.vc-figures > .vc-stat[data-vc-kpi]`; a decision keeps the old value in `s.vc-stat__was` through `Vici.figure`.
- `Detection → decision`: followed as `Tip → decision` became `Tip to decision`.
- `Session cost` "estimated for a live run": followed. Label "Session cost", note "a live run; this replay: €0".
- `.intro > p.intro-text` + `.vc-byline` under the header: followed. `h1.vc-claim` with one mark and one sentence; the byline in the foot.
- `nav.talk-track` with the steps and Play: followed. `ol.vc-stepper#steps` in the band; Play, the reading times and the countdown are gone.
- `section.stage` + `h2.stage-title`: followed. Exhibit n.1, "What the orders show", with its source line; `data-vc-relation` on step 1.
- `section.story` + `h2.story-title` + `.story-lead`: followed. Exhibit n.2, "What the agent does".
- `.story-foot > .move` with `.move-text`, `.move-note`, `.move-fill`: followed. `.vc-turn#move` after both exhibits; asks of 75 characters at most.
- `#start-dialog` with two `.start-card`s (simulation, live): followed. `button#run-live` and `dialog.vc-live#live`, cap €0.50 to €3.
- AI notice `.vc-tag--feature.ai-notice` beside Start agent: followed, beside Run it live and the dialog's start.
- `js/theme.js`: followed. Removed; `vici/dist/vici-theme.js` sets the theme.

## Colour

- `feature-*` (lilac, the AI's colour): followed. `info-*` for the agent's words, recommendation and drafts.
- `accent-soft`, `on-accent-soft`: followed. `surface-selected` with an accent frame for your decision.
- `neutral-solid` for counted, `danger-solid` for missed: followed in kind. The gap chart uses `data-rest` for every price up to the best, `data-point` for the gap no reason explains, `data-rest` hatched for the justified part.
- `info-border` as a meaningful frame: followed. Drafts and the recommended row use `info-solid`.

## Behaviour

- Nothing moves by itself: followed. No Play, no follow mode in a live run (the bar offers "Go to step n"); `history/idle-gate.mjs` holds twelve states for 30 s.
- Nothing is kept: followed. `js/keystore.js` and `js/source_health.js` hold memory only; `js/config.js` lists no storage keys.
- Short forms: followed. `js/glossary.js` with this case's short forms (ECB, MRO, FI, CO, ERP, ESD, the Incoterms); GlobalCorp, SARL, S.A and SAP as names.
- Fit at 1280 × 720: followed. Claims of 56 characters at most, the options as one compact table above the bar; `history/layout.mjs` checks 756 screens.

## The tests that changed

- tokens: followed (pairs on `info-*`, `surface-selected`, `data-rest`, `data-point`).
- page-icon: followed (`vc-icon--trend-down`, the merlot-tile favicon).
- fingerprint: followed (`CHANGED_ON_PURPOSE` pins keystore, source_health and config to their 3.0.0 hashes, theme.js to its absence).
- story: followed in `tests/unit.mjs`, where this repository keeps it (claim with its mark of 56 at most, caption, source, a turn of 75 at most).
- vici: followed (the band, the claim and its sentence, the byline in the foot, the notice beside Run it live and the dialog's start).
- docs: followed (`Tip to decision`, 3.0.0, nothing moves by itself).
- lean: followed (shell.js and glossary.js counted with the presenter, limits argued in the file).
- showcase: followed (`still` replaces `play`; layout at three sizes and 375 px).
- hexagon: followed (the tour uses the stepper, the bar, `#case-button`, `#run-live`).
- live: followed (`#run-live`, `#live`, `#live-key`, `#live-ack`; the key in no storage; the bar offers each step).
- live_site: followed (version 3.0.0, the tip holds for 5 s).

## The oracles

- `idle-gate.mjs`: followed (twelve states).
- `run-checks.mjs`: followed (159 screens).
- `layout.mjs`: followed (756 screens).
- `no-test-dropped.mjs`: followed (base from `history/base.txt`, `showcase:play` replaced by `showcase:still`).
