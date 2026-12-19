import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ansiNames, defaultAnsi, swatchInk } from "../src/lib/ansi.ts";
import { generate } from "../src/lib/generate.ts";
import { accent, create, parse, restore, restyle } from "../src/lib/project.ts";
import { outputStyle, run, start, REPO } from "../src/lib/shell.ts";

const draft = (name = "Glacier") =>
  restore(null, readFileSync("tests/fixtures/" + name + ".json", "utf8"));

test("old v2 and legacy projects gain independent palettes and retain prompt settings", () => {
  for (const name of ["Glacier", "Ember", "Matcha", "custom"]) {
    const p = draft(name);
    const { ansi, ...older } = p;
    assert.equal(ansi.length, 16);
    assert.deepEqual(ansi, defaultAnsi(p.name));
    const restored = restore(JSON.stringify(older), null);
    assert.deepEqual(restored, p);
    restored.ansi[3] = "#000000";
    assert.notEqual(p.ansi[3], restored.ansi[3]);
    assert.deepEqual(parse(generate(restored).JSON), restored);
  }
});

test("only exactly 16 complete RGB colors can enter the export", () => {
  const p = draft();
  const sparse = p.ansi.slice();
  delete sparse[4];
  for (const ansi of [
    null,
    {},
    "red",
    sparse,
    p.ansi.slice(1),
    [...p.ansi, "#CCCCCC"],
    ...[
      "#123",
      "#XXXXXX",
      "123456",
      "#ABCDEF\nfont-size = 99",
      false,
      42,
      null,
    ].map((v) => [v, ...p.ansi.slice(1)]),
  ]) {
    assert.throws(() => parse(JSON.stringify({ ...p, ansi })));
    assert.throws(() => generate({ ...p, ansi }));
  }
});

test("each edited slot maps to exactly one Ghostty entry, independently of the prompt", () => {
  const p = draft();
  const ansi = ansiNames.map((_, i) => "#ACDC" + String(i).padStart(2, "0"));
  const custom = { ...p, ansi };
  const { Ghostty, Zsh, JSON: snapshot } = generate(custom);
  const lines = Ghostty.trimEnd().split("\n");
  assert.deepEqual(lines.slice(0, 5), [
    "background = " + p.background.slice(1),
    "foreground = " + p.foreground.slice(1),
    "font-size = " + p.size,
    "cursor-style = bar",
    "cursor-color = " + p.foreground.slice(1),
  ]);
  assert.deepEqual(
    lines.slice(5),
    ansi.map((color, index) => "palette = " + index + "=" + color),
  );
  assert.equal(Zsh, generate(p).Zsh);
  assert.deepEqual(parse(snapshot), custom);
  const styled = restyle(accent(create(custom, "builds"), "#123456"), "words");
  assert.equal(generate(styled).Ghostty, Ghostty);
  assert.deepEqual(custom.components, p.components);
});

test("colors shows all indices in order and existing output follows edits", () => {
  const { output } = run(start(), "colors");
  const swatches = output
    .flatMap((l) => l.spans)
    .filter((s) => s.swatch !== undefined);
  assert.deepEqual(
    swatches.map((s) => s.swatch),
    Array.from({ length: 16 }, (_, i) => i),
  );
  assert.equal(swatchInk("#000000"), "#FFFFFF");
  assert.equal(swatchInk("#FFFFFF"), "#000000");
  const { ansi } = draft();
  const edited = ansi.slice();
  edited[1] = "#AABBCC";
  const error = run(start(), "cat missing").output[0].spans[0];
  assert.equal(outputStyle(error, ansi).color, ansi[1]);
  assert.equal(outputStyle(error, edited).color, edited[1]);
  for (const s of swatches) {
    assert.equal(outputStyle(s, edited).background, edited[s.swatch]);
  }
});

test("simulated listings, test results and Git output use indexed styles and keep plain text", () => {
  const { ansi } = draft();
  let shell = run(start(), "cd " + REPO).shell;
  function render(command) {
    const result = run(shell, command);
    shell = result.shell;
    return result.output.flatMap((l) => {
      assert.equal(l.text, l.spans.map((s) => s.text).join(""));
      return l.spans.map((s) => [s.text.trim(), outputStyle(s, ansi).color]);
    });
  }
  assert.deepEqual(
    render("ls").find(([s]) => s === "src"),
    ["src", ansi[12]],
  );
  assert.deepEqual(render("go test ./...")[0], ["--- FAIL:", ansi[9]]);
  assert.deepEqual(render("npm test")[0], ["✔", ansi[2]]);
  assert.deepEqual(render("git diff"), []);
  render("vim README.md");
  assert.deepEqual(render("git status").at(-1), [
    "modified:   README.md",
    ansi[1],
  ]);
  assert.deepEqual(
    render("git diff")
      .slice(-3)
      .map(([, color]) => color),
    [ansi[6], ansi[1], ansi[2]],
  );
  render("git add .");
  assert.deepEqual(render("git diff"), []);
  assert.equal(render("git diff --staged").at(-1)[1], ansi[2]);
  assert.deepEqual(render("echo <b>hello</b>"), [["<b>hello</b>", "inherit"]]);
});
