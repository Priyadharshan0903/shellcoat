import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readAnswer, readLink, settings, site } from "../src/lib/link.ts";
import { compare } from "../src/lib/changes.ts";
import { create, kinds, linesOf, lookOf, migrate, part, valid } from "../src/lib/project.ts";
import { brief } from "../src/lib/brief.ts";
import { generate } from "../src/lib/generate.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

const draft = () => create(migrate(Glacier), "everyday");
const read = (hash, t = draft()) => readLink(hash, t).project;
// Every change as text, with colors after the rest.
function said(a, b) {
  const { changes, colors, output } = compare(a, b);
  return [...changes, ...colors.map((c) => c.name + " " + c.from + ">" + c.to), ...(output ? ["output"] : [])];
}
const order = (p) => p.components.map((c) => c.kind);

test("a link builds the prompt it names", () => {
  const { project: p, ignored } = readLink(
    "#parts=directory,branch,node,newline,symbol,right,exit,duration&style=words&accent=ffb27a&duration.threshold=5&directory.depth=1&symbol.failureColor=&cursor=block&cursor.blink=false&cursor.color=ABCDEF&size=18&background=000000&utm=x",
    draft(),
  );
  assert.deepEqual(order(p), ["directory", "branch", "node", "newline", "symbol", "right", "exit", "duration"]);
  assert.deepEqual(ignored, ["utm"]);
  assert.equal(p.path, "#FFB27A");
  assert.equal(p.components[0].color, "#FFB27A");
  assert.equal(p.components[0].depth, 1);
  assert.equal(p.components[4].failureColor, "");
  assert.equal(p.components.at(-1).threshold, 5);
  assert.deepEqual(p.cursor, { shape: "block", blink: false, color: "#ABCDEF" });
  assert.deepEqual([p.size, p.background], [18, "#000000"]);
  assert.equal(lookOf(p), "words");
  assert.ok(valid(p));
});

test("parts do not depend on the draft; other settings keep it", () => {
  const custom = draft();
  custom.components[0].color = "#123456";
  custom.components[0].depth = 3;
  custom.components.at(-1).text = "$";
  const link = "#parts=directory,branch,symbol";
  assert.deepEqual(read(link, custom).components, read(link).components);
  const recolored = read("#accent=%23BDFFD5", custom);
  assert.equal(recolored.components[0].color, "#BDFFD5");
  assert.equal(recolored.components[0].depth, 3);
  assert.equal(recolored.components.at(-1).text, "$");
  assert.equal(linesOf(read("#lines=2", custom)), 2);
  assert.equal(custom.components[0].color, "#123456", "the draft is untouched");
});

test("every part opens, and repeated parts can be set in order", () => {
  assert.deepEqual(order(read("#parts=" + kinds.join(","))), kinds);
  const p = read("#parts=literal,directory,literal&literal.text=a%20b&literal.text=+&literal.bold=true");
  assert.deepEqual(p.components.map((c) => c.text), ["a b", "", "+"]);
  assert.deepEqual(p.components.map((c) => c.bold), [true, true, true]);
  assert.equal(new Set(p.components.map((c) => c.id)).size, 3);
  assert.equal(read("#parts=directory,symbol&amp;symbol.text=%E2%9D%AF").components[1].text, "❯");
  assert.equal(read("#parts=directory,symbol&symbol.text=❯").components[1].text, "❯");
});

test("bad links explain every problem and unrelated hashes are left alone", () => {
  for (const hash of ["", "#", "#main"]) assert.equal(readLink(hash, draft()), undefined);
  assert.throws(
    () => readLink("#parts=directory,clock&lines=3&accent=red&size=99&cursor=beam&node.text=N&branch.text=x&directory.depth=-1", draft()),
    (e) => ["unknown names: clock", "lines must", "accent must", "size must", "cursor must", "node.text needs", "branch.text has no effect", "directory.depth must"]
      .every((s) => e.message.includes(s)),
  );
  for (const hash of [
    "#part=directory", "#parts=", "#parts=right,right", "#parts=directory&directory.prefix=%0A",
    "#accent=%", "#__proto__=x", "#constructor.color=x", "#parts=__proto__",
    "#parts=symbol&symbol.text=a&symbol.text=b", "#parts=" + "literal,".repeat(61), "#" + "a=".repeat(2001),
  ])
    assert.throws(() => readLink(hash, draft()), hash);
});

