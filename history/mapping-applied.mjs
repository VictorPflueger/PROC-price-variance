// Gate oracle G20 for the Vici 2.0 rebuild: Rebate Hunter's shell map (its history/MAPPING.md, passed as
// the argument) is applied here. Every row of its tables (by its first cell) and every point of its
// Behaviour list (by its bold lead) has a line in history/MAPPING-applied.md that names it and says
// "followed" or "n/a" with a reason; and the files the map names as gone are gone (js/theme.js, Play).
// Control: the same check against a map with a row this file never mentions must fail.
// Prints MAPPING APPLIED OK. Usage: node history/mapping-applied.mjs ../PROC-Rebate-Hunter/history/MAPPING.md
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mapFile = process.argv[2];
if (!mapFile || !existsSync(mapFile)) { console.log(`FAIL  no map at ${mapFile}`); process.exit(1); }
const applied = readFileSync(path.join(ROOT, "history", "MAPPING-applied.md"), "utf8");
const HEADS = /^(8\.0\.0|1\.x token|Suite|File)\b/;
const rowsOf = (map) => [
  ...map.split("\n").filter((l) => /^\| /.test(l) && !/^\|\s*-+/.test(l)).map((l) => l.split("|")[1].trim()).filter((c) => c && !HEADS.test(c.replace(/[`(]/g, ""))),
  ...[...map.matchAll(/^- \*\*([^*]+?)\.?\*\*/gm)].map((m) => m[1].trim())
];
const lineFor = (row) => applied.split("\n").find((l) => l.startsWith(`- ${row}:`) || l.startsWith(`- ${row.replace(/\.$/, "")}:`));
const problemsFor = (map) => rowsOf(map).flatMap((row) => {
  const l = lineFor(row);
  if (!l) return [`no line for "${row}"`];
  return /:\s+(followed|n\/a: \S)/.test(l) ? [] : [`"${row}" says neither followed nor n/a with a reason`];
});
const map = readFileSync(mapFile, "utf8");
const problems = problemsFor(map);
if (rowsOf(map).length < 30) problems.push(`only ${rowsOf(map).length} rows read from the map`);
if (!problemsFor(`${map}\n| \`#planted-row\` | x | y |\n`).some((p) => /planted-row/.test(p))) problems.push("control: a row this file never mentions passed");
if (existsSync(path.join(ROOT, "js", "theme.js"))) problems.push("js/theme.js is still here");
const page = readFileSync(path.join(ROOT, "index.html"), "utf8") + readFileSync(path.join(ROOT, "js", "app.js"), "utf8");
if (/id="play"|play-text|talk-track|start-dialog/.test(page)) problems.push("Play, the talk track or the start dialog is still on the page");
for (const p of problems) console.log(`FAIL  ${p}`);
if (problems.length) process.exit(1);
console.log(`${rowsOf(map).length} rows of the pilot's map, each followed or marked n/a here.\nMAPPING APPLIED OK`);
