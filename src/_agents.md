# PureDashboard — guide for AI agents

> You're reading this because you're wiring PureDashboard into an app. It exists so
> you **don't have to read the component source** to use it. Everything you need —
> the rules, the copy-paste recipes, and a full component index — is here. For the
> exhaustive machine-readable API, see **`_components.jsonl`** next to this file —
> one JSON line per component (props/events/attrs/CSS vars/example) and per imperative
> function (`dialog`, `drawer`, `alert`, `menu`, `toast`: params/returns/example).
>
> This file ships inside `src/` (as `_agents.md`), so it travels when someone copies
> the folder. It is skipped by the `//go:embed` walker (leading `_`), so it never
> bloats a backend binary.
>
> **`docs/…` paths below are in the source repo, NOT in this copy.** Only `src/`
> ships, so a vendored copy has this file and `_components.jsonl` and nothing else.
> They're at <https://github.com/madnh/puredashboard> — worth fetching if you're
> extending the library rather than only consuming it.

## What this is

A vanilla, **zero-dependency, no-build, CSP-safe** UI component library: ~50 custom
elements + a few imperative helpers. Files in `src/` are shipped to the browser
**as-is** — no npm, no bundler, no transpile. It runs under `script-src 'self'`.

## The two golden rules

1. **Wiring:** link the CSS you use (or the one-file bundle), `import` the JS module
   (which `define()`s the element), then create the element and set **properties in
   JS** (not attributes) for anything non-trivial (arrays/objects/functions).
2. **Untrusted content** (anything user- or AI-authored) goes through
   `<puredashboard-markdown>` or `textContent` — never build HTML strings.

## Setup

```html
<!-- one-file bundle of every component's CSS … -->
<link rel="stylesheet" href="LIB/components.css" />
<!-- … plus ONE theme file so it looks polished (optional but recommended) -->
<link rel="stylesheet" href="LIB/theme/dashboard.css" />  <!-- tokens + base + shell -->
<!-- or just the palette: <link rel="stylesheet" href="LIB/theme/tokens.css"> -->
```
```js
import "LIB/table.js";           // defines <puredashboard-table>
const t = document.createElement("puredashboard-table");
t.columns = [{ key: "name", label: "Name", sortable: true }];
t.rows = data;
document.body.append(t);
```
- Link only the `*.css` you use, or `components.css` for all. Components also work
  with **no theme** (neutral system colours).
- Theme = CSS custom properties. Light/dark follows the OS; force with
  `<html data-theme="light|dark">`. Override any `--*` token to retheme; a colour that
  differs per mode is ONE declaration, `--panel: light-dark(<light>, <dark>)` — never a
  `prefers-color-scheme` block or a second `[data-theme]` block.
- **Restyling ("make it look like macOS / GitHub", "purple accent", "flat"): read
  `_theming.md` first.** A theme is one CSS file of tokens; fifteen presets in
  `LIB/theme/presets/` (`neutral`, `macos`, `windows`, `github`, `material`, `ant`, `bootstrap`,
  `shadcn-vega`, `shadcn-nova`, `shadcn-maia`, `shadcn-lyra`, `shadcn-mira`, `shadcn-luma`, `shadcn-sera`, `shadcn-rhea`) are
  turned on with `<html data-skin="<name>">` and are the examples to start from.
- Compact density: put `data-density="compact"` on any container.
- Desktop apps (Tauri/Wails/Electron): opt into the macOS-native look with
  `<link rel="stylesheet" href="LIB/theme/presets/macos.css">` + `<html data-skin="macos">`
  (vibrancy, hairlines, macOS controls; `theme/native.css` is the old name, still works). Pair with `puredashboard-titlebar` for a
  frameless window — recipe in `docs/DESKTOP.md`.

## Which `html` tag? (only relevant if you BUILD views, not just use components)

Two tagged templates exist. If you only place components and set properties, you need
neither. If you render your own markup — your own custom element, or a routed page —
pick: `reactive.js` `html` (diffs the DOM in place, for anything holding input, focus
or scroll) vs `html.js` `html` (one-shot string→innerHTML, escaped; static fragments
and inline SVG). Recipe below: *Your app renders its own views*. Full design rules in
`docs/DEVELOPMENT.md` (source repo).

## Four component families

1. **Reactive custom elements** — most components. Configure via JS properties;
   they re-render. Form inputs are **form-associated** (submit + validate natively).
2. **Imperative overlays** — `dialog`/`drawer`/`alert`/`confirm`/`prompt`, `menu`,
   `toast`. Plain functions you *call and await*; they show in the top layer.
3. **Pure-DOM** — `<puredashboard-markdown>` (XSS-safe, `textContent` only).
4. **Child-adopting** — `<puredashboard-splitter>` (panels), `<puredashboard-toggle-group>`
   (toggles), `<puredashboard-lazy>` (a `<template>` + a fallback). You give them real
   light-DOM **children**; they wire behaviour around them instead of rendering content.

---

## Recipes (the non-obvious bits)

### Forms + validation (form-associated)
Every input participates in a native `<form>`. `<puredashboard-form>` wraps children
in a real form and centralises submit:
```js
import "LIB/form.js"; import "LIB/input.js"; import "LIB/select.js";
const f = document.createElement("puredashboard-form");
f.innerHTML = "";                               // (build via DOM, not strings, for untrusted)
const email = Object.assign(document.createElement("puredashboard-input"), { type: "email", required: true });
email.setAttribute("name", "email");            // name drives the submitted field
f.append(email /*, more fields, a <button type=submit> */);
f.addEventListener("submit", (e) => console.log(e.detail.values));   // { email: "…" }
f.addEventListener("invalid", () => {/* first bad field is focused */});
```
- Any input alone also works inside a native `<form>`; it submits under its `name`.
- Read/set the value via the element's `.value` (checkbox/switch: `.checked`).
- Native `input`/`change` events **bubble** from inputs — listen on the element.
  Inside the handler `.value`/`.checked` is already the new value, whenever the listener
  was attached (before or after the element connected).
