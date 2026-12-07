# Gates: Price Variance Agent 3.0.0 on Vici 2.0

OWNS: index.html, favicon.svg, css/**, js/**, tests/**, tools/**, vici/**, history/**, .github/workflows/**, README.md, DESIGN.md, DEMO_SCRIPT.md, DATA_SOURCES.md

Scope: Price Variance Agent rebuilt as a Vici 2.0 exhibit on ViciDesign bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235, nothing moving on by itself, the case unchanged, merged to main and live on GitHub Pages.

Run from the repository root with ViciDesign at the pin in ../ViciDesign:
`node <unlazy>/scripts/gate-check.mjs --cwd . history/GATES.md`

- [ ] G1: ../ViciDesign is at the pinned commit and vici/dist and vici/assets equal its dist/ and assets/ byte for byte
  CHECK: test "$(git -C ../ViciDesign rev-parse HEAD)" = bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235 && diff -r vici/dist ../ViciDesign/dist && diff -r vici/assets ../ViciDesign/assets && echo VICI-AT-PIN
  EXPECT: VICI-AT-PIN
  EVIDENCE: pending

- [ ] G2: Vici's check-page.mjs reports no failed check on every HTML file the site publishes
  CHECK: node tools/check-pages.mjs
  EXPECT: CHECK-PAGE CLEAN ON ALL PAGES
  EVIDENCE: pending

- [ ] G3: Vici's guide browser test passes on the page
  CHECK: node ../ViciDesign/scripts/check-guide-render.mjs . index.html
  EXPECT: GUIDE BEHAVIOUR OK
  EVIDENCE: pending

- [ ] G4: The prototype's own suites, Vici checks required, all pass
  CHECK: VICI_DIR=../ViciDesign NODE_PATH="$(npm root -g)" node tests/run-all.mjs --require-vici
  EXPECT: ALL SUITES PASSED
  EVIDENCE: pending

- [ ] G5: No test file was deleted from tests/ since 2.1.0 (bb50124)
  CHECK: test -z "$(git diff --name-only --diff-filter=D bb50124 -- tests)" && echo NO-TEST-DELETED
  EXPECT: NO-TEST-DELETED
  EVIDENCE: pending

- [ ] G6: The case is intact: engine, tools, agent, data and scripts give 1.0.0's figures on every path
  CHECK: node tests/fingerprint.mjs && node tools/check_world.mjs && node tests/engine.mjs && echo CASE-INTACT
  EXPECT: CASE-INTACT
  EVIDENCE: pending

- [ ] G7: Nothing moves on by itself: each of the five steps of every case, and the guide, left idle 30 s, keeps its step and shows no countdown
  CHECK: NODE_PATH="$(npm root -g)" node tests/idle.mjs
  EXPECT: IDLE GATE OK
  EVIDENCE: pending

- [ ] G8: The first view at 1280 x 720 is an exhibit: band with SIMULATION and the stepper, h1.vc-claim with its mark, 2 to 4 key figures top right, a numbered exhibit with its source, the decision bar, the byline in the screen foot
  CHECK: NODE_PATH="$(npm root -g)" node tests/exhibit.mjs
  EXPECT: EXHIBIT LAYOUT OK
  EVIDENCE: pending

- [ ] G9: A full walk leaves only allowed storage keys and shows no record id on any step (storedKeyProblems, recordIdProblems)
  CHECK: NODE_PATH="$(npm root -g)" node tests/exhibit.mjs storage
  EXPECT: STORAGE AND IDS OK
  EVIDENCE: pending

- [ ] G10: Page icon is the card's trend-down in favicon, band and loading screen, with no 1.x cell
  CHECK: node tests/page-icon.mjs && echo PAGE-ICON-OK
  EXPECT: PAGE-ICON-OK
  EVIDENCE: pending

- [ ] G11: Version 3.0.0 is on the page and in README, DESIGN.md and DEMO_SCRIPT.md
  CHECK: node -e "const f=require('fs');const ok=['index.html','README.md','DESIGN.md','DEMO_SCRIPT.md'].every(p=>/\b3\.0\.0\b/.test(f.readFileSync(p,'utf8')));if(!ok)process.exit(1);console.log('VERSION-3-EVERYWHERE')"
  EXPECT: VERSION-3-EVERYWHERE
  EVIDENCE: pending

- [ ] G12: Screenshots at 1920 x 1080, 1280 x 720 and 375 px, light and dark, exist for every step
  CHECK: node tools/screens-check.mjs
  EXPECT: SCREENSHOTS COMPLETE
  EVIDENCE: pending

- [ ] G13: Rebate Hunter pilot lessons (project memory pilot-lessons.md) read and applied to the shared shell
  EVIDENCE: pending

- [ ] G14: Review skills run (impeccable audit and critique, unslop, accessibility-review, ux-heuristics, refactoring-ui, design-audit, steve-jobs-design-review, code-review) and their findings fixed
  EVIDENCE: pending

- [ ] G15: Partner review verdict is "ready" with an empty fix list
  EVIDENCE: pending

- [ ] G16: Pull request carries the screenshots, the gates result, skills used, For Vici and For the website lists
  EVIDENCE: pending

- [ ] G17: CI green on the pull request's head commit
  EVIDENCE: pending

- [ ] G18: Merged to main, GitHub Pages serves 3.0.0 at the live address and the live site workflow passes
  CHECK: curl -fsSL "https://victorpflueger.github.io/PROC-price-variance/?nocache=$(date +%s)" | grep -q '3\.0\.0' && echo LIVE-IS-3
  EXPECT: LIVE-IS-3
  EVIDENCE: pending
