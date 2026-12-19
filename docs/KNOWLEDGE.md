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
| Project versions | Show declared Node.js, Go and Python versions and package releases | Switch between web, shellcoat, analysis and Home |
| Git & jobs | Count upstream differences and background jobs | Commit, fetch, pull, push, start jobs and wait |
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
| Ghostty | Terminal background, foreground, cursor, font size and ANSI slots 0–15 |
| Shellcoat JSON | Editable project, version, ordered components, appearance and rules |
| Browser only | Demo commands, fake repository state, surrounding artwork and device frame |

Keep prompt-only export useful to people who already like their terminal appearance. Review each terminal integration separately before promising compatibility.

## Command output colors

The 16 ANSI colors are in **Look → Terminal settings**. Normal and Bright rows share the same index order as the Ghostty export. The `colors` demo shows all slots, and `ls`, Git output and test results use a subset. Earlier output updates when a slot changes. The examples use fictional file contents and a simplified staging model. Real programs may select different colors or supply their own RGB values.

The v2 `ansi` array holds exactly 16 six-digit hex colors. Legacy and older v2 drafts receive defaults from `src/lib/ansi.ts`. Invalid values trigger the existing recovery flow. Resetting the ANSI colors leaves prompt components and other terminal settings alone. Prompt colors still come from Zsh. Changes to the output palette never add shell commands.

## Editing with an AI

Text from links, replies and page addresses can try to instruct someone’s assistant. The Zsh quotes it and nothing evaluates it, but Copy for AI carries a used design’s text into a chat. So `home()` drops the page’s query, invisible characters are refused, error messages repeat only names that look like settings, the preview shows long text before use, and the copied message calls the design data. These lower the risk. They cannot control another assistant, a copied site or a changed `llms.txt`, so the GitHub account and `master` need protecting. `tests/security.mjs` runs these attacks.

Terminal samples read their colors from `TerminalTheme` in `src/context/TerminalTheme.tsx`. The page provides the draft, and a card showing another design wraps itself in its own provider. `Tabs` and `Question` in `src/components/ui/` are the shared tabs and question chips.

Every modal uses `Modal` in `src/components/ui/Modal.tsx`: a window with a title bar, optional tabs and footer, lit by the accent. It closes with Esc, the close button or a click outside, and the page behind does not scroll. On phones it is a bottom sheet.

`src/lib/choose.ts` holds three questions (work, amount of detail, mood) and turns the answers into three ordinary links. Help me choose (`src/components/dialogs/ChooserDialog.tsx`) asks them on the page, and `llms.txt` gives the same questions to assistants.

`src/lib/invite.ts` writes the short message behind Open in Claude, Open in ChatGPT and the Claude Code and Codex commands. It asks the assistant to interview the person and answer with links, and leaves the rules to `llms.txt`. Claude shows a caution above any message that arrives in an address, so the message is short and the dialog shows it before the click. It travels in a web address, so it never includes the design. The `?q=` addresses are not documented by either chat and can change. Assistants are told to leave the Zsh to Copy Zsh, which Shellcoat cannot enforce.

`src/lib/brief.ts` writes the full copied message and `src/lib/ai.ts` reads a JSON reply. The message asks for a link first, opened by the assistant if it can, and JSON as a fallback. It links to the page in use, except for a local file, whose path is never shared. The model edits the v2 design and never writes Zsh, so previews and exports still agree. Replies are untrusted: JSON is parsed, missing fields keep current or default values, invalid values are listed together and unknown fields are ignored with a note. Examples, links and replies share one preview: the actions replace Copy Zsh, the terminal switches between Preview and Yours, and a What changes panel takes the place of Look. The draft changes only on Use this design. With no design of their own yet, people see what the design contains instead of a comparison. `src/lib/changes.ts` compares a design with the draft for that panel.

`src/lib/link.ts` reads readable links such as `#parts=directory,branch,symbol&accent=FFB27A`. With parts, the prompt is built fresh, so a link gives everyone the same prompt. Without parts, or with `keep=true`, it changes the current draft and keeps the user’s own part settings. Links use the rules in `src/lib/ai.ts`, open a preview only, and leave the address bar after Use this design or Keep mine. `src/lib/guide.ts` writes `llms.txt` and `schema.json` from the same tables during the build. A local MCP server is a later option if links are not enough.

An untouched default is never saved, so an empty read after a quick reload cannot replace a stored draft.

## Cursor

The v2 `cursor` object holds `shape`, `blink` and `color`; an empty color matches the text. Older drafts get a blinking bar. Ghostty's shell integration forces a bar at the prompt, so any other shape or a steady cursor also exports `shell-integration-features = no-cursor`. The preview draws the cursor over the input and uses the browser caret for characters outside ASCII.

## Website appearance

