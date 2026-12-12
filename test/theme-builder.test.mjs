// Theme builder core (tools/theme-builder/theme-css.js, task #9): the builder edits a theme
// file as TEXT, so a round trip import → edit → export leaves every byte it did not touch
// as it was. Checked against every shipped preset, plus the colour helpers and the
// permalink encoding.
import { readdirSync, readFileSync } from "node:fs";
import {
  rules, mainRule, declarations, tokens, setToken, setScope, lightDark, joinLightDark,
  hexToRgb, rgbToHex, contrast, deriveAccent, bestInk, encodeState, decodeState,
} from "../tools/theme-builder/theme-css.js";

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) pass++; else { fail++; console.log("FAIL:", m); } };

const dir = new URL("../src/theme/presets/", import.meta.url).pathname;
const presets = readdirSync(dir).filter((f) => f.endsWith(".css"));
ok(presets.length >= 6, `presets found (${presets.length})`);

for (const file of presets) {
  const src = readFileSync(dir + file, "utf8");
  const name = file.replace(/\.css$/, "");
  const r = mainRule(src);
  ok(r && r.scope === name, `${file}: main rule is [data-skin="${name}"]`);
  const t = tokens(src);
  ok(t.size >= 8, `${file}: reads its tokens (${t.size})`);

  // writing every token back with its own value changes nothing
  let same = src;
  for (const [k, v] of t) same = setToken(same, k, v, name);
  ok(same === src, `${file}: rewriting every token with its own value is byte-identical`);

  // change one, then change it back
  const [k0, v0] = [...t][0];
  const changed = setToken(src, k0, "red", name);
  ok(changed !== src && tokens(changed).get(k0) === "red", `${file}: ${k0} changed`);
  ok(setToken(changed, k0, v0, name) === src, `${file}: changing ${k0} back restores the bytes`);
  // only that value moved: everything before and after it is the same text
  const d = declarations(src, r).find((x) => x.name === k0);
  ok(changed.slice(0, d.valueStart) === src.slice(0, d.valueStart) &&
     changed.slice(d.valueStart + 3) === src.slice(d.valueEnd), `${file}: the edit touched only ${k0}'s value`);

  // add a new token, then remove it again
  const added = setToken(src, "--zz-new", "1px", name);
  ok(tokens(added).get("--zz-new") === "1px", `${file}: a new token is added`);
  ok(setToken(added, "--zz-new", null, name) === src, `${file}: removing the added token restores the bytes`);
  ok(/\n {2}--zz-new: 1px;\n\}/.test(added), `${file}: the new token is its own line, indented like the rest, before }`);

  // removing an existing token removes only it
  const [k1] = [...t][1];
  const removed = setToken(src, k1, null, name);
  ok(!tokens(removed).has(k1) && tokens(removed).size === t.size - 1, `${file}: ${k1} removed, the rest kept`);

  // scope rename round trip, extra rules included
  const renamed = setScope(src, "acme");
  ok(mainRule(renamed).scope === "acme" && !renamed.includes(`[data-skin="${name}"]`), `${file}: renamed to acme everywhere`);
  ok(setScope(renamed, name) === src, `${file}: renaming back restores the bytes`);
  const root = setScope(src, "");
  ok(mainRule(root).scope === "" && tokens(root).size === t.size, `${file}: scope :root keeps the tokens`);
}

// shapes the presets do not cover
{
  const fresh = setToken("", "--accent", "#7c3aed");
  ok(fresh === ':root {\n  --accent: #7c3aed;\n}\n', "an empty file gets a :root rule");
  ok(setToken("", "--accent", "#7c3aed", "acme").startsWith('[data-skin="acme"] {'), "an empty file gets the named scope");
  const one = ":root { --a: 1px; }";
  ok(setToken(one, "--b", "2px") === ":root { --a: 1px;\n  --b: 2px;\n}", "insert into a one-line rule: " + JSON.stringify(setToken(one, "--b", "2px")));
  ok(tokens(setToken(one, "--b", "2px")).get("--b") === "2px" && tokens(setToken(one, "--b", "2px")).get("--a") === "1px", "insert into a one-line rule");
  const tricky = `/* :root { --fake: 1 } */\n@media (x) { :root { --in-media: 1 } }\n:root {\n  --font: "a;b", sans; /* note */\n  --x: calc(1px + 2px);\n}\n`;
  const tt = tokens(tricky);
  ok(!tt.has("--fake") && !tt.has("--in-media"), "comments and at-rules are not the main rule");
  ok(tt.get("--font") === '"a;b", sans' && tt.get("--x") === "calc(1px + 2px)", "a ; inside a string does not end the value");
  ok(setToken(tricky, "--font", null) === `/* :root { --fake: 1 } */\n@media (x) { :root { --in-media: 1 } }\n:root {\n  --x: calc(1px + 2px);\n}\n`,
     "removing a declaration takes its trailing comment and line");
  ok(rules(tricky).length === 2, "two top-level rules (the comment is skipped)");
}

