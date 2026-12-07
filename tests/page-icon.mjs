// The page icon: a prototype's mark is the icon its card shows on Victor's website, as Vici 2.0 draws it.
//   favicon   favicon.svg is exactly that icon on the merlot tile of Vici's favicon (byte for byte),
//             drawn with Vici's own path for it;
//   page      the band and the loading screen show the icon beside the name (the loading screen's at
//             vc-icon--xl), and the 1.x hexagon cell and the former logo are gone;
//   website   when a checkout of the website (VictorPflueger/VIP) sits next to this repository, its
//             data/prototypes.js still gives this prototype the same icon and kind. Without one,
//             that part is skipped and says so. If the card changes, the page icon changes with it.
// The same file in the sister prototypes; the values are in tests/lib/prototype.mjs.
// Usage: node tests/page-icon.mjs
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { APP_ROOT } from "./lib/harness.mjs";
import { NAME, PAGE_ICON } from "./lib/prototype.mjs";

const results = [];
const check = (ok, what) => results.push([ok, what]);
const read = (f) => readFileSync(path.join(APP_ROOT, f), "utf8");

// favicon.svg, byte for byte, and drawn with Vici's own path for the icon.
const favicon = read("favicon.svg");
check(favicon === PAGE_ICON.favicon, `favicon.svg is exactly the merlot tile with the ${PAGE_ICON.icon} icon${favicon === PAGE_ICON.favicon ? "" : ` (${favicon.length} bytes, expected ${PAGE_ICON.favicon.length})`}`);
const viciCss = read("vici/dist/vici.css");
const viciPath = ((viciCss.match(new RegExp(`--vc-svg-${PAGE_ICON.icon}:[^;]*?d='([^']+)'`)) || [])[1] || "");
check(viciPath === PAGE_ICON.path && favicon.includes(`d="${viciPath}"`), `favicon.svg draws the ${PAGE_ICON.icon} icon with Vici's own path ("${viciPath}")`);
const html = read("index.html");
check(/<link rel="icon" href="favicon\.svg" type="image\/svg\+xml">/.test(html), "index.html names favicon.svg as the page's icon");

const section = (re) => (html.match(re) || [])[0] || "";
const brand = section(/<span class="vc-header__brand">[\s\S]*?<\/span>[^<]*<\/span>/);
const boot = section(/<div id="boot"[\s\S]*?<\/noscript>/);
const icons = (markup) => [...markup.matchAll(/<span class="(vc-icon vc-icon--[a-z0-9-]+[^"]*)"( aria-hidden="true")?><\/span>/g)].map((m) => ({ classes: m[1].split(/\s+/), hidden: !!m[2] }));
const want = (c, extra = []) => c.hidden && [ "vc-icon", `vc-icon--${PAGE_ICON.icon}`, ...extra].every((x) => c.classes.includes(x)) && c.classes.length === 2 + extra.length;
const inBrand = icons(brand);
check(inBrand.length === 1 && want(inBrand[0]), `the band's brand shows vc-icon--${PAGE_ICON.icon}, hidden from screen readers (${JSON.stringify(inBrand)})`);
check(new RegExp(`<\\/span>${NAME}<\\/span>$`).test(brand), `the band keeps the name "${NAME}" beside the icon`);
const inBoot = icons(section(/<p class="boot-brand">[\s\S]*?<\/p>/));
check(inBoot.length === 1 && want(inBoot[0], ["vc-icon--xl"]) && boot.includes(NAME), `the loading screen shows the icon at vc-icon--xl next to the name (${JSON.stringify(inBoot)})`);
check(!/\bvc-cell\b|class="brand-mark"/.test(html), "the 1.x hexagon cell and the former logo are gone from the page");

// The website's card, when its checkout sits next to this repository.
const site = ["VIP", "vip"].map((d) => path.resolve(APP_ROOT, "..", d, "data", "prototypes.js")).find((f) => existsSync(f));
let skipped = null;
if (site) {
  const context = { window: {} };
  vm.runInNewContext(readFileSync(site, "utf8"), context, { filename: site });
  const card = (context.window.PROTOTYPES || []).find((p) => p.name === NAME);
  const kind = (card?.kind || "prototype").trim().toLowerCase();
  check(!!card, `the website lists ${NAME} (${path.relative(APP_ROOT, site)})`);
  check(card?.icon === PAGE_ICON.icon, `the website's card shows the icon "${PAGE_ICON.icon}" (it shows "${card?.icon}")`);
  check(kind === PAGE_ICON.kind, `the website's card is a ${PAGE_ICON.kind} (it is a ${kind})`);
} else {
  skipped = "no checkout of the website (VIP) next to this repository: its card was not compared";
}

for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
if (skipped) console.log(`SKIP  ${skipped}`);
const failed = results.filter(([ok]) => !ok).length;
if (failed) {
  console.error(`\n${failed} page-icon check(s) failed.`);
  process.exit(1);
}
console.log(`\nThe page icon matches ${NAME}'s card${skipped ? " (the website itself not compared)" : " on the website"}.`);
