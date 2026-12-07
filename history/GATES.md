# Gates: leaf-1.2.4 Price Variance Agent on Vici 2.0

OWNS: ** (whole repository VictorPflueger/PROC-price-variance, branch claude/project-thread-xcl0y2 into main; nothing else)

Scope: Price Variance Agent rebuilt as a Vici 2.0 exhibit at ViciDesign bc5a0e6, case unchanged, merged into main and live at https://victorpflueger.github.io/PROC-price-variance/.

Copy this file to history/GATES.md in the repository, then write the history/*.mjs oracles it names (pilots write them; later threads copy the pilot's and adapt). Lint before working: node <unlazy>/scripts/gate-lint.mjs history/GATES.md. Run with --root . --cwd . from the repo root, ViciDesign cloned at ../ViciDesign at the pin.

Row: kind prototype; card icon trend-down; language en-GB; live branch main.
Notes: Shares the agent shell with Rebate Hunter: reuse the pilot's mapping (history/MAPPING.md in Rebate Hunter) rather than solving it again. Play walk in js/app.js. fx-snapshot.yml workflow must keep working. CI pinned ViciDesign b2c302c at the base.
Oracle notes: G6 is history/layout.mjs (the band, the claim with its mark, the bar and the byline in view, the exhibits and every option above the bar, 756 screens); tests/vici.mjs and tests/showcase.mjs check the band's parts, the key figures and the numbered exhibits. G12 is history/no-test-dropped.mjs. G13 is tests/docs.mjs (no Play, nothing moves by itself, version 3.0.0 in the page, README and DESIGN). G9 also captures the KPI figures; the base's capture is history/case-before.json.

- [x] G1: vici/dist and vici/assets equal ViciDesign's at the pinned commit, byte for byte, and ../ViciDesign is at that commit
  CHECK: sh -c 'test "$(git -C ../ViciDesign rev-parse HEAD)" = bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235 && diff -r vici/dist ../ViciDesign/dist && diff -r vici/assets ../ViciDesign/assets && echo VICI PINNED OK'
  EXPECT: VICI PINNED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ac1de07b9d83971930e542cf5895ef4a355f094f82ea3e767fede18fdf8eac3f; exit=0; EXPECT=matched; output-sha256=d0c14cc6c9c5e588e7f7ea9a77b0ca6d6113e591956ec0f78e1fba88269d392a; output-bytes=15; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G2: Every workflow that checks out ViciDesign uses the pinned commit and no other
  CHECK: sh -c 'grep -rq "ref: bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235" .github/workflows && ! grep -rhoE "ref: [0-9a-f]{40}" .github/workflows | grep -v bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235 | grep -q . && echo CI PIN OK'
  EXPECT: CI PIN OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=485fba921a6e7be7ee6923361b62e43e097ef3a0e5ad47f88aede361838765f6; exit=0; EXPECT=matched; output-sha256=ec5bd64cb83ae12c434ca85d3c71c5429a96f92679f68901f710f57e9b858f57; output-bytes=10; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G3: check-page.mjs prints PAGE OK for every HTML file outside vici/ (covers legacyNameProblems, autoAdvanceProblems, guide, byline, writing, exhibits, counts, AI notice, storage, policy)
  CHECK: sh -c 'for f in $(git ls-files "*.html" | grep -v ^vici/); do node ../ViciDesign/integrations/claude/skills/vici/scripts/check-page.mjs "$f" || exit 1; done; echo ALL PAGES OK'
  EXPECT: ALL PAGES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0bc149118488ac65d3bc8506d694e44dc4cfe20c534aa292f0899d4d9bebd241; exit=0; EXPECT=matched; output-sha256=1863d8e35d3c1d6a78926fe69a28d03e3498b05bdb9aa423b32278021afbefdb; output-bytes=13; shell=/bin/sh; cwd=/home/user/PROC-price-variance/history; path=dfbdf1c2e356/16 entries

- [x] G4: The guide's browser test passes
  CHECK: sh -c 'NODE_PATH="$(npm root -g)" VICI_DIR=../ViciDesign node history/guide-check.mjs'
  EXPECT: GUIDE BEHAVIOUR OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=be0d91ada98e8768298cf0516863c099008c4b0973d44b3b8f78e1e13ec30798; exit=0; EXPECT=matched; output-sha256=ee41e833ff678d44ddcc17a094987fe4925cdd6c5b3a69e4a460f5160dfe13c8; output-bytes=148; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G5: Idle gate: on every step, 30 s without input leaves the step, aria-current and the claim unchanged and shows no countdown; a planted auto-advance is caught (positive control)
  CHECK: sh -c 'NODE_PATH="$(npm root -g)" VICI_DIR=../ViciDesign node history/idle-gate.mjs'
  EXPECT: IDLE GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=e92e9d6147d08b1a737c9b307dba94a917ecb85e3b97564aa086fe6c0faf7de2; exit=0; EXPECT=matched; output-sha256=218ed143e4dcedd94289e729cc83b6ff8c773c69f3ad8aa4fede847a15fb1f21; output-bytes=932; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G6: First view at 1280 x 720 shows the band (name, icon, SIMULATION or LIVE vc-tag, vc-stepper with aria-current=step, How it works, theme toggle), the h1.vc-claim with a mark, 2 to 4 data-vc-kpi in a vc-figures row top right, a numbered vc-exhibit with one is-point and a source line, and the vc-turn decision bar; the byline ends the page
  CHECK: sh -c 'NODE_PATH="$(npm root -g)" VICI_DIR=../ViciDesign node history/layout.mjs'
  EXPECT: LAYOUT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=50fadf7e508a2013c5fa8a892dc077dfd3914e55535450e093f91266b59d1296; exit=0; EXPECT=matched; output-sha256=fefafad9528170a059e18ae409d28d6a634ab74bb3660319be42e029e2cdd9c0; output-bytes=163; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G7: The guide opens on start, has one table row per key figure (name as on screen, what it measures, value) and ends in a presenter's script of 3 to 7 timed steps
  CHECK: node history/guide-content.mjs
  EXPECT: GUIDE CONTENT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=b9565ce5ca68beb13086c2e7d056c0aa8a025db6130b605b811f3509288d5677; exit=0; EXPECT=matched; output-sha256=db4bf4d7f1df428589be1ecae41730c0ac01fc94cd9cb2eb63ad209db7bc138e; output-bytes=135; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G8: Every decision moves at least one key figure through Vici.figure
  CHECK: sh -c 'NODE_PATH="$(npm root -g)" VICI_DIR=../ViciDesign node history/decisions-move-figures.mjs'
  EXPECT: DECISIONS MOVE FIGURES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1e8f0cc19a046de3659545a42dfa0c5ff3605c0481fa4945d1599a62d23132d1; exit=0; EXPECT=matched; output-sha256=af172761c4f93d9dd2e1682644fe076d8e74a83487a8a72098627f60fb2a5266; output-bytes=113; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G9: The case is unchanged: every engine figure and the report's figures equal the golden file captured from the live branch before any change (history/case-before.json), in every language
  CHECK: node history/case-parity.mjs
  EXPECT: CASE UNCHANGED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8b81a3203f0d9441fe9e9ac591b30f6cba1a5d696aa3222d8e098829fcd14c3e; exit=0; EXPECT=matched; output-sha256=483d522c9f6de60a1eb6ebb0703c2872d4b765993793023e7d64433bb6ed7af8; output-bytes=144; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G10: storedKeyProblems and recordIdProblems report nothing over a full simulated run in a fresh browser, with a planted key and a planted id caught first
  CHECK: sh -c 'NODE_PATH="$(npm root -g)" VICI_DIR=../ViciDesign node history/run-checks.mjs'
  EXPECT: RUN CHECKS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=949f3623e2949a152c065ce1a45b39b4645f63e91cca05fe843346fef9d3170f; exit=0; EXPECT=matched; output-sha256=d6c27eadc974a565420e4f0278bcc030017924668f65495b36716734226a413d; output-bytes=821; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G11: The prototype's own suites all pass
  CHECK: sh -c 'NODE_PATH="$(npm root -g)" VICI_DIR=../ViciDesign node tests/run-all.mjs --require-vici'
  EXPECT: ALL SUITES PASSED
  EVIDENCE: automatic-evidence=v1; definition-sha256=fb3a12b662cf1108647cf8863f6d5b0342396ca15aea1d2cfef0d2d45fc374bb; exit=0; EXPECT=matched; output-sha256=77ecf954b092625aea9f8f57d661af42420d9056bd6dd7abcb380a62cff095f9; output-bytes=35232; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G12: No test file deleted, no suite dropped from run-all, no skip/only added, compared with the base commit in history/base.txt
  CHECK: node history/no-test-dropped.mjs
  EXPECT: NO TEST DROPPED
  EVIDENCE: automatic-evidence=v1; definition-sha256=b0cc095905e2e8d232424a9ed68dd5ecf61533802c9f68c7a239436760ad199a; exit=0; EXPECT=matched; output-sha256=0f91642e0837ad138806a56a488f3bac186ac5e86548230163db5a1d823b7aca; output-bytes=363; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G13: README, DESIGN.md and every DEMO_SCRIPT* describe the 2.0 page (no Play, the new layout) and name the new major version, which is greater than the base's
  CHECK: node tests/docs.mjs
  EXPECT: DOCS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=da61df6a3d67e16fa71295ffae1ac3b8863afa03071572dbbbe9f55afd91b9b1; exit=0; EXPECT=matched; output-sha256=249159a58d5113728cb0ae50e6c2df844b16e8d5b6e934e87b910f35efe086b7; output-bytes=1856; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G14: Screenshots at 1920x1080, 1280x720 and 375 px, light and dark (both languages where it plays in two), are in history/screens/ and on the PR
  CHECK: sh -c 'NODE_PATH="$(npm root -g)" VICI_DIR=../ViciDesign node history/screens.mjs'
  EXPECT: SCREENS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=8739b53dd7a25a5d70d1e7a1ae6183fccb951be90580b49632c4f52602d99910; exit=0; EXPECT=matched; output-sha256=f9a240b712532770e877b7aec30d44027d80a717548d88e958e87f13e4266d5b; output-bytes=128; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G15: Review skills from the project instructions ran (impeccable audit+critique, unslop, design:accessibility-review, ux-heuristics, refactoring-ui, genjutsu:design-audit, steve-jobs-design-review, verification-before-completion, code-review) and every finding is fixed or answered in history/REVIEW-2.0.md
  EVIDENCE: history/REVIEW-2.0.md has a section per skill with each finding fixed or answered; genjutsu:design-audit is not installed and is answered there; code-review's one finding (the live cap) fixed with tests/unit.mjs cap

- [x] G16: Partner review in history/REVIEW-2.0.md: verdict ready, the One Thing, fix list empty; byline, talk track and key figures on the keep list
  EVIDENCE: history/REVIEW-2.0.md, Partner review: verdict ready, the One Thing, fix list empty, keep list byline, talk track and key figures

- [x] G17: Every CI check on the PR head is green
  CHECK: node history/ci-green.mjs
  EXPECT: CI GREEN OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a3be83e6d076b17da12ed60c43bc65d608a8747e785b471f828ff7bc96c865f2; exit=0; EXPECT=matched; output-sha256=46f60f5886b970800799574b05ec2bb689e2a7795650bd01d2f20c453c0cfde4; output-bytes=180; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G18: Merged by hand into the live branch; GitHub Pages serves the new version at the live address (WebFetch or browser evidence: version string seen) and the live-site workflow passed on the merged commit where there is one
  EVIDENCE: PR #6 merged by hand (3567dea); WebFetch of https://victorpflueger.github.io/PROC-price-variance/ shows "version 3.0.0" and generator "Price Variance Agent 3.0.0", no Play; the live-site workflow failed on 3567dea (its test pressed 5 too early), fixed in PR #7, and passed on bfa7e7e (run 47931308979)

- [x] G19: The PR body lists what changed, the GATES result (met/unmet/abandoned), skills used and findings, For Vici and For the website
  EVIDENCE: PR #6 body: What changed, GATES, Skills used and findings, Screenshots, For Vici, For the website

- [x] G20: The pilot's shell mapping is applied: every row of Rebate Hunter's history/MAPPING.md that names a file this repo has is followed or marked n/a with a reason
  CHECK: node history/mapping-applied.mjs ../PROC-Rebate-Hunter/history/MAPPING.md
  EXPECT: MAPPING APPLIED OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=cee2e899fae3f9f9385f634a5bb9b4634cd90efdfe55457fa5dc7e154a9dd77c; exit=0; EXPECT=matched; output-sha256=ee84724e4eb69b7b9bd85d48ae88160f8333f107b9170fd103afff22e72bab85; output-bytes=81; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries

- [x] G21: FX snapshot workflow still parses and its script still runs on the snapshot in data/
  CHECK: node history/fx-snapshot.mjs
  EXPECT: FX SNAPSHOT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=ef37af5959ae3cf0a3a813ccafe30c6f98001062b8450c3075557a99b0383a54; exit=0; EXPECT=matched; output-sha256=d10ac342b93a8544b72459ff386e861e4c25a2cbc1c488793981371fb0d5b5b8; output-bytes=150; shell=/bin/sh; cwd=/home/user/PROC-price-variance; path=dfbdf1c2e356/16 entries
