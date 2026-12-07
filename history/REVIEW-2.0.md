# Review of 3.0.0 on Vici 2.0

Every review the project instructions name (§5), run on the rebuilt page at 1920 × 1080, 1280 × 720 and 375 px, in both themes. Each finding has its fix or the reason it stays.

## design:accessibility-review (WCAG 2.2 AA)

Probed in Chromium with Playwright over all five steps, the guide and the live dialog.

| Finding | Severity | Answer |
|---|---|---|
| Every control has a name; every input a label; every image alt text or aria-hidden | pass | |
| lang="en-GB"; landmarks: banner, main, contentinfo; one h1 (the claim) | pass | |
| Tab order follows the screen: band, head, exhibits, bar, byline; focus rings visible in both themes | pass | |
| Contrast of every text and mark pair the page uses, both themes | pass | tests/tokens.mjs measures each pair |
| The summaries "What it leaves" and the decision log were 20 px tall | minor (2.5.8) | Raised to 24 px |
| Vici's phone stepper buttons are 15 px wide at 375 px | minor (2.5.8) | Vici's component: a For Vici item |
| The stepper and the exhibit scrollers take focus | none | Chromium makes scroll containers focusable so a keyboard can scroll them |
| Nothing moves by itself; no time limit | pass | the 30 s idle gate proves it |

## ux-design:ux-heuristics: 9/10

No severity 3 or 4 issue. Cosmetic: a decision cannot be undone except by "Start this case again" (kept: a decision is a record, and the menu offers the clean restart); at 1280 × 720 the drafts' own Approve buttons scroll inside the exhibit, while the bar holds Approve both.

## ux-design:steve-jobs-design-review: insanely great, 9/10

- The One Thing: show that an agent turns a tip into a costed decision a person makes, with every figure from the engine.
- Keeps its promise: yes. Every decision moves a key figure (history/decisions-move-figures.mjs: 22 decisions on 6 cases).
- Cut: the coloured rules beside the recommended and approved option rows. The Recommended tag and the row's Approved state already say it. Cut.
- Fixed: at step 5 the second exhibit repeated the claim ("2 drafts wait for your approval") word for word; it is now "What the agent drafted from your decision".
- Back of the fence: the drafts' text scrolls inside its card at 1280 × 720. Kept, because the bar holds the decision and the text is there to read when asked.

## ux-design:refactoring-ui: 9/10

Hierarchy reads blurred and in grey; labels sit below values; every space is a Vici token; text widths are bounded; contrast is measured. The one gap: the head is dense at 1280 × 720, a deliberate trade so the whole step fits above the bar on a projector.

## impeccable (audit and critique)

The detector found: side-tab stripes on two option rows (removed, see above) and repeating-gradient stripes, which here encode data (the justified part of a gap is hatched, with a legend), so they stay. Audit scores: accessibility 4, performance 4 (no images but the portrait, no layout animation), theming 4 (role tokens only, both themes), responsive 3 (the phone stepper targets above).

## unslop: no slop

No gradients, glows, emoji, hype words or uppercase tracked labels of the app's own. One accent (merlot) for the person's turn and decisions, Vici's info colour for what the agent did. The band's mode tag in capitals is Vici's component.

## code-review

One finding, fixed: the live dialog's budget cap was written to the shared agent settings and put back by each run as it ended, so a stopped run finishing after a new one had started could lift the new run's cap to €3. Now only the latest run puts the limit back, and the cap is taken against the agent's own €3, never the previous run's. tests/unit.mjs cap proves it, and fails on the old code.

## Partner review (the brief)

- Verdict: ready.
- The One Thing: the agent proved €14,146 a year that no reason explains, and a person approved €12,501 a year of savings in minutes; nothing was sent.
- Keeps its promise: yes, in the simulation and in a live run.
- Cut list: the option rows' coloured rules (done).
- Fix list: empty. The walk at 1280 × 720 found three problems, all fixed before this review: the gap chart's legend under the bar, the conversion's last row under the bar, and a sentence that said left and right, wrong on a phone.
- Keep: the byline, the guide's talk track and the four key figures.

## genjutsu:design-audit

Not available: the genjutsu plugin here offers cast, paint and bunshin, and no design-audit. Its checks of motion and craft are covered by impeccable's detector and audit above; the page has no motion of its own but Vici's highlighter.

## superpowers:verification-before-completion

Every claim above and in the PR rests on a command run on the final commit: tests/run-all.mjs --require-vici (ALL SUITES PASSED), history/layout.mjs (LAYOUT OK), check-page.mjs (PAGE OK) and the ledger's gate-check run.
