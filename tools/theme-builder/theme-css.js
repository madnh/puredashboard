// theme-css.js — read and edit a PureDashboard theme file as TEXT.
//
// A theme is one CSS file whose main rule (`:root { … }` or `[data-skin="name"] { … }`) sets
// tokens. The builder never re-serialises that file: every edit is a splice of one
// declaration's value, so comments, ordering, spacing and any other rule (a preset's
// scrollbar styles) stay byte-for-byte as they were. Pure functions, no DOM: the colour
// helpers at the bottom take `[r, g, b]` arrays (0–255).

const SKIN = /^\[data-skin=(?:"([\w-]+)"|'([\w-]+)'|([\w-]+))\]$/;

// Scan the top level of `src` into rules: `{ selector, selStart, selEnd, open, close }`
// (`open` = index of `{`, `close` = index of the matching `}`). Comments and strings are
// skipped; an at-rule's block is one opaque rule (its selector starts with `@`).
export function rules(src) {
  const out = [];
  let i = 0, selStart = -1;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === "/" && src[i + 1] === "*") { const e = src.indexOf("*/", i + 2); i = e < 0 ? n : e + 2; continue; }
    if (c === '"' || c === "'") { i = skipString(src, i); continue; }
    if (c === "{") {
      const close = matchBrace(src, i);
      const start = selStart < 0 ? i : selStart;
      out.push({ selector: src.slice(start, i).trim(), selStart: start, selEnd: i, open: i, close });
      i = close + 1; selStart = -1; continue;
    }
    if (c === ";" ) { selStart = -1; i++; continue; }     // `@import …;` and friends
    if (selStart < 0 && !/\s/.test(c)) selStart = i;
    i++;
  }
  return out;
}

function skipString(src, i) {
  const q = src[i];
  for (i++; i < src.length; i++) {
    if (src[i] === "\\") { i++; continue; }
    if (src[i] === q || src[i] === "\n") return i + 1;
  }
  return i;
}

function matchBrace(src, open) {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === "/" && src[i + 1] === "*") { const e = src.indexOf("*/", i + 2); if (e < 0) return src.length; i = e + 1; continue; }
    if (c === '"' || c === "'") { i = skipString(src, i) - 1; continue; }
    if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return i;
  }
  return src.length;
}

// The theme's main rule: the first top-level `:root` or `[data-skin="…"]` rule.
// `scope` is the skin name, or "" for `:root`. null when there is none.
export function mainRule(src) {
  for (const r of rules(src)) {
    if (r.selector === ":root") return { ...r, scope: "" };
    const m = SKIN.exec(r.selector);
    if (m) return { ...r, scope: m[1] || m[2] || m[3] };
  }
  return null;
}

// Custom-property declarations inside a rule body:
// `{ name, start, end, valueStart, valueEnd }` — `start..end` covers `--x: v;`.
export function declarations(src, rule) {
  const out = [];
  const stop = rule.close;
  let i = rule.open + 1;
  while (i < stop) {
    // skip whitespace and comments up to the next declaration
    while (i < stop) {
      if (/\s/.test(src[i])) { i++; continue; }
      if (src[i] === "/" && src[i + 1] === "*") { const e = src.indexOf("*/", i + 2); i = e < 0 ? stop : e + 2; continue; }
      break;
    }
    if (i >= stop) break;
    const start = i;
    let depth = 0, colon = -1;
    for (; i < stop; i++) {
      const c = src[i];
      if (c === "/" && src[i + 1] === "*") { const e = src.indexOf("*/", i + 2); i = e < 0 ? stop : e + 1; continue; }
      if (c === '"' || c === "'") { i = skipString(src, i) - 1; continue; }
      if (c === "(") depth++;
      else if (c === ")") depth--;
      else if (c === ":" && colon < 0) colon = i;
      else if (c === ";" && depth <= 0) break;
      else if (c === "{") { i = matchBrace(src, i); break; }        // a nested rule: skip it
    }
    const semi = i < stop && src[i] === ";";
    const end = semi ? i + 1 : i;
    const name = colon > 0 ? src.slice(start, colon).trim() : "";
    if (name.startsWith("--")) {
      let vs = colon + 1; while (vs < i && /\s/.test(src[vs])) vs++;
      let ve = i; while (ve > vs && /\s/.test(src[ve - 1])) ve--;
      out.push({ name, start, end, valueStart: vs, valueEnd: ve });
    }
    i = end > i ? end : i + 1;
  }
  return out;
}

