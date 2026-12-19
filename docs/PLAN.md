# Shellcoat implementation plan

19 December 2026 · v0.1 baseline → editable prompt builder

## Resume from the Desktop project

Run these commands from the directory containing package.json. Use Node 22.18+ with npm, Git, Zsh and Python 3.11+ for the manifest tests. If dependencies are absent and the lockfile is present, use npm ci.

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

This sketch records the original proposal. For importable v2 data use Export theme → JSON. The implemented schema in src/lib/project.ts keeps palette fields at the top level and stores styles, depth and punctuation directly on each component. Visibility rules follow the component kind and enabled flag.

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

- **New line and Right side**: New line is a component that breaks the prompt; Right side is a divider row, and everything below it goes to RPROMPT. One `place()` rule in src/lib/project.ts decides each part's side for the preview, the list and the generator: only the first enabled Right side counts, New line on the right is ignored, and both cases show a reason in the list. The generator only writes RPROMPT when a Right side is enabled, so a user's own RPROMPT is otherwise untouched. The preview pins the right side to the edge of the prompt's last line, as Zsh draws it. The Long builds example (directory, branch, dirty, New line, symbol | exit, duration) is published. Tests (tests/layout.mjs) expand PROMPT and RPROMPT in `zsh -f` for two-line prompts, a disabled divider, a stray New line, a second divider and an empty right side; a manual interactive check under `script` showed `✗ 1 3.3s` on the right after a failed slow command.
- Prompt order rows have their own remove button, Delete key and Undo, and dragging lifts the row with a drop outline.

- **Undo and redo** for every draft change (100 steps in memory) with header buttons and ⌘Z / ⇧⌘Z (Ctrl+Z / Ctrl+Y). Edits that share a key merge into one step: typing in one field, one color slider, one drag (however slow), repeated arrow moves of one row. Text fields keep native undo. Apply, import and reset are ordinary steps, replacing the old single "Undo replacement"; the inline "Removed · Undo" uses the same history and disappears after any other edit. Checked in Chrome with real keyboard and mouse input.

**Milestone 2 is complete (19 December 2026).** Still worth doing: direct preview selection polish (segments are clickable but not highlighted).

### Original scope

Add editable path, branch, staged, unstaged, untracked, conflicts, exit code, duration and SSH fixtures. Add timing with preexec and precmd and configurable thresholds. Capture the previous status before any other prompt work. Test zero, exact threshold and above threshold. Drag-and-drop with keyboard ordering is done (19 December 2026). Add direct preview selection, multiline and right prompt. Support undo across editor operations.

## Milestone 3 — contextual examples

SSH and Node.js, Go and Python project detection are implemented. The Project versions example pairs three simulated checkouts with Home. Each has its own Git state, file contents, version and test command. The Zsh generator shares one bounded directory walk between enabled language parts. Disabled languages emit no checks.

Verification includes expanded Zsh and preview parity, mixed projects, subdirectories, Git boundaries, untrusted file contents, disabled parts and JSON round trips in `tests/runtimes.mjs`. Offline Chrome checks covered switching projects, running simulated pytest, returning Home and undoing the example. A local 200-redraw check with just the three runtime parts measured roughly 0.2–0.4 ms per redraw on temporary directories. Large real repositories and network mounts remain unmeasured.

Package, Ahead, Behind and Jobs are implemented as optional v2 parts. Project versions includes the release from a JSON or TOML manifest. Git & jobs demonstrates local upstream counts and background jobs. The simulator and direct controls share one session. Each enabled check runs at most once per redraw, even across both prompt sides. The package parser runs only on cache misses.

Tests cover a diverged temporary Git repository, missing upstream, detached HEAD, real background jobs, wait, malformed and oversized manifests, same-size updates and simulated session isolation. Offline Dia checks confirmed Node 22.14.0 alongside release v2.4.1, a background job and a simulated upstream commit. The expanded dock was rechecked in headless Chromium at 1440 px, and the default layout at 390, 1180 and 1440 px.

Next, review optional Kubernetes and cloud context separately. Keep detection local and avoid network calls on prompt redraw.

## Milestone 4 — distribution

Test on clean Zsh and Oh My Zsh in isolated environments. Verify readable layouts at mobile and desktop widths, keyboard interaction, color contrast and true offline export. Document configuration conflicts. Decide on licensing, repository and hosting before publication. Consider a Go CLI only after manual export is reliable. Design preview, backup, idempotent application and restoration together.

## Editor polish · feature/editor-polish

