# Shellcoat implementation plan

19 December 2026 · v0.1 baseline → editable prompt builder

## Resume from the Desktop project

Run these commands from the directory containing package.json. Use Node 22.18+ with npm, Git and Zsh. If dependencies are absent and the lockfile is present, use npm ci.

```sh
npm test
npm run build
npm run dev
```

## Milestone 1 status · implemented and smoke-tested in Chrome

The offline build was exercised in a separate Chrome window with a disposable file. Glacier showed the Zsh guide. Matcha showed the expected Ghostty background and font size after selecting Dirty Git. Ember showed failure recovery, persisted after reload and displayed the JSON guide. Cancelling Minimal, applying Start empty, adding a symbol and undoing the replacement restored the Ember draft.

Remaining browser checks include actual downloads and reimport, clipboard fallback, keyboard reordering and narrow screens. The test suite covers JSON validation, migration and expanded Zsh prompts in temporary Git repositories.

## Milestone 1 — make the editor useful without choosing a palette

Deliver this first as one working flow. Preserve the existing Zsh, Ghostty and JSON downloads.

1. Capture fixtures for the three original themes and a modified draft. Replace the inferred Glacier type with a versioned project model and runtime validation. Keep each component's stable ID separate from its kind.
2. Convert the old shellcoat draft once into a new versioned storage key. Leave the original intact. Respect false flags, chosen symbol, path shortening, custom colors and font size. If parsing fails, offer recovery without overwriting the raw draft.
3. Add Minimal, Everyday Git and Start empty. Put palettes under Appearance. Browse without mutation, apply explicitly, and support undo. Blank means no injected path, Git or symbol.
4. Add directory, branch, dirty marker, exit status, symbol and literal text. Let users add, select, duplicate, remove and reorder components with accessible buttons. Support independent colors and weight. Start with directory depth, custom symbols and literal separators.
5. Render the ordered components from a simulated context. Generate equivalent Zsh from the same normalized model. Keep Ghostty output independent of prompt order. Export a full JSON snapshot and validate it on reimport.
6. Compare a clean branch, modified repository, plain directory and failure followed by success. Explain hidden segments. A dirty marker must work even if the branch label is disabled.

### Original design sketch

This sketch records the original proposal. For importable v2 data use Export theme → JSON. The implemented schema in src/project.ts keeps palette fields at the top level and stores styles, depth and punctuation directly on each component. Visibility rules follow the component kind and enabled flag.

```json
{
  "version": 2,
  "name": "My prompt",
  "components": [
    {"id":"dir1","kind":"directory","options":{"depth":"full"},"style":{"bold":true,"color":"#9FF5FF"}},
    {"id":"git1","kind":"branch","when":{"inRepo":true},"options":{"prefix":" │ "}},
    {"id":"dirty1","kind":"dirty","when":{"dirty":true},"options":{"text":"*"}},
    {"id":"exit1","kind":"exit","when":{"failed":true},"options":{"prefix":" [" ,"suffix":"]"}},
    {"id":"arrow1","kind":"symbol","options":{"text":" → "}}
  ],
  "terminal":{"background":"#191F2B","foreground":"#BAC3D3","fontSize":15,"cursor":"bar"}
}
```

Keep simulated context separate from saved settings. Use a typed union for component kinds and a small set of declarative predicates. Include separators in the segment they belong to, so hiding that segment also hides its punctuation. Treat arbitrary text as literal data. Do not evaluate user expressions. Validate all imported fields and escape shell quoting, prompt escapes and control characters appropriately.

### Definition of done

| Test | Expected result |
| --- | --- |
| Load a customized v0.1 draft | Appearance, hidden options and symbol survive migration and reload |
| Start empty and add a symbol | Only the chosen symbol appears. No Git commands are emitted |
| Move exit status before the directory | Preview and actual Zsh agree on order after failure and success |
| Remove branch and keep dirty marker | A modified repo still shows the marker. A clean repo and non-repo show none |
| Change only the palette | Order, rules, custom text and terminal font size remain unchanged |
| Type quotes, percent signs, dollar signs and Unicode | Literal content renders as intended without executing anything |
| Export and reimport JSON | Project round-trips. Invalid input leaves the existing draft intact |
| Open the standalone file offline | Editing, downloads and a manual copy fallback work |

## Milestone 2 — behavior and simulation

Add editable path, branch, staged, unstaged, untracked, conflicts, exit code, duration and SSH fixtures. Add timing with preexec and precmd and configurable thresholds. Capture the previous status before any other prompt work. Test zero, exact threshold and above threshold. Drag-and-drop with keyboard ordering is done (19 December 2026). Add direct preview selection, multiline and right prompt. Support undo across editor operations.

## Milestone 3 — contextual examples

Add SSH, then language detection, then optional Kubernetes and cloud context. Demonstrate each using paired scenarios. Identify prerequisites and gracefully handle missing commands. Avoid network calls on prompt redraw. Collect shared facts once per prompt and skip disabled checks. Measure render cost in and out of large repositories. Keep expensive checks optional.

## Milestone 4 — distribution

Test on clean Zsh and Oh My Zsh in isolated environments. Verify readable layouts at mobile and desktop widths, keyboard interaction, color contrast and true offline export. Document configuration conflicts. Decide on licensing, repository and hosting before publication. Consider a Go CLI only after manual export is reliable. Design preview, backup, idempotent application and restoration together.

## Next session

Finish the offline browser checks above. Start milestone 2 with editable simulated context and timing tests, preserving the v2 migration path and preview parity checks.

### GitHub Pages deployment preparation

Added `.github/workflows/pages.yml` for tested deployments from main. The README covers Pages setup and manual reruns. First hosted verification is pending. Check the deployed URL, reload a draft and try a JSON round trip there.