Shellcoat uses a dark desktop with a menu bar, a simulated terminal, Prompt and Look windows, and a dock. The backdrop and layered terminal icon are browser-only. The header and favicon share the inline asset in `src/assets/shellcoat.svg`. Custom menus and the color editor live in `src/components/ui/`. Quick start and the full tour live under Help.

Focus mode expands the terminal and hides the side windows and dock without remounting the session. The full desktop returns during guidance. The prompt list highlights the right-hand section. The dock sits under the terminal and shows eight common parts; More shows the rest. Keep the first screen to the terminal, Copy and a few choices, and put new features behind a click.

## Current implementation and limits

The editor opens the saved project or Everyday Git in Glacier. Examples preview separately until applied. Every draft change goes into an in-memory history (100 steps) with Undo and Redo buttons and ⌘Z / ⇧⌘Z; edits sharing a key (one field, one slider, one drag) merge into a step. Previewing an example suspends draft actions until it is used or dismissed. Reset accent restores the directory color only. A full reset is available under File.

- `src/lib/project.ts` defines the v2 schema, validation, legacy migration, examples, palette changes and simulated segments. Zero depth means full path. Each component has its own ID, enabled flag, weight, color, optional failure color and surrounding text. Branch, dirty and exit conditions follow their kinds.
- `src/App.tsx` puts the page together. Its state lives in `src/hooks/`: the draft and undo history, previews, the pretend session, dragging and tours. Saving writes `shellcoat.v2` and leaves `shellcoat` intact. Invalid stored data pauses saving and offers recovery. JSON imports accept validated v2 snapshots.
- `src/lib/runtimes.ts` lists supported markers and three sample projects. The browser keeps simulated versions in the session context. The saved v2 parts store only the language kind, editable label and normal styling fields. Zsh checks nearby files for numeric declarations and shows a label alone for unpinned projects. Clearing the label hides unpinned projects. Language parts never query installed runtime versions.
- Package reads a release independently from the nearest `package.json` or `pyproject.toml` using isolated Python 3 (3.11+ for TOML). Zsh caches the result by file metadata, skips symlinks and limits manifest size to 256 KiB. Missing or unsupported data hides the entire part.
- Ahead and Behind share a local Git comparison against the configured upstream. Jobs uses Zsh’s `%j`. Zero counts are hidden. The simulator treats branches as tracked, resets counts on branch changes and remembers counts by checkout. A simulated fetch adds one upstream commit. Simulated jobs persist across folders until `wait` and stay separate across SSH sessions. These values never enter saved projects or Ghostty settings.
- `src/lib/generate.ts` emits the ordered left and optional right prompts, Ghostty settings and editable JSON. The precmd hook captures status first. Branch and dirty checks run independently, once per enabled kind. Git status is synchronous. The snippet enables PROMPT_PERCENT and disables PROMPT_SUBST and PROMPT_BANG. Check theme interactions before persistent installation.
- `src/themes/` contains the original palettes and reset defaults. `tests/fixtures/` freezes the three originals and a modified draft. Tests compare expanded Zsh text with preview segments across repository states and failure recovery.
- `src/styles/index.css` imports the stylesheets that control the responsive layout and browser artwork. Their order matters, because later files override earlier ones. `scripts/standalone.mjs` embeds built assets into dist/Shellcoat.html.

The site is a dark desktop (see docs/REDESIGN.md): a menu bar, a hero, a typeable pretend terminal in the centre (`src/lib/shell.ts`), Prompt / Look windows, a dock of parts and a settings popover that opens beside the clicked prompt part. Prompt order uses a drag handle per row (pointer, pen and touch) that also accepts ArrowUp and ArrowDown and announces the new position. Duration and editable simulated values (the Custom scenario) are implemented; see docs/PLAN.md milestone 2 progress. Split Git status (staged, unstaged, untracked, conflicts), SSH-only user and host, and the Remote work example are implemented. New line, Right side (RPROMPT) and the Long builds example are implemented. General edit history (undo and redo) is implemented. Browser storage for local files varies by browser and file location. Keep a JSON backup.

## Scope and decisions

The initial target is macOS, Zsh and optional Ghostty settings. The website runs locally without an account or backend. On the hosted site only, the menu bar fetches the public star count from the GitHub API (cached for ten minutes), a one-time card asks for a star after the first copy, and anonymous GoatCounter visit counts run if the build sets `VITE_GOATCOUNTER` (repository variable `GOATCOUNTER_CODE`); Do Not Track and Global Privacy Control are respected. Without the variable no counting code is built in. React, TypeScript, Vite, plain CSS, Lucide and npm are in use. Earlier discussion of a pnpm monorepo, xterm.js, Zustand, Tailwind, Go CLI and hosting was exploratory. Introduce dependencies when a specific feature needs them.

Longer term, consider aliases, history, completion, navigation, keybindings, plugins, shared examples, other shells and a Go installer with backup and restore. Each requires its own review. The repository is public at github.com/Priyadharshan0903/shellcoat under the MIT License (decided 19 December 2026). Public name availability is not confirmed.
