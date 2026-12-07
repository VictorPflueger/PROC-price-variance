// Gate oracle G4 for the Vici 2.0 rebuild (taken over from Rebate Hunter 9.0.0): Vici's own browser test of the How it works guide
// (ViciDesign scripts/check-guide-render.mjs) on this page, served from this checkout. It opens on start,
// once per tab, not on a reload, ?guide=0 and ?guide=present, its chapters and its rail. Ends on Vici's
// GUIDE BEHAVIOUR OK. Usage: NODE_PATH=<global modules> node history/guide-check.mjs
import { spawn } from "node:child_process";
import path from "node:path";
import { APP_ROOT, serveStatic, viciDir } from "../tests/lib/harness.mjs";

const dir = viciDir();
if (!dir) { console.log("FAIL  no ViciDesign checkout"); process.exit(1); }
const { base, close } = await serveStatic(APP_ROOT, 0);
// Beside this process, not blocking it: the page is served from here.
const code = await new Promise((resolve) => {
  const c = spawn(process.execPath, [path.join(dir, "scripts", "check-guide-render.mjs"), base], { env: process.env, stdio: ["ignore", "inherit", "inherit"] });
  c.on("close", resolve);
});
await close();
process.exit(code);
