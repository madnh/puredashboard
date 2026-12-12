# Changelog

All notable changes to PureDashboard are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and
this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
Versions map to git tags / GitHub Releases (e.g. `v0.1.0`). While the version is `0.x`,
the API may still change between minor versions.

## [Unreleased]

## [0.8.0] - 2026-12-12

### Added
- **Theme builder** (`tools/theme-builder/`, dev-only, not shipped): start from a preset
  or paste a theme, change tokens with a live preview of the components or the demo
  dashboard in light and dark, see the contrast pairs measured, derive an accent's hover /
  pressed / ink, export the CSS. The state lives in the URL, so a link reopens the theme.
  Edits are text splices — whatever you did not change is exported byte for byte
  (`test/theme-builder.test.mjs`).
- **Theme presets** (`theme/presets/`): `neutral` (shadcn/ui zinc), `macos`, `windows`
  (Fluent 2), `github` (Primer), `material` (Material 3), `ant` (Ant Design 5) and
  `bootstrap` (Bootstrap 5.3), and the eight shadcn/ui styles — `shadcn-vega`, `shadcn-nova`, `shadcn-maia`, `shadcn-lyra`, `shadcn-mira`, `shadcn-luma`, `shadcn-sera`, `shadcn-rhea`
  (shape and density from each style's registry CSS, shadcn's neutral base colours). Turn one
  on with `<html data-skin="github">` + `theme/presets/github.css` after `tokens.css`. Each
  is tokens only — no component selector — and reaches 4.5:1 for text, accent ink and
  status ink in light and dark; `test/presets.test.mjs` computes those ratios from the
  token values. Inspired by those design systems; not their products.
- **27 optional theme knobs** read by the components, so a theme can restyle what used to
  be hard-coded: line weight (`--border-width`, `--separator-width`), corners by role
  (`--radius-control`, `--radius-surface`, `--radius-overlay`), text fields and buttons
  (`--control-bg`, `--control-border`, `--control-border-bottom`, `--control-shadow`,
  `--button-bg`, `--button-weight`, `--button-transform`, `--button-tracking`), type (`--heading-weight`, `--heading-tracking`, `--heading-transform`, `--overline-transform`,
  `--overline-tracking`, `--overline-size`), translucent chrome (`--header-bg`,
  `--header-backdrop`, `--sidebar-backdrop`) and ink on status fills (`--danger-ink`,
  `--success-ink`, `--warning-ink`, `--backdrop-color`). They are deliberately NOT declared
  in `tokens.css` (listed in a comment there): each use is `var(--knob, <previous value>)`,
  so nothing changes until a theme sets one, and a subtree that overrides `--border` or
  `--radius-sm` still reaches the controls inside it. Hard-coded font sizes / weights in
  table, upload, markdown and dialog now go through `--font-size-*` / `--weight-*`.
- **`--focus-color` token** (`theme/tokens.css`): the focus-ring colour on its own.
  `--focus-ring` is now `0 0 0 var(--ring-width) var(--focus-color)`, so a theme changes the
  ring by setting the colour and/or `--ring-width`; the few rings drawn as an inset outline
  (menu items, menubar) use the same colour. Same resolved value as before.

### Changed
- **The macOS skin is now `theme/presets/macos.css`**, written with tokens only (hairlines
  through `--separator-width`, vibrancy through `--sidebar-bg` / `--header-bg` +
  `--sidebar-backdrop` / `--header-backdrop`). `theme/native.css` still works: it only
  `@import`s the preset. Two visible differences: the stray second translucent layer behind
  the nav is gone, and every nav row (not only sub-items) gets the rounded selection. The
  macOS accent is one step darker (`#0068da` / `#0070e0`): white text on `#007aff` /
  `#0a84ff` was 4.0:1 / 3.7:1.
- **Light and dark are one declaration per token: `light-dark(<light>, <dark>)`**
  (`theme/tokens.css`, `theme/native.css`). The mode is `color-scheme` — the OS, or
  `data-theme` when set — and the second and third blocks of light values
  (`@media (prefers-color-scheme: light)` and `:root[data-theme="light"]`) are gone. A theme
  now writes `--panel: light-dark(#fff, #171a21)` once instead of three blocks that must agree.
  Every token resolves to the same value as before in all 12 cases measured in Chrome (OS
  light/dark × no / light / dark `data-theme` × with / without the macOS skin), except the
  fix below. **Minimum browser: Chrome/Edge 123, Safari 17.5, Firefox 120** (2024).
- **Text fields have the same corner as buttons** (`--radius-control`, default
  `--radius-sm`, 8px): input, select, textarea, date, datetime, time, number, combobox,
  color, segmented and pagination were `--radius` (10px) next to 8px buttons.
- **Dialog and toast shadows follow the theme** (`--shadow-overlay`, softer in light mode);
  they were a fixed dark shadow in both modes. Dialog primary buttons hover with
  `--accent-hover`, like `<puredashboard-button>`.
- **A token you override on `:root` now applies in both modes.** Before, the light block
  (`:root:not([data-theme])` in a media query, specificity 0,2,0) beat an app's `:root`
  override, so `:root { --accent: red }` changed only dark mode. Use `light-dark()` for a
  per-mode value.

### Fixed
- **Timeline: the connector showed through the pending spinner.** The line was drawn to the
  centre of the first and last dots and hidden by the dot's fill; the pending dot has no fill
  (an open spinning ring), so the line crossed its gap. The thread now runs from the first
  dot's bottom edge to the last dot's top edge.
- **Reduced motion wins over a theme.** A theme loaded after `tokens.css` that set
  `--duration-*` on `:root` or `[data-skin]` overrode the `prefers-reduced-motion` block
  (same specificity, later file); that block is now `:root:root`. Measured in Chrome with
  `--force-prefers-reduced-motion`: 0s with a theme setting 300ms.
- **Solid success / warning buttons ignored the theme's green and amber.** `button.css` read
  `--success` / `--warning`, which no sheet declares, so the fill was always the built-in
  `#16a34a` / `#d97706` — a theme or preset that set `--green` / `--amber` changed tags,
  alerts and badges but not these buttons. They now fall back through `--green` / `--amber`
  (`--success` / `--warning` still win when set). `test/tokens.test.mjs` now fails when a
  component reads an app token that tokens.css does not declare.
- **Text on status fills is readable** (`--danger-ink`, `--success-ink`, `--warning-ink` in
  `tokens.css`). Solid success / warning buttons were white on the light-mode green / amber
  (2.6:1 / 2.5:1); the danger dialog button and red badges were white on the dark-mode red
  (3.3:1). Light mode now darkens the green and amber fills (`#1a7f37`, `#9a6700`) so white
  stays readable — one ink colour across the solid buttons, as on the accent; the dark mode
  red takes the dark ink, as the dark-mode accent already did. Green and amber text on light
  surfaces gets darker with it.
- **`<html data-theme="dark" data-skin="macos">` lost the macOS skin's radii, control sizes,
  accent and focus ring.** The dark block was `:root[data-theme="dark"]` (0,2,0) and outranked
  the skin's `[data-skin="macos"]` (0,1,0). The tokens now sit on plain `:root`; measured, a
  forced-dark macOS page now resolves exactly like an OS-dark one.
- **Menu items, menubar triggers and toggles lost their focus ring whenever the theme was
  loaded** (`menu.css`, `menubar.css`, `toggle.css`). They set `outline: var(--focus-ring, …)`,
  but `--focus-ring` is a box-shadow value, so with `tokens.css` the outline was invalid and
  computed to `none` (measured in Chrome); menubar and toggle then had no focus indicator at
  all. They now draw a real outline (inset, in `--focus-color`) or the shared box-shadow ring.
- **Focus rings survive forced-colors mode** (Windows High Contrast). Every ring drawn with
  `box-shadow` — which forced colours drop — now also sets a transparent outline, which the
  browser paints in a system colour when colours are forced (measured in Chrome with
  `--force-high-contrast`). The upload drop zone's ring follows `--focus-color` /
  `--ring-width` instead of a hard-coded 2px accent. `test/focus-ring.test.mjs` keeps both.

## [0.7.0] - 2026-12-12

