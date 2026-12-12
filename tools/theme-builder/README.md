# Theme builder (dev-only)

A page for making a PureDashboard theme by hand: change tokens on the left, watch the real
components on the right, export one CSS file. It writes the same format an AI writes from
[`src/_theming.md`](../../src/_theming.md), so the two meet: paste what an agent wrote,
adjust it here, export it back.

It lives in `tools/` and never ships. It has no dependency and no build, and it runs under
`script-src 'self'`, like the library.

## Run

```sh
python3 -m http.server 8731        # from the repo root
# open http://localhost:8731/tools/theme-builder/
```

ES modules need HTTP, so opening the file directly (`file://`) does not work.

## What it does

- **Start from**: the default theme (nothing set) or one of the presets in
  `src/theme/presets/`. **Import CSS** takes any theme file you paste.
- **Skin name**: empty writes `:root { … }`. A name writes `[data-skin="name"] { … }`, which
  you turn on with `<html data-skin="name">`.
- **Light / Dark** switch the preview. Colour rows have one swatch per mode, and a swatch
  edits only its half of `light-dark(<light>, <dark>)`. The text box takes any CSS value.
- **Derive** on `--accent` writes the hover, pressed and ink colours from the accent. If no
  ink reaches 4.5:1, it moves the accent until one does. **Auto** on an ink row picks white
  or near-black, whichever reads better on its fill.
- **Contrast**: the pairs that `test/presets.test.mjs` enforces are measured in the preview,
  in both modes, under each row.
- **Components / Dashboard**: preview either the component sampler (`preview.html`) or
  `test/dashboard.html`.
- **Copy link**: the whole state (the file, mode, view) is kept in the URL `#hash`, so the
  link reopens exactly this theme. Nothing is stored on a server.
- **Export CSS**: copy it or download it.

## Edits are text splices

The builder never re-serialises your file. Each change rewrites one declaration's value,
adds one line before the closing `}`, or deletes one line (`theme-css.js`). Comments,
order, spacing and any other rule (a preset's scrollbar styles) come out exactly as they
went in. `test/theme-builder.test.mjs` checks this byte for byte against every preset.

## Files

| File | Role |
|---|---|
| `index.html`, `builder.css`, `builder.js` | the page: top bar, token panel (`<tb-panel>`, a `Reactive`), preview wiring, import/export, permalink |
| `theme-css.js` | pure functions: find the theme rule, read and splice tokens, `light-dark()` values, contrast, accent derivation, permalink encoding |
| `schema.js` | which tokens the panel shows, in which group; the contrast pairs; the preset list |
| `preview.html`, `preview.css`, `preview.js` | the component sampler the preview loads |

When a token is added to `src/theme/tokens.css` or a knob to `src/_theming.md`, add it to
`schema.js` too.
