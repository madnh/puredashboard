# Usage

How to consume PureDashboard in an app. For *how it works internally* see
[ARCHITECTURE.md](ARCHITECTURE.md); for *how to extend it* see
[DEVELOPMENT.md](DEVELOPMENT.md).

- [Drop-in](#drop-in)
- [Embedding in a backend (Go)](#embedding-in-a-backend-go)
- [Composing components](#composing-components)
- [Performance — many heavy items on one page](#performance--many-heavy-items-on-one-page)
- [Theming](#theming)
- [Per-component API](#per-component-api)

---

## Drop-in

Put the `src/` folder anywhere and name it anything — every internal import is
**relative**, so there's no base path to configure. To use it: (1) `import` the JS
modules from wherever you dropped them, and (2) link the CSS of the components you use.
Each component's CSS is self-contained and themes itself with zero configuration.

```html
<link rel="stylesheet" href="LIB/table.css">
<link rel="stylesheet" href="LIB/menu.css">
<link rel="stylesheet" href="LIB/upload.css">
<link rel="stylesheet" href="LIB/dialog.css">
<link rel="stylesheet" href="LIB/toast.css">
<script type="module">
  import { toast }   from "./LIB/toast.js";
  import { confirm } from "./LIB/dialog.js";
  import { menu }    from "./LIB/menu.js";
  import "./LIB/table.js";    // defines <puredashboard-table>
  import "./LIB/upload.js";   // defines <puredashboard-upload>

  const t = document.createElement("puredashboard-table");
  t.columns = [{ key: "name", label: "Name", sortable: true }];
  t.rows    = nodes;
  t.rowKey  = (r) => r.name;
  t.selectable  = true;
  t.bulkActions = [{ name: "delete", label: "Delete", danger: true }];
  t.addEventListener("bulkaction", async (e) => {
    if (await confirm(`Delete ${e.detail.rows.length} rows?`)) { /* … */ toast.success("Deleted"); }
  });
  document.body.append(t);
</script>
```

Replace `LIB/` with wherever you dropped the folder.

---

## Embedding in a backend (Go)

Because there's **no build step**, `src/` *is* the shippable artifact: plain `.js` and
`.css` a browser loads directly. Any server can serve them statically; a backend can
**embed the whole UI into its binary** and serve it from `/`, with no Node toolchain in
the build. This is the headline use case PureDashboard is designed for.

**1. Vendor `src/` into your web assets** (rename the folder however you like):

```
yourapp/
├─ main.go
└─ web/
   ├─ index.html
   └─ vendor/puredashboard/   ← copy of this repo's src/  (*.js + *.css)
```

**2. Embed and serve with `//go:embed`** — one binary, no separate frontend deploy:

```go
package main

import (
	"embed"
	"net/http"
)

//go:embed all:web
var webFS embed.FS

func main() {
	http.Handle("/", http.FileServerFS(webFS))
	http.ListenAndServe(":8080", nil)
}
```

**3. Reference the modules from `index.html`** (paths relative to where you dropped it):

```html
<link rel="stylesheet" href="/web/vendor/puredashboard/table.css">
<script type="module">
  import "/web/vendor/puredashboard/table.js";   // defines <puredashboard-table>
  import { toast } from "/web/vendor/puredashboard/toast.js";
</script>
```

**Embed only what ships.** `//go:embed` skips files/dirs whose name starts with `_` or
`.`. Keep `test/` and `tools/` out of your `web/` tree (both are dev-only) — or, if you
must colocate them, prefix the folder with `_` (e.g. `_test/`) so the embed walker
ignores it. Same for docs: don't copy this repo's `README.md`/`docs/` into `web/`.

**CSP.** The library compiles templates by cloning `<template>` nodes — no `eval` /
`new Function` — so it runs under a strict `script-src 'self'`. It uses inline
`style="…"` only for *dynamic* values (progress widths, overlay positions), so allow
`'unsafe-inline'` for **styles only**:

```
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'
```

The same approach applies to any embedding backend (Rust `rust-embed`, Python package
data, a plain static file server) — `src/` is just files.

---

## Composing components

Overlays take their content as a `(body) => …` callback, so you can drop **any**
component inside — `dialog()` / `drawer()` compose with `<puredashboard-table>`,
`<puredashboard-upload>`, `<puredashboard-markdown>`, a plain `<form>`, etc.

```js
import { dialog } from "./LIB/dialog.js";
import "./LIB/upload.js";

dialog({
  title: "Attach files",
  content: (body) => {
    const form = document.createElement("form");
    form.method = "dialog";                       // submit closes the dialog
    const up = document.createElement("puredashboard-upload");
    up.name = "files"; up.multiple = true;
    form.append(up, Object.assign(document.createElement("button"), { type: "submit", textContent: "Upload" }));
    form.addEventListener("submit", () => sendFiles(new FormData(form)));   // files are in the FormData
    body.append(form);
  },
}).show();
```

Set component properties (`.value`, `.rows`, …) before or after `append` — they render
when the dialog connects them to the DOM.

**Lifecycle / leaks.** When a dialog closes it removes its subtree (idempotently, via
both `close()` and the native Esc/backdrop `close` event), so every child's
`disconnectedCallback` runs — e.g. `<puredashboard-upload>` revokes its thumbnail
object-URLs. The overlays add **no global** listeners that outlive them. Two things stay
*your* responsibility: don't keep the returned controller (`const d = dialog(…)`)
referenced longer than needed (it pins the detached DOM), and tear down anything *you*
start inside `content` (a `setInterval`, a global listener, …) in the dialog's `onClose`.

> Stacking caveat: a modal `<dialog>` and a `menu()`/`toast()` popover all live in the
> top layer. Content *inside* a dialog is fine; opening one top-layer overlay from
> within another (e.g. `menu()` inside a modal) can have ordering quirks — verify it.

---

## Performance — many heavy items on one page

Most components are cheap. A few are not: `<puredashboard-json-view>` builds a node per
key, `<puredashboard-markdown>` parses and builds a document, and a `<puredashboard-table>`
or a chart per row adds up fast. Render fifty of them and the browser pays for all fifty
before the user has scrolled past the first three.

**`<puredashboard-lazy>` defers that work until the item is actually needed** — the
component equivalent of `<img loading="lazy">`.

```html
<link rel="stylesheet" href="./LIB/lazy.css" />
<script type="module">
  import "./LIB/lazy.js";
  import "./LIB/json-view.js";
</script>

<puredashboard-lazy height="180px">
  <template>                                  <!-- inert until it scrolls into view -->
    <puredashboard-json-view></puredashboard-json-view>
  </template>
  <puredashboard-skeleton data-lazy-fallback lines="3"></puredashboard-skeleton>
</puredashboard-lazy>
```

That is the whole thing for the markup case. `<template>` content is an **inert document
fragment**: the elements inside are not parsed into the live tree and custom elements
inside them are never upgraded — so the deferral is real, not a `display:none` trick.

Measured in Chromium with **200 `<puredashboard-json-view>`s** in a scroll container
(`test/stories/lazy.stories.js` is the same setup you can run yourself):

| | Time to build | DOM nodes | Components upgraded |
|---|---:|---:|---:|
| Rendered eagerly | 1005 ms | 13 000 | 200 |
| Wrapped in `lazy` | **53 ms** | **656** | **4** |

### Three ways to give it content

```js
// 1. markup — the <template> child above (no JS at all)

// 2. build it in JS, with this row's data
const lz = document.createElement("puredashboard-lazy");
lz.height = "240px";                                   // reserve the space → no layout jump
lz.render = (host) => Object.assign(document.createElement("puredashboard-json-view"), { data: row });

// 3. defer the MODULE too — the default export is a tag name or a mount function,
//    the same contract as a router page, so one module serves both
lz.load = () => import("./pages/heavy-chart.js");
```

### Knobs

| | |
|---|---|
| `trigger` | `visible` (default — `IntersectionObserver`), `idle`, `eager`, `manual` |
| `rootMargin` | how early to build, e.g. `"400px"` renders just before it scrolls in |
| `height` | space reserved for the placeholder, so nothing jumps on swap |
| `unrender` | tear the content down again when it scrolls far away (very long lists) |
| `renderNow()` / `reset()` | drive it by hand |
| `data-state` | `pending` → `rendering` → `rendered` \| `error`, reflected on the host |
| events | `render` `{reason}`, `unrender`, `loaderror` `{error}` |

Without a `[data-lazy-fallback]` child it shows a built-in shimmer of `height`.

### Know the trade-offs

- **Un-rendered content is not searchable.** Ctrl+F cannot find text that does not exist
  yet. Don't lazy-render something the user is expected to search on the page.
- **Printing is handled**: everything still pending renders on `beforeprint`.
- **No JS → no content**, since `<template>` needs script to be cloned. If the content
  must survive without JS, render it server-side and use `trigger="manual"` instead.
- **Not the same as CSS `content-visibility: auto`**, which skips *layout and paint* of
  off-screen content but still builds every node and upgrades every component. Use
  `content-visibility` for content that is cheap to build and expensive to lay out, and
  `lazy` when the *building* is the cost. They compose.
- **Don't wrap everything.** For a handful of cheap components the observer is more
  overhead than the render it saves; reach for it when a page holds many expensive items.
- Where `IntersectionObserver` is unavailable, it renders immediately — content is never
  lost, only the deferral.

---

## Theming

### Option A — use the shipped theme (`src/theme/`)

The fastest path to a cohesive look. Link the all-in-one file and you get the palette,
themed form controls, and the dashboard frame (top bar + page/card layout):

```html
<link rel="stylesheet" href="LIB/theme/dashboard.css">
```

Or take only the pieces you want (`tokens.css` is the only one the components need to
look polished):

```html
<link rel="stylesheet" href="LIB/theme/tokens.css">   <!-- palette (light/dark) -->
<link rel="stylesheet" href="LIB/theme/base.css">     <!-- button / input / code  -->
<link rel="stylesheet" href="LIB/theme/shell.css">    <!-- header + page/card frame -->
```

The theme **follows the OS** (light or dark) and can be **forced** regardless of it:

```html
<html data-theme="light"> … </html>   <!-- or data-theme="dark" -->
```

**Presets.** Fifteen ready-made looks ship in `theme/presets/` — `neutral` (shadcn/ui zinc),
`macos`, `windows` (Fluent 2), `github` (Primer), `material` (Material 3), `ant`
(Ant Design 5), `bootstrap` (Bootstrap 5.3), and the eight shadcn/ui styles `shadcn-vega`, `shadcn-nova`, `shadcn-maia`, `shadcn-lyra`, `shadcn-mira`, `shadcn-luma`, `shadcn-sera`, `shadcn-rhea`. Link one after the tokens and name it on `<html>`:

```html
<html data-skin="github">
<link rel="stylesheet" href="LIB/theme/tokens.css">
<link rel="stylesheet" href="LIB/theme/presets/github.css">
```

Each preset is only tokens, so it is also the template for your own theme. The token
contract, the optional knobs and the contrast rules are in `src/_theming.md` (written for
AI agents, readable by people).

The shell expects a small, documented markup shape (`header > .brand/.tabs/.health`,
`main > .page > .card`) — see the comment at the top of `theme/shell.css`.

### Option B — bring your own tokens

You don't have to use the theme at all. Every component reads your app's design tokens
directly, so you can override from your own stylesheet. Three levels, easiest first
(examples use `md.css`, but the same applies to every component):

**1. Define your app's design tokens.** Every component reads `--accent`, `--panel`,
`--border`, … (with fallbacks). Set them once → everything themes together:

```css
:root { --accent: #e11d48; --panel-2: #f3f4f6; --border: #d1d5db; }
```

A value applies in both modes. For a colour that must differ between light and dark,
write both in one declaration with `light-dark(<light>, <dark>)` — the mode comes from
`color-scheme`, which `tokens.css` sets from `data-theme` or the OS, so no media query and
no second `[data-theme]` block is needed:

```css
:root { --accent: light-dark(#be123c, #fb7185); --panel: light-dark(#fff, #18181b); }
```

`light-dark()` needs a 2024 browser (Chrome/Edge 123, Safari 17.5, Firefox 120).

**2. Override one component's `--pd-*` tokens** to retheme just it, leaving the rest:

```css
puredashboard-markdown {
  --pd-accent: hotpink;                /* link colour   */
  --pd-mono: "Fira Code", monospace;   /* code font     */
  --pd-panel-2: #fff7ed;               /* code/quote bg */
}
```

**3. Write your own rules** for anything that isn't a token (sizes, spacing, …). Load
your CSS **after** the component's so equal-specificity rules win, or scope to a class:

```css
puredashboard-markdown h1 { font-size: 28px; }
puredashboard-markdown a  { text-decoration: none; }
.chat puredashboard-markdown { font-size: 15px; }   /* only inside .chat */
```

`--pd-x: var(--app-token, fallback)` reads as *"use your `--app-token`; if unset, use
the built-in fallback"* — so it always looks right and themes when you opt in. To start
fully from scratch, just don't link the component's `.css` and style its plain elements.

### Fonts

Every `font-family` in `src/` goes through one of two variables, so an embedding app
chooses its fonts by setting variables only — there is no hard-coded stack to patch.
PureDashboard ships, bundles and downloads **no** font: the defaults only name fonts the
operating system already has.

| Variable | Used by | Default |
|---|---|---|
| `--sans` | the theme's body text (`theme/base.css`); `popconfirm`, `gallery`, `tag`, `titlebar`, `avatar` read it directly. Every other component inherits the page font. | `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Liberation Sans", system-ui, sans-serif` |
| `--mono` | code and values: `theme/base.css` `code`/`pre`, `md` code, `json-view`, `color`'s hex text | `ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace` |

The defaults are set by `theme/tokens.css`. Without the theme, the components that need a
code font fall back to the same `--mono` stack on their own. Inside a component the code
font is read through `--pd-mono` (`md`, `json-view`, `color`), which follows `--mono`: set
`--mono` for the whole app, or `--pd-mono` on one element to change only that one.

```css
/* the app's own fonts, everywhere */
:root {
  --sans: "Inter", system-ui, sans-serif;
  --mono: "JetBrains Mono", monospace;
}
/* OS UI fonts only (e.g. a macOS app that must use the system fonts) */
:root {
  --sans: -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
  --mono: ui-monospace, "SF Mono", Menlo, monospace;
}
```

Why the defaults name Windows and Linux fonts: `system-ui` and the generic `monospace`
resolve to whatever the OS font configuration says, which is not always a Latin UI font.
Measured on Linux (Playwright container, Chromium 143 / Firefox 144 / WebKit 26) with a
CJK font installed, `system-ui`, `sans-serif` and `monospace` all rendered *WenQuanYi
Zen Hei*; naming `Arial` / `"Liberation Sans"` and `Consolas` / `"Liberation Mono"`
rendered Liberation in all three. On macOS (Chrome) every listed stack renders SF Pro /
SF Mono either way.

---

## Per-component API

The **full per-component API** — properties, events, methods, CSS custom properties,
examples — is documented as **JSDoc on each class / function**. Read the source:
`table.js`, `upload.js`, `menu.js`, `menubar.js`, `dialog.js`, `toast.js`, `router.js`, `active-link.js`, `md.js`, `lazy.js`, `meter.js`, `toggle.js` / `toggle-group.js`, `copy.js`. The
JSDoc uses custom-elements-manifest tags (`@element`, `@prop`, `@fires`, `@method`,
`@cssprop`, `@example`) so editors and AI tools parse it precisely.

The demo harnesses under `test/` (`demo.html`, `*-harness.html`) are runnable examples
of each component.