### Changed
- **Default font stacks name Windows and Linux fonts again** (`theme/tokens.css`,
  #15). `--sans` is `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto,
  "Helvetica Neue", Arial, "Liberation Sans", system-ui, sans-serif` and `--mono`
  `ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace`;
  the built-in `--pd-mono` fallbacks use the same mono stack. v0.5.1 had left everything
  off macOS to `system-ui` / `monospace`, which on Linux render whatever fontconfig picks:
  measured in a Playwright container (Chromium 143, Firefox 144, WebKit 26), that was the
  CJK font WenQuanYi Zen Hei for both sans and mono, where these stacks render Liberation
  Sans / Liberation Mono. macOS is unchanged (measured in Chrome: SF Pro / SF Mono). Windows
  was not measured. Still no font is bundled or downloaded.
- **`json-view` reads the code font from `--mono`** (through `--pd-mono`, like `md` and
  `color`). BREAKING for anyone who set `--font-mono`: set `--mono` (whole app) or
  `--pd-mono` on the element instead. Every `font-family` in `src/` now goes through `--sans`
  or `--mono`; see "Fonts" in `docs/USAGE.md`.

### Fixed
- **Markdown: an escaped pipe `\|` in a table cell no longer splits the cell** (`md.js`).
  As in GFM, `\|` is a literal `|`, also inside a code span, so `` `x\|y` `` renders as
  the code `x|y` in one cell instead of adding columns (#16).
- **Markdown: a code span may cross a line break inside a paragraph** (`md.js`). The line
  ending renders as a space, as in GFM; before, both backticks showed literally (#16).

## [0.6.0] - 2026-12-12

### Added
- **`<puredashboard-qr>` and `encodeQR()` — QR codes generated in the browser** (`qr.js`,
  `qr.css`). The content never leaves the page, so a 2FA `otpauth://` URI with its TOTP
  secret is safe to show. Versions 1–40, ECC L/M/Q/H (raised automatically when it costs no
  size), numeric / alphanumeric / byte (UTF-8) modes. Drawn as one SVG path; optional
  `downloadable` SVG/PNG buttons, plus `toSVG()` / `toPNG()` / `download()`. The code is
  always dark-on-light, also in dark theme, because many scanners cannot read an inverted
  code. Non-ASCII text gets an ECI (UTF-8) header automatically: without it a scanner
  guesses the charset and misreads short text (zbar reads UTF-8 `café` as `caf矇`);
  `eci="on"|"off"` overrides that per code. When the value does not fit, an `error` event
  fires like on `<img>` (`qr.onerror` works; `detail` = `{ code, ecc, bits, maxBits }`); call
  `preventDefault()` to replace the built-in message with your own content, or make
  `labels.tooLong` a function of the detail. Measured with `test/qr-scan.html`: zbar reads
  every code that has the header; the iPhone 15 Pro camera and Zalo read all of them either
  way. The SVG's
  accessible name is `labels.label`, never the content. Pure helpers `encodeQR`, `qrPath`,
  `qrSvg` are exported. The encoder follows Project Nayuki's QR Code generator (MIT).
- `tools/qr-fixtures` (dev-only): generates `test/fixtures/qr-golden.json` from Nayuki's
  `qrcodegen`, cross-checks it against the independent `qrcode` encoder and decodes every
  matrix with zbar. `test/qr.test.mjs` compares `encodeQR` with it bit for bit.
- `test/qr-scan.html` and the gallery's QR stories: A/B pairs (with / without ECI) to scan
  with a phone, a live "try your own content" panel, and the three ways to handle an error.

### Docs
- **Rule 8a in `docs/DEVELOPMENT.md` — errors follow the `<img onerror>` pattern**: a
  component that cannot produce its content fires a non-bubbling, cancelable `error` with
  `detail = { code, …numbers }`, clearing its own content first so a `preventDefault()`
  handler can show its own. A bubbling failure event must not be named `error` (as
  `lazy.js`'s `loaderror`). `<puredashboard-qr>` is the reference implementation.

## [0.5.1] - 2026-11-21

### Changed
- **Font stacks are system fonts only.** `--sans` is now
  `-apple-system, BlinkMacSystemFont, system-ui, "Helvetica Neue", sans-serif` and `--mono`
  `ui-monospace, "SF Mono", Menlo, monospace` (`theme/tokens.css`). The built-in fallbacks of
  `--font-mono` (`json-view.css`) and `--pd-mono` (`md.css`, `color.css`) use the same mono
  stack. Dropped: "Segoe UI", Roboto, Helvetica, Arial, SFMono-Regular, Consolas,
  "Liberation Mono". On macOS the first available font is unchanged (`-apple-system` /
  `ui-monospace`); on other systems text falls back to `system-ui` / `monospace`. Apps that
  set `--sans` / `--mono` themselves are not affected.

## [0.5.0] - 2026-10-29

### Changed — BREAKING
- **The router no longer sets `aria-current` on links.** Until v0.4.2, after every
  navigation `Router` scanned EVERY `a[href]` in the document and set
  `aria-current="page"` on links whose path equalled the route exactly, removing it from
  all others. That (a) dropped the parent section on a child route (`#/scans` lost it on
  `#/scans/5`), and an app could not fix it in `afterEach` because the router ran after and
  again in a microtask; (b) marked content links that happen to point at the current page
  (a header status link, a link in a table); (c) fought `<puredashboard-nav>` /
  `<puredashboard-tabs>` over the same attribute and could leave their current link
  without it. Reported from ribeto-sync.

  **Migrate** — pick what renders your links:
  - `<puredashboard-nav>`: add the `follow-route` attribute and stop setting `current` from
    `afterEach` (or keep setting `current` yourself; both work).
  - `<puredashboard-tabs>` in link mode: add `follow-route`, or keep setting `value`.
  - Plain `<a>` links (e.g. the theme shell's `<nav class="tabs">`), which got
    `aria-current` from the router for free before:
    ```js
    import { Router, markActive } from "LIB/router.js";
    document.addEventListener("routechange", () => markActive(document.querySelector("nav.tabs")));
    router.start();   // add the listener before start() so the first navigation is caught
    ```
  - CSS that styles `[aria-current="page"]` needs no change.
  - Code that relied on the exact-match rule: `markActive(container, { exact: true })` or
    `follow-route="exact"`.

### Added
- **`routechange` event on `document`** after every committed navigation (guards passed,
  modules loaded, before the page mounts). `detail = { path, params, query, route, mode, base }`.
  A navigation cancelled or redirected by a guard publishes only its final route.
- **`src/active-link.js`**: `currentRoute()` (the last committed route, for code that starts
  after a navigation) and `markActive(container, { exact? })`, which marks the best-matching
  link INSIDE `container` only. Both re-exported by `router.js`. Matching is by path
  segments: equal, or a segment prefix (`#/scans` on `#/scans/5`, never `#/scansx`);
  longest match wins within the container; the root matches only itself; queries ignored;
  history mode strips `base`.
- **`follow-route` on `<puredashboard-nav>` and `<puredashboard-tabs>` (link mode)**: the
  component sets its own `current` / `value` from the router on connect, on every
  `routechange`, and when `items` / `tabs` change; `follow-route="exact"` turns prefix
  matching off. No match clears it (no item current). Survives detach + re-attach.

## [0.4.2] - 2026-10-29

### Fixed
- **A host `input`/`change` listener reads the new value.** In input, textarea, number,
  select, date, time, datetime, color, slider, checkbox and switch, a listener the app added
  on the element BEFORE it connected ran ahead of the element's own value sync, so `.value`
  (or `.checked`) was one edit behind. The sync now runs in the capture phase
  (`Reactive.on(type, sel, fn, { capture: true })`). Reported from ribeto-sync.
- **`error` no longer blocks the form for good.** Once set, `error` stayed a custom validity
  until the app cleared it, so a native `<form>` never fired `submit` again and the app had
  no event to clear it on. Input, textarea, number, select, date, time, datetime, checkbox,
  switch, radio-group and combobox now clear `error` when the user changes the value, before
  the app's `input`/`change` handler runs (which may set it again).
- **`theme/shell.css`: cards in a grid/flex line up.** `.card + .card` added a top margin to
  every later card, on top of the container's `gap`. The rule is now `.page > .card + .card`
  (cards stacked directly in the page). Cards stacked inside another wrapper no longer get
  that margin; space them with the wrapper's `gap`.

## [0.4.1] - 2026-10-22

### Fixed
- **Detach + re-attach no longer leaves an element dead.** `<puredashboard-popconfirm>` and
  `<puredashboard-popover>` stopped opening on a trigger click, `<puredashboard-form>` let the
  browser submit natively (navigation, no `submit` event), `<puredashboard-splitter>` gutters
  stopped resizing (pointer and keyboard), and `<puredashboard-gallery>` lost its `/`
  shortcut, once the element was removed and inserted again (a parent re-rendering by
  replacing children). `disconnectedCallback` removed the listeners; the run-once wiring never
  added them back. `connectedCallback` now re-adds them.
- **`<puredashboard-json-view theme="auto">` follows the app theme.** It read only
  `prefers-color-scheme`, so a page forced to `<html data-theme="light">` on a dark OS (or the
  reverse) showed a tree in the opposite mode to everything around it. `auto` now uses
  `<html data-theme="light|dark">` when set, else the OS, and tracks both live.

## [0.4.0] - 2026-10-12

### Added
- **`dialog()` / `drawer()` `size`:** `"sm"` 400 · `"md"` 560 · `"lg"` 800 · `"xl"` 1140px ·
  `"full"` · a number (px) · a CSS length · `"auto"`. A modal is now a FIXED width capped
  to the viewport; drawers take the same names for their width (320 / 400 / 560 / 720px)
  or, at top/bottom, height (30 / 45 / 65 / 80vh). Presets are themable
  (`--puredashboard-dialog-w-<name>`, `--puredashboard-dialog-drawer-w-<name>` / `-h-<name>`),
  and the height cap is `--puredashboard-dialog-max-h` (85vh). Gallery story "Sizes".
- **`_components.jsonl` lists the imperative functions** — `dialog`, `drawer`, `alert`
  (with `confirm` / `prompt`), `menu`, `toast` — one line each with summary, params,
  returns and example (`grep '"function":"dialog"'`). The generator reads their
  `@function` JSDoc from the source; before, they were missing and agents guessed.
- **`_agents.md`: "Always pass `size`"** with a content → size table.
- **`<puredashboard-gallery>` index page.** With no component selected (the new default;
  previously the first one) the canvas lists every component as a card — name, title,
  story count, and the def's `description` or its first story's `notes` — grouped like
  the sidebar. Cards are links (`?c=<tag>`).
- **`<puredashboard-gallery>` filter.** A filter box in the sidebar (`filter` property,
  URL `q=`, `/` focuses it) narrows the sidebar and the index by short name or title.

### Changed
- **`dialog()` defaults to `size: "md"` (560px, fixed).** It used to shrink to its content
  (up to 520px), so a dialog holding a form or a table came out cramped — the usual
  result when nobody set a width. Pass `size: "auto"` for the old behaviour.
  `alert` / `confirm` / `prompt` still fit their message unless given a `size`.
- **`<puredashboard-gallery>` is built from the library's own layout:** a
  `<puredashboard-sider>` (filter in its header slot, a `<puredashboard-nav>` with Index /
  Overview rows and one section per title prefix; collapses off-canvas, a drawer below
  `md`, remembered in `localStorage`), a `<puredashboard-header>` toolbar split into start
  (sidebar toggle + title) and end (controls), and a `<puredashboard-content>` canvas. Nav
  rows are real links, so Cmd/Ctrl-click opens a component in a new tab. Stories are no
  longer remounted by unrelated re-renders (filtering, theme). On small screens the
  toolbar controls wrap and the per-card viewport switch is icon-only. The old
  `__side` / `__item` / `__group` / `__main` classes are gone.

### Fixed
- **Theme: a forced `data-theme="dark"` now sets `color-scheme: dark`.** It inherited
  `light dark`, which lets the browser follow the OS — so on a light-mode OS every native
  scrollbar and control of a dark page was drawn light (a white scrollbar gutter beside
  dark panels in dialogs, drawers, popovers, lists).
- **`dialog()` / `drawer()` body scrollbar** matches the sider's: thin, transparent track,
  thumb while the pointer is over the dialog or focus is inside;
  `--puredashboard-dialog-scrollbar` sets its colour.
- **`_agents.md`: the `prompt()` example used `{ value }`**; the option is
  `defaultValue`.
- **`reactive.js`: a child position that switched template → `repeat()` → the same
  template rendered nothing.** The nested instance was kept after its DOM was removed, so
  the switch back updated the detached instance. Any component rendering a list in one
  state and a fixed template in another at the same position was affected.
- **`<puredashboard-sider>` drawer no longer reflows the content.** Closing it put the
  sider back in the flow while its width was still animating to 0, so the text beside it
  rewrapped through every step; with the icon rail below the breakpoint, opening it also
  shifted the content by the rail width. The drawer now keeps exactly its collapsed
  footprint in the flow (`--pd-sider-cw`, set by the element) and overlaps the rest with a
  negative end margin that animates with the width, so the content width never changes.
- **`<puredashboard-sider>` scrollbar.** When the nav is taller than the space between the
  sticky header and footer, the scroll region showed the browser's default scrollbar (a
  light gutter in dark themes). It is now thin, on a transparent track, and its thumb only
  shows while the pointer is over the sider or focus is inside; `--pd-sider-scrollbar`
  sets its colour.

## [0.3.2] - 2026-10-12

### Changed
- **`<puredashboard-sider>` `rail` hides while the sider is `closed` below its breakpoint.**
  On a phone the 16px edge strip sat invisibly over the content's left edge and the way
  back in is the app's hamburger anyway; above the breakpoint (desktop offcanvas) the rail
  stays as the pointer handle. (Observation from model-gateway's GW-231 measurements.)

## [0.3.1] - 2026-10-11

Follow-ups to the 0.3.0 sidebar from the first app that adopted it (model-gateway):
the "icon rail on desktop, hamburger + drawer on phones" shell, and three small
contracts the app had been bridging on its side. Defaults unchanged; the one visible
change is that a sider collapsed to width 0 now really is gone (see Fixed).

### Added
- **`<puredashboard-sider>` `breakpoint-collapse="offcanvas"`** (property
  `breakpointCollapse`, default `"icon"` = today's behaviour): below the `breakpoint` the
  sider collapses to width `0` instead of the icon rail, and `collapseMode` reads
  `"offcanvas"` there; above it the `collapsible` mode applies. `toggle()` from a header
  hamburger opens the existing drawer. Follows media-query flips both ways and attribute
  changes.
- **`<puredashboard-header>` sections.** Wrap children in `puredashboard-header__start`,
  `puredashboard-header__center` and `puredashboard-header__end` to split the bar into a
  left-hugging start (sider toggle, breadcrumb), a centred middle that takes the slack
  (search, tabs) and a right-hugging end (actions, user menu). Any may be omitted.
- **`<puredashboard-sider>` `trigger="bar"|"button"`**: the collapse trigger as today's
  full-width strip, or a small centred icon button with no strip. Unset, `variant="inset"`
  now uses the button (the strip read as a stray bar beside the content card); everything
  else keeps the bar.
- **`<puredashboard-sider>` `breakpointMatches`** (read-only) and a **`breakpoint` event**
  `{ matches, collapsed, collapseMode }` on every media-query flip — whether or not
  `collapsed` changed — so an app can show or hide desktop-only UI without its own
  `matchMedia`.
- **`<puredashboard-sider>` `closed` state attribute** (set by the element) whenever it is
  collapsed to width `0` — `collapsible="offcanvas"`, `breakpoint-collapse="offcanvas"`
  below the breakpoint, or `collapsed-width="0"`. Its header, scroll region, footer and
  trigger are made `inert` and hidden, the edge border is dropped; only the `rail` (a
  pointer handle) and the `shortcut` remain as ways back in.
- **`Router` `afterEach(ctx, hit)`** option — called once the guards have passed and the
  page module has loaded, i.e. the navigation is committed, just before the page mounts
  (before the view-transition swap); `router.current` already points at the new hit. A
  throwing hook is reported through `onError` (or the console) and never blocks the mount.
- **`<puredashboard-gallery>` viewport switch.** Every story card gets an Auto · Phone ·
  Tablet · Desktop switch (a `<puredashboard-segmented>` with icons), and the toolbar a
  "Viewport" select (URL `vp=`) that frames every card at once. A framed story is staged in an `<iframe>` of that size (390 / 820 / 1280px
  wide, or `"WxH"`) that loads the gallery in `only` mode, so the story gets a real viewport
  of its own — breakpoints, media queries and `100vh` behave as on that device. A story may
  declare its default with `viewport: "phone"` (or `{ width, height }`); props `viewport`
  / `frames`, `.puredashboard-gallery__frame` / `__vp`.
- **`<puredashboard-layout>` `plain`** for the nested layout beside an inset sider: it stays
  on the page background, its header becomes a bare toolbar (no panel, no border) and the
  content — or the nested layout with its own header — inside is the inset card: the
  "toolbar above the card" arrangement.
- Gallery: Nav story "Inset" now carries an app header split into the three sections (sider
  toggle + breadcrumb | search | inbox badge + user), and "Inset · top header" shows the
  same header as a bare toolbar ABOVE the inset card (`plain`).
- Gallery: Nav stories "Hamburger" (breakpoint `md` + `breakpoint-collapse="offcanvas"`,
  header button → `toggle()`, follows the window width) and "Hamburger · phone" (the same
  shell framed as a phone by default, so the drawer shows on a desktop screen), and Menu
  story "Toggle from its button" (a counter shows that the re-click closes without
  re-opening).

### Changed
- **`<puredashboard-sider>` `persist` is desktop-only.** Opening or closing the drawer
  below the breakpoint (trigger, rail, shortcut, `toggle()`, backdrop, Escape, link) no
  longer writes the stored value — a desktop "collapsed" survives a phone-width detour.
- **`<puredashboard-sider>` growing past its breakpoint restores the state held before it
  matched** (the persisted choice when `persist` is set; otherwise the author-set or
  previous value) instead of always expanding.
- **`<puredashboard-sider>` drawer is modal:** while it is open the sider's layout siblings
  are `inert` (restored on close), and an Escape that something else already handled
  (`defaultPrevented` — an open `menu()`) no longer closes the drawer as well.

### Fixed
- **`<puredashboard-sider>` collapsed to width 0 kept its contents in the Tab order** (11
  stops measured through a hidden sider), **left a 1px edge line, and let the collapse
  trigger's chevron spill out** of the 0-wide offcanvas sider. All three are the `closed`
  state above.
- **`menu()`: clicking the anchor of the open menu re-opened it.** The press light-dismissed
  the menu and the same click's handler opened a fresh one. Now a press on the anchor
  closes it, the promise resolves `null`, and `menu()` called from that click's handler
  returns an already-resolved `null` instead of opening again — no change to the usual
  `button.onclick = () => menu(button, …)` wiring.

## [0.3.0] - 2026-10-11

A stronger sidebar, modelled on the shadcn Sidebar and adapted to PureDashboard's
zero-dependency, light-DOM conventions. Defaults keep their look; everything new is
opt-in except two small visual corrections called out under Changed.

### Added
- **`<puredashboard-nav>` sections.** A node `{ heading, children, collapsible? }` renders
  a titled block (small muted heading over a flat list, `puredashboard-nav__section` /
  `__heading` / `__list--section`); `collapsible: true` makes the heading a
  `<button aria-expanded>` and the `toggle` event reports it by its `heading`.
- **`<puredashboard-nav>` row actions.** A node's `action: { icon, label }` adds a secondary
  button beside the link (`puredashboard-nav__action`, shown on hover / focus / on the
  active row, always on touch screens) that fires `action` with `{ item, label, href }`.
- **`<puredashboard-nav>` `icon-only` attribute.** The rail look on the nav itself: centred
  icons, labels clipped (still the links' names) and copied to each link's `title`, badges /
  chevrons / actions / sub-lists / section headings hidden (a section keeps a separator).
- **`<puredashboard-nav>` `loading`.** `true` (5 rows) or a number renders skeleton rows and
  marks the nav `aria-busy`.
- **`<puredashboard-nav>` palette knobs** `--pd-nav-text` / `-muted` / `-hover` / `-active-bg`
  / `-border` / `-radius`, so a container (the sider) can recolour a nav without touching
  the page tokens.
- **`<puredashboard-sider>` header and footer slots.** Children with `slot="header"` /
  `slot="footer"` sit in sticky regions above / below the scrolling middle (brand or
  workspace switcher on top, user menu at the bottom); `puredashboard-sider__expanded-only`
  on any element inside hides it while collapsed.
- **`<puredashboard-sider>` `variant="floating"`** (a rounded, bordered, shadowed card inset
  from the layout) and **`variant="inset"`** (the sider sits on the page background and the
  content beside it becomes the raised card).
- **`<puredashboard-sider>` `collapsible="offcanvas"`** slides the sider out completely
  (width 0) instead of leaving the icon rail; `collapseMode` reads back `"icon"` /
  `"offcanvas"`.
- **`<puredashboard-sider>` `rail`** — a thin toggle handle along the outer edge (hover
  shows a line, click toggles; `labels.rail`).
- **`<puredashboard-sider>` `shortcut`** — Cmd (macOS) / Ctrl + the given key toggles; the
  bare attribute means `b`.
- **`<puredashboard-sider>` `persist`** — remembers the collapsed state in `localStorage`
  under `puredashboard-sider:<name>` and restores it on connect.
- **`<puredashboard-sider>` drawer below its `breakpoint`.** Expanding a breakpoint-collapsed
  sider (trigger, rail, shortcut, `toggle()`) opens it over the content as a drawer
  (`overlay` state attribute, backdrop on the layout); backdrop click, Escape or a link
  inside closes it.
- **Theme tokens `--sidebar-bg` / `-text` / `-muted` / `-border` / `-hover` / `-active`** in
  `tokens.css`, defaulting to the page panel tokens; the sider and the nav inside it paint
  with them, so one override gives every sidebar its own palette.
- Gallery: Nav stories "App shell", "Icon rail", "Floating", "Inset", "Offcanvas",
  "Loading", "Sidebar palette".

### Changed
- **Nav rows are square.** Top-level rows were rounded (`--radius`, 10px) while nested rows
  were squared off next to the guide line, so the active row changed shape with its depth;
  now every row (and section heading / action button) has no radius. Opt back in with
  `--pd-nav-radius`.
- **A `<puredashboard-sider>` mirrors `collapsed` onto its navs as `icon-only`** (a
  `MutationObserver` covers navs added later); the icon-only CSS moved from `layout.css`
  into `nav.css` under that attribute. Visually unchanged.
- **A sider's `breakpoint` only collapses on a match.** Above the breakpoint an author-set
  or persisted `collapsed` now stands; it used to be forced open on connect.
- **The sider no longer clips its own overflow** (the header, middle and footer regions do),
  so the edge rail can straddle the border.

## [0.2.1] - 2026-10-10

Ten small changes a production consumer (model-gateway) was carrying as local patches
against 0.2.0. No default changes: every option is opt-in, and the CSS fixes only affect
an element that is hidden or placed where the rule names.

### Added
- **`<puredashboard-table>` `columns[].nowrap`.** `nowrap: true` keeps that column's body
  cells on one line (`puredashboard-table__td--nowrap`, `white-space: nowrap`) — a number
  with its unit, a date, a short code; headers are untouched.
- **`<puredashboard-nav>` `subtle` attribute.** The active row keeps the text colour on a
  panel fill with a 3px accent bar at its start edge (accent icon, neutral badge, focus
  ring kept) instead of the solid accent block, which stays the default.
- **`<puredashboard-nav>` `--pd-nav-icon-size`** (default `16px`) sizes an item's icon SVG,
  so an author icon sized `1em` no longer renders at the 13px label size.
- **A nav in `<puredashboard-sider>` is inset** from the sider edges
  (`--pd-sider-nav-inset`, default `--sp-2`; `0` = edge to edge), so rounded rows do not
  touch the border and stay centred in the collapsed rail.
- **A collapsed `<puredashboard-sider>` shows its nav icon-only.** Labels are clipped (still
  the links' accessible names), badges and group chevrons hidden, icons centred. Nothing
  changes while expanded.
- **`<puredashboard-json-view>` `maxDepth`** (attribute `max-depth`, default 64). An
  object/array at that depth renders as one placeholder row (braces, ellipsis, item/key
  count, `puredashboard-json-view__row--depth-cap`) and is not walked; the `level` seed walk
  stops there too. Values shallower than the cap render as before.

### Fixed
- **`<puredashboard-json-view>` no longer overflows the call stack on deep input.** JSON
  nested about 2000 deep (4 KB) threw `RangeError: Maximum call stack size exceeded` and
  rendered an empty panel; rendering is now bounded by `maxDepth`.
- **`[hidden]` hides `<puredashboard-space>`, `<puredashboard-pagination>` and
  `<puredashboard-collapse>`.** Their host `display` rule overrode the UA rule for
  `[hidden]`, so a hidden one stayed visible; the same guard `<puredashboard-alert>` has.
- **A `<puredashboard-pagination>` right after a `<puredashboard-table>`** (server or cursor
  paging, the table's pager off) sits 10px below it, like the table's built-in pager; it
  was flush against the table.

### Docs
- `_components.jsonl` and `_agents.md` cover the new options; the gallery has a Nav
  "In a sider" story.

## [0.2.0] - 2026-10-07

From three components to a full admin-UI set. 0.1.0 shipped the table, the uploader, the
Markdown viewer, the overlays, the router and the optional theme; 0.2.0 adds about sixty
components across forms, navigation, data display, feedback and layout, a desktop-native
layer, a component gallery, a landing page and machine-readable docs for AI agents — still
zero-dependency, no-build and CSP-safe. It also takes in the 19 local patches a production
consumer (model-gateway) was carrying, plus one option it asked for, and fixes the UI
defects a full review of the gallery found in both themes.

### Upgrade notes (from 0.1.0)
- **Light theme colours are darker.** `--accent` is `#2563eb` (hover `#1d4ed8`, active
  `#1e40af`) and `--red` is `#dc2626` in the light palette, for readable white-on-accent
  text. Pages pinned to the old hues should override these tokens.
- **The optional theme's `button` / `a` / form-control rules have zero specificity**
  (`:where()`). Any class in your app now beats them; if you relied on the theme winning
  over a single class of yours, raise that rule.
- **`<puredashboard-table>` markup:** every `<th>` carries `scope="col"`, and the
  rows-per-page select always lists the current `pageSize`. Tests that snapshot the table
  header may need updating.
- **`components.css`** is the new one-link bundle for every component stylesheet; linking
  files one by one still works.

### Added
- **Design tokens in three tiers** (`theme/tokens.css`): primitive `--pd-ref-*`, semantic
  app tokens, per-component `--pd-<name>-*` knobs — plus focus ring, elevation, z-index,
  motion (honours reduced motion), control sizing with a compact density
  (`[data-density="compact"]`), a type scale and status backgrounds. Every 0.1.0 token
  name is kept, and every value except the light palette's accent and red (see the
  upgrade notes). `components.css` `@import`s every component stylesheet.
- **Forms** — `<puredashboard-input>`, `-textarea`, `-number` (± steppers), `-select`,
  `-combobox` (searchable, APG), `-checkbox`, `-switch`, `-radio-group`, `-slider`, `-date`,
  `-time`, `-datetime`, `-color`, `-rate`, the `<puredashboard-form>` wrapper (real
  `<form>`, values + validity) and the `<puredashboard-field>` label/hint/error wrapper.
  All form-associated through `ElementInternals`.
- **Navigation** — `<puredashboard-tabs>` (APG tabs, or a nav of real links),
  `-breadcrumb`, `-pagination` (windowed; cursor paging with `hasMore`), `-steps`,
  `-nav` (collapsible sidebar tree), `-menubar` (desktop application menu bar).
- **Data display** — `<puredashboard-card>`, `-descriptions`, `-statistic`, `-tag`,
  `-badge`, `-avatar`, `-list`, `-tree`, `-collapse`, `-timeline`, `-empty`, `-json-view`,
  `-lazy`, `-copy`, `-toggle`, `-toggle-group`, `-segmented`.
- **Feedback and overlays** — `<puredashboard-alert>`, `-progress` (line / circle),
  `-meter`, `-spinner`, `-skeleton`, `-result`, `-tooltip`, `-popover`, `-popconfirm`.
- **General and layout** — `<puredashboard-button>` (variants, sizes, `status`
  success/warning/danger, `shape` round/circle, loading, link mode), `-divider`, `-space`,
  `-flex`, `-row` / `-col` grid, `<puredashboard-layout>` with `-header` / `-content` /
  `-footer` / `-sider` (collapsible), `-splitter` (resizable panes, APG keyboard).
- **Desktop-native layer** — `<puredashboard-titlebar>` for frameless Tauri / Wails /
  Electron windows (mac / windows / linux control layouts, drag region), an opt-in macOS
  skin `theme/native.css` (`[data-skin="macos"]`: vibrancy, hairlines, compact radii) and a
  frameless-window recipe in `docs/DESKTOP.md`.
- **`dialog()` layout** — a flex column whose header and new `footer` option stay put while
  the body scrolls; `alert` / `confirm` / `prompt` put their buttons in that footer.
- **`<puredashboard-gallery>`** — a reusable, zero-dependency component explorer (sidebar,
  theme / lang / density toolbar, overview grid, URL state) with a story for every
  component (`test/gallery.html`), a demo dashboard (`test/dashboard.html`) and a desktop
  demo (`test/desktop.html`).
- **Landing page** (`index.html`) for GitHub Pages, built with the library itself, with a
  live demo section.
- **Docs for AI agents that consume the library** — `src/_agents.md` (rules, recipes,
  component index) and `src/_components.jsonl` (one JSON line per component, generated
  from the JSDoc by `tools/api-reference`).

- **`<puredashboard-copy>`** (`copy.js`): a copy-to-clipboard button — one click writes a
  value to the system clipboard and the button reports the result (the Lucide `copy`
  icon swaps to a check, or a cross on failure, for `feedback` ms, while an off-screen
  live region announces it). The value does not have to be text: a **string**, rich
  **HTML** (`type="html"` writes `text/html` *and* a plain-text flattening), or an
  **image** — a URL, a `Blob`/`File`, an `<img>` or a `<canvas>`, normalised to PNG
  through a canvas because that is the one format clipboards reliably accept. The value
  comes from `value` (also a possibly-async **function**, so it stays late-bound), `src`
  (an image URL, fetched on click) or `from` (a CSS selector — an `<input>` contributes
  its `.value`, anything else its `textContent`). Text degrades to the legacy
  `<textarea>` + `execCommand` path when the async Clipboard API is unavailable; images
  and HTML need a secure context, and a failure is never silent — it shows the error
  state and emits `copyerror`. Renders a real `<button>` (platform keyboard, focus,
  `disabled`) that is **named "Copy" by default**, so an icon-only one needs no
  `aria-label`. `variant="text"`, three sizes and the `--pd-copy-*` knobs match
  `<puredashboard-toggle>`, so they line up in one toolbar. The success event is
  **`copied`**, not `copy`, so it can't be confused with the platform's own bubbling
  Ctrl+C event.
  **Tables paste into a spreadsheet as real cells:** an element source contributes its
  `outerHTML` (so `from="#report table"` copies the grid, not a run-on string), a
  `<table>` is inferred as `html` without setting `type`, and the `text/plain` half is a
  structured flattening — **TSV** for tables (tab per cell, newline per row), line breaks
  for block elements and `<br>` — so Excel's "Paste Special → Text" and any plain-text
  field still get one cell per column instead of everything in one.
- **`<puredashboard-lazy>`** (`lazy.js`): defers building expensive content until it is
  needed — `<img loading="lazy">`, but for components. A page holding dozens of
  `<puredashboard-json-view>` / `<puredashboard-markdown>` / tables pays for all of them
  up front; wrapping each one defers the work until it scrolls into view. Measured in
  Chromium with 200 `<puredashboard-json-view>`s: **1005 ms → 53 ms** to build,
  **13 000 → 656** DOM nodes, **200 → 4** components upgraded.
  Three content sources: a **`<template>` child** (zero JS — a template's content is
  inert, so the elements inside are never even upgraded), a `render(host)` function, or
  `load: () => import(…)` whose default export is a tag name or a mount function (the
  same contract as a `router.js` page). Triggers: `visible` (default,
  `IntersectionObserver` + `rootMargin`), `idle`, `eager`, `manual` + `renderNow()`.
  While pending it shows the author's `[data-lazy-fallback]` child or a built-in shimmer
  of the reserved `height`, so nothing jumps on swap; `unrender` also tears content down
  when it scrolls far away (long lists). State is reflected as `data-state`
  (`pending`/`rendering`/`rendered`/`error`), it emits `render` / `unrender` /
  `loaderror`, materialises everything pending on `beforeprint`, and renders immediately
  where `IntersectionObserver` is unavailable so content is never lost.
- **`<puredashboard-toggle-group>`** (`toggle-group.js`): a set of `<puredashboard-toggle>`
  buttons sharing one selection — text alignment, a view mode, a formatting set. The
  toggles are the host's real light-DOM children (adopted like `splitter.js`'s panels,
  and re-synced live by a `MutationObserver` when they are added or removed), so any
  toggle feature — icons, labels, sizes, `variant` — works inside a group. Single-select
  by default (`value` is a string, `null` when empty); `multiple` makes it an array.
  `deselectable=false` keeps one always selected, `attached` (default) joins the buttons
  into one control, `orientation="vertical"` stacks them, `disabled` disables the set
  (and restores only what it disabled). Renders `role="group"` with a **roving tabindex**
  — the whole group is ONE tab stop and Arrow/Home/End move between the toggles
  (`loop` wraps). The children's own `change` events are swallowed; the group emits a
  single `change` `{value}`, so a caller listens in one place.
- **`<puredashboard-toggle>`** (`toggle.js`): a two-state button — it stays visibly
  pressed until pressed again — for a setting that applies IMMEDIATELY (bold/italic in a
  toolbar, mute, pin, "show archived"). Renders a native `<button>` with `aria-pressed`,
  so keyboard (Space/Enter), focus and `disabled` come from the platform. Deliberately
  **not** form-associated: `<puredashboard-switch>` (role=switch) and
  `<puredashboard-checkbox>` remain the form inputs — a toggle is an action button and
  submits nothing. Props: `pressed`, `disabled`, `value` (its identity inside a toggle
  group), `label` (string or node), `icon` (trusted SVG), `size`, `variant`
  (`default`/`text` for toolbars), plus `tabbable` + `focus()` so a group can run a
  roving tabindex. Emits `change` `{pressed, value}` on user action only — setting
  `.pressed` in JS stays silent. `pressed` is reflected as an attribute; an icon-only
  toggle takes its name from `aria-label` (mirrored onto the inner button).
- **`<puredashboard-meter>`** (`meter.js`): a gauge for a MEASUREMENT inside a known
  range (disk used, memory, quota, a score) — `role="meter"` with
  `aria-valuenow`/`min`/`max` + `aria-valuetext`, distinct from
  `<puredashboard-progress>`'s `role="progressbar"` (a meter reading moves either way and
  is never "done"; screen readers announce the two differently). Optional label row
  (label left, reading right), `showValue`, and `format` (`Intl.NumberFormat` options,
  applied to the raw value) + `locale` — so a meter can read "8.5 GB", "1.2K" or a
  currency instead of a percent. Setting `low`/`high`/`optimum` turns on the **native
  `<meter>` element's colour zones**: green in the optimum region, amber when
  suboptimal, red in the region furthest from `optimum` (including the spec's rule that
  an optimum in the middle band makes *both* ends merely suboptimal). Sizes `sm`/`md`/`lg`;
  the fill width rides a dynamic `--pd-meter-pct` custom property, so it stays CSP-safe.
- **`<puredashboard-menubar>`** (`menubar.js`): a desktop-style application menu bar
  (File · Edit · View …). The bar is the only custom element — each dropdown is opened by
  `menu()`, so items get icons in a reserved gutter, shortcut hints, separators, groups,
  checkbox / radio items and nested submenus for free. Implements the WAI-ARIA APG
  "Menubar" pattern: `role=menubar` + `role=menuitem` triggers with
  `aria-haspopup`/`aria-expanded`, roving tabindex, Arrow/Home/End along the bar,
  click-to-toggle, hover-to-switch once a menu is open, and ArrowLeft/ArrowRight to walk
  to the neighbouring menu (via `menu()`'s new `onEdgeNav` hook). `orientation="vertical"`
  turns it into a vertical bar (menus open beside it, titles reserve the icon slot so
  they line up). Emits `select` `{value,menu,index}` and `openchange` `{open,index}`;
  `open(i)`/`close()`/`openIndex` drive it programmatically.
- **`menu()`** (`menu.js`) grew the parts a real application menu needs, matching the
  Base UI Menu surface: **labelled groups** (`{ group, items }`), **checkbox items**
  (`{ checked }` → `role=menuitemcheckbox`), **radio groups**
  (`{ group, radio: value, onSelect }` → `role=menuitemradio`), **nested submenus**
  (`{ label, items }`, hover- or keyboard-opened), **keyboard-shortcut hints**
  (`shortcut`), and `closeOnSelect` per item (checkable items keep the menu open).
  Icons now sit in a **reserved gutter**: a menu with any icon (or any checkable item)
  reserves that slot on every item, so labels line up whether or not an item has one.
  Full APG keyboard map — arrows, Home/End, typeahead, ArrowRight/ArrowLeft, Enter/Esc
  per level — plus `aria-haspopup`/`aria-expanded` on the trigger and focus restore on
  close. Submenus are nested popovers (a submenu is a DOM child of its parent popup), so
  light-dismiss peels one level at a time. The returned promise now also carries
  `.close(value?)` and `.el` so a caller can drive the open menu.
- **`<puredashboard-json-view>`** (`json-view.js`): a collapsible, syntax-highlighted JSON
  tree. Takes any JS value or a JSON string (invalid JSON falls back to raw text). Colour
  mode is light/dark aware — `theme="auto"` follows the OS live — with **10 built-in
  palettes** (`light`, `dark`, `github-light`/`-dark`, `monokai`, `dracula`,
  `solarized-light`/`-dark`, `nord`, `one-dark`) plus custom per-mode palettes via the
  `themes` prop. `level` sets the initial expand depth (`0` = all collapsed incl. root,
  `1` = the root's fields, …) without locking the user's own toggles. Each leaf value has
  a copy button that reads `textContent` on click and keeps escapes (no raw newline / ANSI
  reaches the clipboard → paste-injection safe). XSS-safe: keys/values render as escaped
  text nodes.
- **`<puredashboard-input>` forwards native input attributes.** `list`, `autocomplete`,
  `inputmode`, `maxlength`, `minlength`, `min`, `max`, `step`, `pattern`, `enterkeyhint`,
  `autocapitalize` and `spellcheck` authored on the host are copied to the inner `<input>`
  after every render (and removed from it when removed from the host). Before, they sat on
  the wrapper where the browser ignores them, so a `<datalist>`, a numeric range or a mobile
  keyboard hint had no effect. Upstreamed from model-gateway (GW-160).
- **`<puredashboard-combobox>` can be fed by the app (server search, refresh, clear).**
  New events `comboboxopen` (each time the list opens, including reopening by typing
  after Escape) and `comboboxsearch` (`detail.text`, per keystroke); new properties
  `serverFilter` (typed text does not filter `options` locally — the app answers
  `comboboxsearch` with new `options`), `loading` (only a "Loading…" row; the old options
  are hidden and cannot be committed) and `clearable` (a clear button while a value is
  set; emits `change` with `""`). New `labels` keys `loading`, `clear`. All opt-in.
  Upstreamed from model-gateway (GW-162); the vendor patch's event names
  `combobox-open` / `combobox-search` became `comboboxopen` / `comboboxsearch` (library
  event names are one lowercase word, and a bare `open` would collide with the bubbling
  `open` of `<puredashboard-popover>` / `<puredashboard-popconfirm>`).
- **`<puredashboard-progress inline>`**: an `inline` host attribute makes the bar
  `inline-block` (vertically centred), so a thin bar can sit on the same line as text.
  Default stays `block`. Upstreamed from model-gateway (GW-161).
- **`<puredashboard-form>` names and lays out its `<form>` from host attributes.**
  `aria-label`, `aria-labelledby`, `aria-describedby` and `autocomplete` authored on the
  host are moved onto the inner `<form>` (on connect and on later changes); an authored
  `aria-label` replaces the English default name, so no `labels.form` override is needed.
  `direction="row"` lays the fields out in a wrapping row aligned on their bottom edge
  (a filter bar). Without them nothing changes. Upstreamed from model-gateway (GW-161).
- **`<puredashboard-table>`: `rowAttrs`, per-column `thAttrs`, `wrap-headers`.**
  `rowAttrs(row, index)` returns attributes for each row's `<tr>` (`data-*`, `id`…;
  `class` is added to the row's classes; `null`/`false` removes) and a column's
  `thAttrs` does the same for its `<th>` (e.g. `aria-sort` for a server-sorted,
  non-`sortable` column). Both are re-applied after every render. A `wrap-headers` host
  attribute lets long header labels wrap. Upstreamed from model-gateway (GW-161).
- **`<puredashboard-alert live>`**: chooses the box's role by use instead of by colour —
  `alert` | `status` | `none` (`none` carries no name); any other value is ignored. Unset
  keeps the role by type (error/warning = alert, info/success = status). Upstreamed from
  model-gateway (GW-161).
- **`<puredashboard-collapse>`: `headingLevel` and `regions`.** Every header sat in an
  `<h3>` and every panel was a `role="region"`, so a long list of disclosures added as
  many headings and landmarks to the page outline. `headingLevel` = `1`–`6` renders a
  `role="heading"` with that `aria-level` (`3` = the native `<h3>`), `"none"` a plain
  `<div>`; unset or invalid keeps the `<h3>`. `regions = false` drops the per-panel
  region role. Defaults unchanged. Upstreamed from model-gateway (GW-161).
- **`<puredashboard-pagination hasMore>` for cursor (keyset) paging.** When the total is
  unknown, `hasMore` (attribute `has-more`) treats `pageCount` as the pages reached so
  far and offers one more after them, with a trailing `…` while more may follow.
  `pagechange` now also carries `direction` (`"next"` | `"prev"`, relative to the previous
  page) — additive, `detail.page` is unchanged. Upstreamed from model-gateway (GW-163).
- **`<puredashboard-tabs>` link mode.** When any tab has an `href`, the bar renders a
  `<nav>` of real `<a>` links styled as the same tabs (open in a new tab, back/forward
  and middle-click work): the tab for `value` carries `aria-current="page"`; there are no
  tab roles, no roving tabindex, no arrow keys, no panels (`panelId` is ignored) and no
  `tabchange` — navigation is the browser's. A tab that is `disabled` or has no `href`
  renders as a non-link `<span aria-disabled="true">`. Without any `href` nothing changes.
  Upstreamed from model-gateway (GW-163).
- **`<puredashboard-datetime>`** (`datetime.js`): a local date-and-time picker, the
  `datetime-local` sibling of `<puredashboard-date>` / `<puredashboard-time>` and built
  the same way — a native input inside, form-associated, value `yyyy-mm-ddTHH:mm` (or
  `…:ss` when `step` admits seconds) with **no time zone** (convert it yourself),
  `min`/`max`/`step`/`required`/`readonly`/`size`/`error`/`labels`, native `input` /
  `change` events. Upstreamed from model-gateway (GW-163).
- **`<puredashboard-field>`** (`field.js`): a form field wrapper — a visible label above
  ONE control the author puts inside (a PureDashboard control or a native
  input/select/textarea), an optional hint and an optional error below it, with the ARIA
  wiring done: `<label for>` (id generated if missing), a label click focuses a
  custom-element control, the label id in `aria-labelledby` and the hint/error ids in
  `aria-describedby` of the control's inner native field, `aria-invalid="true"` while
  there is an error — kept when the control re-renders, also for a control appended after
  connect, and removed again when cleared. Plain `HTMLElement`, light DOM, the control is
  never moved or wrapped; text is set with `textContent` only. Upstreamed from
  model-gateway (GW-163).
- **`theme/shell.css`: `.app-frame`** for an element that has to sit between `<body>`
  and the shell (a router outlet, a mount point). `<body>` is a fixed 100vh column that
  scrolls only `<main>`, but such a wrapper was sized by its content, so the whole page
  scrolled and the sider scrolled with it. `.app-frame` is a flex column that fills
  `<body>`, has `min-height: 0` and scrolls itself. Upstreamed from model-gateway (GW-163).
- **`dialog({ actions })`**: footer buttons rendered by the library. Each
  `{ label, value?, variant?, danger?, disabled?, attrs?, onclick? }` becomes a
  `<puredashboard-button>` in a `.puredashboard-dialog__actions` row appended to the
  footer (created when there is no `footer`). A click calls `onclick(ev, ctrl)` if given,
  otherwise closes the dialog with `value`; the elements are returned as `ctrl.actions`.
  `button.js` is loaded on demand the first time actions are used, so the buttons work
  even if the app never imported it, and a dialog without `actions` stays
  dependency-free. Without `actions` nothing changes. Upstreamed from model-gateway
  (GW-167).
- **`<puredashboard-button>` toggle semantics.** Opt-in `role`, `aria-checked` and
  `aria-pressed` on the host are moved to the inner `<button>` (removed from the host, so
  a switch or toggle button is one node in the accessibility tree); setting the host
  attribute again updates the state, an empty string clears it. Without them nothing
  changes. Upstreamed from model-gateway (GW-167).
- **`<puredashboard-combobox multiple>`**: multi-select. `value` is a `string[]`; chosen
  options show as removable `<puredashboard-tag>` chips before the text box (which still
  filters); the list stays open after a pick and a pick toggles; chosen options are
  `aria-selected` in an `aria-multiselectable` listbox; Backspace on an empty text box
  removes the last chip; removing a chip moves focus to the next chip, else the previous,
  else the text box without opening the list; Tab only closes; the form value is `name`
  repeated once per value; `change` carries the array; new `labels` key `remove(label)`.
  Without `multiple` the DOM, values, events and form value are unchanged (golden replay
  in the tests). `combobox.js` now imports `tag.js`. Upstreamed from model-gateway
  (GW-168).
- **`<puredashboard-table>` per-column header wrap**: `columns[].wrapHeader: true` lets
  that column's header label wrap (modifier class `puredashboard-table__th--wrap`) while
  the other headers stay on one line — for a table where a few long headers would
  otherwise push it past its container. The table-level `wrap-headers` attribute keeps
  its meaning; the two combine. Requested by model-gateway.

### Security
- **Engine URL-scheme guard** (`reactive.js`): attribute bindings for URL attrs
  (`href`/`src`/`formaction`/…) now drop `javascript:`/`vbscript:` (and `data:` on
  navigational attrs), so a URL bound from a data field can't become click-to-XSS.
  `menu()` applies the same guard to item `href`.
- **Template type-confusion guard** (`reactive.js`): child/array bindings only render an
  object as markup when it carries the shared SAFE marker (html.js `raw()`/`html`);
  any other object is coerced to text instead of `innerHTML`.
- **Prototype-safety** (`form.js`): collected submit values use a null-prototype object,
  so a field named `__proto__`/`constructor` can't corrupt it.

### Changed
- **`repeat()` relocates rows with the native `Element.moveBefore()` where it exists**, so a
  keyed reorder no longer costs the user their place. That API is a state-preserving atomic
  move; `insertBefore`, which the DOM defines as a remove plus an insert, destroys focus, an
  inner scroll position and an `<iframe>`'s loaded document. Measured through the engine,
  same list, before and after:

  | | focus | caret | inner scroll | iframe |
  |---|---|---|---|---|
  | reversal, before | `false` | 3 | 0 | reloaded |
  | reversal, after | **`true`** | 3 | **60** | **kept** |
  | 20→5 filter, before | `false` | 3 | 0 | reloaded |
  | 20→5 filter, after | **`true`** | 3 | **60** | **kept** |

  The filter row is the one that matters most: a consuming app reported losing focus when a
  reader had tabbed into a row and then narrowed the list, with node identity reporting clean
  the whole time. Appends and prepends were already free and are unchanged.

  **This is a progressive enhancement, not a guarantee.** Chrome/Edge 133+ and Firefox 144+
  have `moveBefore`; **Safari does not**, and there RELOCATION is exactly what this library
  always did — executed on Safari 26.5.2, not inferred: `moveBefore` absent, every relocation
  through the fallback, focus lost, selection offsets kept, inner scroll to 0. Overlays are a
  separate claim and DID change on Safari; see the popover entry. Firefox has the API and has
  not been run. So a UI that comes to depend on focus surviving a reorder will differ between
  browsers — stated in `reactive.js` and `_agents.md` rather than left to be discovered.
  Detection is on the parent (`typeof parent.moveBefore === "function"`), at call time: the
  parent may be a `DocumentFragment`, and call-time detection is what lets the test shim the
  dispatch. The catch is narrowed to `HierarchyRequestError` — reachable when a row's node
  was removed from the document before the reorder — and redoing the whole row with
  `insertBefore` heals the half-relocated state; any other error is rethrown.

  A custom element inside a relocated row still gets `disconnectedCallback` /
  `connectedCallback` on both paths, since skipping those is opt-in via
  `connectedMoveCallback()` and none of ours define it. Focus inside such a component
  survives anyway, because `renderResult` rebinds in place rather than replacing children.

  `test/reactive.test.mjs` shims `Element.prototype.moveBefore` to pin the dispatch, the
  mid-row-throw recovery and that a non-`HierarchyRequestError` propagates — reverting the
  change fails 3 assertions, where before jsdom could not see the path at all. What the shim
  cannot pin is the benefit itself; that is browser-only and stated in the test.
- **`<puredashboard-table>` header cells carry `scope="col"`** (selection, data and
  actions columns alike), so assistive tech maps each cell to its column header
  unambiguously. This changes the markup of every table; nothing else about the header
  changes. Upstreamed from model-gateway (GW-161).
- **`<puredashboard-card>` keeps an authored `role`; `scroll` attribute.** The card
  always forced `role="group"` with the English fallback name "Panel". An authored role
  (`region`, `none`…) is now kept; the fallback name applies only to the default group
  role, not when `aria-labelledby` is set, and an empty `labels.region` now means no name
  (it used to write `aria-label=""`). A `scroll` host attribute lets a body wider than
  the card scroll horizontally instead of being clipped. Upstreamed from model-gateway
  (GW-161).
- **Optional theme: `button` / `a` base rules no longer override component internals.**
  `src/theme/base.css` styled `button`, `button:hover`, `a:hover` … at specificity
  (0,1,1), which beat every component's single-class rule (0,1,0). It leaked into
  components: the current page of `<puredashboard-pagination>` turned dark-on-dark on
  hover, disabled steppers / tabs / pagination buttons lit up, `<puredashboard-nav>` links
  got underlined, `<puredashboard-steps>`, `<puredashboard-collapse>` headers and
  `<puredashboard-json-view>`'s copy button got a grey rounded hover box. These rules are
  now wrapped in `:where()` (zero specificity), as the input rules already were; hover and
  press effects also skip `:disabled`. Plain app buttons and links look the same; an app
  class now overrides them without needing extra specificity.
- **Light theme accent and red are darker** (`--accent #2563eb`, hover `#1d4ed8`, active
  `#1e40af`, `--red #dc2626`). The light palette reused the dark-mode hues: white text on
  the `#4f9cf9` accent was 2.82:1 (and the hover went *lighter*, 2.34:1), red text on white
  3.35:1. Now primary buttons, the current page, `alert()` OK are 5.17:1 and red text
  4.83:1. The dark theme is unchanged. Green and amber are unchanged.
- **Controls share one size scale:** `<puredashboard-toggle>` and `<puredashboard-copy>`
  use the button type scale (13px, 15px at `lg`, was an inherited 14px) and corner
  (`--radius-sm`, was `--radius`), and the built-in `confirm()` / `prompt()` / `alert()`
  buttons take `<puredashboard-button>`'s height, type and corner (were 39px / 14px), so
  any mix of them lines up in one toolbar or footer. Message dialogs get a 320px minimum
  width; the circular `<puredashboard-progress>` read-out scales with the ring.
- **`<puredashboard-segmented>` segments are spaced apart** (`--pd-segmented-item-gap`,
  default `--sp-1` = 4px), so a hover fill and the selected thumb no longer butt against
  each other.

### Fixed
- **`drawer()` sticks to the edge it names.** A modal `<dialog>` has a UA `inset: 0`, so a
  right or bottom drawer was pinned to the left or top; the opposite inset is now reset.
- **The optional theme no longer restyles component fields.** `base.css` matched
  `input[type=…]` with more specificity than a component class (e.g. a rounded box inside
  `<puredashboard-number>`); those rules are wrapped in `:where()`.
- **`<puredashboard-upload>` gains `removeFile(id)`**, the name that cannot collide with the
  DOM's own `Element.remove()`. `remove(id)` keeps working, and the kept overload now
  discriminates on `arguments.length` rather than on the VALUE being `undefined` — the value
  test could not tell "no argument" from "an argument that is undefined", so
  `up.remove(sel?.id)` with nothing selected **detached the uploader from the page**, silently
  and with no error. That is the ordinary migration idiom, and it is measured. The other edges
  are pinned as they behave: `remove(null)`, `remove(0)` and a stale id are silent no-ops
  rather than detaching, because falling through to a detach would let one stale id destroy the
  whole component. A callback that forwards an index (`el.remove(i)`) therefore detaches
  nothing — `removeFile` exists so that ambiguity is avoidable.
  A miss no longer announces a change either: `removeFile(id)` with an id that matches nothing
  — and therefore `remove(null)`, `remove(0)` and a stale id — used to sync the form and emit
  `files` with the list untouched, waking any consumer listening on that event for nothing.
  A thumbnail whose `createObjectURL` failed transiently also recovers now: the reconnect
  re-mint keys on `isImage && !thumb` as well as on the revoked flag, where before a single
  failure left the item without a thumbnail for the element's life.
- **`<puredashboard-upload>.remove()` detaches the element again.** `remove(id)` drops a FILE —
  and `remove` is also `Element.prototype.remove()`, which this class was shadowing outright.
  So `uploadEl.remove()` was a no-op for the DOM, and that is a method the ENGINE calls:
  `Row.remove()` is `for (const n of this.nodes) n.remove()`, so a keyed row whose top-level
  node was an upload could never be dropped — measured, `[1,2,3] → [1,3]` left all three on
  screen while `repeat()` forgot about the ghost. `NodePart.replace` uses `n.remove()` the same
  way. Wrapping the element in any other node hid it, which is why it survived this long. The
  two contracts do not overlap, so both are kept: no argument detaches, an id drops that file.
  Pre-existing. A sweep of all 63 registered tags for methods shadowing the DOM prototype chain
  found this is the only one the engine calls — the 21 `focus` overrides forward to an inner
  control on purpose, and the four `title` props are a declared API choice.
- **A relocated `<puredashboard-lazy>` is printed again.** `PENDING` is the set the
  `beforeprint` hook walks to materialise everything still deferred; `disconnectedCallback`
  removes the element from it and `_placeholder()`, the only thing that adds, runs once behind
  `_inited`. So after a relocation the element was permanently absent from the print set —
  measured, an untouched block renders on `beforeprint` and a moved one stays a placeholder.
  Nothing else changed: `data-state` stayed `pending`, `_inited` stayed true and `renderNow()`
  still worked, which is why a sweep measuring those two saw nothing.
- **`<puredashboard-upload>` no longer leaks a thumbnail URL per file added while detached.**
  The "already-revoked" flag lived on the element, which stops being true of every item the moment
  one is added while disconnected: that item's thumb is live, and re-minting it on reconnect
  overwrote a URL nobody revoked. Measured — created 4, revoked 1, three live URLs for two
  items. The flag is now per item.
- **`<puredashboard-combobox>` no longer leaves a listener on `document` after it is removed.**
  Opening the popup registers a `pointerdown` handler on `document` for light-dismiss, and
  nothing took it back — removing an open combobox left it registered for the page's lifetime,
  holding a reference to the element and re-running `_close()` on every pointerdown. Measured:
  it still fired after `remove()`.

  This is the MIRROR of the relocation defects above rather than another instance of them:
  those tore something down and never restored it; this sets something up and never tears it
  down. It was found by sweeping the axis the relocation sweep does not cover — components with
  no `disconnectedCallback` at all. The teardown deliberately does not touch `_open`, because a
  relocation is a disconnect plus a reconnect and closing there would drop a popup the user
  still has open; the listener is re-registered on connect, and `_syncPopup()` already
  re-anchors the popup on every render.
- **Moving a `<puredashboard-tooltip>` no longer kills it outright.** Its listeners are removed
  in `disconnectedCallback`, and the method that wired them was guarded to run "exactly once
  across reconnects" — so after a relocation the tooltip was permanently dead. Measured: focus
  showed it before a move and did nothing after. Building the tip stays once-only; the wiring
  now runs on every connect (`addEventListener` de-dupes an identical triple, so a connect that
  did not follow a disconnect is a no-op). Nothing about this needs a reorder to reach it —
  wrapping the element in a new parent is enough.

  Its second half is the stranded tip: the panel is `position: fixed`, anchored once from
  `getBoundingClientRect`, and nothing hid it on disconnect, so a relocation left it at the old
  coordinates — measured at 331px away under `insertBefore` and 329px under an atomic move, so
  this predates the `moveBefore` work rather than being caused by it. On reconnect a showing tip
  is now re-anchored if its trigger still holds focus, and hidden if it does not: a tip showing
  for a reason that no longer exists should go, not follow.
- **Moving a `<puredashboard-upload>` no longer kills its thumbnails.** `disconnectedCallback`
  revokes every object URL, which is right for an element that is leaving — but a relocation
  is a disconnect plus a reconnect, so a keyed `repeat()` reorder (or a filter leaving
  survivors non-adjacent) ran both, and afterwards every `it.thumb` still pointed at a blob
  that had been revoked. Measured in Chrome, one image, one reorder:

      before   thumbnail OK -> BROKEN, url string unchanged (revoked, not replaced)
      after    thumbnail OK -> OK,     url replaced with a fresh one

  Nothing rebuilt them, and nothing reported it — the element re-rendered happily with an
  `<img src>` pointing at a dead URL. The `File` was never lost, so the URLs are now re-minted
  on reconnect. Identical on the version before the `moveBefore` work, so this was not caused
  by it: a custom element gets `disconnectedCallback` on both relocation paths. Found by an
  independent review as a code-reading hunch and confirmed by measurement here.

  This is the third component in the same shape — after `popover`/`popconfirm`, which leaned
  on the browser dropping a panel that left the document. The pattern worth naming: **a
  component that frees a resource in `disconnectedCallback` and does not restore it in
  `connectedCallback` is broken by relocation, not just by removal.** `tooltip` is the one
  still open.
- **Moving a `<puredashboard-markdown>` no longer re-parses it or rebuilds its DOM.**
  `connectedCallback` painted unconditionally, and re-parenting a node runs it again, so
  every move re-parsed the source and replaced the whole rendered subtree — for output that
  was byte-identical. Node identity, and anything an app had hung on those nodes, was lost
  for nothing; a keyed `repeat()` reorder paid it per row. A `_dirty` flag now separates
  "has a source" from "has painted that source", which `_set` could not: a `.value` set
  before the first connect needs painting and an already-painted element being moved does
  not, and both are `_set === true`. One rule holds everywhere now — only a source change
  repaints, and a move is not a source change. `_dirty` starts **true** so the first connect
  still normalises whatever it was given, including whitespace-only children, which
  otherwise never took the adopt branch and would have kept their raw text node.
  Consequence worth knowing: children you replace by hand now survive a move too, where a
  move used to silently repaint over them.
- **Moving a `<puredashboard-markdown>` no longer destroys the markdown it was given.**
  Only the *inline* form was affected — source passed as the element's children rather
  than through `.value`. Re-parenting a node is a remove plus an insert, so
  `connectedCallback` runs again; the inline fallback re-read `textContent`, which by then
  was the element's own rendered output. `# Heading` had become an `<h1>` whose text is
  `Heading`, so the hash was gone for good and sibling blocks came back welded into one
  paragraph — `<h1>Heading</h1><p>Paragraph.</p>` → `<p>HeadingParagraph.</p>`, and moving
  again could not recover it. The source is now adopted once. Reported against a keyed
  `repeat()` reorder, but it needed neither: any re-parent did it, including wrapping the
  element in a new node. A sweep of all 63 registered tags found no other component whose
  content changes on a move. `.value`-sourced markdown was never affected.
- **A wrapping `<label>` no longer names the WRONG control.** Every form-associated
  component mirrors a wrapping `<label>` onto its inner control as `aria-labelledby`,
  stamping that label with an id when it has none. The id came from a `let labelId = 0`
  **in each component file** — twelve separate module scopes sharing one `pd-label-`
  prefix — so the first `<label>` around a `<puredashboard-select>` and the first around
  a `<puredashboard-input>` were both `pd-label-1`. `getElementById` returns whichever
  comes first in the DOM, so on a form holding two different components the second one
  announced the first one's name; and since `aria-labelledby` outranks `aria-label`, the
  author could not override it from outside. Found in a search form whose "Agent" field
  called itself "Project". The counter now lives once, in `reactive.js`, as the exported
  `labelIdFor(node)` — the module every one of these components already imports. Affects
  `input`, `textarea`, `number`, `select`, `combobox`, `checkbox`, `switch`, `slider`,
  `date`, `time`, `color`, `upload`. `test/a11y-names.test.mjs` now mounts one of each on
  ONE page and asserts every label id resolves to its own component (22 failures before
  the fix — the bug is invisible to any test that mounts a single component).
  `labelIdFor` also skips ids the **embedding page** already holds: `pd-label-<n>` is not
  reserved for us, and an author element sitting on one produced the same wrong name from
  outside the library.
- **Accessible names now reach the right element (library-wide).** A custom-element host
  carries no role, so an `aria-label` put on it was silently dropped — and several
  components additionally **deleted** the author's value on every render, overwriting it
  with their own `LABELS` default. Found while building an icon-only menu trigger
  (`<puredashboard-button>` + `icon`), then audited across every component:
  - **Mirrored onto the inner native control** (so a screen reader announces it):
    `button` (inner `<button>`/`<a>`), `input`, `textarea`, `number`, `select`,
    `combobox`, `checkbox`, `switch`, `slider`, `date`, `time`, `color`, `upload`.
    These also mirror `aria-labelledby` **and any `<label>` associated with the host**
    (wrapping it, or `label[for]`) — previously a wrapping `<label>` named the
    form-associated host and never reached the control inside it.
  - **Applied to the role-bearing root, overriding the built-in name**: `rate`,
    `progress`, `tabs`, `breadcrumb`, `pagination`, `nav`, `splitter`, `steps`,
    `timeline`, `list`, `alert`, `table`, `collapse`, `badge`.
  - **No longer clobbered on the host** (these carry their role on the host):
    `spinner`, `skeleton`, `avatar`, `divider` — a component default now only fills in
    when the author set no name, and only the component's own value is ever replaced.
  - `tree`, `segmented`, `radio-group`, `menubar`, `card`, `grid` already behaved; they
    are pinned by the new cross-cutting suite `test/a11y-names.test.mjs` (62 assertions)
    plus `test/a11y-names-harness.html` for the computed names in a real browser.
- **Router** (`router.js`): a malformed `%`-escape in a route param (e.g. `#/x/%`) no
  longer throws an uncaught `URIError` that wedged `render()` — it falls back to the raw
  capture.
- **`<puredashboard-combobox allowCustom>` no longer drops typed free text.** Closing the
  list by an outside click or Escape redrew the box from the old value, so the text was
  lost; it is now committed (an exact label match commits that option, otherwise the text
  itself, with `change`). Reopening over free text starts from it instead of an empty
  box. Without `allowCustom` nothing changes: those closes still revert. Upstreamed from
  model-gateway (GW-160).
- **`<puredashboard-tabs>` no longer drops keyboard focus.** The tab buttons re-render on
  every change, so after a click or one ArrowLeft/ArrowRight/Home/End the focused button
  was replaced and focus fell to `<body>` — a second arrow key did nothing. When focus was
  inside the tab list, the newly selected tab is focused after the render; focus outside
  the tabs is never moved. Upstreamed from model-gateway (GW-161).
- **`<puredashboard-alert hidden>` now hides.** The host's `display: block` overrode the
  user-agent `[hidden]` rule, so a hidden alert stayed visible. Upstreamed from
  model-gateway (GW-161).
- **Router: an aborted view transition is no longer an unhandled rejection.** The
  `ViewTransition` returned by `document.startViewTransition` was dropped, so when the
  browser aborted it (viewport resized mid-transition, a newer navigation) its promises
  rejected unhandled and an `InvalidStateError` / `AbortError` showed in the console
  although nothing was wrong. The three promises are now handled; if the browser dropped
  the transition before calling the DOM update, the router runs it itself — unless a
  newer navigation has started since. An error thrown by the page's own mount still
  surfaces, once (it was reported three times). Upstreamed from model-gateway (GW-166).
- **Icon-only `<puredashboard-button>` icons are centred again.** The empty label slot was
  still a flex item, so the gap before it pushed the icon left by half a gap (4px) — most
  visible in a `shape="circle"` button. With an icon and no label content (whitespace
  aside) the inner element gets `puredashboard-button__el--icon-only` and the slot is
  hidden.
- **`<puredashboard-tabs>` hover background keeps square bottom corners.** With the
  optional theme, `button` gets `border-radius` and a `:hover` background, so a hovered
  tab showed a fully rounded pill floating above the underline. Tabs now round only their
  top corners (`--pd-tabs-radius`, default `--radius-sm`); the bottom corners are 0, so
  the hover/focus background sits on the list's bottom border.
- **`<puredashboard-segmented block>` fills its container again.** The host stayed
  `inline-block`, so the 100%-wide track sized to its own content and the equal-width
  segments were squeezed to their minimum ("We…", "Mo…"). `block` now also puts
  `puredashboard-segmented--block` on the host, which makes it `display: block` — the
  same pattern as `<puredashboard-button block>`.
- **Interaction fixes across controls** (found by a full gallery review in both themes, all
  measured in Chromium): `<puredashboard-tabs>` has its own hover fill, in button and link
  mode alike and never on a disabled tab (it came only from the optional theme before);
  `<puredashboard-table>` pager buttons no longer light up while disabled, and the
  rows-per-page select always offers the current `pageSize` (it showed blank for a size
  outside `pageSizes`); `<puredashboard-combobox>` options get a hover fill under the mouse;
  `<puredashboard-menu>` check/radio slots are as wide as the icon slot, so labels line up;
  `<puredashboard-date>` / `<puredashboard-datetime>` follow the page's colour scheme instead
  of the OS (a dark-OS user on the light theme got a white calendar icon on a white field).
- **Overlays:** `<puredashboard-tooltip>` bubbles are styled again — the `--pd-tooltip-*`
  knobs were declared on a `.puredashboard-tooltip` class the host never carries, so the
  bubble rendered as bare text; they now sit on the tag. `dialog()` primary / danger
  buttons keep their fill on hover (the generic hover repainted them, leaving dark or white
  text on a near-page background, ~1.1:1); the close × has a square hit box.
- **Layout and alignment:** `<puredashboard-titlebar>` window controls are square (the
  hover fill had rounded corners floating above the bar's edge) and the macOS trailing
  toolbar keeps an 8px edge gap; the `<puredashboard-sider>` collapse trigger is square and
  does not shift on press; vertical attached `<puredashboard-toggle-group>` rounds exactly
  its outer corners; the alternate `<puredashboard-timeline>` keeps left-side entries on
  their dot's row; stacked line `<puredashboard-progress>` bars end at the same x with a
  right-aligned read-out; the `<puredashboard-statistic>` loading block is one value line
  tall (the card no longer jumps when data arrives); the `<puredashboard-slider>` value
  bubble holds 3 digits (the track no longer jumps at 9→10); the dark-theme
  `<puredashboard-segmented>` thumb is raised above the track instead of sinking below it.
- **Contrast:** coloured `<puredashboard-tag>` text is mixed toward the text colour
  (light theme was 2.3–2.9:1, now 4.7–5.7:1); `<puredashboard-badge>` success / warning
  use dark digits (white was ~2.5:1, now ~7.5:1) and a standalone dot is centred on the
  line; `<puredashboard-descriptions>` terms use the muted colour (≈3–3.6:1, now ≈6:1);
  `<puredashboard-rate>` empty stars are visible (≈1.3:1, now 3.8–4.7:1); the
  `<puredashboard-switch>` knob is light in both themes (the off knob was 1.55:1 on its
  track in dark); `<puredashboard-skeleton>` blocks are tinted from the text colour so they
  show on the theme panels; an invalid `<puredashboard-checkbox>` gets one red ring hugging
  the box instead of a second ring outside it.
- **`.puredashboard-dialog__button` works outside a dialog.** Its colour tokens were
  declared only on `.puredashboard-dialog`, so a primary dialog button used elsewhere (the
  gallery's "Open dialog" trigger, an app's own footer) had no `--pd-accent-ink` and took
  the inherited text colour — dark text on the accent fill in the light theme. The tokens
  are now declared on the button class as well.

### Docs
- **A source file git would call binary now fails the suite.** `test/no-binary-sources.test.mjs`
  scans `src/`, `test/` and `tools/` for a NUL in the first 8000 bytes — git's own rule for
  classifying a blob as binary, after which `git log -p` and `git blame` show nobody its
  diffs. Two such files shipped here and nothing in this repo could have said so; the
  consuming app that found the first suggested making the check a test rather than a memory,
  and it is worth more here than there because they vendor the output. Verified against the
  tree before the fix: it names both offenders with their byte offsets.
- **Corrected what a keyed `repeat()` row keeps.** `repeat()`'s own comment claimed rows
  whose key persists keep "any focus/scroll inside". True of a row left where it is, false
  of one the reconciler RELOCATES: relocation runs through `insertBefore`, a remove plus an
  insert, so focus is lost, an inner scroll container resets to 0, and a custom element in
  the row is disconnected and reconnected. (Selection offsets survive — it is the focus
  that goes.) And which rows get relocated is a property of the diff, not of what you
  called the update: reversing `[1,2,3]` relocates the focused row, rotating it to
  `[2,3,1]` does not, and a removal leaving survivors non-adjacent (`[1,2,3,4,5]` →
  `[1,3,5]`) relocates rows just as a reorder does. That is the trap: node identity is the
  metric anyone checks first and it comes back clean either way. Restated in `reactive.js`
  and `_agents.md`; `test/reactive.test.mjs` pins the coupling — a row that was relocated
  is a row that lost focus — across five diff shapes, rather than any one permutation.
- `Row.moveBefore` is ours and built on `insertBefore`; it is not the native `moveBefore()`
  whose name it shares. That one is on **`Element`**, not `Node` — called as
  `parent.moveBefore(node, ref)`, detected as `"moveBefore" in Element.prototype`. Noted in
  place, with what adopting it would and would not buy: it preserves focus and inner
  scroll, but it is Chrome/Edge 133+ and Firefox 144+ with no Safari, and it only skips
  disconnected/connectedCallback for custom elements that opt in via
  `connectedMoveCallback()`.
- **The parts engine is now documented in the file that SHIPS.** `repeat()` and
  `renderResult()` are exported and work on any container — no `Reactive` subclass
  needed — but `_agents.md` never mentioned either, scoped authoring out ("only relevant
  if you EXTEND the library"), and pointed five times, across four files, into `docs/`,
  which does not ship. A consuming app that vendored `src/` therefore had no way to reach
  the answer, and one reached for hand-built DOM plus its own scroll anchoring instead. New
  recipe *Your app renders its own views*, and a header note saying `docs/…` means the
  source repo.
- **Documented the half of in-place diffing that existed nowhere: template identity.** A
  binding whose value is unchanged writes nothing (so a `.value` binding does not clobber
  half-typed text) — that half `docs/ARCHITECTURE.md` already stated, as "a no-op when
  unchanged". What it never said is the consequence: the thing that *does* destroy an input
  is switching template identity, because `${cond ? html`…` : html`…`}` is two `strings`
  arrays and flipping it replaces the nodes. `test/reactive.test.mjs` now pins both
  directions (9 assertions), including that the rebuild really does lose the text, so the
  failure mode cannot drift into looking safe.
- Document the trust boundary (component props are trusted author config;
  `accept`/`maxSize` are UX hints — validate on the server) in `_agents.md` / `upload.js`.

## [0.1.0] - 2026-06-26

First public release — extracted into a standalone, zero-dependency, no-build library.

### Added
- **Template engine** (`reactive.js`): a lit-html-style parts engine that diffs the DOM
  in place (so `<input>` focus/caret/scroll survive re-renders), the `repeat()` keyed-list
  directive, `renderResult`, and the `Reactive` custom-element base. No `eval`/`new Function`.
- **String templating** (`html.js`): escaped `html`, plus `raw`, `icon`, `escapeHTML`.
- **Components**
  - `<puredashboard-table>` — sortable columns, filter, pagination + rows-per-page,
    row selection with a bulk-action bar, per-row actions.
  - `<puredashboard-upload>` — drag-and-drop, thumbnails, per-file progress, native
    multipart form submit; plus `uploadFile()`.
  - `<puredashboard-markdown>` — XSS-safe Markdown rendered `textContent`-only with an
    href whitelist; plus `parseMarkdown` / `renderMarkdown`.
- **Imperative overlays** — `dialog` / `drawer` / `alert` / `confirm` / `prompt`,
  `menu()`, and `toast` (+ `.success/.error/.warn/.info`), all on the native top layer.
- **Router** (`router.js`) — hash or History API modes, params, catch-all 404,
  lazy-loaded pages, layouts, and guards.
- **Optional theme** (`src/theme/`) — `tokens.css` (light/dark palette), `base.css`
  (form controls), `shell.css` (dashboard frame), and `dashboard.css` (all-in-one).
  Dark by default, light via `prefers-color-scheme`, forceable with `data-theme`.
- **Docs & tooling** — README, `docs/ARCHITECTURE.md`, `docs/USAGE.md`,
  `docs/DEVELOPMENT.md`; jsdom test suite run in Docker (`make -C test`); a browser
  showcase/demo harness under `test/`.

### Changed
- Toasts now use the elevated `--panel` surface (consistent with `menu` / `dialog`), so
  they read as crisp cards instead of relying on a low-contrast background.

[Unreleased]: https://github.com/madnh/puredashboard/compare/v0.8.0...HEAD
[0.8.0]: https://github.com/madnh/puredashboard/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/madnh/puredashboard/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/madnh/puredashboard/compare/v0.5.1...v0.6.0
[0.5.1]: https://github.com/madnh/puredashboard/compare/v0.5.0...v0.5.1
[0.5.0]: https://github.com/madnh/puredashboard/compare/v0.4.2...v0.5.0
[0.4.2]: https://github.com/madnh/puredashboard/compare/v0.4.1...v0.4.2
[0.4.1]: https://github.com/madnh/puredashboard/compare/v0.4.0...v0.4.1
[0.4.0]: https://github.com/madnh/puredashboard/compare/v0.3.2...v0.4.0
[0.3.2]: https://github.com/madnh/puredashboard/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/madnh/puredashboard/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/madnh/puredashboard/compare/v0.2.1...v0.3.0
[0.2.1]: https://github.com/madnh/puredashboard/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/madnh/puredashboard/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/madnh/puredashboard/releases/tag/v0.1.0
