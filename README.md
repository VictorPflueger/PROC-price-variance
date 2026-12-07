# Price Variance Agent

An AI agent for procurement that finds where plants pay more for the same item. It takes a buyer's tip, makes every price comparable, finds the gap no reason explains and drafts what a person approves.

Live site: <https://victorpflueger.github.io/PROC-price-variance/>

**Fictional company, no client data.** GlobalCorp SE and its orders are invented; the exchange rates are the ECB's.

## The four figures

Top right, each explained in the guide's How it works chapter.

| Figure | What it measures | Gloves case |
|---|---|---|
| Unexplained a year | The price gap no recorded reason explains, at today's volume; after your decision, what is left | €14,146, then €1,644 |
| Highest vs best price | How much more the dearest plant pays than the group's best price at volume | 42 %, Lyon |
| Tip to decision | Time from the tip to your decision, measured on the page | about 4 minutes |
| Session cost | What a live run of the case would cost on its model, measured during a live run; this replay costs €0 | ≈ €0.08 on Sonnet 5.5 |

## The talk track

The guide, *How the prototype works*, opens once per browser tab and ends in the presenter's script; [DEMO_SCRIPT.md](DEMO_SCRIPT.md) adds the questions that come. Nothing moves by itself: the bar at the foot, **Your turn**, holds the one button to press, Next or your decision. Arrow keys, a clicker or the steps in the band also move.

1. **The tip**: the buyer's hunch and every order of the item, as booked.
2. **Like for like**: one order converted (pack size, currency, freight), then every price in euros per 100, delivered.
3. **The gap**: each plant against the best price the group pays at volume, and what no reason explains.
4. **Your decision**: three costed options and accepting the gap. The agent recommends; you decide.
5. **The drafts**: what your decision allows, each waiting for your approval. Nothing is sent.

A link opens a step: `?case=gloves&step=gap`. The case menu holds five more: consultants (a cluster only a person can confirm), hoses (urgency as a reason), boxes (an honest negative), pallets (pounds) and shoes (two material numbers, one part).

## The simulation or a live run

The page opens on the simulation: a replay of the agent's run through its live tools, so the engine computes every figure again and no model is called. **Run it live**, with "You are interacting with an AI system" beside it, asks for your own Anthropic API key, the model and a cost cap of €0.50 to €3, shows the estimate, and starts once you tick the box; the band then says LIVE. The key stays in the page's memory, goes only to api.anthropic.com and is gone on reload. It stops at 40 model calls or the cap.

## What is real

| | |
|---|---|
| Fictional | GlobalCorp SE: 4 plants, 132 suppliers, 1,540 order lines, the buyers' tips, and the agent's words in the simulation |
| Real | The engine's arithmetic, the ECB's exchange rates and, on your key, Claude |
| Simulated | The simulation's run: scripted steps played through the real tools |
| In production | Orders from SAP S/4HANA or Ariba, the engine on Microsoft Fabric, the agent on Azure OpenAI, approvals in Teams |

[DATA_SOURCES.md](DATA_SOURCES.md) lists every source with its date.

## How it works

A deterministic engine makes every price comparable and computes every figure; the agent checks, explains and drafts; a person decides. The engine compares only the same material number, the same manufacturer part number, or lines a person confirmed as one service. It sets the bar at the best price the group pays with at least 10 % of the quantity, lets urgent orders with a recorded reason pay up to 15 % more, adds 5 % for freight the supplier leaves out, and proposes nothing below €5,000 a year.

The engine, the sixteen tools, the agent with its guardrails and the six simulation scripts are version 1.0.0's files, byte for byte (`tests/fingerprint.mjs`). Version 2.0.0 replaced the console around them with a presenter; version 3.0.0 rebuilt its screen on Vici 2.0:

| Module | Does |
|---|---|
| `js/shell.js` | Vici 2.0's screen: band, claim, key figures, bar, live dialog (shared with Rebate Hunter) |
| `js/app.js` | The five steps, the bar, the decisions, the live run |
| `js/run.js` | Sorts a run's events into the five steps and logs every decision |
| `js/story.js` | Words each step and figure from the engine's results, in plain names |
| `js/view.js` | Draws a step: the claim, then two numbered exhibits with their sources |
| `js/plain.js` | Names instead of ids, units in words |
| `js/glossary.js` | Writes out every short form the first time it appears |
| `js/estimate.js` | Estimates what a case costs live |
| `js/live.js` | Checks the key and starts the live agent |

[DESIGN.md](DESIGN.md) describes the screen and its colours, on Vici 2.0, Victor's design system (`vici/`).

## Run it

No build step. Serve the folder over http:

```
python -m http.server 8000
```

then <http://localhost:8000>. GitHub Pages publishes `main`; the *live site* workflow checks that the published page is this commit's, version 3.0.0, and that nothing on it moves by itself.

## Tests

`node tests/run-all.mjs` runs every suite; [tests/README.md](tests/README.md) lists them. GitHub Actions runs them on every push, with ViciDesign at the commit `vici/` was copied from, so Vici's own checks run on the page. No test calls the real API.

## History

Version 1.0.0 was a console; its plan, review and technical notes are in the git history (commit `6b40c27`). Version 2.0.0 made it a presenter that played by itself; 3.0.0 is on Vici 2.0, where the person moves every step.

## Author

Built by Victor Pflüger, on [Vici](https://victorpflueger.github.io/ViciDesign/).
