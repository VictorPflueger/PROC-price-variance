// What differs between the prototypes in the shared Vici tests (tests/tokens.mjs, tests/hexagon.mjs and
// tests/page-icon.mjs). Those files are the same in the sister prototypes; this file is the one place
// that is not.
// Everything here is the Price Variance Agent's.

/** The prototype's name, as on its page and on its card on Victor's website. */
export const NAME = "Price Variance Agent";

/**
 * Colour pairs only this prototype draws (the shared shell's pairs are in tests/tokens.mjs):
 * [what, foreground token, background token, kind]. kind "text" needs 4.5:1, "mark" (a line, an icon,
 * a control's border, a bar) 3:1 (WCAG 2.2, 1.4.3 and 1.4.11). Tokens are Vici's, without "--vc-".
 */
export const COLOUR_PAIRS = [
  // The head: the claim, its sentence, the key figures and the AI notice.
  ["Head: what the prototype does, a key figure's note", "text-muted", "bg", "text"],
  ["Head: a key figure's old value, struck through", "text-muted", "bg", "text"],
  ["Head: the AI notice", "info-text", "info-bg", "text"],
  ["Band: LIVE or SIMULATION", "on-band", "band", "text"],
  // The agent's story: its words in Vici's AI callout, and the decision log.
  ["Story: the agent's words on its tint", "text", "info-bg", "text"],
  ["Story: replayed or live, on its tint", "text-muted", "info-bg", "text"],
  ["Story: a running live step", "info-text", "bg", "text"],
  ["Story: the lead and the log's times", "text-muted", "bg", "text"],
  // The stage: tables, the conversion, the gap chart, options and drafts.
  ["Stage: a table's figures", "text", "bg", "text"],
  ["Stage: a note under a table, a cell's second line", "text-muted", "bg", "text"],
  ["Stage: the contract tag", "neutral-text", "neutral-bg", "text"],
  ["Conversion: its steps on the quiet fill", "text", "bg-subtle", "text"],
  ["Conversion: a step's note on the quiet fill", "text-muted", "bg-subtle", "text"],
  ["Gap chart: the best price's line", "text", "bg-subtle", "mark"],
  ["Gap chart: the unexplained part (the point)", "data-point", "bg-subtle", "mark"],
  ["Gap chart: a price up to the best price", "data-rest", "bg-subtle", "mark"],
  ["Options: the agent's recommendation, its rule", "info-solid", "bg", "mark"],
  ["Options: the agent's Recommended tag", "info-text", "info-bg", "text"],
  ["Options and drafts: your decision on the selection", "text", "surface-selected", "text"],
  ["Options and drafts: your decision's rule", "accent", "surface-selected", "mark"],
  ["Drafts: the agent's frame", "info-solid", "bg", "mark"]
];

/**
 * Colours that must stay apart, beyond the shared ones in tests/tokens.mjs: [what, token, token].
 * The test reports how far apart they stay under colour-vision deficiency; it does not fail on them.
 */
export const SEPARATIONS = [
  ["Gap chart: unexplained (the point) against the rest", "data-point", "data-rest"],
  ["Gap chart: unexplained against the best price's line", "data-point", "text"],
  ["Options: the agent's rule against your decision's rule", "info-solid", "accent"]
];

/**
 * The hexagon test's tour of the app (tests/hexagon.mjs). The page has just been opened in a new tab,
 * so the guide opens by itself. visit(name, { settle }) checks the page as it is, settle ms (250) after
 * the step. The gloves case is walked through its five steps with a decision; the consultants' case
 * shows the confirmation; the case menu and the Start agent dialog are opened once.
 */
export async function hexagonTour(page, visit) {
  await page.waitForSelector('html[data-boot="ready"]', { timeout: 20000 });
  await page.waitForSelector("#guide[open]", { timeout: 10000 });
  await visit("start screen with the guide");
  await page.keyboard.press("Escape");
  for (const [n, name] of [[1, "the tip"], [2, "like for like"], [3, "the gap"], [4, "your decision"]]) {
    await page.keyboard.press(String(n));
    await visit(`step ${n}: ${name}`);
  }
  await page.click(".option[data-recommended='true'] .option-approve");
  await visit("step 4: decided");
  await page.keyboard.press("5");
  // The recommended option in the gloves case allows two drafts; both are written before any is decided.
  await page.waitForFunction(() => document.querySelectorAll(".draft-actions").length >= 2, null, { timeout: 15000 });
  await visit("step 5: the drafts");
  const approve = page.locator(".draft-actions .vc-button:not(.vc-button--ghost)");
  for (let k = 0; k < 4 && await approve.count(); k++) {
    const left = await approve.count();
    await approve.first().click();
    await page.waitForFunction((n) => document.querySelectorAll(".draft-actions .vc-button:not(.vc-button--ghost)").length < n, left);
  }
  await visit("step 5: drafts decided");
  await page.click("#case-button");
  await visit("the case menu");
  await page.click('#case-menu [data-case="SC-CONSULT"]');
  await page.keyboard.press("2");
  await visit("the consultants' confirmation");
  await page.click("#start");
  await page.waitForSelector("#start-dialog[open]", { timeout: 5000 });
  await visit("Start agent: simulation or live");
  await page.keyboard.press("Escape");
}

/**
 * The page icon (tests/page-icon.mjs): the icon and kind proposed for this prototype's card on
 * Victor's website (VictorPflueger/VIP, data/prototypes.js; the card follows in version 1.0.0), the
 * colour of that kind's cell (Vici's lilac for a prototype), and favicon.svg exactly: the card's cell
 * drawn for small sizes.
 */
export const PAGE_ICON = {
  icon: "trend-down",
  kind: "prototype",
  path: "M3 6.5 L9 12.5 L13 8.5 L20.5 16 M15 16 H20.5 V10.5",
  favicon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <!-- Price Variance Agent's page icon: Vici 2.0's trend-down icon, the icon of its card on Victor
       Pflüger's website (VictorPflueger/VIP, data/prototypes.js), on the merlot tile of Vici's own
       favicon (#250010, its icon in cream #f3ebe7). Drawn larger and bolder than in the band so that
       it still reads at 16 px. -->
  <path d="M0 0H120V120H0Z" fill="#250010"/>
  <g transform="translate(7.2 7.2) scale(4.4)" fill="none" stroke="#f3ebe7" stroke-width="2.6" stroke-linecap="butt" stroke-linejoin="miter">
    <path d="M3 6.5 L9 12.5 L13 8.5 L20.5 16 M15 16 H20.5 V10.5"/>
  </g>
</svg>
`
};