// name → value of every token the main rule sets (the last declaration wins, as in CSS).
export function tokens(src) {
  const r = mainRule(src);
  const map = new Map();
  if (r) for (const d of declarations(src, r)) map.set(d.name, src.slice(d.valueStart, d.valueEnd));
  return map;
}

export const selectorFor = (scope) => (scope ? `[data-skin="${scope}"]` : ":root");

// Set one token. `value` null/"" removes it. Untouched bytes stay untouched: a change
// rewrites only the value; a new token is one line before the closing brace, indented
// like its neighbours; removing deletes its line.
export function setToken(src, name, value, scope = "") {
  let r = mainRule(src);
  if (!r) {
    if (value == null || value === "") return src;
    const sep = src === "" ? "" : src.endsWith("\n\n") ? "" : src.endsWith("\n") ? "\n" : "\n\n";
    return `${src}${sep}${selectorFor(scope)} {\n  ${name}: ${value};\n}\n`;
  }
  const decls = declarations(src, r).filter((d) => d.name === name);
  if (value == null || value === "") {
    for (const d of decls.reverse()) src = removeSpan(src, d.start, d.end);
    return src;
  }
  if (decls.length) {
    const d = decls[decls.length - 1];
    return src.slice(0, d.valueStart) + value + src.slice(d.valueEnd);
  }
  // insert a new line before the closing brace
  const all = declarations(src, r);
  const indent = all.length ? lineIndent(src, all[all.length - 1].start) : "  ";
  const lineStart = src.lastIndexOf("\n", r.close - 1) + 1;
  const closeOnOwnLine = lineStart > r.open && /^\s*$/.test(src.slice(lineStart, r.close));
  if (closeOnOwnLine) return src.slice(0, lineStart) + `${indent}${name}: ${value};\n` + src.slice(lineStart);
  let at = r.close; while (at > r.open + 1 && /[ \t]/.test(src[at - 1])) at--;
  const before = src.slice(r.open + 1, at);
  const lead = /\S/.test(before) || before === "" ? "\n" : "";
  return src.slice(0, at) + `${lead}${indent}${name}: ${value};\n` + src.slice(r.close);
}

function lineIndent(src, pos) {
  const ls = src.lastIndexOf("\n", pos - 1) + 1;
  const before = src.slice(ls, pos);
  return /^[ \t]*$/.test(before) ? before : "  ";      // a declaration sharing its line → two spaces
}

function removeSpan(src, start, end) {
  const ls = src.lastIndexOf("\n", start - 1) + 1;
  let le = src.indexOf("\n", end); if (le < 0) le = src.length;
  // trailing comment on the same line goes with the declaration
  const rest = src.slice(end, le);
  const restIsBlank = /^\s*(\/\*.*?\*\/)?\s*$/.test(rest);
  if (/^[ \t]*$/.test(src.slice(ls, start)) && restIsBlank) return src.slice(0, ls) + src.slice(Math.min(le + 1, src.length));
  let e = end; while (e < src.length && /[ \t]/.test(src[e])) e++;
  return src.slice(0, start) + src.slice(e);
}

// Rename the scope: `:root` ⇄ `[data-skin="a"]` ⇄ `[data-skin="b"]`. The main selector is
// rewritten, and so is every other `[data-skin="old"]` (a preset's extra rules).
export function setScope(src, scope) {
  const r = mainRule(src);
  if (!r || r.scope === scope) return src;
  const next = selectorFor(scope);
  let out = src.slice(0, r.selStart) + next + src.slice(r.selStart + r.selector.length);
  if (r.scope) {
    const old = new RegExp(`\\[data-skin=(?:"${r.scope}"|'${r.scope}'|${r.scope})\\]`, "g");
    out = scope ? out.replace(old, next) : out.replace(old, ":root");
  }
  return out;
}

// ---- values ----------------------------------------------------------------------

