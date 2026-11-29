# Fix what the 29 November reviews found

Status: approved by the owner 29 November 2026; the first eight steps committed on 29 November, in review
as pull request 19. Step 9 (#2248's copy, approved the same day) committed on `fix/motion-copy`, stacked on it

Two second-opinion reviews ran on 29 November 2026 against `2a77698`: one on the code since the
25 November review, one on how the project reads as a case study. Every finding was checked against the
source. This plan carries the ones that held. Those that did not hold, or that are design calls, are
named under Out.

## Scope

- In: the export lock, two gaps in `checks.py`, copy that drifted from the interface, the document
  pages' type seams, and the accessibility fixes that need no design decision.
- Out: the full-screen tour trap (the chip is hidden in full screen), "icon buttons have no name" (a
  `title` is an accessible name), and the Citrus palette in the interface (the brand is type and logo,
  see `AGENTS.md`).
- Waiting on the owner, so not in the steps yet: how the single-key shortcuts meet WCAG 2.1.4; whether
  sentence-length document headings stay in Silkscreen; whether the four explainer and 404 titles carry
  the name Flield.

## Steps

<!-- memex:checklist -->
<!-- Generated from Memex by bin/sync-specs.py. Edit the steps on the spec's Memex page or with bin/task.py; changes here are overwritten. -->


**Steps**

- [x] **Export lock.** Set `gifExporting` and disable PNG and SVG before `await loadGifWriter()`, not
- [x] **checks.py.** Parse the app's inline scripts, `generator.js` and `SCRIPTS` concatenated in load
- [x] **Copy drift.** Tour step 11, the HowTo JSON-LD and `USAGE.md` name the three link modes. The
- [x] **Layer B hint.** `buildLayerControls` appends rather than prepends, so "Layer B fills the gaps
- [x] **Document type.** Emphasis on the document pages stays at weight 500 with `font-synthesis: none`
- [x] **Contrast.** `.tour-chip-dismiss`, `.tab-count`, the light select chevron, `.color-hex-prefix`
- [x] **Assistive tech.** The 14 tour mockups get `aria-hidden`. A toast clears its text when it hides,
- [x] **Bumps and checks.** Every changed file's `?v=` is bumped on every page that asks for it, the
- [x] **Motion copy.** The guide's Tabs table names Depth, Direction and Collide under General, and Base density and Motion on each layer. Tour step 12 and its HowTo JSON-LD say extra passes reroll only while Auto-randomize runs, and Motion alone records one. Tour step 13, its JSON-LD and USAGE.md name Depth, Direction, Collide and each layer's Motion. The Density Range hint stops claiming 0, the layer Motion hint says General None leaves it running, and the guide's Wind paragraph drops "used to". HTML and Markdown only, so no ?v= moves; checks.py origin/main and the four suites pass.

<!-- /memex:checklist -->

## Left for later

The plausible findings that were not reproduced (hold-to-confirm on blur, picker drag latching, the
favicon's MIME type, stale play-offer copy, the remaining link-compat coverage, the streamline wrap) and
the landmark and heading order on the app page. Each needs a reproduction before it earns a step.

## Where the plan was wrong

- The baseline found six failures, and none was in the app. Two harness scripts still chose the link
  mode `play`, which the 28 November change renamed `reroll`; repointed, all four suites passed.
- The tour has 13 mockups, one per step, not 14. The review counted a label inside one of them.
- "Hide the page name if it wraps" could not be one breakpoint. Each page's name stops fitting at its
  own width, and the guide's fails twice (at 390 and under, and from 421 to 479, where the Contents label
  returns). The header row wraps and clips instead, so a name hides exactly where it does not fit.
- Two inherited faces hid behind the `code` fix: `pre` keeps the browser's generic monospace unless told
  otherwise, so it needed `font-family: inherit` as well.
- Step 8 needed no change of its own. Each step bumped what it touched and moved the dates, because
  `checks.py origin/main` fails a step that does not, so the step is the audit that every changed file
  (`app.js`, `style.css`, `guide.css`, `tutorial.js`) moved once on every page that asks for it and
  nothing else moved.
