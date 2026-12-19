# Shellcoat product knowledge base

19 December 2026 · Product direction after testing v0.1

## What users should be able to do

A developer should be able to describe the work they do, open a relevant example or start empty, change how the terminal behaves and looks, and leave with configuration they can inspect and use. The editor should teach the feature by showing when it becomes useful.

The founder liked the original compact A prompt and the Ghostty-inspired A+ refinement. He asked for the entire path to be heavier and brighter than the surrounding text. The existing agnoster username and filled blue powerline path were what he wanted to move away from. Keep a one-line default, a bold full path, restrained Git details and an exit code near the symbol. Make each choice editable, including removing the path.

The prototype put Glacier, Matcha and Ember at the top. During review, the founder pointed out that this makes color feel like the whole product. The three palettes were later removed from the page (19 December 2026) in favour of One line / Two lines, Plain / Words and an accent colour; they remain in the data model for older drafts and defaults. Choosing one should leave order, behavior, visibility and custom text intact.

## Experience to design for

Imagine a Go developer who runs tests all day. They choose an example with the directory, Git branch, duration and exit code. They move duration after the branch and set its threshold to three seconds. A successful 200 ms command shows only the path, branch and symbol. A failed 4.2 s test also shows elapsed time and the exit code. They change the palette, confirm that both rules survived, and copy only the Zsh configuration. This journey now works: add Duration, move it after the branch and set Show after to 3 s.

| Starting point | What it demonstrates | Useful simulation |
| --- | --- | --- |
| Start empty | Add any component in any order | Empty prompt, then a literal symbol |
| Minimal | Full path, failure status, symbol | A directory outside Git and a missing file |
| Everyday Git | Branch, independent dirty flag, exit status | Clean checkout, edit, commit, failed test |
| Remote work | Show user and host only over SSH | Same folder locally and remotely |
| Go or full-stack | Show the relevant runtime inside a project | Enter and leave a Go or Node repository |
| Operations | Namespace, cluster or cloud profile with a production warning | Compare staging with production using synthetic values |
| Long builds | Duration threshold, line break, right prompt | Short command and slow build |

Only publish examples whose behavior is implemented. A user can combine pieces from different examples. Avoid locking features behind a role.

## Interaction principles

- Let users inspect an example before replacing their draft. Offer a separate blank start and a way to undo replacement. Never silently discard edits.
- Use a component library, a central preview with an ordered composition area, and a selected-component inspector. Add move buttons and keyboard access alongside drag-and-drop. On small screens stack the controls and keep the preview reachable.
- Clicking a preview segment should select its settings. Keep hidden components selectable in the ordered list. Explain why a segment is hidden and offer a scenario that reveals it.
- Give each component independent appearance, behavior and visibility controls. Let users change text, color, weight, separators, placement and conditions where meaningful.
- Preview inputs are fictional. They must never be exported as a real username, branch, host or cluster. The browser does not run the user's shell.
- Show generated code, dependencies, what changes, how to try it temporarily and how to undo it. Prefer built-in Zsh and ordinary glyphs. Make font or external command requirements explicit.

## Ownership of settings

| Destination | Examples |
| --- | --- |
| Zsh | Prompt order, path depth, bold text, branch, status, timing and visibility |
| Ghostty | Terminal background, foreground, cursor and font size |
| Shellcoat JSON | Editable project, version, ordered components, appearance and rules |
| Browser only | Demo commands, fake repository state, surrounding artwork and device frame |

Keep prompt-only export useful to people who already like their terminal appearance. Review each terminal integration separately before promising compatibility.

## Website appearance

