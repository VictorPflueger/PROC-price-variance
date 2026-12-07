// Gate oracle G14 for the Vici 2.0 rebuild: screenshots of the page at 1920 × 1080, 1280 × 720 and 375 px
// wide, light and dark, are in history/screens/: for each size and theme the first screen (the tip) and the
// decision (step 4, the recommended option open), as PNG files whose pixel size is the viewport's (375 px:
// the full page, 375 wide). --take makes them from this checkout first.
// Control: a size this oracle expects but no file holds must be reported.
// Prints SCREENS OK. Usage: NODE_PATH=<global modules> node history/screens.mjs [--take]
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { APP_ROOT, launchBrowser, serveStatic, openApp } from "../tests/lib/harness.mjs";

const DIR = path.join(APP_ROOT, "history", "screens");
const SIZES = [[1920, 1080], [1280, 720], [375, 812]];
const SHOTS = [["tip", ""], ["decide", "&step=decide"]];
const name = (w, theme, shot) => `${w}-${theme}-${shot}.png`;
const pngSize = (file) => { const b = readFileSync(file); return b.toString("ascii", 1, 4) === "PNG" ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };

if (process.argv.includes("--take")) {
  mkdirSync(DIR, { recursive: true });
  const { base, close } = await serveStatic(APP_ROOT, 0);
  const browser = await launchBrowser();
  for (const [w, h] of SIZES) for (const theme of ["light", "dark"]) for (const [shot, q] of SHOTS) {
    const p = await openApp(browser, base, { width: w, height: h, dark: theme === "dark", query: `?case=gloves${q}&guide=0` });
    await p.waitForTimeout(400);
    await p.screenshot({ path: path.join(DIR, name(w, theme, shot)), fullPage: w < 600 });
    await p.context().close();
  }
  await browser.close();
  await close();
}

const check = (sizes) => {
  const out = [];
  for (const [w, h] of sizes) for (const theme of ["light", "dark"]) for (const [shot] of SHOTS) {
    const f = path.join(DIR, name(w, theme, shot));
    if (!existsSync(f)) { out.push(`missing ${name(w, theme, shot)}`); continue; }
    const s = pngSize(f);
    if (!s || s[0] !== w || (w >= 600 ? s[1] !== h : s[1] < h)) out.push(`${name(w, theme, shot)} is ${s ? s.join(" × ") : "not a PNG"}`);
  }
  return out;
};
const problems = check(SIZES);
if (!check([[1366, 768]]).length) problems.push("control: a size without files passed");
for (const p of problems) console.log(`FAIL  ${p}`);
if (problems.length) process.exit(1);
console.log(`${SIZES.length * 2 * SHOTS.length} screenshots in history/screens/: ${SIZES.map(([w, h]) => `${w} × ${h}`).join(", ")}, light and dark, the tip and the decision.\nSCREENS OK`);
