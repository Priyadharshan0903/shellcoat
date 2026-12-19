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

## Milestone 2 — behavior and simulation · complete

### Progress · 19 December 2026

Done and tested:

- **Duration component** with a per-component threshold (0–3600 s, one decimal). The generated Zsh loads zsh/datetime, records the start in a preexec hook and computes elapsed time once in precmd, after capturing `$?`. The start resets after each prompt, so an empty Return shows nothing. Below a minute it shows truncated tenths (4.2s), above it minutes and seconds (1m 15s). The preview's `took()` uses the same format.
- **Tests** (tests/timing.mjs) run the generated code in `zsh -f` for threshold zero, exactly at the threshold, just below, above a minute, a fractional threshold, a failed timed command, no command since the last prompt, and the real preexec function. Note: `zsh -f` reading stdin runs preexec before every line, so the harness unregisters the hook and calls `_shellcoat_preexec` itself. A manual check in an interactive zsh under `script` confirmed `sleep 1.3` → `1.3s`, then an empty Return hides it.
- **Editable simulated values** (Custom scenario): path, branch, uncommitted changes, exit code and last command duration. Browser only and never exported. Clearing the branch also clears changes, matching real Git.
- v2 drafts saved before Duration load with a default threshold of 3.
- Drag-and-drop with keyboard ordering.
- **Split Git status**: Staged (+), Unstaged (!), Untracked (?) and Conflicts (=) components. Every change marker, including Dirty, shares one `git status --porcelain` per prompt; the XY codes are parsed in Zsh (`??` untracked, `DD AU UD UA DU AA UU` conflicts, otherwise X staged and Y unstaged). When neither Dirty nor Untracked is enabled the call adds `-uno` to skip the untracked scan. Tests (tests/gitstatus.mjs) drive a temporary repository with the user's Git config disabled through untracked, staged, staged plus unstaged, committed, unstaged, removed from the index and a real merge conflict, comparing each with the preview. Simulated values has one toggle per kind; Dirty follows any of them, and all clear outside Git.
- New Git markers are inserted after the last Git component; other new parts go before a trailing symbol.
- The visible "Prompt studio" heading was removed (kept for screen readers); Start from leads the page.
- **SSH**: a User & host component renders `%n@%m` only when `SSH_CONNECTION`, `SSH_CLIENT` or `SSH_TTY` is set, checked once per prompt and emitted only when enabled. Real names are filled in by Zsh at runtime; exports contain none. The preview trims the host at the first dot like `%m`. A Remote scenario shows the same checkout locally, then over SSH, and Simulated values adds an SSH toggle with fictional User and Host. The Remote work example (host, directory, branch, dirty, exit, symbol) is published now that its behavior exists. Tests (tests/ssh.mjs) run Zsh with each SSH variable set and with none, and check the example exports no names.

- **New line and Right side**: New line is a component that breaks the prompt; Right side is a divider row, and everything below it goes to RPROMPT. One `place()` rule in src/project.ts decides each part's side for the preview, the list and the generator: only the first enabled Right side counts, New line on the right is ignored, and both cases show a reason in the list. The generator only writes RPROMPT when a Right side is enabled, so a user's own RPROMPT is otherwise untouched. The preview pins the right side to the edge of the prompt's last line, as Zsh draws it. The Long builds example (directory, branch, dirty, New line, symbol | exit, duration) is published. Tests (tests/layout.mjs) expand PROMPT and RPROMPT in `zsh -f` for two-line prompts, a disabled divider, a stray New line, a second divider and an empty right side; a manual interactive check under `script` showed `✗ 1 3.3s` on the right after a failed slow command.
- Prompt order rows have their own remove button, Delete key and Undo, and dragging lifts the row with a drop outline.

- **Undo and redo** for every draft change (100 steps in memory) with header buttons and ⌘Z / ⇧⌘Z (Ctrl+Z / Ctrl+Y). Edits that share a key merge into one step: typing in one field, one color slider, one drag (however slow), repeated arrow moves of one row. Text fields keep native undo. Apply, import and reset are ordinary steps, replacing the old single "Undo replacement"; the inline "Removed · Undo" uses the same history and disappears after any other edit. Checked in Chrome with real keyboard and mouse input.

**Milestone 2 is complete (19 December 2026).** Still worth doing: direct preview selection polish (segments are clickable but not highlighted).

### Original scope

Add editable path, branch, staged, unstaged, untracked, conflicts, exit code, duration and SSH fixtures. Add timing with preexec and precmd and configurable thresholds. Capture the previous status before any other prompt work. Test zero, exact threshold and above threshold. Drag-and-drop with keyboard ordering is done (19 December 2026). Add direct preview selection, multiline and right prompt. Support undo across editor operations.

## Milestone 3 — contextual examples

Add SSH, then language detection, then optional Kubernetes and cloud context. Demonstrate each using paired scenarios. Identify prerequisites and gracefully handle missing commands. Avoid network calls on prompt redraw. Collect shared facts once per prompt and skip disabled checks. Measure render cost in and out of large repositories. Keep expensive checks optional.

## Milestone 4 — distribution

Test on clean Zsh and Oh My Zsh in isolated environments. Verify readable layouts at mobile and desktop widths, keyboard interaction, color contrast and true offline export. Document configuration conflicts. Decide on licensing, repository and hosting before publication. Consider a Go CLI only after manual export is reliable. Design preview, backup, idempotent application and restoration together.

## Editor polish · feature/editor-polish

- Preview mode protects the current draft from menu and history actions. Look resets the path accent independently.
- The simulated shell remembers the latest custom Git folder and restores local state on SSH exit. Manual controls and typed Git commands share the same session.
- Selecting the current line layout preserves component IDs and history. New lines go on the left. The prompt list distinguishes right-side components and the dock groups related parts.
- Focus mode keeps the terminal mounted. Offline Chrome checks covered switching modes, preview safeguards, Long builds, new line placement and undo. Mobile and cross-browser checks remain open.

## Next session

The living-terminal redesign (docs/REDESIGN.md) is complete on `feature/desktop-redesign`. 
Finish the offline browser checks above. Milestone 2 is complete. The Look picker has Plain and Words (branch feature/look-picker): `restyle()` changes prefix, suffix and symbol text only, `lookOf()` detects the active look, and tests/looks.mjs checks Words in real Zsh. Words shows change markers as `main !?`; grouped brackets like `[!?]` need generator support. Still to do from the visual roadmap: optional Blocks with a labeled Nerd Font requirement, project versions (Node, Go, Python, package) read from files rather than commands, and realistic preview output with a 16-color ANSI palette in the Ghostty export. The founder moved away from filled powerline segments, so Blocks must stay optional.

### GitHub Pages deployment preparation

Added `.github/workflows/pages.yml` for tested deployments from master. The README covers Pages setup and manual reruns. First hosted verification is pending. Check the deployed URL, reload a draft and try a JSON round trip there.
