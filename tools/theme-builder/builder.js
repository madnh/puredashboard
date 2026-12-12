// PureDashboard theme builder (dev-only; see README.md).
//
// State is the theme file as TEXT (`src`) plus the text it was loaded from (`origin`).
// Every control writes through theme-css.js `setToken`, which splices one declaration, so
// whatever the builder does not touch is exported byte for byte. The preview is an iframe
// (the component sampler or test/dashboard.html) that adopts `src` as a constructed
// stylesheet — the exact file you export, nothing more.
import "../../src/layout.js"; import "../../src/select.js"; import "../../src/input.js";
import "../../src/segmented.js"; import "../../src/button.js"; import "../../src/copy.js";
import "../../src/color.js";
import { Reactive, html, repeat } from "../../src/reactive.js";
import { dialog } from "../../src/dialog.js";
import { toast } from "../../src/toast.js";
import {
  mainRule, tokens, setToken, setScope, lightDark, joinLightDark,
  rgbToHex, contrast, over, deriveAccent, bestInk, encodeState, decodeState,
} from "./theme-css.js";
import { GROUPS, PAIRS, PRESETS } from "./schema.js";

const ALL = GROUPS.flatMap((g) => g.tokens);
const VIEWS = { components: "preview.html", dashboard: "../../test/dashboard.html" };
const presetURL = (name) => new URL(`../../src/theme/presets/${name}.css`, import.meta.url);

// ---- state -------------------------------------------------------------------------

const state = { src: "", origin: "", mode: "light", view: "components", from: "" };

// ---- colour reading (resolved by the browser, in the preview) -----------------------

const canvas = document.createElement("canvas");
canvas.width = canvas.height = 1;
const ctx2d = canvas.getContext("2d", { willReadFrequently: true });