- **Server-side errors:** set `el.error = "message"` — it shows below the control and
  blocks submit (custom validity). It is **cleared automatically when the user changes the
  value**, so the form can be submitted again; to keep an error while the user types (live
  validation), set it again in your `input`/`change` handler.

### Overlays (call & await; they use the native top layer)
```js
import { confirm, alert, prompt, dialog, drawer } from "LIB/dialog.js";
if (await confirm("Delete 3 services?")) { /* … */ }        // → boolean
const name = await prompt("New name?", { defaultValue: "web-01" }); // → string | null
dialog({ title: "Edit", size: "lg", content: (body) => body.append(myForm), onClose: (v) => {} }).show();
drawer({ position: "right", size: "md", title: "Filters", content: (b) => {} }).show();
dialog({ title: "Delete?", size: "sm", content: "Sure?", actions: [{ label: "Cancel", value: "cancel" },
  { label: "Delete", value: "ok", variant: "primary", danger: true }] }).show();   // library-rendered footer buttons; or onclick: (ev, d) => …
```
**Always pass `size`, chosen from the content** — a modal is a fixed width, and a
dialog that is too small is the most common overlay mistake:

| content | `size` | width |
|---|---|---|
| a message, one field, a yes/no | `"sm"` | 400px |
| a short form (≤ ~6 fields, one column) — the default | `"md"` | 560px |
| a two-column form, a table, a detail view | `"lg"` | 800px |
| a wide table, side-by-side panes, a diff | `"xl"` | 1140px |
| an editor, a large preview, a wizard | `"full"` | viewport − 32px |

Also a number (px) or a CSS length (`"70vw"`), or `"auto"` to fit the content. Every
size is capped to the viewport, so `lg`/`xl` are safe on phones. Drawers take the same
names for their width (`sm` 320 · `md` 400 · `lg` 560 · `xl` 720px) or, at top/bottom,
their height (30 · 45 · 65 · 80vh). `alert`/`confirm`/`prompt` fit their message unless
sized. An app re-themes a preset with `--puredashboard-dialog-w-lg: 900px` (drawers:
`--puredashboard-dialog-drawer-w-<name>`), and the height cap with
`--puredashboard-dialog-max-h` (85vh). Full option list: `grep '"function":"dialog"'
_components.jsonl`.
```js
import { menu } from "LIB/menu.js";              // anchored dropdown
const picked = await menu(anchorEl, [
  { label: "Open", href: "#/nodes/web" },                       // a real <a> link
  { label: "Edit", value: "edit", icon: SVG_STRING, shortcut: "F2" },
  { group: "Columns", items: [                                  // labelled group …
    { label: "Status", checked: true, onSelect: (it, on) => {} },  // … checkbox item
  ] },
  { group: "Sort by", radio: "name", onSelect: (v) => {}, items: [ // … radio group
    { label: "Name", value: "name" }, { label: "Date", value: "date" } ] },
  { label: "Share", items: [{ label: "Copy link", value: "copy" }] },  // submenu
  { separator: true },
  { label: "Delete", value: "delete", danger: true },
]);                                              // → chosen value | null
```
- **Icons:** `icon` is an inline **SVG markup string or a DOM node** (trusted author
  config, like `raw()`). A menu that has *any* icon reserves the icon gutter on **every**
  item, and a menu with *any* checkable item reserves the indicator gutter — so labels
  line up whether or not an item carries one. Checkbox/radio indicators sit in their own
  slot, so an item can show both a checkmark and an icon.
- Checkbox / radio items keep the menu **open** (toggle several); actions and links close
  it. Override per item with `closeOnSelect`. Keyboard: arrows, Home/End, typeahead,
  ArrowRight/ArrowLeft (or Enter/Esc) to enter/leave a submenu.
- The returned promise also carries `.close(value?)` and `.el` so a caller (e.g. a
  menubar) can drive the open menu.
- Wire the trigger as `btn.onclick = () => menu(btn, …)` and nothing else: a click on the
  anchor of the **open** menu closes it (the promise resolves `null`) and the same click
  does **not** re-open it — `menu()` then returns an already-resolved `null` (`.el` is
  `null`). Do not add your own "is it open" toggle.

**Overflow menus (keep a busy UI tidy).** Show the one or two frequent actions and
collapse the rest behind a single icon trigger — a **kebab `⋯`** for one row/card's own
actions, a **hamburger `☰`** for a whole nav/command set on narrow screens:
```js
const more = Object.assign(document.createElement("puredashboard-button"),
  { variant: "text", shape: "circle", size: "sm", icon: ICON_KEBAB });
more.setAttribute("aria-label", "More actions for api-gateway");   // REQUIRED: no visible text
more.addEventListener("click", (e) => {
  const btn = e.currentTarget.querySelector(".js-puredashboard-button__el");  // the real <button>
  menu(btn, rareActions, { placement: "bottom-end" }).then(run);              // hugs the right edge
});
```
- An **icon-only button MUST carry `aria-label`** — it's mirrored onto the inner
  `<button>`, which is what screen readers announce.
- Anchor the menu on that inner `.js-puredashboard-button__el`: it's the element that
  takes focus and receives `aria-haspopup`/`aria-expanded`.
- A whole `<puredashboard-menubar>` collapses the same way — map `menus` to items with
  nested `items`, and each title becomes a submenu inside one `☰`.
