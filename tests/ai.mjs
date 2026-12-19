import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { readReply } from "../src/lib/ai.ts";
import { brief } from "../src/lib/brief.ts";
import { create, kinds, migrate, valid } from "../src/lib/project.ts";
import { generate } from "../src/lib/generate.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

const draft = () => create(migrate(Glacier), "everyday");
const fence = (v) => "```json\n" + JSON.stringify(v, null, 2) + "\n```";
const design = (text) => JSON.parse(text.split("Current design:\n```json\n")[1].split("\n```")[0]);

test("the brief carries the request, every kind and a design that reads back unchanged", () => {
  const t = draft();
  const text = brief(t, "  two lines please ");
  assert.match(text, /What I want:\ntwo lines please\n/);
  for (const k of kinds) assert.ok(text.includes("\n- " + k + ": "), k);
  assert.deepEqual(readReply(fence(design(text)), t), { project: t, ignored: [] });
  assert.match(brief(t, " "), /Start by asking me/);
});

test("replies work with chat around them, bare JSON and several blocks", () => {
  const t = draft();
  const next = { components: [{ kind: "symbol", text: "❯" }] };
  for (const raw of [
    "Sure! Here it is:\n" + fence(next) + "\nEnjoy {it}.",
    JSON.stringify(next),
    "Here: " + JSON.stringify(next) + " done",
    fence({ components: [] }) + "\nCorrected:\n" + fence(next),
    fence(next).replaceAll("\n", "\r\n"),
  ]) {
    const { project } = readReply(raw, t);
    assert.equal(project.components.length, 1);
    assert.equal(project.components[0].text, "❯");
    assert.ok(valid(project));
  }
});

test("missing fields keep current values and new parts get defaults", () => {
  const t = draft();
  t.components[0].depth = 2;
  const { project } = readReply(
    fence({
      size: 18,
      cursor: { shape: "block" },
      components: [
        { id: t.components[0].id, kind: "directory", color: "#FF0000" },
        { kind: "node" },
        { id: "a b", kind: "symbol" },
        { id: t.components[0].id, kind: "directory" },
      ],
    }),
    t,
  );
  const [dir, node, symbol, copy] = project.components;
  assert.equal(dir.id, t.components[0].id);
  assert.equal(dir.depth, 2);
  assert.equal(project.path, "#FF0000");
  assert.equal(node.text, "Node");
  assert.match(symbol.id, /^[\w-]+$/);
  assert.notEqual(copy.id, dir.id);
  assert.equal(project.size, 18);
  assert.deepEqual(project.cursor, { ...t.cursor, shape: "block" });
  assert.deepEqual(project.ansi, t.ansi);
  assert.equal(t.components[0].color, Glacier.path, "the draft is untouched");
});

test("invalid values are listed together and extra fields are reported", () => {
  const t = draft();
  assert.throws(
    () =>
      readReply(
        fence({
          size: 99,
          cursor: { shape: "beam" },
          components: [
            { kind: "clock" },
            { kind: "symbol", color: "red", text: "a\nb" },
            { kind: "right" },
            { kind: "right" },
          ],
        }),
        t,
      ),
    (e) =>
      ["size must", "cursor.shape must", "components[0].kind", "components[1].color", "components[1].text", "components[3] is a second"]
        .every((s) => e.message.includes(s)),
  );
  const { ignored } = readReply(fence({ theme: "x", components: [{ kind: "symbol", icon: "x" }] }), t);
  assert.deepEqual(ignored, ["theme", "components[0].icon"]);
  for (const raw of ["", "no json", "{}", "[]", fence({ components: {} }), '{"components":[}', "x".repeat(200_001)])
    assert.throws(() => readReply(raw, t));
  assert.throws(() => readReply(fence({ components: Array(61).fill({ kind: "literal" }) }), t));
  assert.throws(() => readReply('{"__proto__":{"size":99},"components":[null]}', t));
});

test("hostile text in a reply stays text in real Zsh", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "shellcoat ai "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const evil = "$(touch pwned)`touch pwned`%F{red}';touch pwned;'\\";
  const { project } = readReply(
    fence({ components: [{ kind: "literal", text: evil, prefix: evil, suffix: "" }] }),
    draft(),
  );
  const out = execFileSync(
    "zsh",
    ["-fc", generate(project).Zsh + '\n_shellcoat_prompt\nprint -rnP -- "$PROMPT"'],
    { cwd: dir, encoding: "utf8" },
  ).replace(/\x1b\[[\d;]*m/g, "");
  assert.equal(out, evil + evil);
  assert.ok(!existsSync(join(dir, "pwned")));
});
