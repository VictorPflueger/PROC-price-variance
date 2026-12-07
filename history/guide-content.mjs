// Gate oracle G7 for the Vici 2.0 rebuild: the How it works guide in index.html opens on start
// (data-vc-guide-auto), has one table row per key figure (the name as the tile shows it, what it
// measures, its value in the gloves case) and ends in a presenter's script of 3 to 7 timed steps (each a
// step, a sentence to say and its minutes). tests/showcase.mjs (guide) and history/guide-check.mjs run
// the guide in a browser; this reads the page as written.
// Control: the page with one key figure's row taken out, and with the script's times removed, must fail.
// Prints GUIDE CONTENT OK. Usage: node history/guide-content.mjs
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(path.join(ROOT, "index.html"), "utf8");
const text = (h) => h.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

function problems(page) {
  const out = [];
  const guide = (page.match(/<dialog\b[^>]*\bdata-vc-guide\b[^>]*>[\s\S]*?<\/dialog>/) || [""])[0];
  if (!guide) return ["no guide dialog"];
  if (!/\bdata-vc-guide-auto\b/.test(guide.slice(0, guide.indexOf(">")))) out.push("the guide does not open on start (data-vc-guide-auto)");
  const tiles = [...page.matchAll(/<div class="vc-stat"[^>]*data-vc-kpi="([^"]+)"[^>]*>\s*<p class="vc-stat__label">([^<]+)<\/p>/g)].map((m) => ({ kpi: m[1], label: m[2].trim() }));
  if (tiles.length < 2 || tiles.length > 4) out.push(`${tiles.length} key figures on the page, not 2 to 4`);
  for (const t of tiles) if (t.kpi !== t.label) out.push(`the tile ${t.kpi} is labelled "${t.label}" on screen`);
  const how = (guide.match(/data-vc-chapter="how"[\s\S]*?<\/section>/) || [""])[0];
  const rows = [...how.matchAll(/<tr><th scope="row">([^<]+)<\/th>((?:<td>[\s\S]*?<\/td>)+)<\/tr>/g)].map((m) => ({ name: m[1].trim(), cells: [...m[2].matchAll(/<td>([\s\S]*?)<\/td>/g)].map((c) => text(c[1])) }));
  for (const t of tiles) {
    const r = rows.find((x) => x.name === t.label);
    if (!r) out.push(`How it works has no row for ${t.label}`);
    else if (r.cells.length !== 2 || r.cells.some((c) => c.length < 3)) out.push(`the row for ${t.label} lacks what it measures or its value (${r.cells.join(" | ")})`);
  }
  for (const r of rows) if (!tiles.some((t) => t.label === r.name)) out.push(`How it works explains "${r.name}", which no tile shows`);
  const chapters = [...guide.matchAll(/data-vc-chapter="([^"]+)"/g)].map((m) => m[1]);
  if (chapters.at(-1) !== "present") out.push(`the guide ends on "${chapters.at(-1)}", not the presenter's script`);
  const present = (guide.match(/data-vc-chapter="present"[\s\S]*?<\/section>/) || [""])[0];
  const steps = [...present.matchAll(/<li>([\s\S]*?)<\/li>/g)].map((m) => m[1]);
  if (steps.length < 3 || steps.length > 7) out.push(`the presenter's script has ${steps.length} steps, not 3 to 7`);
  steps.forEach((s, i) => {
    if (!/<span class="vc-guide__say">“[^”]{10,}”<\/span>/.test(s.replace(/<span data-fig="[^"]+">([^<]*)<\/span>/g, "$1"))) out.push(`script step ${i + 1} has no sentence to say`);
    if (!/<span class="vc-guide__time">\d+ min<\/span>/.test(s)) out.push(`script step ${i + 1} has no time`);
  });
  return out;
}

const controls = [
  problems(html.replace(/<tr><th scope="row">Highest vs best price<\/th>[\s\S]*?<\/tr>/, "")).some((p) => /no row for Highest vs best price/.test(p)),
  problems(html.replace(/<span class="vc-guide__time">\d+ min<\/span>/g, "")).some((p) => /has no time/.test(p))
];
const found = problems(html);
if (!controls.every(Boolean)) found.push("control: a page without a figure's row or the script's times passed");
for (const p of found) console.log(`FAIL  ${p}`);
if (found.length) process.exit(1);
console.log("The guide opens on start, explains the four key figures as the tiles name them, and ends in a five-step timed script.\nGUIDE CONTENT OK");