// Any CSS colour string the browser computed → [r, g, b, a(0–1)]. Computed colours are
// `rgb[a](…)` or `color(srgb …)` (color-mix) — read exactly; anything else (oklch, lab)
// goes through a canvas, which may round a translucent colour.
function toRGBA(str) {
  let m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/.exec(str);
  if (m) return [+m[1], +m[2], +m[3], alpha(m[4])];
  m = /^color\(srgb\s+([-\d.e]+)\s+([-\d.e]+)\s+([-\d.e]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/.exec(str);
  if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, alpha(m[4])].map((v, i) => (i < 3 ? Math.min(255, Math.max(0, v)) : v));
  ctx2d.clearRect(0, 0, 1, 1);
  ctx2d.fillStyle = "#000"; ctx2d.fillStyle = str;
  ctx2d.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx2d.getImageData(0, 0, 1, 1).data;   // ImageData is not premultiplied
  return [r, g, b, a / 255];
}
const alpha = (s) => (s == null ? 1 : s.endsWith("%") ? parseFloat(s) / 100 : +s);

// Per mode, the colour every colour token resolves to in the preview.
function resolveColours(doc) {
  const out = new Map();
  if (!doc?.body) return out;
  const probe = doc.createElement("div");
  probe.hidden = true;
  const l = doc.createElement("span"), d = doc.createElement("span");
  l.style.colorScheme = "light"; d.style.colorScheme = "dark";
  probe.append(l, d);
  doc.body.append(probe);
  const win = doc.defaultView;
  for (const tok of ALL) {
    if (tok.kind !== "color") continue;
    const v = `var(${tok.name}, ${tok.fallback || "transparent"})`;
    l.style.color = v; d.style.color = v;
    out.set(tok.name, { light: toRGBA(win.getComputedStyle(l).color), dark: toRGBA(win.getComputedStyle(d).color) });
  }
  probe.remove();
  return out;
}

// The value each token has in the preview right now (what an unset control shows).
function computedValues(doc) {
  const out = new Map();
  if (!doc?.documentElement) return out;
  const cs = doc.defaultView.getComputedStyle(doc.documentElement);
  for (const tok of ALL) out.set(tok.name, cs.getPropertyValue(tok.name).trim());
  return out;
}

// Contrast of every pair, per mode, with translucent colours laid over the page.
function checkContrast(colours) {
  const results = [];
  for (const [fg, bg, min] of PAIRS) {
    const F = colours.get(fg), B = colours.get(bg), page = colours.get("--bg");
    if (!F || !B || !page) continue;
    const r = {};
    for (const mode of ["light", "dark"]) {
      const p = page[mode].slice(0, 3);
      const back = B[mode][3] < 1 ? over(B[mode].slice(0, 3), B[mode][3], p) : B[mode].slice(0, 3);
      const fore = F[mode][3] < 1 ? over(F[mode].slice(0, 3), F[mode][3], back) : F[mode].slice(0, 3);
      r[mode] = contrast(fore, back);
    }
    results.push({ fg, bg, min, light: r.light, dark: r.dark, ok: r.light >= min && r.dark >= min });
  }
  return results;
}

// ---- the token panel -----------------------------------------------------------------

class TbPanel extends Reactive {
  static properties = { src: {}, origin: {}, values: {}, colours: {}, checks: {}, filter: {} };

  constructor() {
    super();
    this.src = ""; this.origin = ""; this.values = new Map(); this.colours = new Map();
    this.checks = []; this.filter = "";
  }

  setup() { this.classList.add("tb-panel"); }

  render() {
    const mine = tokens(this.src), was = tokens(this.origin);
    const changed = ALL.filter((t) => mine.get(t.name) !== was.get(t.name)).length;
    const fails = this.checks.filter((c) => !c.ok);
    const q = this.filter.trim().toLowerCase();
    const shown = (t) => !q || t.name.includes(q) || t.hint.toLowerCase().includes(q);
    return html`
      <div class="tb-panel__top">
        <puredashboard-input size="sm" type="search" placeholder="Filter tokens…" .value=${this.filter}
          @input=${(e) => { this.filter = e.currentTarget.value; }}></puredashboard-input>
        <div class="tb-panel__summary">
          <span>${mine.size} set in the theme</span>
          <span>${changed} changed since loaded</span>
          <span class=${fails.length ? "tb-panel__summary--fail" : ""}>${fails.length
            ? `${fails.length} contrast pair${fails.length > 1 ? "s" : ""} below the minimum`
            : `All ${this.checks.length} contrast pairs pass`}</span>
        </div>
      </div>
      <div class="tb-panel__list">
        ${repeat(GROUPS, (g) => g.title, (g) => {
          const rows = g.tokens.filter(shown);
          return html`
            <details class="tb-group" ?open=${true} ?hidden=${rows.length === 0}>
              <summary>${g.title}<span class="tb-group__count">${g.tokens.filter((t) => mine.has(t.name)).length}/${g.tokens.length}</span></summary>
              ${repeat(rows, (t) => t.name, (t) => this.row(t, mine, was))}
            </details>`;
        })}
      </div>`;
  }

  row(t, mine, was) {
    const value = mine.get(t.name);
    const set = value !== undefined;
    const isChanged = value !== was.get(t.name);
    const msgs = this.checks.filter((c) => c.fg === t.name || c.bg === t.name);
    const fail = msgs.some((m) => !m.ok);
    const cls = ["tb-row", set && "tb-row--set", isChanged && "tb-row--changed", fail && "tb-row--fail"].filter(Boolean).join(" ");
    const placeholder = this.values.get(t.name) || t.fallback || "";
    // A knob that falls back to this token and is set in the theme wins over it.
    const shadows = ALL.filter((k) => k.fallback?.includes(`var(${t.name})`) && mine.has(k.name));
    return html`
      <div class=${cls} data-token=${t.name}>
        <div class="tb-row__head">
          <code class="tb-row__name">${t.name}</code>
          <span class="tb-row__hint" title=${t.hint}>${t.hint}</span>
          ${t.derive ? html`<puredashboard-button size="sm" variant="text" @click=${() => this.fire("derive", t)}>Derive</puredashboard-button>` : ""}
          ${t.inkOn ? html`<puredashboard-button size="sm" variant="text" @click=${() => this.fire("auto-ink", t)}>Auto</puredashboard-button>` : ""}
          ${isChanged ? html`<puredashboard-button size="sm" variant="text" @click=${() => this.fire("reset", t)}>Reset</puredashboard-button>` : ""}
          ${set ? html`<puredashboard-button size="sm" variant="text" @click=${() => this.fire("set", t, null)}>Remove</puredashboard-button>` : ""}
        </div>
        <div class="tb-row__ctl">${this.control(t, value, placeholder)}</div>
        ${shadows.length ? html`<div class="tb-row__msgs">${shadows.map((k) => html`
          <span class="tb-row__msg--note">${k.name} is set (${mine.get(k.name)}), so ${k.hint.toLowerCase()} ignore this.</span>`)}</div>` : ""}
        ${msgs.length ? html`<div class="tb-row__msgs">${msgs.map((m) => html`
          <span class=${m.ok ? "" : "tb-row__msg--fail"}>${m.fg === t.name ? `on ${m.bg}` : `under ${m.fg}`}: ${m.light.toFixed(2)} · ${m.dark.toFixed(2)} (min ${m.min})</span>`)}</div>` : ""}
      </div>`;
  }

  control(t, value, placeholder) {
    const commit = (e) => { clearTimeout(this._typing); this.fire("set", t, e.currentTarget.value.trim() || null); };
    // Typing shows in the preview as you go; `change` (Enter, blur) commits at once.
    const live = (e) => { const el = e.currentTarget; clearTimeout(this._typing); this._typing = setTimeout(() => this.fire("set", t, el.value.trim() || null), 250); };
    if (t.kind === "select") {
      const opts = [{ value: "", label: `— ${t.fallback ? `default (${t.fallback})` : "default"}` }, ...t.options.map((o) => ({ value: o, label: o }))];
      return html`<puredashboard-select size="sm" .options=${opts} .value=${value ?? ""} @change=${commit}></puredashboard-select>`;
    }
    const text = html`<puredashboard-input size="sm" .value=${value ?? ""} placeholder=${placeholder} @input=${live} @change=${commit}></puredashboard-input>`;
    if (t.kind !== "color") return text;
    const res = this.colours.get(t.name);
    const hex = (mode) => (res ? rgbToHex(res[mode].slice(0, 3)) : "#000000");
    const swatch = (mode, i) => html`<span class="tb-row__swatch">
        <puredashboard-color size="sm" .value=${hex(mode)} @input=${(e) => this.fire("swatch", t, e.currentTarget.value, i)}></puredashboard-color>${mode}</span>`;
    return html`${swatch("light", 0)}${swatch("dark", 1)}${text}`;
  }

  fire(type, token, value, index) {
    this.dispatchEvent(new CustomEvent("tb-" + type, { detail: { token, value, index }, bubbles: true }));
  }
}
TbPanel.define("tb-panel");

// ---- wiring ----------------------------------------------------------------------------

const $ = (id) => document.getElementById(id);
const panel = $("panel"), frame = $("frame");
let sheet = null, sheetWin = null;

function scopeOf(src) { return mainRule(src)?.scope ?? ($("scope").value.trim() || ""); }

function apply() {
  const doc = frame.contentDocument, win = frame.contentWindow;
  if (!doc?.documentElement || doc.readyState === "loading") return;
  if (sheetWin !== win) {
    sheet = new win.CSSStyleSheet();
    sheetWin = win;
    doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
  }
  sheet.replaceSync(state.src.replace(/^\s*@import[^;]*;/gm, ""));     // a constructed sheet has no @import
  const root = doc.documentElement;
  root.dataset.theme = state.mode;
  const scope = scopeOf(state.src);
  if (scope) root.dataset.skin = scope; else delete root.dataset.skin;
  refresh();
}

function refresh() {
  const doc = frame.contentDocument;
  const colours = resolveColours(doc);
  Object.assign(panel, {
    src: state.src, origin: state.origin,
    values: computedValues(doc), colours, checks: checkContrast(colours),
  });
  saveHash();
}

function update(src) { state.src = src; apply(); }

const setTok = (name, value) => update(setToken(state.src, name, value, $("scope").value.trim()));

// the current value of a token, as text (theme value, else what the preview computes)
const current = (name) => tokens(state.src).get(name) ?? panel.values.get(name) ?? "";

panel.addEventListener("tb-set", (e) => setTok(e.detail.token.name, e.detail.value));
panel.addEventListener("tb-reset", (e) => setTok(e.detail.token.name, tokens(state.origin).get(e.detail.token.name) ?? null));
panel.addEventListener("tb-swatch", (e) => {
  const { token, value, index } = e.detail;
  const now = current(token.name);
  const sides = lightDark(now) ?? (now ? [now, now] : null);
  const res = panel.colours.get(token.name);
  const pair = sides ?? (res ? [rgbToHex(res.light), rgbToHex(res.dark)] : [value, value]);
  pair[index] = value;
  setTok(token.name, joinLightDark(pair[0], pair[1]));
});
panel.addEventListener("tb-derive", () => {
  const res = panel.colours.get("--accent");
  if (!res) return;
  const L = deriveAccent(rgbToHex(res.light), "light"), D = deriveAccent(rgbToHex(res.dark), "dark");
  let src = state.src;
  const scope = $("scope").value.trim();
  const put = (name, a, b) => { src = setToken(src, name, joinLightDark(a, b), scope); };
  if (L.adjusted || D.adjusted) put("--accent", L.accent, D.accent);
  put("--accent-hover", L.hover, D.hover);
  put("--accent-active", L.active, D.active);
  put("--accent-ink", L.ink, D.ink);
  update(src);
  if (L.adjusted || D.adjusted) toast.info(`Accent moved to reach 4.5:1 with its ink (${[L.adjusted && "light", D.adjusted && "dark"].filter(Boolean).join(" + ")}).`);
});
panel.addEventListener("tb-auto-ink", (e) => {
  const fill = panel.colours.get(e.detail.token.inkOn);
  if (!fill) return;
  const L = bestInk(fill.light.slice(0, 3)), D = bestInk(fill.dark.slice(0, 3));
  setTok(e.detail.token.name, joinLightDark(L.ink, D.ink));
  if (Math.min(L.ratio, D.ratio) < 4.5) toast.warn(`No ink reaches 4.5:1 on ${e.detail.token.inkOn} — change the fill.`);
});

// ---- top bar ---------------------------------------------------------------------------

const preset = $("preset"), scopeInput = $("scope"), mode = $("mode"), view = $("view");
preset.options = [...PRESETS, { value: "custom", label: "Imported / link", disabled: true }];
mode.options = [{ value: "light", label: "Light" }, { value: "dark", label: "Dark" }];
view.options = [{ value: "components", label: "Components" }, { value: "dashboard", label: "Dashboard" }];

async function load(src, from) {
  state.src = state.origin = src; state.from = from;
  preset.value = PRESETS.some((p) => p.value === from) ? from : "custom";
  scopeInput.value = mainRule(src)?.scope ?? "";
  apply();
}

async function confirmDiscard() {
  if (state.src === state.origin) return true;
  const d = dialog({
    title: "Discard your changes?", size: "sm",
    content: "The changes since this theme was loaded are lost. Copy the link or export first to keep them.",
    actions: [{ label: "Keep editing", value: "no" }, { label: "Discard", value: "yes", variant: "primary", danger: true }],
  }).show();
  return (await d.closed) === "yes";
}

preset.addEventListener("change", async () => {
  const name = preset.value;
  if (!(await confirmDiscard())) { preset.value = state.from; return; }
  const src = name ? await (await fetch(presetURL(name))).text() : "";
  load(src, name);
});

scopeInput.addEventListener("change", () => {
  const name = scopeInput.value.trim().replace(/[^\w-]/g, "-");
  scopeInput.value = name;
  update(setScope(state.src, name));
});

mode.addEventListener("change", () => { state.mode = mode.value; apply(); });
view.addEventListener("change", () => { state.view = view.value; frame.src = VIEWS[state.view]; });

frame.addEventListener("load", () => {
  sheetWin = null;
  apply();
  // the dashboard has its own light/dark button: follow it
  new frame.contentWindow.MutationObserver(() => {
    const m = frame.contentDocument.documentElement.dataset.theme;
    if ((m === "light" || m === "dark") && m !== state.mode) { state.mode = m; mode.value = m; refresh(); }
  }).observe(frame.contentDocument.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  // components that upgrade late (fonts, lazy parts) — recheck once things settle
  setTimeout(refresh, 300);
});

// ---- import / export --------------------------------------------------------------------

$("import").addEventListener("click", async () => {
  const area = Object.assign(document.createElement("textarea"), {
    className: "tb-paste", spellcheck: false,
    placeholder: ':root {\n  --accent: light-dark(#7c3aed, #a78bfa);\n}',
  });
  const err = Object.assign(document.createElement("p"), { className: "tb-note" });
  const d = dialog({
    title: "Import a theme", size: "lg",
    content: (body) => {
      const note = Object.assign(document.createElement("p"), { className: "tb-note", textContent: "Paste a theme file — one written by hand, by an AI from src/_theming.md, or exported here. Its first :root or [data-skin=\"…\"] rule is the one the controls edit; everything else is kept as it is." });
      body.append(area, note, err);
    },
    actions: [{ label: "Cancel", value: "cancel" }, {
      label: "Import", variant: "primary",
      onclick: (ev, ctrl) => {
        const css = area.value;
        if (!mainRule(css)) { err.textContent = "No :root { … } or [data-skin=\"name\"] { … } rule found."; err.classList.add("tb-row__msg--fail"); return; }
        ctrl.close("ok");
        confirmDiscard().then((yes) => { if (yes) load(css.endsWith("\n") ? css : css + "\n", "import"); });
      },
    }],
  }).show();
  setTimeout(() => area.focus(), 50);
  await d.closed;
});

$("export").addEventListener("click", () => {
  const css = state.src;
  const scope = scopeOf(css);
  const file = `${scope || "theme"}.css`;
  const fails = panel.checks.filter((c) => !c.ok);
  dialog({
    title: `Export ${file}`, size: "lg",
    content: (body) => {
      const pre = Object.assign(document.createElement("pre"), { className: "tb-code", textContent: css || "/* Nothing set yet — this is the default theme. */" });
      const how = Object.assign(document.createElement("p"), { className: "tb-note" });
      how.textContent = scope
        ? `Load it after theme/tokens.css and put data-skin="${scope}" on <html>.`
        : "Load it after theme/tokens.css.";
      const warn = Object.assign(document.createElement("p"), { className: "tb-note" + (fails.length ? " tb-row__msg--fail" : "") });
      warn.textContent = fails.length
        ? `Contrast below the minimum: ${fails.map((f) => `${f.fg} on ${f.bg}`).join(", ")}.`
        : "Every contrast pair passes in light and dark.";
      const row = Object.assign(document.createElement("div"), { className: "tb-actions" });
      const copy = Object.assign(document.createElement("puredashboard-copy"), { value: css, label: "Copy CSS" });
      const dl = Object.assign(document.createElement("puredashboard-button"), { textContent: "Download" });
      dl.addEventListener("click", () => {
        const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([css], { type: "text/css" })), download: file });
        a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      });
      row.append(copy, dl);
      body.append(pre, how, warn, row);
    },
  }).show();
});

$("link").value = () => location.href;

// ---- permalink ----------------------------------------------------------------------------

let hashTimer = 0, lastHash = "";
function saveHash() {
  clearTimeout(hashTimer);
  hashTimer = setTimeout(async () => {
    const h = "#" + (await encodeState({ css: state.src, mode: state.mode, view: state.view, from: state.from }));
    if (h !== lastHash) { lastHash = h; history.replaceState(null, "", h); }
  }, 250);
}

async function start() {
  let s = null;
  try { s = await decodeState(location.hash.slice(1)); } catch { s = null; }
  if (location.hash.length > 1 && !s) toast.warn("That link could not be read — starting from the default theme.");
  state.mode = s?.mode === "dark" ? "dark" : "light";
  state.view = s?.view in VIEWS ? s.view : "components";
  mode.value = state.mode; view.value = state.view;
  frame.src = VIEWS[state.view];
  await load(typeof s?.css === "string" ? s.css : "", s?.from ?? "");
}
start();

// For scripted checks (and the console): the live state and the two ways to change it.
window.themeBuilder = { state, load, setToken: setTok, panel, frame, ready: () => frame.contentDocument?.readyState === "complete" };