// Split at top-level commas (not inside parentheses).
export function splitTop(s) {
  const parts = []; let depth = 0, last = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "(") depth++;
    else if (c === ")") depth--;
    else if (c === "," && depth === 0) { parts.push(s.slice(last, i).trim()); last = i + 1; }
  }
  parts.push(s.slice(last).trim());
  return parts;
}

// `light-dark(a, b)` → [a, b]; anything else → null.
export function lightDark(value) {
  const m = /^light-dark\(([\s\S]*)\)$/.exec(String(value).trim());
  if (!m) return null;
  // the outer parens must enclose the whole value
  let depth = 0;
  for (const c of m[1]) { if (c === "(") depth++; else if (c === ")" && --depth < 0) return null; }
  const p = splitTop(m[1]);
  return p.length === 2 ? p : null;
}

export const joinLightDark = (light, dark) => (light === dark ? light : `light-dark(${light}, ${dark})`);

// ---- colour ------------------------------------------------------------------------

export function hexToRgb(hex) {
  let h = String(hex).trim().replace(/^#/, "");
  if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

export const rgbToHex = (rgb) => "#" + rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("");

const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const unlin = (v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

export const luminance = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);

export function contrast(a, b) {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// Composite a colour with alpha (0–1) over an opaque background.
export const over = (rgb, alpha, bg) => rgb.map((v, i) => v * alpha + bg[i] * (1 - alpha));

// OKLab ⇄ sRGB (Björn Ottosson's matrices).
export function toOklab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s,
  ];
}

export function fromOklab([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
  return [
    unlin(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    unlin(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    unlin(-0.0042418374 * l - 0.0782771400 * m + 1.0809559086 * s),
  ].map((v) => Math.min(255, Math.max(0, v)));
}

// Move a colour's OKLab lightness by `dL` (hue and chroma kept).
export const shiftL = (rgb, dL) => { const [L, a, b] = toOklab(rgb); return fromOklab([Math.min(1, Math.max(0, L + dL)), a, b]); };

export const LIGHT_INK = "#ffffff";
export const DARK_INK = "#07101f";

// The ink (white or near-black) that reads best on `fill`.
export function bestInk(fill) {
  const w = contrast(fill, hexToRgb(LIGHT_INK)), k = contrast(fill, hexToRgb(DARK_INK));
  return w >= k ? { ink: LIGHT_INK, ratio: w } : { ink: DARK_INK, ratio: k };
}

// From one accent colour, the rest of the accent family for one mode. Light mode keeps the
// library's convention of white text on the accent whenever white is already near (≥ 3:1);
// otherwise the better ink wins. If the ink is still under `min`, the accent is moved
// (darker under a light ink, lighter under a dark one) until it reaches it — `adjusted`.
export function deriveAccent(hex, mode, min = 4.5) {
  let fill = hexToRgb(hex);
  if (!fill) return null;
  let { ink, ratio } = bestInk(fill);
  const white = contrast(fill, hexToRgb(LIGHT_INK));
  if (mode !== "dark" && ink !== LIGHT_INK && white >= 3) { ink = LIGHT_INK; ratio = white; }
  let adjusted = false;
  for (let step = 0; ratio < min && step < 60; step++) {
    fill = shiftL(fill, ink === LIGHT_INK ? -0.01 : 0.01);
    ratio = contrast(fill, hexToRgb(ink));
    adjusted = true;
  }
  // hover / pressed move away from the page: darker in light mode, lighter in dark mode
  const dir = mode === "dark" ? 1 : -1;
  return {
    accent: rgbToHex(fill),
    hover: rgbToHex(shiftL(fill, 0.06 * dir)),
    active: rgbToHex(shiftL(fill, 0.12 * dir)),
    ink,
    ratio,
    adjusted,
  };
}

// ---- permalink ---------------------------------------------------------------------

const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const unb64url = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function pipe(bytes, stream) {
  const out = new Response(new Blob([bytes]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

// state (any JSON) → "v1.<base64url(deflate-raw(json))>"
export async function encodeState(state) {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  return "v1." + b64url(await pipe(bytes, new CompressionStream("deflate-raw")));
}

export async function decodeState(s) {
  if (!s || !s.startsWith("v1.")) return null;
  const bytes = await pipe(unb64url(s.slice(3)), new DecompressionStream("deflate-raw"));
  return JSON.parse(new TextDecoder().decode(bytes));
}