The site is dark only (decided 19 December 2026; the old Light/Dark/System menu and `shellcoat.siteTheme` are gone). The dark interface tokens and the layered terminal window mark in `src/shellcoat.svg` are browser-only. The header and favicon share one inline asset for offline use. Colors come from tokens at the top of `src/style.css`: warm neutrals, an ink or ivory accent, muted icons and small radii (10px cards, 6px controls). The preview backdrop is a neutral dot grid with a faint glow taken from the palette's path color. The layout is flat: hairlines and spacing separate sections instead of boxed cards. A 300px sidebar holds Prompt order (with a single Add menu) and Appearance (palettes, with Ghostty terminal settings collapsed). The workspace holds the preview, with a Scenario menu, and the selected component's settings, with Duplicate and Remove as header icons. Helper text is limited to the simulated-data caption. Tags mark which settings export to Zsh and which to Ghostty. A guided tour (`src/tour.tsx`, opened from **Tour** in the header) spotlights each area in nine steps and marks new features. Steps may change browser-only view state (scenario, example preview, open panels), which is restored when the tour ends; they never edit the draft. `shellcoat.tourSeen` hides the header's new-dot after the first run. Custom menus and the color editor live in `src/controls.tsx`. Swatches, RGB sliders and six-digit hex values update the draft immediately. Reset restores the color from when the picker opened.

## Current implementation and limits

The editor opens the saved project or Everyday Git in Glacier. Examples preview separately until applied. Every draft change goes into an in-memory history (100 steps) with Undo and Redo buttons and ⌘Z / ⇧⌘Z; edits sharing a key (one field, one slider, one drag) merge into a step. Appearance changes the normal colors of existing components and the terminal palette. It preserves failure overrides, order, visibility, text, weight, depth and font size.

- `src/project.ts` defines the v2 schema, validation, legacy migration, examples, palette changes and simulated segments. Zero depth means full path. Each component has its own ID, enabled flag, weight, color, optional failure color and surrounding text. Branch, dirty and exit conditions follow their kinds.
- `src/main.tsx` manages the draft, inspector, simulated scenarios and exports. It writes `shellcoat.v2` and leaves `shellcoat` intact. Invalid stored data pauses saving and offers recovery. JSON imports accept validated v2 snapshots.
- `src/generate.ts` emits the ordered left prompt, Ghostty settings and editable JSON. The precmd hook captures status first. Branch and dirty checks run independently, once per enabled kind. Git status is synchronous. The snippet enables PROMPT_PERCENT and disables PROMPT_SUBST and PROMPT_BANG. Check theme interactions before persistent installation.
- `themes/` contains the original palettes and reset defaults. `tests/fixtures/` freezes the three originals and a modified draft. Tests compare expanded Zsh text with preview segments across repository states and failure recovery.
- `src/style.css` controls the responsive layout and browser artwork. `standalone.mjs` embeds built assets into dist/Shellcoat.html.

The site is a dark desktop (see docs/REDESIGN.md): a menu bar, a hero, a typeable pretend terminal in the centre (`src/shell.ts`), Prompt / In plain words / Look windows, a dock of parts and a settings popover that opens beside the clicked prompt part. Prompt order uses a drag handle per row (pointer, pen and touch) that also accepts ArrowUp and ArrowDown and announces the new position. Duration and editable simulated values (the Custom scenario) are implemented; see docs/PLAN.md milestone 2 progress. Split Git status (staged, unstaged, untracked, conflicts), SSH-only user and host, and the Remote work example are implemented. New line, Right side (RPROMPT) and the Long builds example are implemented. General edit history (undo and redo) is implemented. Browser storage for local files varies by browser and file location. Keep a JSON backup.

## Scope and decisions

The initial target is macOS, Zsh and optional Ghostty settings. The website runs locally without an account or backend. On the hosted site only, the menu bar fetches the public star count from the GitHub API (cached an hour), a one-time card asks for a star after the first copy, and anonymous GoatCounter visit counts run if the build sets `VITE_GOATCOUNTER` (repository variable `GOATCOUNTER_CODE`); Do Not Track and Global Privacy Control are respected. Without the variable no counting code is built in. React, TypeScript, Vite, plain CSS, Lucide and npm are in use. Earlier discussion of a pnpm monorepo, xterm.js, Zustand, Tailwind, Go CLI and hosting was exploratory. Introduce dependencies when a specific feature needs them.

Longer term, consider aliases, history, completion, navigation, keybindings, plugins, shared examples, other shells and a Go installer with backup and restore. Each requires its own review. The repository is public at github.com/Priyadharshan0903/shellcoat under the MIT License (decided 19 December 2026). Public name availability is not confirmed.