```js
import { toast } from "LIB/toast.js";
toast.success("Saved"); toast.error("Failed", { duration: 0 /* sticky */ });
const t = toast.warn("Reconnecting…"); t.close();
```

### Router (hash or History API)
A page's `load()` returns a module whose **default export is a tag name (string)**
or a **mount function `(outlet, ctx) => cleanup?`**.
```js
import { Router } from "LIB/router.js";
const router = new Router({
  outlet: "#view", appName: "Admin", mode: "hash",   // "hash" (default) or "history"
  routes: {
    "/":            { title: "Overview", load: () => import("./pages/home.js") },
    "/nodes/:name": { title: (p) => `Node ${p.name}`, load: () => import("./pages/node.js") },
    "*":            { title: "Not found", load: () => import("./pages/404.js") },
  },
});
router.start();
// A page module: export default (outlet, ctx) => { outlet.replaceChildren(view(ctx.params)); };
// No page files? Inline it: load: () => Promise.resolve({ default: (o) => {…} })
```
Use real `<a href="#/nodes/web">` links; the router only *reacts* to navigation.

**Active links — the router never touches them.** After every committed navigation it
dispatches `routechange` on `document` (`detail = { path, params, query, route, mode, base }`;
`currentRoute()` returns the same, for code that starts later). Whoever renders the links
marks the current one. A link is current when its path equals the route or is a segment
prefix of it (`#/scans` on `#/scans/5`); among one container's links the longest match wins;
the root `#/` matches only itself; queries are ignored.
```js
// sidebar / tab bar components: one attribute
// <puredashboard-nav follow-route>  ·  <puredashboard-tabs follow-route> (link mode)
// ("exact" turns prefix matching off: follow-route="exact")

// plain links (e.g. the theme shell's <nav class="tabs">): mark them yourself
import { Router, markActive } from "LIB/router.js";      // also exported by LIB/active-link.js
const tabs = document.querySelector("header nav.tabs");
document.addEventListener("routechange", () => markActive(tabs));  // add BEFORE router.start()
router.start();
```
`markActive(container)` only touches links inside `container`; a content link that points at
the current page keeps no `aria-current`. Do not set `aria-current` on links a nav/tabs owns.
Hooks: `beforeEach(ctx)` (return `false` to cancel, a path to redirect) runs before the
page module loads; `afterEach(ctx, hit)` runs once it has loaded — the navigation is
committed, `router.current` is the new hit, the page mounts right after (before the
view-transition swap). Load failures go to `onError(e, hit)`, not to `afterEach`.

### Untrusted / rich text
```js
import "LIB/md.js";
const md = document.createElement("puredashboard-markdown");
md.value = someUntrustedMarkdown;   // rendered with textContent only; href-whitelisted
```

### QR code (2FA enrolment, pairing, share links)
```js
import "LIB/qr.js";
const qr = document.createElement("puredashboard-qr");
qr.value = `otpauth://totp/App:${email}?secret=${secret}&issuer=App`;  // never leaves the page
qr.size = "200";
qr.labels = { label: "Authenticator setup code" };   // the SVG's name; do NOT put the secret here
qr.onerror = (e) => showSecretAsText();   // like <img onerror>; e.detail = { code, ecc, bits, maxBits }
// your own error UI instead of labels.tooLong:
//   qr.onerror = (e) => { e.preventDefault(); qr.append(myErrorNode); };
```
- Do not use a QR image service: the content (often a secret) would go to a third party.
- Keep it dark-on-light. `--pd-qr-fg`/`--pd-qr-bg` are for brand colours, not dark mode.
- Prefer ASCII content: it scans the same everywhere. Percent-encode a URL with
  non-ASCII characters (`encodeURI`) so it becomes ASCII.
- Non-ASCII text gets an ECI (UTF-8) header by default (`eci="auto"`); without one,
  scanners guess the charset and misread short text such as `café`. Set `eci="off"` if
  the readers your users have mishandle ECI, `eci="on"` to always send it.
- Too much data (~2,900 bytes at L, ~1,270 at H) shows `labels.tooLong` instead of a code.
  Also show the value as text (e.g. the TOTP secret) for users who cannot scan.

### Copy to clipboard (text, HTML or an image)
```js
import "LIB/copy.js";
const c = document.createElement("puredashboard-copy");
c.value = "npm i";                       // string · Blob/File · <img> · <canvas> · (async) fn
c.label = "Copy";                        // omit → an icon-only button, already named "Copy"
c.addEventListener("copied", (e) => {}); // detail: { type, value, blob }
c.addEventListener("copyerror", (e) => {});
// or point it at what holds the value, instead of setting it:
// <puredashboard-copy from="#token" variant="text"></puredashboard-copy>
// <puredashboard-copy src="/chart.png" type="image" label="Copy chart"></puredashboard-copy>
```
- The event is **`copied`**, not `copy` — the platform's own `copy` (Ctrl+C) event also
  bubbles, so listening for `copy` would mix the two.
- **Tables paste into Excel / Google Sheets as real cells.** Point `from` at a `<table>`
  (no `type` needed — an element that IS a table is inferred as `html`): the `text/html`
  half carries its `outerHTML` and the `text/plain` half is **TSV** (tab per cell,
  newline per row), so "Paste Special → Text" still fills a grid instead of one cell.
  For a `<puredashboard-table>`, aim at the inner grid: `from="#svc table"`.
  `type="html"` on any other element copies its `outerHTML` the same way, and block
  elements / `<br>` become line breaks in the plain-text half.
- Images are transcoded to **PNG** (the only format clipboards reliably take) and need a
  **secure context** (https/localhost) + CORS for a cross-origin URL. Plain text also
  works over insecure HTTP through the legacy `execCommand` path.
- Failure is never silent: the button turns red, announces it, and emits `copyerror`.
- The button feeds back on its own (check ✓ for `feedback` ms) — no toast needed, though
  `copied` is there if you want one.

### Naming a component for screen readers
Put **`aria-label` (or `aria-labelledby`) on the element itself** — every component
routes it to whatever actually carries the semantics:
```js
input.setAttribute("aria-label", "Email address");          // → the inner <input>
tabs.setAttribute("aria-label", "Service views");           // → the role="tablist"
iconBtn.setAttribute("aria-label", "More actions");         // → the inner <button>
```
- Form controls mirror it onto the **inner native control** (as they do for a `<label>`
  that wraps or points at the host) — that's the element AT announces.
- Widgets apply it to their **role-bearing root**, overriding the built-in `LABELS`
  name; `spinner`/`skeleton`/`avatar`/`divider`/`card` carry their role on the host, so
  the name simply stays there.
- A component's default name **never overwrites** one you set.
- **Icon-only controls MUST have one** (a `<puredashboard-button>` with `icon` and no
  children has no other name).

### Rich content in a component (embed a child element)
Most **content-bearing props** are interpolated at a **child position** by the reactive
engine, so a prop documented as "text" is not text-only — each accepts **either** a
**string** (auto-escaped; safe for untrusted text) **or** a **DOM node**, a nested
**`html\`\`` template** (from `reactive.js`), or an **array** of those — rendered as-is,
to embed a custom element / rich markup. This covers e.g. `collapse` item
`header`/`content`; `list` `title`/`description`/`extra`/`header`/`footer`; `alert`
`title`/`message`; `statistic` `title`/`prefix`/`suffix` (not `value`); `timeline`
`content`/`label`; `descriptions` `label`/`value`/`title`; `tabs`/`segmented`/
`radio-group`/`breadcrumb`/`tree`/`nav` `label`; `nav` `badge`; `checkbox`/`switch`
`label`. (`table` `columns[].label`/`actions[].label` and a `column.render(row)` return
value work the same way.)
```js
import { html } from "LIB/reactive.js";   // the parts-engine html, NOT html.js
const c = document.createElement("puredashboard-collapse");
c.items = [
  { key: "a", header: "Metrics", content: html`<puredashboard-table></puredashboard-table>` },
  { key: "b", header: "Note",    content: someElement },   // a real DOM node also works
  { key: "c", header: "Plain",   content: "just text" },   // a string is auto-escaped
];
```
Two caveats:
- **Nodes/templates are NOT escaped** — you build them, so you own their safety (same
  trust boundary as `raw()`/`icon`/`render`; see Invariants). Untrusted data still goes
  through `textContent` / `<puredashboard-markdown>` or as a **plain string** (escaped).