test("hostile link text stays text in real Zsh", () => {
  const evil = "$(echo pwned)`echo pwned`%F{red}';echo pwned;'\\";
  const p = read("#parts=literal&literal.prefix=&literal.text=" + encodeURIComponent(evil));
  const out = execFileSync("zsh", ["-fc", generate(p).Zsh + '\n_shellcoat_prompt\nprint -rnP -- "$PROMPT"'], { encoding: "utf8" });
  assert.equal(out.replace(/\x1b\[[\d;]*m/g, ""), evil);
});

test("the summary names what a design changes", () => {
  const t = draft();
  assert.deepEqual(said(t, t), []);
  const next = structuredClone(t);
  next.components = next.components.filter((c) => c.kind !== "exit");
  next.components.splice(1, 0, part(t, "node"));
  next.components[0].color = next.background = "#000000";
  next.components[0].depth = 1;
  next.cursor.shape = "block";
  next.size = 18;
  assert.deepEqual(said(t, next), [
    "Added Node.js", "Removed Exit status", "Directory shows 1 folder", "Cursor is now block", "Font size 18", "Directory " + t.path + ">#000000", "Background " + t.background + ">#000000",
  ]);
  assert.deepEqual(compare(t, next).added, [next.components[1].id]);
  const moved = { ...t, components: t.components.toReversed() };
  assert.deepEqual(said(t, moved), ["Reordered parts"]);
  // New ids alone are not a change.
  assert.deepEqual(said(t, { ...t, components: t.components.map((c, i) => ({ ...c, id: "n" + i })) }), []);
});

test("keep changes the parts without resetting the user's own settings", () => {
  const t = draft();
  Object.assign(t.components[0], { color: "#123456", depth: 2 });
  Object.assign(t.components.at(-1), { text: "$", id: "mine" });
  const p = read("#keep=true&parts=directory,node,newline,symbol,right,exit&node.color=A3B18A", t);
  const [dir, node, , symbol, , exit] = p.components;
  assert.deepEqual([dir.color, dir.depth], ["#123456", 2]);
  assert.deepEqual([symbol.id, symbol.text, symbol.prefix, symbol.suffix], ["mine", "$", "", " "]);
  assert.deepEqual([node.color, node.prefix, exit.prefix], ["#A3B18A", " ", "["]);
  assert.deepEqual(said(t, p), ["Added Node.js, New line, Right side", "Removed Git branch, Dirty marker", "Reordered parts"]);
  // Back on one line, the symbol and exit code get their spaces again.
  const back = read("#keep=true&parts=directory,exit,symbol", p).components;
  assert.deepEqual(back.map((c) => c.prefix), ["", " [", " "]);
  // Listing every part changes nothing.
  assert.deepEqual(read("#keep=true&parts=" + order(t).join(","), t), t);
  const words = read("#style=words", draft());
  assert.equal(lookOf(read("#keep=true&parts=directory,branch,dirty,duration,exit,symbol", words)), "words");
  assert.throws(() => readLink("#keep=yes&parts=symbol", t), /keep must be true or false/);
});

test("links carry all 16 output colors", () => {
  const ansi = Array.from({ length: 16 }, (_, i) => "#ABCD" + String(i).padStart(2, "0"));
  const t = draft();
  const p = read("#ansi=" + ansi.map((c) => c.slice(1)).join(","), t);
  assert.deepEqual(p.ansi, ansi);
  assert.deepEqual(said(t, p), ["output"]);
  assert.throws(() => readLink("#ansi=FFFFFF", t), /ansi must be 16 colors/);
});

test("a pasted answer can hold a link, and a full design wins over it", () => {
  const t = draft();
  for (const raw of [
    "Here: " + site + "#size=18.", "[Open it](http://localhost:5173/#size=18)", "**" + site + "#size=18**",
    "Example " + site + "#size=12\nYours:\n" + site + "#size=18\nPress Apply", "#size=18", "`" + site + "#size=18`",
  ])
    assert.equal(readAnswer(raw, t).project.size, 18, raw);
  const json = JSON.stringify({ size: 20, components: [{ kind: "symbol" }] });
  assert.equal(readAnswer(site + "#size=18\n```json\n" + json + "\n```", t).project.size, 20);
  assert.throws(() => readAnswer("See " + site, t), /No design found/);
  assert.throws(() => readAnswer(site + "#size=99", t), /size must/);
});

test("the brief explains every link setting for the page in use", () => {
  const text = brief(draft(), "x", "http://localhost:5173/");
  for (const name of Object.keys(settings)) assert.ok(text.includes("\n- " + name + ": "), name);
  assert.ok(text.includes("http://localhost:5173/#"));
  assert.ok(!text.includes(site) && !text.includes("undefined"));
});

test("the summary names colors by what they affect", () => {
  const t = draft();
  const all = { ...t, background: "#000000", foreground: "#EEEEEE", cursor: { ...t.cursor, color: "#FFFFFF" },
    components: t.components.map((c) => ({ ...c, color: "#111111" })) };
  const { changes, colors } = compare(t, all);
  assert.deepEqual(changes, []);
  assert.deepEqual(colors.map((c) => c.name), [
    "Directory", "Git branch", "Dirty marker", "Exit status", "Symbol", "Background", "Text", "Cursor",
  ]);
  // A cursor that matched the text shows the color it had on screen.
  assert.deepEqual(colors.at(-1), { name: "Cursor", from: t.foreground, to: "#FFFFFF" });
  const off = structuredClone(t);
  off.components.at(-1).failureColor = "";
  assert.deepEqual(compare(t, off).colors, [{ name: "Symbol after a failure", from: "#FF9795", to: "" }]);
});
