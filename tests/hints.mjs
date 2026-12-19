import test from "node:test";
import assert from "node:assert/strict";
import { create, hint, kinds, layout, migrate, structural } from "../src/lib/project.ts";
import { run, start } from "../src/lib/shell.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

test("following the hints shows every hidden part", () => {
  const p = create(migrate(Glacier), kinds.filter((k) => !structural(k)));
  for (const before of [[], ["cd ~/dev/web"], ["cd ~/dev/shellcoat"], ["cd ~"], ["ssh build-box"], ["cd ~/dev/web", "touch a", "git add ."]])
    for (const { kind } of p.components) {
      let s = before.reduce((s, c) => run(s, c).shell, start());
      const hidden = () => layout(p, s.ctx).find((c) => c.kind === kind).hidden;
      for (let step = 0; hidden() && step < 3; step++) {
        const { commands } = hint(hidden());
        assert.ok(commands.length, kind + " names a command: " + hidden());
        for (const c of commands) s = run(s, c).shell;
      }
      assert.equal(hidden(), "", kind + " after " + before.join(", "));
    }
});

test("hints split into a reason and commands", () => {
  assert.deepEqual(hint("Try cd ~/dev/web"), { reason: "", commands: ["cd ~/dev/web"] });
  assert.deepEqual(hint("None · try a b then c"), { reason: "None", commands: ["a b", "c"] });
  assert.deepEqual(hint("Disabled"), { reason: "Disabled", commands: [] });
  assert.deepEqual(hint(""), { reason: "", commands: [] });
});