- A few labels double as an **accessible name**: `steps` step `label` and `nav` **group**
  `label` also feed an `aria-label`. A node there renders visually but corrupts the a11y
  name (`[object Object]`) — keep those a plain string.

### Many heavy items on one page → lazy-render them
A page with dozens of `<puredashboard-json-view>` / `<puredashboard-markdown>` / tables
pays for all of them up front. Wrap each in `<puredashboard-lazy>` and the work happens
when the item scrolls into view (`<img loading="lazy">`, for components):
```html
<puredashboard-lazy height="180px">
  <template>                                   <!-- inert: not parsed, not upgraded -->
    <puredashboard-json-view></puredashboard-json-view>
  </template>
  <puredashboard-skeleton data-lazy-fallback lines="3"></puredashboard-skeleton>
</puredashboard-lazy>
```
```js
const lz = document.createElement("puredashboard-lazy");
lz.height = "240px";                                  // reserve the space → no jump
lz.render = (host) => Object.assign(document.createElement("puredashboard-json-view"), { data: row });
lz.addEventListener("render", () => {/* it's live now */});
// or defer the MODULE too — same contract as a router page:
lz.load = () => import("./heavy-chart.js");
```
- `trigger`: `visible` (default, IntersectionObserver + `rootMargin`), `idle`, `eager`, `manual`.
- No fallback given? A built-in shimmer of `height` is shown. `data-state` (`pending` →
  `rendering` → `rendered` | `error`) is on the host for CSS/tests.
- `unrender` also tears content down when it scrolls far away (very long lists).
- Printing renders everything pending first; note that un-rendered content is NOT
  findable with Ctrl+F, so don't hide content the user must be able to search.
- This is *not* CSS `content-visibility: auto` — that skips layout/paint but still builds
  every node. Use `lazy` when BUILDING is the cost; they compose.

### Your app renders its own views (the parts engine, no subclassing needed)
`repeat()` and `renderResult()` are exported from `reactive.js` and take **any**
container. You do NOT have to extend `Reactive` to use them — a routed page built by
hand can adopt them for one list and leave the rest imperative:
```js
import { html, repeat, renderResult } from "LIB/reactive.js";
const draw = () => renderResult(html`
  <input class="q" .value="${query}">
  ${repeat(sections, (s) => s.n, (s) => html`<p class="row">§${s.n} ${s.text}</p>`)}`, outlet);
```
- **Rows whose key persists keep their existing DOM nodes.** Only new keys build DOM,
  only dropped keys remove it. A row left where it is keeps everything: scroll, focus, and
  anything you hung on the node (`dataset`, listeners, an "already seen" mark) — which is
  what makes an append-only feed cheap. Use it instead of `replaceChildren()` + rebuild;
  the bookkeeping you'd write by hand is what keyed reuse gives you.
