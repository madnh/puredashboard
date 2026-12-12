import { el } from "./_util.js";

const SAMPLE = [
  "# Release notes",
  "",
  "This build is **stable** and ready to ship.",
  "",
  "- Faster cold start",
  "- Fixed `billing-cron` health check",
  "- New docs at [the guide](https://example.com/guide)",
  "",
  "Run `make -C test` to verify.",
].join("\n");

export default {
  tag: "puredashboard-markdown",
  title: "Data display/Markdown",
  stories: [
    { name: "Basic", render: () => el("puredashboard-markdown", { value: SAMPLE }) },
    // GH #16: `\|` is a literal pipe in a cell (code spans too); a code span may
    // cross a soft line break, which renders as a space.
    { name: "Escaped pipe & multi-line code", render: () => el("puredashboard-markdown", { value: [
      "| Flag | Meaning |",
      "|---|---|",
      "| `a\\|b` | either a or b |",
      "| x \\| y | plain-text pipe |",
      "",
      "Run `make -C",
      "test` before you ship.",
    ].join("\n") }) },
  ],
};
