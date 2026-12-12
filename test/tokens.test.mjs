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
// The surfaces and text that differ per mode are light-dark() — each declared exactly once.
for (const t of ["--bg", "--panel", "--panel-2", "--panel-3", "--border", "--border-2", "--text", "--muted", "--faint", "--accent", "--accent-ink", "--red"]) {
  const decls = [...tokens.matchAll(new RegExp(`(?:^|[;{\\s])${t}\\s*:([^;]*);`, "g"))];
  ok(decls.length === 1, `tokens.css: ${t} declared ${decls.length}x (want 1)`);
  ok(decls.length && /light-dark\(/.test(decls[0][1]), `tokens.css: ${t} is not light-dark(): ${decls[0]?.[1]}`);
}

console.log(`tokens.test.mjs: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
