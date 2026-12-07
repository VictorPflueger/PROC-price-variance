# Price Variance Agent: design

On Vici 2.0, Victor's design system, copied unchanged into `vici/`, on the screen every prototype of Victor's shares. Version 3.0.0 shares its shell, `js/shell.js`, with Rebate Hunter.

## The screen

- **The band.** The name with the trend-down icon of the website's card, SIMULATION or LIVE, the five numbered steps, How it works and the theme toggle.
- **The head.** The step's claim, one sentence with its figure under the highlighter; one sentence on what the prototype does and that its data is fictional; the case menu and Run it live, with "You are interacting with an AI system" beside it. The four key figures stand top right.
- **The exhibits.** Left, what the orders show; right, what the agent does with them, its words and the decision log. Each is numbered, makes one point and names its source.
- **The bar.** At the foot, the one thing to do next: Next with where it leads, or, where you decide, **Your turn** with the decision. During a live run it offers the step the run has reached, and Stop.
- **The byline** ends the page.

It reads at 1920 × 1080, fits 1280 × 720 without scrolling, and reflows to one column at 375 px, in both themes, with text at Vici's sizes or larger.

## Colour

| Colour | Means |
|---|---|
| Merlot | You: the current step, the button to press; on the gap chart, the gap no reason explains |
| Blue, Vici's info | The AI: its words, its recommendation, its drafts, the live-run notice |
| Grey | Every price up to the best price at volume; hatched, the part a recorded reason justifies |
| Ink | The best price at volume, as a line through every bar, and everything else |

## Nothing moves by itself

The page waits for you on every step. The bar names the next step on its button; after six quiet seconds the button is marked once, and nothing else happens. The arrow keys, a clicker and the steps in the band move by hand.

## Plain words

The engine speaks in ids and unit codes; the presenter says names and units: "Lyon, Rhône MRO SARL" for "3010 / 80002", "per 100 gloves" for "per 100 EA", the option's title for "Option H". `js/glossary.js` writes out short forms such as MRO. `js/plain.js` does this in one place, and the tests check every sentence on every path.

## The figures

Every figure comes from the engine's results; `js/story.js` only chooses and words them. The key figures make sense before anything happens; when you decide, the first falls to what is left and the clock stops.

## What stayed and what went

The engine, the tools, the agent and the simulation scripts stayed, byte for byte. Version 2.0.0 removed the console: the price board, the portfolio and value pipeline, the outbox drawer, the Method dialog, Diagnostics, the exports, the replay speeds and the run recorder. Version 3.0.0 removed Play and everything kept in the browser: the key, the model and the session's cost live in the page's memory.
