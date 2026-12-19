# Shellcoat redesign plan · the living terminal

19 December 2026 · branch `feature/desktop-redesign` (from `master` at 4b9aeb0)

## Why

The current site reads like a settings panel: a list on the left, a preview in a box, colour swatches below. It works, but it does not show what Shellcoat is for. The page should be the demo. People should learn the product by using a terminal, not by reading form labels.

## Decisions

| Question | Decision |
| --- | --- |
| One page or a landing page plus an editor? | One page (confirmed). The desktop is the editor. |
| Theme | Dark only (confirmed). The System/Light/Dark menu goes away. |
| First step | A terminal you can type into. It replaces the scenario dropdown. |
| Libraries | None added. React, TypeScript, Vite and CSS only. Keep `dist/Shellcoat.html` working offline. |
| Inspiration | A fake desktop as the demo is a common pattern. Use our own layout, colours and windows. Do not recreate another product's page. |

## Principles

1. **The page is the demo.** Every decoration does a job: a menu holds actions, a window holds settings, a dock holds parts.
2. **Edit where you look.** The prompt in the terminal is the editor. Lists and panels are fallbacks.
3. **Nothing real runs.** The terminal knows a fixed set of pretend commands. User input is data, rendered as text, never evaluated. Fictional names only.
4. **Exports stay exact.** The data model, the Zsh generator and the test suite do not change shape for the redesign. Preview and Zsh must keep agreeing.
5. **Usable at every step.** Each phase ships a working editor. No half-moved controls.
6. **Every pointer action has a keyboard path** and every change is announced to screen readers.
7. **Label what is browser-only.** Desktop chrome, clock and backdrop are decoration; terminal settings are Ghostty; the prompt is Zsh.

## Architecture

- `src/shell.ts` (new): the pretend shell. `run(state, input)` returns the next state and output lines. Pure functions, unit-tested in Node. The current prompt context comes from shell state, so the preview, the Prompt order hints and Simulated values all read one source.
- `src/main.tsx`: the terminal renders a history of entries (prompt snapshot, command, output) and a live input line on the current prompt, with the right side pinned to the edge.
- Later phases split UI into `src/desktop/*` (menu bar, windows, dock) once the shape settles.
- `src/project.ts` and `src/generate.ts` stay the source of truth for prompts. Hidden-part hints point at commands to try.

## Phases and checklist

### Phase 0 · Groundwork
- [x] Update `master`, branch `feature/desktop-redesign`.
- [x] Write this plan.
- [x] Dark only: remove the website theme menu and light tokens; keep one dark palette.
- [ ] Merge `feature/look-picker` into `master` (or into this branch) before Phase 3 needs the Look menu.

### Phase 1 · The terminal you can type into
- [x] `src/shell.ts` with commands: `help`, `cd`, `ls`, `pwd`, `cat`, `touch`, `vim`/`nano`/`code <file>`, `echo`, `git status`, `git add`, `git commit`, `git switch -c`, `git merge`, `git merge --abort`, `true`, `false`, `sleep N`, `go test ./...`, `ssh build-box`, `exit`, `clear`. Unknown commands answer `command not found` with a hint.
- [x] Each command sets exit status and a simulated duration; `sleep 5` takes 5 s without waiting.
- [x] Git state is remembered per repository and survives `cd` out and back.
- [x] `ssh build-box` opens a remote session; `exit` returns to the local one.
- [x] Terminal shows history and a live input on the current prompt; ↑/↓ recall commands; clicking the terminal focuses the input.
- [x] Suggestion chips under the terminal type a command for you (`touch notes.md`, `git add .`, `false`, `sleep 5`, `ssh build-box`, `go test ./...`).
- [x] A starting session replaces the Session scenario; the Scenario dropdown is removed.
- [x] Simulated values edit the live shell state directly.
- [x] Hidden-part hints name a command to try (for example "Nothing staged · try git add .").
- [x] Tour updated for the terminal.
- [x] Tests: `tests/shell.mjs` covers every command, state round-trips, input as plain data, length limits.
- [x] Browser check: typing, history, chips, hints, segment click, undo unaffected, tour restore.
- [ ] Phone-width check of the terminal input (iOS zooms inputs under 16px).

### Phase 2 · Edit the prompt in place
- [ ] Hovering a prompt segment outlines it; clicking opens a floating settings popover next to it.
- [ ] Drag segments within the prompt line; keyboard: focus a segment, Alt+←/→ moves it.
- [ ] A `+` at the end of the prompt opens the parts menu.
- [ ] The Prompt order list becomes a compact fallback panel.

### Phase 3 · The desktop
- [ ] Menu bar: Shellcoat · File (Import, Export) · Look (looks, palettes) · Help (tour, shortcuts). Simulated clock labelled as decoration.
- [ ] Windows with fixed homes, movable and closable: Look, Export (one-line "copy, paste in `zsh -f`"), What's in your prompt (plain-English summary).
- [ ] Dock of prompt parts; drag onto the terminal to add, or press Enter on a focused dock item.
- [ ] Hero line ("Dress your shell.") and backdrop glow tinted by the palette.
- [ ] Footer credit stays.

### Phase 4 · Guidance and phones
- [ ] Three-step intro card under the menu bar: type `false`, click the red ✗, copy your prompt. Uses the existing tour engine.
- [ ] Phone layout: terminal plus a bottom sheet for settings; no floating windows.
- [ ] Reduced-motion support for every animation.

### Phase 5 · Ship
- [ ] Full test run, build, offline HTML check.
- [ ] Browser pass on desktop and phone, keyboard only.
- [ ] README screenshots retaken; knowledge base and plan updated.
- [ ] Pull request from `feature/desktop-redesign` to `master`.

## Acceptance

- A first-time visitor can produce a two-line prompt with exit status on the right and copy the Zsh within two minutes, without reading docs.
- All existing tests pass unchanged, plus new shell tests.
- Keyboard-only use reaches every action.
- `dist/Shellcoat.html` works offline.

## Risks

- **Gimmick over use.** Keep windows few with fixed homes.
- **Phone fit.** A desktop does not fit a phone; Phase 4 owns this.
- **Pretend shell scope creep.** Only commands that change prompt state, plus `help`, `ls`, `cat`, `pwd`, `clear`.
- **Merge conflicts** with `feature/look-picker` in `src/main.tsx`. Merge it early.