// values
ok(JSON.stringify(lightDark("light-dark(#fff, #000)")) === '["#fff","#000"]', "light-dark split");
ok(JSON.stringify(lightDark("light-dark(rgb(1, 2, 3), color-mix(in srgb, red 5%, blue))")) === '["rgb(1, 2, 3)","color-mix(in srgb, red 5%, blue)"]', "light-dark split with nested commas");
ok(lightDark("#fff") === null && lightDark("light-dark(a) , x") === null, "not light-dark");
ok(joinLightDark("#fff", "#fff") === "#fff" && joinLightDark("#fff", "#000") === "light-dark(#fff, #000)", "join");

// colour
ok(rgbToHex(hexToRgb("#0a84ff")) === "#0a84ff" && JSON.stringify(hexToRgb("#abc")) === "[170,187,204]", "hex round trip");
ok(Math.abs(contrast([255, 255, 255], [0, 0, 0]) - 21) < 1e-9, "contrast white/black = 21");
for (const hex of ["#007aff", "#0a84ff", "#1677ff", "#7c3aed", "#a78bfa", "#ffcc00", "#10b981", "#ef4444", "#111111", "#f5f5f5"]) {
  for (const mode of ["light", "dark"]) {
    const d = deriveAccent(hex, mode);
    const ratio = contrast(hexToRgb(d.accent), hexToRgb(d.ink));
    ok(ratio >= 4.5, `deriveAccent(${hex}, ${mode}): ink ${d.ink} on ${d.accent} = ${ratio.toFixed(2)}`);
    ok(d.adjusted || d.accent === hex, `deriveAccent(${hex}, ${mode}): the accent is kept unless it had to move`);
  }
}
ok(deriveAccent("#007aff", "light").adjusted === true, "#007aff with white ink (4.0:1) is darkened");
ok(bestInk(hexToRgb("#ffcc00")).ink !== "#ffffff", "yellow takes the dark ink");

// permalink
{
  const state = { css: readFileSync(dir + presets[0], "utf8"), mode: "dark", view: "dashboard" };
  const enc = await encodeState(state);
  ok(/^v1\.[A-Za-z0-9_-]+$/.test(enc), "encoded state is URL-safe");
  ok(JSON.stringify(await decodeState(enc)) === JSON.stringify(state), "decode(encode(state)) is the state");
  ok(enc.length < state.css.length, `compressed (${enc.length} < ${state.css.length})`);
  ok(await decodeState("nope") === null, "an unknown hash decodes to null");
}

// the panel offers every semantic token of tokens.css and every optional knob
{
  const { GROUPS } = await import("../tools/theme-builder/schema.js");
  const offered = new Set(GROUPS.flatMap((g) => g.tokens.map((t) => t.name)));
  const tokensCss = readFileSync(new URL("../src/theme/tokens.css", import.meta.url), "utf8");
  const testSrc = readFileSync(new URL("./tokens.test.mjs", import.meta.url), "utf8");
  const knobs = [...testSrc.slice(testSrc.indexOf("const KNOBS"), testSrc.indexOf("];", testSrc.indexOf("const KNOBS"))).matchAll(/"(--[\w-]+)"/g)].map((m) => m[1]);
  ok(knobs.length >= 20, `knob list read from tokens.test.mjs (${knobs.length})`);
  // declared tokens a theme sets; reference palette, z-index, spacing and derived tints are not panel material
  const skip = /^--(pd-ref-|z-|sp-|danger$|danger-bg|success-bg|warning-bg|info-bg|danger-border|success-border|radius-full|line-|weight-|disabled-opacity)/;
  const declared = [...new Set([...tokensCss.matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]))].filter((n) => !skip.test(n));
  for (const n of [...declared, ...knobs]) ok(offered.has(n), `the builder panel offers ${n}`);
}

console.log(`theme-builder.test.mjs: ${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