- **A row the diff RELOCATES keeps everything too — on browsers that can move it atomically.**
  `repeat()` uses the native `Element.moveBefore()` where the parent has it (Chrome/Edge
  133+, Firefox 144+): focus, an inner scroll position and an `<iframe>`'s loaded document
  all survive. Measured, a keyed reversal and a 20→5 filter both come back
  `focus=true caret=3 scroll=60 iframe=SET`. **Safari has no `moveBefore`**, so it falls back
  to `insertBefore` — a remove plus an insert — and there the same reversal gives
  `focus=false scroll=0` with the iframe reloaded. Selection offsets survive either way; a
  custom element in the row is disconnected and reconnected on both paths. So this is a
  progressive enhancement, not a guarantee: if your UI depends on focus surviving a reorder,
  it will differ between browsers, and on Safari **relocation behaves exactly as it always
  did** — measured, not inferred: `moveBefore` absent, 19 relocations all through the
  fallback, focus lost, selection offsets kept, inner scroll back to 0, iframe reloaded.
  That sentence is about RELOCATION only. Overlays did change on Safari: an open
  `<puredashboard-popover>` used to vanish when its row moved (the browser dropped the panel
  while `open` and `aria-expanded` stayed true) and now stays, re-anchored, with the same gap
  it had at open — the same on both browsers. Executed: Chrome 149 and Safari 26.5.2. Firefox
  has the API per compat data and has NOT been run, so it is expected rather than confirmed.
- **If you cannot accept that difference**, capture `document.activeElement` and its
  `selectionStart`/`selectionEnd` before the update and restore them after — that part an app
  can do for itself. What it cannot do is restore an inner scroll position it never read, or
  un-reload an `<iframe>`; those are only preserved where the atomic move exists.
- **Which rows get relocated is a property of the diff, not of what you called it.**
  Measured: reversing `[1,2,3]` relocates the focused row; rotating it to `[2,3,1]`
  relocates a different one and focus survives; a removal leaving survivors non-adjacent
  (`[1,2,3,4,5] → [1,3,5]`) relocates rows just like a reorder; appends, prepends and
  head/tail/contiguous removals relocate nothing. **That middle case is what a FILTER
  does** — and it is the one that catches people, because nobody expects narrowing a list
  to move the rows that survive it. Reported from a real app: filtering a 20-row list to 5
  kept every surviving row as the same node and still dropped focus to `<body>`. So don't
  reason from "this is only a removal" — if a row holds focus or scroll you care about,
  check that, not the node.
- **A binding whose value is unchanged writes nothing.** `.value="${query}"` will not
  overwrite half-typed text when some *other* property re-renders the view. You don't
  have to drop the binding to keep an input usable.

**The one thing that DOES destroy an input: changing template identity.** A `${}` child
position reuses its DOM only while it holds the **same** template literal — a different
literal replaces the nodes, so focus, caret and un-committed text go with them:
```js
// ✗ two literals: switching branch rebuilds the <input>, typed text is gone
${on ? html`<span class="on"><input .value="${q}"></span>`
     : html`<span class="off"><input .value="${q}"></span>`}
// ✓ one literal, the difference is a binding
html`<span class="${on ? "on" : "off"}"><input .value="${q}"></span>`
```
Same rule inside `repeat()` — one template per row, and a key that doesn't change for
that row. If a row varies a lot by type, bind the differences rather than branching.

### Preview your own components (the gallery is reusable)
```js
import "LIB/gallery.js";
const g = Object.assign(document.createElement("puredashboard-gallery"), { route: true });
g.stories = [{ tag: "my-el", title: "Mine/My el", description: "shown on its index card",
  stories: [{ name: "Basic", render: () => document.createElement("my-el") }] }];
document.body.append(g);   // ?c=<tag> = a component, no c = the index, ?q= = filter,
                           // ?overview=1 = contact sheet, ?only=1 = single story
```
The gallery's shell is the library's own layout (sider + nav + header + content): link
`layout.css`, `nav.css` and `input.css` (or `components.css`) with `gallery.css`.

---

## Component index

Set the listed props in JS; listen for the listed events on the element. `LABELS`
strings are overridable via the `labels` property on every component.

**This table is the front door — it covers 95% of tasks; read it, not the file below.**
The full machine-readable API (every prop/attr/event + CSS custom props + a usage
example, from the JSDoc) lives in **`_components.jsonl`** — one JSON object per line,
one line per component. Do NOT read the whole file: grep the ONE line you need
(~0.3–2k tokens) and pipe it to `jq` / node / python.

```sh
# the whole record for one component, pretty-printed:
grep '"tag":"puredashboard-table"' src/_components.jsonl | jq

# just its props (no jq? use node or python — both ship everywhere):
grep '"tag":"puredashboard-table"' src/_components.jsonl \
  | node -e 'JSON.parse(require("fs").readFileSync(0)).props.forEach(p=>console.log(p.name,"-",p.desc))'
grep '"tag":"puredashboard-table"' src/_components.jsonl \
  | python3 -c 'import json,sys; [print(e["name"],"-",e.get("desc","")) for e in json.load(sys.stdin)["events"]]'

# list every tag: grep -o '"tag":"[^"]*"' src/_components.jsonl

# an imperative function (dialog / drawer / alert / menu / toast): its options + example
grep '"function":"dialog"' src/_components.jsonl | jq -r '.desc, .params[].desc, .example'
# list every function: grep -o '"function":"[^"]*"' src/_components.jsonl
```
Each record: `tag`, `extends`, `summary`, `props[]{name,type,default,desc}`,
`events[]{name,desc}`, `attrs[]`, `slots[]?`, `cssProps[]{name,desc}`, `example`, `file`.

