// Theme presets (src/theme/presets/*.css, task #7): tokens only, and readable in both modes.
//
// 1. Shape: every rule is scoped to the preset's own [data-skin="<file name>"], and the rule
//    on the skin itself sets custom properties only — a preset never styles a component by
//    selector. The one allowed exception is page scrollbars (::-webkit-scrollbar), which no
//    component owns.
// 2. Contrast, computed from the token values with no browser: var() and light-dark() are
//    resolved here against tokens.css + the preset, for light and for dark, then WCAG 2
//    contrast ratios are checked. The default theme (no preset) is checked the same way —
//    that is how the white-on-green / white-on-red status fills of v0.7.0 were found.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };

const theme = new URL("../src/theme/", import.meta.url).pathname;
const strip = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const rules = (css) => [...strip(css).matchAll(/([^{}]*)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
const decls = (body) => {
  const out = {};
  // split on ; at paren depth 0
  let depth = 0, cur = "";
  for (const ch of body + ";") {
    if (ch === "(") depth++; else if (ch === ")") depth--;
    if (ch === ";" && depth === 0) { const i = cur.indexOf(":"); if (i > 0) out[cur.slice(0, i).trim()] = cur.slice(i + 1).trim(); cur = ""; }
    else cur += ch;
  }
  return out;
};

// ── the default token values: every plain :root block of tokens.css ──
const base = {};
for (const r of rules(readFileSync(join(theme, "tokens.css"), "utf8"))) if (r.sel === ":root") Object.assign(base, decls(r.body));
ok(base["--panel"] && base["--text"], "read --panel / --text from tokens.css");

// ── resolve a value to a colour for one mode ──
const splitTop = (s) => { const parts = []; let depth = 0, cur = ""; for (const ch of s) { if (ch === "(") depth++; if (ch === ")") depth--; if (ch === "," && depth === 0) { parts.push(cur.trim()); cur = ""; } else cur += ch; } parts.push(cur.trim()); return parts; };
const inner = (s, i) => { let depth = 0; for (let j = i; j < s.length; j++) { if (s[j] === "(") depth++; if (s[j] === ")" && --depth === 0) return [s.slice(i + 1, j), j]; } throw new Error("unbalanced: " + s); };
function resolve(value, env, mode, seen = 0) {
  if (seen > 20) throw new Error("var() loop");
  let s = value;
  for (let i; (i = s.indexOf("var(")) >= 0;) {
    const [args, end] = inner(s, i + 3); const [name, ...fb] = splitTop(args);
    const v = env[name] ?? (fb.length ? fb.join(", ") : undefined);
    if (v === undefined) return null;
    s = s.slice(0, i) + resolve(v, env, mode, seen + 1) + s.slice(end + 1);
  }
  for (let i; (i = s.indexOf("light-dark(")) >= 0;) {
    const [args, end] = inner(s, i + 10); const [l, d] = splitTop(args);
    s = s.slice(0, i) + (mode === "light" ? l : d) + s.slice(end + 1);
  }
  return s.trim();
}
function rgb(c) {
  if (!c) return null;
  let m = c.match(/^#([0-9a-f]{3,8})$/i);
  if (m) { let h = m[1]; if (h.length <= 4) h = [...h].map((x) => x + x).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1); }
  m = c.match(/^rgba?\(([^)]*)\)$/i);
  if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p[3] ?? 1]; }
  return null;
}
const lum = ([r, g, b]) => [r, g, b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

// pairs: [foreground, background, minimum]
const PAIRS = [
  ["--text", "--bg", 4.5], ["--text", "--panel", 4.5], ["--text", "--panel-2", 4.5],
  ["--muted", "--panel", 4.5],
  ["--accent-ink", "--accent", 4.5],
  ["--accent", "--panel", 3],            // links, selection, focus: non-text contrast
  ["--danger-ink", "--red", 4.5], ["--success-ink", "--green", 4.5], ["--warning-ink", "--amber", 4.5],
];
function checkContrast(name, env) {
  for (const mode of ["light", "dark"]) for (const [fg, bg, min] of PAIRS) {
    const [a, b] = [rgb(resolve(`var(${fg})`, env, mode)), rgb(resolve(`var(${bg})`, env, mode))];
    ok(a && b, `${name} ${mode}: cannot resolve ${fg} / ${bg} to a colour (use hex or rgb in light-dark())`);
    if (!a || !b) continue;
    ok(a[3] === 1 && b[3] === 1, `${name} ${mode}: ${fg} / ${bg} must be opaque to be checked`);
    const r = ratio(a, b);
    ok(r >= min, `${name} ${mode}: ${fg} on ${bg} is ${r.toFixed(2)}:1 (want ≥ ${min})`);
  }
}

checkContrast("default theme", base);

const dir = join(theme, "presets");
const files = readdirSync(dir).filter((f) => f.endsWith(".css")).sort();
const WANT = ["ant", "bootstrap", "github", "shadcn-lyra", "shadcn-luma", "shadcn-maia", "shadcn-mira", "shadcn-nova", "shadcn-rhea", "shadcn-sera", "shadcn-vega", "macos", "material", "neutral", "windows"];
ok(WANT.every((w) => files.includes(w + ".css")), `all presets present (${files.join(", ")})`);

for (const f of files) {
  const name = f.replace(/\.css$/, "");
  const css = readFileSync(join(dir, f), "utf8");
  const skin = `[data-skin="${name}"]`;
  const rs = rules(css);
  const own = rs.filter((r) => r.sel === skin);
  ok(own.length === 1, `${f}: one ${skin} block (found ${own.length})`);
  for (const r of rs) {
    ok(r.sel.split(",").every((s) => s.trim().startsWith(skin)), `${f}: rule \`${r.sel}\` is not scoped to ${skin}`);
    if (r.sel === skin) {
      const bad = Object.keys(decls(r.body)).filter((k) => !k.startsWith("--"));
      ok(bad.length === 0, `${f}: ${skin} sets non-token properties: ${bad.join(", ")}`);
    } else {
      ok(/::-webkit-scrollbar/.test(r.sel), `${f}: \`${r.sel}\` styles by selector — presets set tokens only (page scrollbars excepted)`);
    }
  }
  ok(!/prefers-color-scheme|\[data-theme/.test(strip(css)), `${f}: per-mode values go in light-dark(), not a media query or [data-theme]`);
  checkContrast(name, { ...base, ...(own[0] ? decls(own[0].body) : {}) });
}

console.log(`presets.test.mjs: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