- Preview mode protects the current draft from menu and history actions. Look resets the path accent independently.
- The simulated shell remembers the latest custom Git folder and restores local state on SSH exit. Manual controls and typed Git commands share the same session.
- Selecting the current line layout preserves component IDs and history. New lines go on the left. The prompt list distinguishes right-side components and the dock shows common parts first.
- Focus mode keeps the terminal mounted. Offline Chrome checks covered switching modes, preview safeguards, Long builds, new line placement and undo. Mobile and cross-browser checks remain open.

### Protection against prompt injection · implemented

See the security paragraph in `docs/KNOWLEDGE.md`. Still open: `master` has no branch protection, and workflow actions are pinned to major versions, not commits.

### Help me choose · implemented

Three questions on the page lead to three designs, with no AI needed. Designs go through `readLink` and the shared preview. Tests: `tests/choose.mjs` covers every combination of answers.

### The AI interviews the user · implemented

Edit with AI starts a chat in Claude or ChatGPT, or copies a command for Claude Code or Codex. `llms.txt` holds the questions, three starting moods and the instruction to leave the Zsh to Shellcoat. Describing a change and pasting a reply are still there, closed by default. Tests: `tests/invite.mjs`. Still to verify by hand after publishing: a full interview in each of the four assistants.

### Preview panel · implemented

Previewing an example, link or AI reply replaces Copy Zsh with Use this design and Keep mine, adds a Preview / Yours switch to the terminal and shows What changes in place of Look. People without a design of their own see what the design contains instead. `compare()` in `src/lib/changes.ts` supplies the list and colors.

### AI opens a design by link · implemented

A user asks their own AI for a prompt and opens the link it returns. Copy for AI asks for a link first, with JSON as the fallback, and `keep=true` lets a link change parts without resetting the user’s settings. Links, the change summary, `llms.txt`, `schema.json` and the fix for saving an untouched default are in place. The Pages workflow publishes both files beside the page at https://priyadharshan0903.github.io/shellcoat/. Tests: `tests/link.mjs`, `tests/guide.mjs`. The Prompt window now uses one line per part, with a button that runs the command that shows a hidden part (`tests/hints.mjs` follows every hint).

Still to verify by hand: links and pasted replies from real Claude and ChatGPT sessions once the site is published, and the cursor and palette in real Ghostty. README screenshots show an older layout. Consider a local MCP server only if links are not enough. `editor-polish.bundle` is untracked and should stay out of commits.

### Edit with AI and cursor settings · implemented

Copy for AI works with any chat through copy and paste. `tests/ai.mjs` covers reply parsing, defaults, rejected values and hostile text in real Zsh. `tests/cursor.mjs` covers older drafts, exports and invalid values. Still to verify: replies from real models, and the cursor in a real Ghostty window.

### Page cleanup · implemented

The default page went from 91 to 65 controls without removing a prompt feature. The dock moved under the terminal and shows eight common parts, with More for the rest. Less common examples moved under More. Try shows five commands plus help. The plain-words summary moved to Export, and Focus mode to the terminal title bar. The Look menu, Add menu and clock were removed because they repeated other controls or did nothing. README screenshots still show the earlier layout.

### ANSI command output and Ghostty palette · implemented

The Look window edits slots 0–15 with the existing color mixer. The terminal stores simulated output as styled spans so edits also recolor scrollback. Run `colors`, `ls`, `git status`, `git diff` or the sample test commands. The Ghostty export includes all 16 entries. The Zsh export is unchanged.

`tests/ansi.mjs` covers migration, invalid imports, JSON round trips, slot order, recoloring and prompt independence. In the offline build in Dia, changing slot 1, resetting, undoing and reloading preserved the edited value in the Ghostty export. Still to verify on a machine with Ghostty installed is a native configuration check and a comparison with actual indexed output.

### React folder structure · implemented

The page was split from one 2,551-line `src/main.tsx` into `App.tsx`, `components/`, `hooks/`, `context/`, `lib/` and `styles/`. It should look and behave as before. The README shows the layout and CONTRIBUTING.md says what goes where.

## Next session

The living-terminal redesign (docs/REDESIGN.md) is complete on `feature/desktop-redesign`. 
Finish the offline browser checks above. Milestone 2 is complete. The Look picker has Plain and Words (branch feature/look-picker): `restyle()` changes prefix, suffix and symbol text only, `lookOf()` detects the active look, and tests/looks.mjs checks Words in real Zsh. Words shows change markers as `main !?`; grouped brackets like `[!?]` need generator support. Optional Blocks with a labeled Nerd Font requirement remain on the visual roadmap. The founder moved away from filled powerline segments, so Blocks must stay optional.

### GitHub Pages deployment preparation

Added `.github/workflows/pages.yml` for tested deployments from master. The README covers Pages setup and manual reruns. First hosted verification is pending. Check the deployed URL, reload a draft and try a JSON round trip there.