### General & layout
| Tag | Key props | Events | Notes |
|---|---|---|---|
| `puredashboard-button` | `variant`(primary/default/dashed/text/link), `size`, `danger`, `loading`, `block`, `href`, `type`, `icon` | native `click` | label = children; renders `<a>` when `href` set |
| `puredashboard-copy` | `value`(string \| Blob \| `<img>`/`<canvas>`/`<table>` \| fn), `src`(image URL), `from`(CSS selector), `type`(auto/text/html/image), `label`, `showValue`, `variant`(default/text), `size`, `feedback`(ms) | `copied`{type,value,blob}, `copyerror`{error} | copy-to-clipboard button; icon swaps to a check/cross for `feedback` ms + announces it. A `<table>` copies as HTML + TSV (pastes into Excel as cells); images are normalised to PNG and need a SECURE CONTEXT (text degrades to `execCommand`). Named "Copy" by default, so an icon-only one needs no `aria-label` |
| `puredashboard-divider` | `orientation`, `dashed`, `textAlign`, `text` | — | text = children or `text` |
| `puredashboard-space` | `direction`, `size`, `align`, `justify`, `wrap` | — | flex gap container; children stay flex items; `hidden` attr hides it |
| `puredashboard-flex` | `vertical`, `justify`, `align`, `wrap`, `gap` | — | thin flexbox wrapper; children stay flex items |
| `puredashboard-row` / `puredashboard-col` | row: `gutter`,`align`,`justify` · col: `span`(1-24),`offset`,`xs/sm/md/lg/xl` | — | 24-column grid |
| `puredashboard-layout` + `-header`/`-sider`/`-content`/`-footer` | sider: `width`, `collapsedWidth`, `collapsible` (attr value `offcanvas` = slide out fully), `collapsed`, `breakpoint`, `breakpointCollapse` (`icon`\|`offcanvas`: what it collapses to BELOW the breakpoint), `breakpointMatches` (read-only), `variant` (`floating`\|`inset`), `trigger` (`bar`\|`button`: full strip or a centred icon button; inset defaults to button), `rail`, `shortcut` (Cmd/Ctrl+key), `persist` (localStorage name; written only above the breakpoint) | sider `collapse`{collapsed}, `breakpoint`{matches,collapsed,collapseMode} on each media flip | page scaffold; auto side-by-side when a `-sider` is present; header children wrapped in `.puredashboard-header__start` / `__center` / `__end` split the bar (left hug / centred slack / right hug); beside an inset sider the nested layout is the card unless it is `plain` (then its header is a bare toolbar and its content is the card); sider children with `slot="header"`/`slot="footer"` become sticky regions (brand on top, user menu below), the rest scrolls; sider self-adds a collapse trigger; a `<puredashboard-nav>` inside is inset (`--pd-sider-nav-inset`) and gets `icon-only` while `collapsed`; `.puredashboard-sider__expanded-only` hides brand/user text in the rail; below `breakpoint` an expanded sider is a modal drawer over the content (`overlay`; siblings `inert`, Escape/backdrop/link close it, leaving the breakpoint restores the earlier state); collapsed to width 0 = `closed` (regions `inert` + hidden, no border — rail/shortcut/your button bring it back); phone shell = `breakpoint="md" breakpoint-collapse="offcanvas"` + a header hamburger calling `toggle()`; themed by `--sidebar-*` tokens |
| `puredashboard-splitter` | `vertical`, `minSize`, `gutterSize` | `resize`{sizes} | adopts direct children as panels; drag gutters between them |
| `puredashboard-titlebar` | `platform`(mac/windows/linux), `title`, `controls`, `maximized` | `minimize`, `maximizetoggle`, `close` (bubble+composed) | custom titlebar for frameless Tauri/Wails/Electron; whole bar is an OS drag region; slot children via `data-titlebar-leading`/`-center`/`-trailing` |
| `puredashboard-segmented` | `options`, `value`, `size`, `block`, `disabled` | `change`{value} | single-select button group |
| `puredashboard-toggle` | `pressed`, `disabled`, `value`, `label`, `icon`, `size`, `variant`(default/text) | `change`{pressed,value} | two-state BUTTON (`aria-pressed`) that applies immediately — not a form field (use `switch`/`checkbox` for that); icon-only needs `aria-label` |
| `puredashboard-toggle-group` | `value`(string \| string[]), `multiple`, `disabled`, `orientation`, `loop`, `deselectable`, `attached` | `change`{value} | wraps `<puredashboard-toggle>` CHILDREN (light DOM) and owns their selection; one tab stop + arrow keys; children's own `change` is swallowed |

