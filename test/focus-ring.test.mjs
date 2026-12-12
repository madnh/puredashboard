// Focus indicators that a theme cannot break, and that survive forced-colors mode.
//
// Two defects shipped through v0.7.0 and nothing here could see them, because jsdom does not
// compute var() (task #10, tasks/01-theme-builder/):
//
// 1. `outline: var(--focus-ring, 2px solid …)` in menu / menubar / toggle. The fallback is a
//    valid outline, so with NO theme the ring showed. tokens.css defines --focus-ring as a
//    BOX-SHADOW value (`0 0 0 3px …`), which is not a valid outline — the declaration becomes
//    invalid at computed-value time and the outline falls back to `none`. Measured in Chrome:
//    with tokens.css, outline-style=none; menubar and toggle had no focus indicator at all.
// 2. A ring drawn only with box-shadow disappears in forced-colors mode (Windows High
//    Contrast drops box-shadow). Each such rule now also sets a TRANSPARENT outline: invisible
//    normally, painted in a system colour when colours are forced. Measured in Chrome with
//    --force-high-contrast: every control kept a solid outline.
//
// These are static checks over the shipped CSS, so they hold without a browser.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };

const src = new URL("../src/", import.meta.url).pathname;
const files = readdirSync(src).filter((f) => f.endsWith(".css")).map((f) => join(src, f));
ok(files.length > 50, `found the component stylesheets (${files.length})`);

// Innermost rule blocks: `selector { body }` with no nested braces.
const rules = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]*)\{([^{}]*)\}/g)]
  .map((m) => ({ sel: m[1].trim(), body: m[2] }));

let ringRules = 0;
for (const file of files) {
  const name = file.slice(src.length);
  for (const { sel, body } of rules(readFileSync(file, "utf8"))) {
    // 1. --focus-ring is a box-shadow value; it must never feed `outline`.
    ok(!/outline\s*:[^;]*--focus-ring/.test(body), `${name}: \`${sel}\` puts the box-shadow --focus-ring into outline`);
    // 2. A ring painted with box-shadow must carry an outline for forced-colors mode.
    if (/box-shadow\s*:[^;]*--(pd-)?focus-ring/.test(body)) {
      ringRules++;
      ok(/outline\s*:[^;]*solid transparent/.test(body), `${name}: \`${sel}\` draws the focus ring with box-shadow only (gone in forced-colors)`);
      ok(/:focus/.test(sel), `${name}: \`${sel}\` paints the focus ring outside a :focus rule`);
    }
  }
}
// A scan that finds nothing must not pass: 39 rules carried the ring when this was written.
ok(ringRules >= 35, `found the box-shadow focus-ring rules (${ringRules})`);

// The token pair: --focus-ring is built from --focus-color, so outline rings can share it.
const tokens = readFileSync(join(src, "theme/tokens.css"), "utf8");
ok(/--focus-color\s*:/.test(tokens), "tokens.css defines --focus-color");
ok(/--focus-ring\s*:[^;]*var\(--focus-color\)/.test(tokens), "--focus-ring is built from --focus-color");

console.log(`focus-ring.test.mjs: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
