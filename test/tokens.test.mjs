// The token contract of theme/*.css: one declaration per token, light and dark included.
//
// Light and dark used to be three blocks that had to agree — the dark :root block, a
// `@media (prefers-color-scheme: light)` copy and a `:root[data-theme="light"]` copy — and
// the dark one was `:root[data-theme="dark"]` (0,2,0), which outranked a skin's
// `[data-skin="macos"]` (0,1,0): `<html data-theme="dark" data-skin="macos">` lost the skin.
// Now the mode is `color-scheme` and a per-mode colour is `light-dark(<light>, <dark>)`
// (task #4, tasks/01-theme-builder/). Resolved values were compared in Chrome before/after;
// these static checks keep the shape so nobody re-adds a second block.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };

const dir = new URL("../src/theme/", import.meta.url).pathname;
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const sheets = readdirSync(dir).filter((f) => f.endsWith(".css"));
ok(sheets.includes("tokens.css"), `found theme/tokens.css (in ${sheets.length} sheets)`);

for (const f of sheets) {
  const css = strip(readFileSync(join(dir, f), "utf8"));
  ok(!/prefers-color-scheme/.test(css), `${f}: a prefers-color-scheme block — write light-dark(<light>, <dark>) instead`);
  // [data-theme] may only pick the mode; tokens never live in a per-mode block.
  for (const m of css.matchAll(/([^{}]*\[data-theme[^{}]*)\{([^{}]*)\}/g)) {
    const decls = m[2].split(";").map((d) => d.trim()).filter(Boolean);
    ok(decls.every((d) => /^color-scheme\s*:/.test(d)), `${f}: \`${m[1].trim()}\` sets more than color-scheme: ${decls.join("; ")}`);
  }
}

const tokens = strip(readFileSync(join(dir, "tokens.css"), "utf8"));
// The mode switch itself.
ok(/:root\s*\{\s*color-scheme:\s*light dark;?\s*\}/.test(tokens), "tokens.css: :root follows the OS (color-scheme: light dark)");
ok(/:root\[data-theme="dark"\]\s*\{\s*color-scheme:\s*dark;?\s*\}/.test(tokens), "tokens.css: data-theme=dark forces color-scheme: dark");
ok(/:root\[data-theme="light"\]\s*\{\s*color-scheme:\s*light;?\s*\}/.test(tokens), "tokens.css: data-theme=light forces color-scheme: light");
// Reduced motion outranks a theme's [data-skin] / :root durations (found by the agent that
// wrote a theme from _theming.md alone).
ok(/prefers-reduced-motion:\s*reduce\)\s*\{\s*:root:root\s*\{/.test(tokens), "tokens.css: the reduced-motion block is :root:root, so a theme cannot override it");
// The surfaces and text that differ per mode are light-dark() — each declared exactly once.
for (const t of ["--bg", "--panel", "--panel-2", "--panel-3", "--border", "--border-2", "--text", "--muted", "--faint", "--accent", "--accent-ink", "--red"]) {
  const decls = [...tokens.matchAll(new RegExp(`(?:^|[;{\\s])${t}\\s*:([^;]*);`, "g"))];
  ok(decls.length === 1, `tokens.css: ${t} declared ${decls.length}x (want 1)`);
  ok(decls.length && /light-dark\(/.test(decls[0][1]), `tokens.css: ${t} is not light-dark(): ${decls[0]?.[1]}`);
}

// Optional knobs (task #5): never declared in tokens.css — an alias declared on :root is
// resolved there, so a subtree overriding --border would stop reaching the controls — and
// every use carries a fallback, so an unset knob leaves the component as it was.
const KNOBS = ["--border-width", "--separator-width", "--radius-control", "--radius-surface",
  "--radius-overlay", "--control-bg", "--control-border", "--control-border-bottom",
  "--control-shadow", "--button-bg", "--button-weight", "--button-transform", "--button-tracking", "--heading-transform", "--heading-weight", "--heading-tracking",
  "--overline-transform", "--overline-tracking", "--overline-size", "--header-bg",
  "--header-backdrop", "--sidebar-backdrop", "--danger-ink", "--success-ink", "--warning-ink",
  "--backdrop-color"];
const srcDir = new URL("../src/", import.meta.url).pathname;
const allCss = readdirSync(srcDir).filter((f) => f.endsWith(".css")).map((f) => strip(readFileSync(join(srcDir, f), "utf8")))
  .concat(sheets.map((f) => strip(readFileSync(join(dir, f), "utf8")))).join("\n");
// The ink colours are literal (no alias), so tokens.css may declare them without the
// subtree cost — and does, for contrast (see presets.test.mjs).
const LITERAL_OK = ["--danger-ink", "--success-ink", "--warning-ink"];
for (const k of KNOBS) {
  const d = tokens.match(new RegExp(`(?:^|[;{\\s])${k}\\s*:([^;]*);`));
  if (LITERAL_OK.includes(k)) ok(!d || !/var\(/.test(d[1]), `tokens.css declares ${k} as an alias (${d && d[1]})`);
  else ok(!d, `tokens.css declares the optional knob ${k}`);
  const uses = [...allCss.matchAll(new RegExp(`var\\(${k}(\\s*[,)])`, "g"))];
  ok(uses.length > 0, `${k} is read by no stylesheet`);
  ok(uses.every((m) => m[1].trim() === ","), `${k} is read without a fallback somewhere`);
}
// The documented list in tokens.css names every knob.
const tokensRaw = readFileSync(join(dir, "tokens.css"), "utf8");
for (const k of KNOBS) ok(tokensRaw.includes(k), `tokens.css's knob list does not mention ${k}`);

// Every app-level token a component reads must be one a theme can set: declared in tokens.css
// or a knob. A name nobody declares falls to the component's literal every time, so presets
// and the builder change nothing on screen (button.css read --success / --warning, which no
// sheet declares, and its success fill ignored every preset's --green). Component-scoped
// variables (--pd-*, --puredashboard-*) are a component's own API, not a theme token.
const declared = new Set([...strip(tokensRaw).matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
// Legacy names kept as an optional first choice; each use falls through to a declared token.
const ALIAS_OK = { "--success": "--green", "--warning": "--amber", "--pb-frame-h": null };
let reads = 0;
for (const f of readdirSync(srcDir).filter((f) => f.endsWith(".css"))) {
  const css = strip(readFileSync(join(srcDir, f), "utf8"));
  for (const m of css.matchAll(/var\((--[a-z0-9-]+)\s*(,[^;]*)?\)/g)) {
    const name = m[1];
    if (name.startsWith("--pd-") || name.startsWith("--puredashboard-")) continue;
    reads++;
    if (declared.has(name) || KNOBS.includes(name)) continue;
    if (name in ALIAS_OK) {
      const next = ALIAS_OK[name];
      if (next) ok((m[2] || "").includes(`var(${next}`), `${f}: var(${name}) must fall back to var(${next}, …), not a literal`);
      continue;
    }
    ok(false, `${f}: reads var(${name}), which tokens.css does not declare and is not a knob`);
  }
}
ok(reads > 200, `scanned app-token reads in src/*.css (found ${reads})`);

console.log(`tokens.test.mjs: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