### Form (all form-associated: submit + validity via `name`)
| Tag | Key props | Events | Notes |
|---|---|---|---|
| `puredashboard-input` | `value`, `type`, `placeholder`, `size`, `required`, `disabled`, `readonly`, `error` | native `input`/`change` | wraps `<input>` |
| `puredashboard-textarea` | `value`, `rows`, `autoGrow`, `size`, `error` | native `input`/`change` | |
| `puredashboard-number` | `value`, `min`, `max`, `step`, `size`, `error` | native `input`/`change` | ± steppers |
| `puredashboard-select` | `options`([{value,label}]|string[]), `value`, `placeholder`, `size` | native `change` | wraps `<select>` |
| `puredashboard-combobox` | `options`, `value`, `placeholder`, `allowCustom`, `serverFilter`, `loading`, `clearable`, `multiple` | `change`{value}, `comboboxopen`, `comboboxsearch`{text} | searchable (APG combobox); server search = `serverFilter` + answer `comboboxsearch` with new `options`; `multiple`: `value` is `string[]`, chips, name repeated in the form |
| `puredashboard-checkbox` | `checked`, `indeterminate`, `value`, `label`, `required` | native `change` | |
| `puredashboard-switch` | `checked`, `value`, `label` | native `change` | role=switch |
| `puredashboard-radio-group` | `options`, `value`, `name`, `required` | `change`{value} | APG radio group |
| `puredashboard-slider` | `value`, `min`, `max`, `step`, `showValue` | native `input`/`change` | wraps `<input type=range>` |
| `puredashboard-date` / `puredashboard-time` | `value`, `min`, `max`, `step`(time) | native `input`/`change` | wrap native pickers |
| `puredashboard-datetime` | `value` (`yyyy-mm-ddTHH:mm`, no time zone), `min`, `max`, `step` | native `input`/`change` | wraps native `datetime-local` |
| `puredashboard-color` | `value`(hex), `showValue` | native `input`/`change` | swatch |
| `puredashboard-rate` | `value`, `count`, `allowHalf`, `allowClear` | `change`{value} | star rating (role=slider) |
| `puredashboard-form` | `noValidate`; attrs `direction="row"`, `aria-label`/`aria-labelledby`/`aria-describedby`/`autocomplete` (moved onto the `<form>`) | `submit`{values,formData,valid}, `invalid`, `reset` | wraps children in a real `<form>` |
| `puredashboard-field` | `label`, `hint`, `error` | — | wraps ONE control child: `<label for>`, label-click focus; label/hint/error ids and `aria-invalid` set on the control's inner field |
| `puredashboard-upload` | `accept`, `multiple`, `maxSize`; method `upload(url)` | `files`, `uploadprogress`, `uploaddone`, … | drag-drop, multipart |

### Navigation
| Tag | Key props | Events | Notes |
|---|---|---|---|
| `puredashboard-tabs` | `tabs`([{id,label,disabled,panelId,href}]), `value` | `tabchange`{value} | APG tabs; toggles `panelId` elements; with `href` on the tabs = link mode: `<nav>` of real `<a>`, `value` = current page (`aria-current`; attr `follow-route` sets it from the router), no panels/keyboard/`tabchange`; `disabled`/no-`href` tab = non-link span. Renders the tab strip only, with no outer margin: put the gap between it and the panel yourself (e.g. a grid with `gap: var(--sp-4)`) |
| `puredashboard-breadcrumb` | `items`([{label,href}]), `maxItems` | — | last = current; real `<a>` |
| `puredashboard-pagination` | `page`, `total`+`pageSize` \| `pageCount`, `siblingCount`, `hasMore` | `pagechange`{page,direction} | windowed + ellipsis; `hasMore` = cursor/keyset paging (`pageCount` reached so far, one more offered); placed right after a `<puredashboard-table>` (table pager off) it sits 10px below like the built-in pager; `hidden` attr hides it |
| `puredashboard-steps` | `steps`, `current`(0-based), `vertical`, `clickable` | `stepchange`{index} | |
| `puredashboard-nav` | `items`(tree: leaf {label,href,icon,badge,action}, group {label,children}, section {heading,children,collapsible}), `current`, `loading`; attrs `subtle`, `icon-only`, `follow-route` (sets `current` from the router, longest match) | `toggle`{label,expanded}, `action`{item,label,href} | sidebar; real `<a>`, collapsible groups (indented, guide line), titled sections (flat, optional collapsible heading), row action button (hover/focus/active), skeleton rows while `loading`; `subtle` = active row as panel fill + accent start bar instead of a solid accent block; `icon-only` = rail (icons centred, labels as `title`, set by a collapsed sider); icon SVGs sized by `--pd-nav-icon-size` (16px); recolour via `--pd-nav-*` or the theme's `--sidebar-*` |
| `puredashboard-menubar` | `menus`([{label,items,icon,disabled}]), `orientation`, `disabled`, `openIndex`; methods `open(i)`/`close()` | `select`{value,menu,index}, `openchange`{open,index} | desktop app menu bar (File · Edit · View); each dropdown is a full `menu()` (icons, shortcuts, groups, checkbox/radio, submenus); APG menubar keyboard + hover-to-switch |

