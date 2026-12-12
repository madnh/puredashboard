// The tokens the builder offers, grouped the way src/_theming.md describes them.
// kind: "color" (per mode — two swatches + the raw value), "text" (any CSS value),
//       "select" (a fixed list).
// fallback: shown when the token is unset (the optional knobs are not declared anywhere).
// inkOn: this colour is text on that fill — gets an "Auto" ink button.
// derive: the accent row — gets "Derive" (hover, pressed, ink from the accent).

const c = (name, hint, extra) => ({ name, kind: "color", hint, ...extra });
const t = (name, hint, extra) => ({ name, kind: "text", hint, ...extra });
const s = (name, hint, options, extra) => ({ name, kind: "select", hint, options, ...extra });

export const GROUPS = [
  { title: "Accent & focus", tokens: [
    c("--accent", "Links, primary buttons, selection", { derive: true }),
    c("--accent-hover", "Accent under the pointer"),
    c("--accent-active", "Accent while pressed"),
    c("--accent-ink", "Text on an accent fill", { inkOn: "--accent" }),
    c("--focus-color", "Focus ring colour"),
    t("--ring-width", "Focus ring width"),
    t("--focus-ring", "The whole ring (box-shadow) — for multi-stroke rings"),
  ] },
  { title: "Surfaces & lines", tokens: [
    c("--bg", "Page background"),
    c("--panel", "Cards, fields, menus"),
    c("--panel-2", "Hover fill, default button"),
    c("--panel-3", "Pressed / subtle fill"),
    c("--border", "Lines"),
    c("--border-2", "Stronger lines, hover"),
  ] },
  { title: "Text", tokens: [
    c("--text", "Body text"),
    c("--muted", "Secondary text — must stay readable"),
    c("--faint", "Placeholders, decoration"),
  ] },
  { title: "Status", tokens: [
    c("--red", "Danger"),
    c("--danger-ink", "Text on red", { inkOn: "--red" }),
    c("--green", "Success"),
    c("--success-ink", "Text on green", { inkOn: "--green" }),
    c("--amber", "Warning"),
    c("--warning-ink", "Text on amber", { inkOn: "--amber" }),
    c("--teal", "Chart / info accent"),
    c("--purple", "Chart / brand accent"),
  ] },
  { title: "Sidebar & header", tokens: [
    c("--sidebar-bg", "Sider background"),
    c("--sidebar-text", "Sider text"),
    c("--sidebar-muted", "Sider secondary text"),
    c("--sidebar-border", "Sider edge"),
    c("--sidebar-hover", "Nav row under the pointer"),
    c("--sidebar-active", "Current nav row"),
    c("--header-bg", "Header and titlebar", { fallback: "var(--panel)" }),
    t("--sidebar-backdrop", "backdrop-filter of the sider (translucent chrome)", { fallback: "none" }),
    t("--header-backdrop", "backdrop-filter of header + titlebar", { fallback: "none" }),
    c("--backdrop-color", "Behind a modal dialog", { fallback: "rgba(0, 0, 0, .5)" }),
  ] },
  { title: "Controls", tokens: [
    c("--control-bg", "Text field fill", { fallback: "var(--panel)" }),
    c("--control-border", "Field + button outline (transparent = filled style)", { fallback: "var(--border)" }),
    c("--control-border-bottom", "Stronger bottom edge of fields", { fallback: "var(--control-border, var(--border))" }),
    t("--control-shadow", "Shadow of fields and buttons", { fallback: "none" }),
    c("--button-bg", "Default button fill", { fallback: "var(--panel-2)" }),
    s("--button-weight", "Text weight of every button", ["400", "500", "600", "700"], { fallback: "500 (primary 600)" }),
    s("--button-transform", "Button text case", ["none", "uppercase", "capitalize"], { fallback: "none" }),
    t("--button-tracking", "Letter spacing of button text", { fallback: "normal" }),
  ] },
  { title: "Type", tokens: [
    t("--sans", "UI font stack — fonts the reader already has"),
    t("--mono", "Code font stack"),
    t("--font-size-md", "Body size of the components"),
    t("--font-size-xs", "Smallest text"),
    t("--font-size-sm", "Small text"),
    t("--font-size-lg", "Large text"),
    t("--font-size-xl", "Titles"),
    s("--heading-weight", "Card, dialog, list titles", ["400", "500", "600", "700", "800"], { fallback: "600" }),
    t("--heading-tracking", "Letter spacing of h1–h3 and component titles", { fallback: "-0.01em / normal" }),
    s("--heading-transform", "Case of h1–h3 and component titles", ["none", "uppercase", "capitalize"], { fallback: "none" }),
    s("--overline-transform", "Small section labels (table heads, nav headings)", ["none", "uppercase", "capitalize"], { fallback: "uppercase (table) / none" }),
    t("--overline-tracking", "Letter spacing of those labels", { fallback: ".04em / .02em" }),
    t("--overline-size", "Size of those labels", { fallback: "var(--font-size-xs)" }),
  ] },
  { title: "Shape", tokens: [
    t("--radius-sm", "Small corner: tags, checkboxes; buttons and fields unless --radius-control is set"),
    t("--radius", "Corner: cards and dialogs unless --radius-surface / --radius-overlay is set"),
    t("--radius-lg", "Large corner: no component reads it; for your own CSS"),
    t("--radius-control", "Fields, buttons, toggles", { fallback: "var(--radius-sm)" }),
    t("--radius-surface", "Cards, tables, alerts", { fallback: "var(--radius)" }),
    t("--radius-overlay", "Dialogs, menus, popovers, toasts", { fallback: "var(--radius)" }),
    t("--border-width", "Outline of controls and surfaces", { fallback: "1px" }),
    t("--separator-width", "One-side rules: header, sider, rows", { fallback: "1px" }),
  ] },
  { title: "Density", tokens: [
    t("--control-height-sm", "Small control height"),
    t("--control-height-md", "Control height"),
    t("--control-height-lg", "Large control height"),
    t("--control-pad-x", "Horizontal padding in controls"),
  ] },
  { title: "Elevation", tokens: [
    t("--shadow-1", "Cards"),
    t("--shadow-2", "Popovers"),
    t("--shadow-3", "Large overlays"),
    t("--shadow-overlay", "Dialogs, toasts, menus"),
  ] },
  { title: "Motion", tokens: [
    t("--duration-fast", "Hover, press"),
    t("--duration-base", "Open, close"),
    t("--duration-slow", "Large movements"),
    t("--ease-standard", "Default easing"),
    t("--ease-emphasized", "Entering elements"),
  ] },
];

