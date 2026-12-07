# Vici, copied into this prototype

These files come unchanged from Vici 2.0, Victor Pflüger's design system
(<https://victorpflueger.github.io/ViciDesign/index.html>), from its main branch at commit **`bc5a0e6`**
(7 December 2026, package version 2.0.0; no 2.0 tag exists yet). They give the page its screen as an
exhibit (`vc-screen`, the band, the claim, key figures, numbered exhibits, the decision bar and the
byline), the How it works guide, the live-run dialog (`vc-live`) and the AI notice. The prototype loads
them from here rather than from a CDN, so every page is served from this site alone.

Vici's whole `dist/` and `assets/` folders are copied, as the rebuild asks, so nothing it may load later
is missing. The page itself uses the files in the first rows.

| File here | What it is |
|---|---|
| `dist/vici.min.css` | Vici's stylesheet: tokens, light and dark theme, components, icons (the page loads this one) |
| `dist/vici.css` | The same stylesheet, not minified |
| `dist/vici-tokens.css` | The tokens alone, as CSS custom properties |
| `dist/vici-icons.svg` | Vici's icons as one SVG sprite |
| `dist/vici-theme.js` | Sets the theme before the page is drawn |
| `dist/vici.js` | Vici's small script: theme toggle, tooltips, the guide, the live dialog, figures |
| `dist/tokens.json` | Vici's token values, light and dark, for scripts and tests (the colour checks read it) |
| `assets/fonts/**` | Source Serif 4, Source Sans 3 and Source Code Pro, with the SIL Open Font License of each family |
| `assets/marks/**` | Platform marks as their owners publish them (LinkedIn, GitHub), with where they come from |
| `assets/brand/**` | Victor's portrait and the Vici brand icons |
| `assets/logo/**` | Vici's logos |
| `assets/docs/**` | The scripts and styles of Vici's own documentation site |
| `LICENSE` | Vici's licence |

A `*` in a name stands for any file name, `**` for any depth of folders.

Keep the folder structure: the stylesheet finds the fonts at `../assets/fonts/`. Never edit these
files; a fix belongs in Vici, and comes here with its next release. `tests/vici.mjs` compares every
file with ViciDesign at the commit above.

**Licence.** `LICENSE` covers all of it: Vici's code is MIT-licensed;
Source Serif 4, Source Sans 3 and Source Code Pro are under the SIL Open Font License; Victor Pflüger's
name, portrait and logo are reserved for his own use; LinkedIn's and GitHub's marks belong to them.

**Updating.** When Vici is tagged, copy its `dist/` and `assets/` folders and `LICENSE` over these,
change the commit above and in the tests workflow, then run the tests and look at the page in light and dark.