### Data display
| Tag | Key props | Events | Notes |
|---|---|---|---|
| `puredashboard-table` | `columns`(+`thAttrs`, `wrapHeader`, `nowrap`: that column's body cells on one line), `rows`, `rowKey`, `rowAttrs(row,i)`, `selectable`, `actions`, `bulkActions`, `pageSize`, `getHref`; attr `wrap-headers` | `action`{name,row}, `bulkaction`, `selectionchange` | sort/filter/paginate; `column.render(row)` may return a DOM node |
| `puredashboard-card` | `title`, `bordered`; attrs `role` (kept if authored), `scroll` | — | body = children; `data-card-footer`/`-extra` children project |
| `puredashboard-descriptions` | `items`([{label,value,span}]), `columns`, `bordered`, `title` | — | dl/dt/dd |
| `puredashboard-statistic` | `title`, `value`, `precision`, `prefix`, `suffix`, `trend`(up/down) | — | formats numbers |
| `puredashboard-tag` | `color`, `size`, `round`, `closable` | `close`(cancelable) | text = children |
| `puredashboard-badge` | `count`, `max`, `dot`, `showZero`, `color`, `standalone` | — | wraps the badged child |
| `puredashboard-avatar` | `src`, `name`, `size`, `shape`, `color` | — | image → initials fallback |
| `puredashboard-list` | `items`([{title,description,extra}]), `header`, `footer`, `bordered`, `loading` | — | |
| `puredashboard-tree` | `nodes`(hierarchical), `selectedKey`, `expandedKeys` | `select`{key,node}, `toggle` | APG tree |
| `puredashboard-collapse` | `items`([{key,header,content}]), `value`, `multiple`, `headingLevel`(1-6/none), `regions` | `change`{value} | APG accordion; `hidden` attr hides it |
| `puredashboard-timeline` | `items`([{label,content,color,dot}]), `mode`(left/right/alternate), `pending` | — | |
| `puredashboard-empty` | `description`, `compact` | — | actions = children |
| `puredashboard-result` | `status`(success/error/info/warning/404/403/500), `title`, `subtitle` | — | actions = children |
| `puredashboard-markdown` | `value` | — | XSS-safe (textContent only). **Do not `cloneNode()` a rendered one** — the copy adopts the original's rendered output as its source; clone declarative `value="…"` markup, or build a new element and set `.value`. Inline children are taken as the source ONCE, on first connect — after that set `.value`. Only a source change repaints, so moving it (a keyed `repeat()` reorder, a drag-drop) costs no re-parse. Bind it as `.value=${x}`, never by interpolating a child — a child `${}` is unsupported and renders stale |
| `puredashboard-json-view` | `data`(value or JSON string), `theme`(auto + 10 built-in palettes e.g. github-dark/dracula/nord, or a custom mode), `themes`(per-mode palette override), `level`(initial expand depth: 0=all closed, 1=root's fields, …), `maxDepth`/attr `max-depth`(default 64: deeper objects/arrays become one placeholder row with their count, so deep input can't overflow the stack), `copyable` | — | collapsible syntax-highlighted JSON tree; `theme=auto` follows `<html data-theme>`, else the OS; per-value copy (reads textContent on click, keeps escapes) |
| `puredashboard-qr` | `value`, `ecc`(L/M/Q/H, default M, raised when free), `eci`(auto/on/off: UTF-8 header; auto = only for non-ASCII), `margin`(quiet zone, default 4), `size`(px), `downloadable`, `filename`; methods `toSVG()`/`toPNG()`/`download(fmt)`; prop `qr`(the matrix) | `error`{code:"too-long",ecc,bits,maxBits} (like `<img>`: `qr.onerror` works; no bubble; `preventDefault()` drops the built-in message so you can put your own content in), `render`{version,ecc,mask,size} / {error:"too-long"} / {empty:true} | generated in the browser (safe for a TOTP secret); one SVG path; ALWAYS dark-on-light, also in dark theme (inverted codes do not scan); accessible name is `labels.label`, never the content. Pure `encodeQR(text,opts)` / `qrPath` / `qrSvg` exported too |
| `puredashboard-lazy` | `trigger`(visible/idle/eager/manual), `rootMargin`, `height`, `unrender`; props `render(host)` / `load()`; methods `renderNow()`/`reset()` | `render`{reason}, `loaderror`{error}, `unrender` | defers building expensive content (json-view, markdown, tables) until it scrolls into view; `<template>` child = zero-JS, `[data-lazy-fallback]` child = your own placeholder |

### Overlay (wrap a trigger child)
| Tag | Key props | Events | Notes |
|---|---|---|---|
| `puredashboard-tooltip` | `text`, `placement`, `delay` | — | shows on hover/focus |
| `puredashboard-popover` | `placement`, `open`; methods `show/hide/toggle` | `open`, `close` | trigger + `[data-popover-content]`; top layer |
| `puredashboard-popconfirm` | `title`, `description`, `okDanger`, `placement` | `confirm`, `cancel` | you perform the action on `confirm` |

### Feedback
| Tag | Key props | Events | Notes |
|---|---|---|---|
| `puredashboard-alert` | `type`, `title`, `message`, `showIcon`, `closable`, `live`(alert/status/none) | `close`(cancelable) | inline banner |
| `puredashboard-progress` | `value`, `max`, `variant`(line/circle), `status`, `showInfo`, `indeterminate` | — | |
| `puredashboard-meter` | `value`, `min`, `max`, `low`/`high`/`optimum`, `label`, `showValue`, `format`(Intl opts), `locale`, `size` | — | `role=meter` gauge for a READING in a range (disk/quota/score) — not a task's progress; low/high/optimum give the native `<meter>` green/amber/red zones |
| `puredashboard-spinner` | `size`, `label`, `labelVisible`, `inline` | — | role=status |
| `puredashboard-skeleton` | `variant`(text/rect/circle), `lines`, `width`, `height`, `animated` | — | loading placeholder |

Imperative (not elements): `dialog`, `drawer`, `alert`, `confirm`, `prompt`
(`dialog.js`); `menu` (`menu.js`); `toast` (`toast.js`). Their options are in
`_components.jsonl` too, one line per function: `grep '"function":"dialog"'`.

---

## Invariants — do NOT break these when extending

- **No runtime dependency, no build step, no `eval`/`new Function`.** `src/*` ships as-is.
- Untrusted content reaches the DOM only via `textContent` / `<puredashboard-markdown>`.
- **Trust boundary.** Component props are TRUSTED author config: `raw()`/`icon`/`render`
  slots and any `*.icon` field are inserted as markup — never feed them untrusted data.
  `href`/`src` bound through the engine (and `menu()`) are scheme-guarded
  (`javascript:`/`vbscript:`/`data:` are dropped), but treat URLs from users/tenants as
  untrusted and validate them yourself. Upload `accept`/`maxSize` are UX hints only —
  the server must validate.
- BEM class names (`.puredashboard-<tag>__el--mod`); script hooks are separate
  `js-…`/`data-*` — never style those. All UI strings live in a `LABELS` map,
  overridable via the `labels` property.
- Theme via the `--pd-* ← --app-token ← system-color` custom-property chain.

Deeper docs: `docs/ARCHITECTURE.md` (how it works), `docs/USAGE.md` (embedding, CSP,
theming), `docs/DEVELOPMENT.md` (add a component). Preview everything: serve the repo
and open `test/gallery.html`.
