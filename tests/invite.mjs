import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { agents, chatLink, chats, invite, startCommand } from "../src/lib/invite.ts";
import { llms } from "../src/lib/guide.ts";
import { moods } from "../src/lib/choose.ts";
import { readLink, site } from "../src/lib/link.ts";
import { create, migrate } from "../src/lib/project.ts";
import Glacier from "../src/themes/Glacier.json" with { type: "json" };

const bases = [undefined, "http://localhost:5173/", "http://localhost:5173/it's $(touch pwned) `x`/"];

test("chat links carry the whole message and stay short", () => {
  for (const name of Object.keys(chats))
    for (const base of bases) {
      const url = new URL(chatLink(name, base));
      assert.equal(url.searchParams.get("q"), invite(base));
      assert.equal(url.hash, "");
      assert.ok(url.href.length < 2000, name + " " + url.href.length);
    }
  assert.ok(invite().includes(site + "llms.txt") && !invite().includes("Start the links"));
  assert.ok(invite(bases[1]).includes("Start the links with http://localhost:5173/# "));
  assert.ok(invite().length < 250, "short enough to check at a glance");
});

test("terminal commands pass the message as one plain argument in Zsh", () => {
  for (const name of Object.keys(agents))
    for (const base of bases) {
      const fake = agents[name] + '() { print -rn -- "$#:$1" }\n';
      const out = execFileSync("zsh", ["-fc", fake + startCommand(name, base)], { encoding: "utf8" });
      assert.equal(out, "1:" + invite(base));
      assert.ok(!startCommand(name, base).includes("\n"));
    }
});

test("every mood opens and stays readable", () => {
  const t = create(migrate(Glacier), "everyday");
  const light = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  for (const { label: name, hash } of Object.values(moods)) {
    assert.ok(llms().includes("- " + name + ": " + hash));
    const { project: p, ignored } = readLink(
      "#parts=host,directory,branch,dirty,ahead,behind,node,go,python,exit,duration,symbol&" + hash, t);
    assert.deepEqual(ignored, []);
    const shown = [p.foreground, ...p.components.flatMap((c) => [c.color, c.failureColor].filter(Boolean))];
    for (const color of shown) {
      const [a, b] = [light(color), light(p.background)].sort((x, y) => y - x);
      assert.ok((a + 0.05) / (b + 0.05) >= 4.5, name + " " + color);
    }
  }
});
