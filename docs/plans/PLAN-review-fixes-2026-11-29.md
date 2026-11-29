# Fix what the 29 November reviews found

Status: approved by the owner 29 November 2026, in progress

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
- [ ] **checks.py.** Parse the app's inline scripts, `generator.js` and `SCRIPTS` concatenated in load
- [ ] **Copy drift.** Tour step 11, the HowTo JSON-LD and `USAGE.md` name the three link modes. The
- [ ] **Layer B hint.** `buildLayerControls` appends rather than prepends, so "Layer B fills the gaps
- [ ] **Document type.** Emphasis on the document pages stays at weight 500 with `font-synthesis: none`
- [ ] **Contrast.** `.tour-chip-dismiss`, `.tab-count`, the light select chevron, `.color-hex-prefix`
- [ ] **Assistive tech.** The 14 tour mockups get `aria-hidden`. A toast clears its text when it hides,
- [ ] **Bumps and checks.** Every changed file's `?v=` is bumped on every page that asks for it, the

<!-- /memex:checklist -->

## Left for later

The plausible findings that were not reproduced (hold-to-confirm on blur, picker drag latching, the
favicon's MIME type, stale play-offer copy, the remaining link-compat coverage, the streamline wrap) and
the landmark and heading order on the app page. Each needs a reproduction before it earns a step.