// Contrast pairs — the same list test/presets.test.mjs enforces for shipped presets.
// [foreground, background, minimum]
export const PAIRS = [
  ["--text", "--bg", 4.5],
  ["--text", "--panel", 4.5],
  ["--text", "--panel-2", 4.5],
  ["--muted", "--panel", 4.5],
  ["--accent-ink", "--accent", 4.5],
  ["--accent", "--panel", 3],
  ["--danger-ink", "--red", 4.5],
  ["--success-ink", "--green", 4.5],
  ["--warning-ink", "--amber", 4.5],
  ["--sidebar-text", "--sidebar-bg", 4.5],
];

export const PRESETS = [
  { value: "", label: "Default (no preset)" },
  { value: "neutral", label: "neutral — shadcn/ui zinc" },
  { value: "macos", label: "macos — macOS" },
  { value: "windows", label: "windows — Fluent 2" },
  { value: "github", label: "github — Primer" },
  { value: "material", label: "material — Material 3" },
  { value: "ant", label: "ant — Ant Design 5" },
  { value: "bootstrap", label: "bootstrap — Bootstrap 5.3" },
  { value: "shadcn-vega", label: "shadcn-vega — shadcn/ui Vega" },
  { value: "shadcn-nova", label: "shadcn-nova — shadcn/ui Nova" },
  { value: "shadcn-maia", label: "shadcn-maia — shadcn/ui Maia" },
  { value: "shadcn-lyra", label: "shadcn-lyra — shadcn/ui Lyra" },
  { value: "shadcn-mira", label: "shadcn-mira — shadcn/ui Mira" },
  { value: "shadcn-luma", label: "shadcn-luma — shadcn/ui Luma" },
  { value: "shadcn-sera", label: "shadcn-sera — shadcn/ui Sera" },
  { value: "shadcn-rhea", label: "shadcn-rhea — shadcn/ui Rhea" },
];
