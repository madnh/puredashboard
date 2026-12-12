# Theming PureDashboard — guide for AI agents

Read this when a person asks you to restyle the dashboard: "make it look like macOS",
"GitHub colours", "a purple accent", "more compact", "rounder", "flat, no shadows". It ships
next to `_agents.md` (the `_` keeps it out of a `go:embed` binary).

**A theme is one CSS file that sets tokens.** Nothing else: no component selectors, no
`!important`, no media queries, no JavaScript. Every component reads these custom
properties, so setting them restyles everything at once.

```css
/* my-theme.css — loaded AFTER theme/tokens.css */
:root {                                   /* or [data-skin="acme"] — see "Scope" */
  --accent: light-dark(#7c3aed, #a78bfa);
  --accent-ink: light-dark(#ffffff, #1e1033);
  --radius: 12px;
  --radius-control: 999px;
}
```

## Rules

1. **Tokens only.** Set custom properties on `:root` or on `[data-skin="<name>"]`. Never
   write `puredashboard-button { … }` or `.puredashboard-table__th { … }` in a theme: those
   class names are internal and the tokens already reach them. (Page scrollbars are the
   one exception — no component owns them.)
2. **Light and dark in one declaration.** A colour that differs per mode is
   `light-dark(<light>, <dark>)`. Never a `@media (prefers-color-scheme)` block and never a
   second `[data-theme="dark"]` block — `tokens.css` sets `color-scheme` from
   `<html data-theme>` (or the OS) and `light-dark()` follows it. A value without
   `light-dark()` applies in both modes. (Needs a 2024 browser: Chrome/Edge 123,
   Safari 17.5, Firefox 120.)
