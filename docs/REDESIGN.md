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

- `src/lib/shell.ts` (new): the pretend shell. `run(state, input)` returns the next state and output lines. Pure functions, unit-tested in Node. The current prompt context comes from shell state, so the preview, the Prompt order hints and Simulated values all read one source.
- `src/components/terminal/TerminalPreview.tsx`: the terminal renders a history of entries (prompt snapshot, command, output) and a live input line on the current prompt, with the right side pinned to the edge.
- The UI is split by area in `src/components/`: layout, terminal, editor, dialogs, preview, tour and shared controls in `ui`.
- `src/lib/project.ts` and `src/lib/generate.ts` stay the source of truth for prompts. Hidden-part hints point at commands to try.

## Phases and checklist

### Phase 0 · Groundwork
- [x] Update `master`, branch `feature/desktop-redesign`.
- [x] Write this plan.
- [x] Dark only: remove the website theme menu and light tokens; keep one dark palette.
- [x] Merge `feature/look-picker` into this branch.

### Phase 1 · The terminal you can type into
- [x] `src/lib/shell.ts` with `help`, `cd`, `ls`, `pwd`, `cat`, `touch`, `vim`/`nano`/`code`, `echo`, `git status/add/commit/switch/merge/pull`, `true`, `false`, `sleep N`, `go test`/`npm test`, `ssh`, `exit`, `clear`. Unknown commands answer `command not found` with a hint.
- [x] Each command sets exit status and a simulated duration; an empty Return times nothing.
- [x] Git state is remembered per repository and survives `cd` out and back.
- [x] `ssh build-box` opens a remote session in the same folder; `exit` returns.
- [x] History, live input on the current prompt, ↑/↓ recall, click to focus.
- [x] Try chips; opening session replaces the Session scenario; Scenario dropdown removed.
- [x] "Set values directly" edits the live shell state.
- [x] Hidden-part hints name a command to try.
- [x] Tests: `tests/shell.mjs`.
- [x] Phone-width input uses 16px so iOS does not zoom.

### Phase 2 · Edit the prompt in place
- [x] Live prompt segments outline on hover; click or Enter opens a settings popover beside the segment. Rows in the Prompt window open the same popover.
- [x] Drag segments sideways within the prompt line; Alt+←/→ on a focused segment moves it. One drag is one undo step.
- [x] Adding parts: the dock and the Prompt window's **Add** menu (instead of a `+` inside the prompt line, which would read as typed text).
- [x] The Prompt order list stays as the Prompt window: the keyboard-friendly fallback.

### Phase 3 · The desktop
- [x] Menu bar: Shellcoat · File (Copy Zsh, Export, Import JSON, Reset) · Look (looks, palettes) · Help (Quick start, Full tour, Keyboard shortcuts, GitHub). Undo, redo, GitHub and a clock that shows the visitor's local time as decoration.
- [x] Windows with fixed homes: Prompt, In plain words, Look; the terminal is the centre window. Windows collapse; they do not move, which keeps homes predictable.
- [x] Dock of prompt parts; click, Enter, or drag onto the terminal (it highlights while a part hovers).
- [x] Hero ("Dress your shell. Type it. Click it. Copy it."), Copy Zsh, Export and a "paste into zsh -f" pill; backdrop grid and glow tinted by the palette.
- [x] Footer credit stays.

### Phase 4 · Guidance and phones
- [x] Three-step quick start under the menu bar, shown once (`shellcoat.introSeen`): run `false`, click a part, copy. Steps advance on their own; the page stays usable (passive tour: no dimming, no focus stealing).
- [x] Full nine-step tour under Help, updated for the desktop and popover.
- [x] Tablet: terminal first, windows below. Phone: one column, settings as a bottom sheet, dock as one scrolling row of icons.
- [x] Reduced-motion support for popover, pulse, dock and terminal transitions.

### Phase 5 · Ship
- [x] Full test run (45 tests), type check, build, standalone HTML.
- [x] Browser pass in headless Chrome: desktop, tablet and phone; keyboard and pointer flows (intro, popover, segment drag, Alt+arrows, dock click and drop, menus, shortcuts, undo, full tour).
- [x] README screenshots retaken; knowledge base and plans updated.
- [x] Pull request from `feature/desktop-redesign` to `master`.

### After review · 19 December 2026
- [x] Removed the Glacier, Matcha and Ember palette picker from the page and the Look menu. The palettes stay in the data model for older drafts, Reset and default terminal colours.
- [x] **Lines**: One line or Two lines (`lines()` / `linesOf()` in src/lib/project.ts) adds or removes a New line before the last left-side symbol, adding a symbol if there is none. Independent of style.
- [x] **Accent**: nine swatches and a custom colour set the path colour (`accent()`).
- [x] Choosing what is already chosen no longer adds an undo step.
- [x] Tests: tests/layout-choice.mjs.

### Cleanup · 19 December 2026
- [x] Dock under the terminal with eight common parts and More. This replaces the floating dock, the Add menu and the phone icon row.
- [x] Look menu, clock and In plain words window removed. The summary is in Export.

### Open-source launch · 19 December 2026
- [x] Star button with live count in the menu bar; one-time star prompt after the first copy (`src/components/community/`).
- [x] Optional GoatCounter visit counts on the hosted site, off by default, Do Not Track respected, disclosed in the footer and README.
- [x] Page description and link previews (Open Graph); `<noscript>` note.
- [x] Tests run on every pull request (`.github/workflows/test.yml`).
- [x] CONTRIBUTING.md.
- [x] MIT LICENSE added (README, CONTRIBUTING and package.json reference it).

Not done: windows cannot be dragged around (by choice, see Phase 3); drag-and-drop from the dock uses the browser's drag API, which touch screens do not support, so phones add parts by tapping.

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
