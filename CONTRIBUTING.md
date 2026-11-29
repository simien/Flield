# Contributing to Flield

Thanks for taking the time to contribute. Flield is a small, dependency-free
project by design, so contributions that fit that philosophy are the easiest
to merge.

## Before you start

- **License**: Flield is licensed under the [PolyForm Noncommercial License 1.0.0](LICENSE.md).
  By submitting a contribution, you agree it's provided under the same terms
  and that the maintainer may also use it under a separate commercial license
  offered to paying licensees.
- **No build step, no dependencies**: the project is plain HTML, CSS, and
  JavaScript, nothing vendored, fully offline. Please don't introduce a build
  tool, package manager, framework, or CDN dependency. If a change seems to
  need one, open an issue first to discuss it.
- **`generator.js` stands alone**: it has no dependency on the UI (`index.html`,
  `app.js`, `style.css`), so it can be reused in other projects. Keep it that way.
  So does `core.js`, the app's logic that needs no page (the shared-link codec,
  the speed scale, the GIF frame cuts, the color math): `checks.py` runs it in
  node, which it can only do while nothing in it touches the DOM. The same
  goes for `gif-writer.js`, the GIF encoder: it takes pixel arrays and
  returns bytes, and `checks.py` reads its output back with a second decoder.
- **The site is six pages**: the app (`index.html`, `style.css`, and the
  scripts `checks.py` lists as `SCRIPTS`), the guide (`guide/index.html`), three explainers
  (`flow-fields/`, `seamless-backgrounds/`, `animated-backgrounds/`), and
  `404.html`. Every page but the app shares
  `guide.css`. The app does not, because `style.css` gives `body` a fixed,
  non-scrolling viewport that a document page can't use. `guide.css` copies the
  handful of design tokens it needs from `style.css`, so a token changed in one
  needs changing in the other, with one exception on purpose: the two quiet
  grays, `--text-muted` and `--text-subtle`, differ between the files, because
  a document page sets text on the page ground rather than on the app's panels
  and needs its own values there to clear AA. `AGENTS.md` has the measurements; don't copy the
  app's grays over.
- **Documentation lives at [flield.com/guide](https://flield.com/guide/)**, not in
  the repo. `USAGE.md` is a stub pointing there on purpose: a second copy would
  only drift. Corrections to the walkthrough go in `guide/index.html`.

## Reporting bugs

Open a [GitHub issue](https://github.com/simien/Flield/issues) with:

- What you did, what you expected, what happened instead
- Browser and OS
- A screenshot or the shareable link (Copy Link, in the sidebar or the export
  panel on a phone) if the bug is specific to a composition

## Suggesting features

Open an issue describing the use case, not just the feature. Flield's feature
set is intentionally curated (see the Features list in [README.md](README.md)),
so a clear problem statement makes it much easier to judge fit.

## Submitting changes

1. Fork the repo and create a branch from `main`.
2. Serve the folder locally to test: `python3 -m http.server 8080`. The app is
   at `/`, the guide at `/guide/`, the explainers at `/flow-fields/`,
   `/seamless-backgrounds/` and `/animated-backgrounds/`, and the 404 page at
   `/404.html`.
3. Keep changes focused. Unrelated formatting or refactors make a diff harder
   to review.
4. Run `python3 .github/scripts/checks.py origin/main` before you open the PR.
   It is the same script CI runs and needs nothing installed. It catches the
   failures that still serve a working-looking page: a syntax error in
   `app.js` or an inline script, a duplicate id, a stale `?v=` cache
   buster, a change to the shared-link format that would stop existing links opening, and a GIF
   encoder whose file does not decode to the frames it was given.

   It also fails if a page changed without its paperwork:

   - A changed page needs its `lastmod` in `sitemap.xml` moved to the date
     of the change.
   - A new page needs a sitemap entry, a row in the `PAGES` table in
     `.github/scripts/indexnow.py`, and a line in
     `.github/workflows/indexnow.yml`.
5. Open a pull request describing what changed and why, and link any related
   issue.

Small fixes (typos, broken links, obvious bugs) can skip the issue and go
straight to a pull request.