3. **Contrast.** In BOTH modes: `--text` on `--bg` / `--panel` / `--panel-2` and `--muted`
   on `--panel` ≥ 4.5:1; `--accent-ink` on `--accent` ≥ 4.5:1; `--accent` on `--panel` ≥ 3:1;
   `--danger-ink` / `--success-ink` / `--warning-ink` on `--red` / `--green` / `--amber`
   ≥ 4.5:1. Brand colours often fail the ink pair (Apple's `#007aff` with white is 4.0:1,
   Ant's `#1677ff` 4.1:1): darken the fill one step, or use a dark ink. Prefer ONE ink per
   mode across accent and status fills (white on all the light-mode fills, say): a dark
   ink on a mid-tone green next to white on red reads as a mistake. A light fill that
   cannot carry white (a yellow warning) is the usual exception. Write colours you
   check as hex or `rgb()` inside `light-dark()`; `test/presets.test.mjs` computes these
   ratios for every shipped preset.
4. **Load order.** `tokens.css` first, then the theme. Same specificity, later wins. (The
   reduced-motion block in `tokens.css` is stronger on purpose: a theme may set
   `--duration-*` and users who ask the OS for less motion still get 0ms.)

## Scope

- `:root { … }` — the app has one look. Simplest.
- `[data-skin="acme"] { … }` + `<html data-skin="acme">` — a named, switchable look (this
  is how the presets ship). Put `data-skin` on `<html>`: tokens that are built from other
  tokens (`--focus-ring` from `--focus-color`, `--danger-bg` from `--red`, `--sidebar-bg`
  from `--panel`) are resolved on the element that declares them, which is `<html>`.
- Any subtree (`.card-dense { --radius: 4px }`) also works for the base tokens and the
  optional knobs below, because components read them where they are used.

## The tokens

Defined in `theme/tokens.css` (read it for the exact default values).

| Group | Tokens | Notes |
|---|---|---|
| Surfaces | `--bg` (page), `--panel` (cards, fields), `--panel-2`, `--panel-3` (hover / pressed / subtle fills) | per mode |
| Lines | `--border`, `--border-2` (hover, stronger) | per mode |
| Text | `--text`, `--muted` (secondary, must stay readable), `--faint` (placeholder, decoration) | per mode |
| Accent | `--accent`, `--accent-hover`, `--accent-active`, `--accent-ink` (text on an accent fill) | links, primary buttons, selection |
| Status | `--red` (`--danger`), `--green`, `--amber`, `--teal`, `--purple`; `--danger-ink`, `--success-ink`, `--warning-ink` | `--danger-bg` / `--success-bg` / `--warning-bg` / `--info-bg` are derived 12% tints |
| Sidebar | `--sidebar-bg`, `--sidebar-text`, `--sidebar-muted`, `--sidebar-border`, `--sidebar-hover`, `--sidebar-active` | default to the page surfaces |
| Focus | `--focus-color`, `--ring-width`; `--focus-ring` (box-shadow, built from the two) | set `--focus-ring` yourself for a multi-stroke ring |
| Shape | `--radius-sm`, `--radius`, `--radius-lg`, `--radius-full` | |
| Space | `--sp-1` … `--sp-8` (4px steps) | |
| Type | `--sans`, `--mono`, `--font-size-xs` … `--font-size-xl` (`--font-size-md` = body), `--line-tight`, `--line-normal`, `--weight-medium`, `--weight-semibold` | |
| Density | `--control-height-sm/md/lg`, `--control-pad-x`; `[data-density="compact"]` on any subtree | |
| Elevation | `--shadow-1` (cards), `--shadow-2` (popovers), `--shadow-3`, `--shadow-overlay` (dialogs, toasts, menus) | per mode |
| Motion | `--duration-fast/base/slow`, `--ease-standard`, `--ease-emphasized` | collapse to 0 under reduced motion |

### Optional knobs (unset by default)

Each falls back to what the component did before, so set only what the style needs.

| Knob | Default | Reaches |
|---|---|---|
| `--border-width` | 1px | outline of controls and surfaces |
| `--separator-width` | 1px | one-side rules: header, sider, table rows, card/dialog/list head + foot, tabs, divider |
| `--radius-control` | `--radius-sm` | input, select, textarea, date/time, number, combobox, button, toggle, pagination, segmented |
| `--radius-surface` | `--radius` | card, table, list, alert, collapse, descriptions, upload |
| `--radius-overlay` | `--radius` | dialog, popover, menu, popconfirm, toast, combobox list |
| `--control-bg` | `--panel` | text fields |
| `--control-border` | `--border` | text fields + buttons (`transparent` = filled style) |
| `--control-border-bottom` | `--control-border` | a stronger bottom edge on text fields (Fluent) |
| `--control-shadow` | none | text fields + default/primary buttons |
| `--button-bg` | `--panel-2` | default button fill |
| `--button-weight` | 500 (primary: 600) | text weight of every button (Bootstrap: 400) |
| `--button-transform` | none | `uppercase` for editorial buttons (shadcn Sera) |
| `--button-tracking` | normal | letter spacing of button text |
| `--heading-weight` | 600 (h1–h3: bold) | card, dialog, list, alert, result, popconfirm titles |
| `--heading-tracking` | -0.01em (h1–h3), normal (titles) | h1–h3 and the component titles above |
| `--heading-transform` | none | `uppercase` headings: h1–h3 and the component titles |
| `--overline-transform` | uppercase (table heads), none (nav, menu labels) | small section labels |
| `--overline-tracking` | .04em / .02em | same |
| `--overline-size` | `--font-size-xs` (menu: `-sm`) | same |
| `--header-bg` | `--panel` | header, titlebar |
| `--header-backdrop` / `--sidebar-backdrop` | none | `backdrop-filter` of header + titlebar / sider (translucent chrome) |
| `--backdrop-color` | rgba(0,0,0,.5) | behind a modal dialog |

A `backdrop-filter` other than `none` makes that element the containing block of
`position: fixed` descendants. The library's overlays use the top layer and are not
affected; an app's own fixed element inside the sider would be.

## From a style to tokens

Decide each axis, then write only the tokens that differ from the default.

| Axis | Tokens | Examples |
|---|---|---|
| Palette | surfaces, lines, text, accent, status, inks | neutral greys; tinted surfaces (Material); pure black dark mode |
| Corners | `--radius-*`, `--radius-control/surface/overlay` | 4px controls in 8px surfaces (Fluent); pill controls (Material); 6px everywhere (Primer) |
| Density | `--control-height-*`, `--control-pad-x`, `--font-size-md` | compact 28px (macOS); 32px + 14px body (Fluent, Primer, Ant) |
| Lines | `--border-width`, `--separator-width`, `--control-border*` | hairlines 0.5px (macOS); filled borderless fields (Material) |
| Depth | `--shadow-*`, `--control-shadow` | flat (Primer); layered soft (Ant); tonal (Material) |
| Type | `--sans`, `--heading-*`, `--overline-*` | system UI font; no uppercase labels (Primer, Ant) |
| Chrome | `--sidebar-*`, `--header-bg`, `--*-backdrop` | translucent blurred bars (macOS vibrancy, Fluent Mica) |
| Focus | `--focus-color`, `--ring-width`, `--focus-ring` | soft glow (default); two solid strokes (Fluent) |

Only use fonts the person already has: name them in `--sans` with fallbacks, never load a
web font from a CDN.

## Examples: the shipped presets

`theme/presets/*.css` — each is a complete, checked theme. Copy the nearest one and edit.

| File | Look | Shows |
|---|---|---|
| `neutral.css` | shadcn/ui zinc | near-black primary with light ink; quiet shadows |
| `macos.css` | macOS | hairlines, compact controls, vibrancy, page scrollbars (the one non-token rule) |
| `windows.css` | Fluent 2 / Windows 11 | `--control-border-bottom`, two-stroke `--focus-ring`, Mica chrome, dark ink on a light dark-mode accent |
| `github.css` | Primer | 6px corners, flat, no uppercase labels |
| `material.css` | Material 3 | tonal surfaces, filled pill fields, 28px dialog corners |
| `ant.css` | Ant Design 5 | layered overlay shadows; brand blue darkened for 4.5:1 |
| `bootstrap.css` | Bootstrap 5.3 | 16px body and 38px controls; wide 4px focus glow; yellow warning with dark ink |
| `shadcn-vega.css` | shadcn/ui Vega | the classic look: 36px controls, 8px / 14px corners, hairlines, shadow-xs |
| `shadcn-nova.css` | shadcn/ui Nova | compact Vega: 32px controls, no card shadow |
| `shadcn-maia.css` | shadcn/ui Maia | pill controls on a light fill, 18px cards, deep overlay shadow |
| `shadcn-lyra.css` | shadcn/ui Lyra | square corners, monospace `--sans`, 1px focus ring |
| `shadcn-mira.css` | shadcn/ui Mira | dense: 28px controls, 12px text, 2px focus ring |
| `shadcn-luma.css` | shadcn/ui Luma | borderless filled pills, 26px cards with soft elevation |
| `shadcn-sera.css` | shadcn/ui Sera | underline-only fields (`--control-border-bottom`), uppercase tracked buttons and titles |
| `shadcn-rhea.css` | shadcn/ui Rhea | compact Luma: 32px controls, 18px corners |

Use one: `<html data-skin="github">` + `theme/tokens.css` + `theme/presets/github.css`.
Names describe a style; the presets are inspired by these systems, not copies or products
of their owners. Do not add logos or trademarks to a theme.

## The builder (for people)

`tools/theme-builder/` in the repository (not in `src/`, so it may be absent from a copy)
is a page that edits the same file with a live preview and the contrast checks above. If the
person wants to fine-tune by eye, point them there: they paste your file, adjust it, export
it. It keeps every line it did not change, so your comments survive.

## Checklist before you hand a theme back

- [ ] Only custom properties, on `:root` or `[data-skin="…"]`.
- [ ] Every per-mode colour is `light-dark(<light>, <dark>)`; no media query, no
      `[data-theme]` block.
- [ ] The contrast pairs above hold in light AND dark (compute them, do not eyeball).
- [ ] Loaded after `tokens.css`.
- [ ] Looked at it in a browser, both modes (`<html data-theme="light|dark">`).
