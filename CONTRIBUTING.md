# Contributing

RichText.online is a static site (no build step for the editor itself). Serve the folder with `python3 -m http.server 8080` and open http://localhost:8080.

## Improving a translation

The language pages (`ja/ fr/ es/ ar/ pt/ ru/ de/ zh/ ko/ vi/ id/`) are **generated**; never edit their `index.html` by hand.

1. Edit the text in `i18n/<lang>.json`. `html` holds page text, `js` holds messages used by `editor.js`, `note` is the machine-translation notice.
2. Keep HTML tags/attributes and `{placeholders}` exactly as in English; the checker rejects changes.
3. Run `python3 tools/build_i18n.py build` and commit the regenerated pages together with your JSON change.

Run `python3 tools/build_i18n.py check` to validate without writing. If you change English wording in `index.html`, the string's id changes, so every language file needs the new translation before `build` succeeds.

## Pull requests

- Target the `gh-pages` branch (it is the live branch).
- A GitHub Actions check runs `check`, fails if the generated pages are out of date, and runs `python3 tools/smoke_test.py` (static HTML checks plus a headless-Chrome smoke test of every page; `--static` skips the browser). Run it locally before pushing.
- Bump `?v=` on `editor.js` / `styles.css` in `index.html` when you change them, so browsers fetch the new file.
