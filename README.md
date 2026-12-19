# Shellcoat

A visual editor for Zsh prompts and Ghostty colors. Build your prompt from components, preview it against simulated situations, then export Zsh you can read before you use it. It runs entirely in the browser, with no account or server.

**[Open Shellcoat →](https://priyadharshan0903.github.io/shellcoat/)** · or open `dist/Shellcoat.html` offline after a build.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/editor-dark.png">
  <img alt="Shellcoat editor: prompt order on the left, a simulated terminal showing a failed 4.2 second command, and the Duration component's settings" src="docs/images/editor-light.png">
</picture>

## Features

- **Compose a prompt from parts.** Directory, Git branch, dirty marker, staged `+`, unstaged `!`, untracked `?`, conflicts `=`, exit status, command duration, user and host, symbols and literal text. Drag to reorder, or use the keyboard.
- **Two lines and a right side.** Drop in **New line** for a prompt symbol on its own line, and drag parts below **Right side** to pin them to the terminal's right edge.
- **Preview before you commit.** A simulated terminal shows the prompt in a clean checkout, a dirty one, after a failure, over SSH, or with values you type yourself. Nothing runs on your machine.
- **Readable Zsh output.** Each component only adds code when it is enabled. All Git markers share one `git status` call per prompt. Duration uses a `preexec` hook and never shows a stale time.
- **Ghostty colors** and three palettes (Glacier, Matcha, Ember) that recolor the prompt without changing its behavior.
- **A guided tour** in the page that walks through each area and marks what is new.

| Same folder, locally and over SSH | Every Git state, simulated |
| --- | --- |
| ![Remote scenario: the prompt adds dev@build-box only after ssh](docs/images/remote.png) | ![Simulated values panel with staged and untracked toggles and a 75 second duration](docs/images/simulated.png) |
| **Guided tour** | **Export with steps to try it safely** |
| ![The tour highlighting the Add menu and listing new components](docs/images/tour.png) | ![Export dialog showing the generated Zsh code](docs/images/export.png) |

<p align="center"><img src="docs/images/mobile.png" alt="Shellcoat on a phone-width screen" width="260"></p>

## Try it

Choose **Tour** in the header for a guided walkthrough. It highlights each area, briefly previews the Remote work example, and puts the scenario and example view back when it ends. Your draft is never changed. Esc closes it; ← and → move between steps.

Preview Everyday Git, Minimal, Remote work, Long builds or Start empty. Apply an example to replace the composition, or cancel to keep editing. Every change to the draft, including applying an example, importing and resetting, can be undone with the ↶ button or ⌘Z (Ctrl+Z), and redone with ↷ or ⇧⌘Z. Typing in one field or dragging one slider or row counts as a single step. Inside a text field, ⌘Z undoes typing as usual.

Use **Add** in Prompt order to insert a component. Git markers land after your branch, User & host goes first, and anything else goes before a trailing symbol. Duplicate or remove the selected component from the icons in its settings header. Drag a row's handle to reorder it; the row lifts and a dashed outline shows where it will land. Or focus the handle and press ↑ or ↓. Remove a row with its × button (shown on hover and on the selected row) or Delete on the focused handle, and use **Undo** to bring it back. Select a row or a visible segment to edit its settings. Use prefixes and suffixes for punctuation that should disappear with a segment. Add **New line** to break the prompt, and **Right side** to send everything below it to the right edge (Zsh `RPROMPT`); the list explains when one of them has no effect.

The preview is a **pretend terminal you can type into**. Try `touch notes.md`, `git add .`, `git commit -m wip`, `false`, `sleep 5`, `go test ./...`, `git merge feature` or `ssh build-box` and watch the prompt react; `help` lists everything and ↑ recalls earlier commands. The chips under the terminal run suggestions for you, and **Restart session** starts over. Nothing runs on your computer: the terminal knows a fixed set of fictional commands and treats everything you type as text. Open **Set values directly** to change the path, branch, Git changes, exit code, duration or SSH by hand. None of this is exported.

Appearance has a **Look** and a **Palette**. Looks change punctuation only: **Plain** (`~/dev │ main* [1] →`) or **Words** (`~/dev on main * ✗ 1 ❯`, in the style of Starship). Palettes include Glacier, Matcha and Ember. Ghostty colors, font size and cursor sit under **Terminal settings**. Selecting a palette updates normal component and terminal colors while keeping prompt behavior and font size. Drafts save locally when supported. The editor migrates the original shellcoat draft to shellcoat.v2 and leaves the old key intact. Export a JSON backup before moving the HTML file or switching browsers.

## Export

Choose **Export theme** and select a format. Each tab gives numbered steps. Open **View Zsh code**, **View Ghostty settings** or **View JSON data** to inspect the full output before copying or downloading.

- **Zsh** sets the left prompt with a precmd hook. To test, start a fresh `zsh -f` and paste the reviewed code there; `exit` returns you to your usual shell. It enables PROMPT_PERCENT, disables PROMPT_SUBST and PROMPT_BANG and may conflict with an existing theme.
  - **User & host** appears only when `SSH_CONNECTION`, `SSH_CLIENT` or `SSH_TTY` is set, using Zsh's own `%n@%m`. Exports contain no real names.
  - **Git markers** (Dirty, Staged, Unstaged, Untracked, Conflicts) share one `git status --porcelain` call per prompt, which skips the untracked scan when no marker needs it. Git status runs at each prompt and can be slow in very large repositories.
  - **Right side** makes the code own `RPROMPT` too; without it your existing right prompt is left alone. New line uses `$'\n'`.
  - **Duration** loads zsh/datetime and adds a preexec hook that times each command. Set **Show after** to choose the threshold.
- **Ghostty** provides background, foreground, font size and cursor settings. Review and merge only the settings you want. The preview uses browser fonts and approximate sizing. The decorative backdrop is only part of the website.
- **JSON** saves the full v2 project. Use Import JSON to restore it. Invalid files leave the current draft intact.

## Development

Use Node 22.18+ and npm. From this directory run `npm install`, then `npm run dev`. Run `npm test` with Git and Zsh available. Run `npm run build` for the Vite site and standalone HTML.

| Path | Purpose |
| --- | --- |
| `src/main.tsx` | React editor, scenarios and export dialog |
| `src/project.ts` | Project schema, validation, migration and simulated segments |
| `src/generate.ts` | Zsh, Ghostty and JSON output |
| `src/tour.tsx` | In-page guided tour |
| `themes/` | Glacier, Matcha and Ember presets |
| `tests/` | Expanded Zsh compared with the preview, in disposable shells and Git repositories |
| `docs/` | Product knowledge base, implementation plan and README images |

Tests run the generated code in `zsh -f` and in temporary Git repositories with your Git configuration disabled. They never touch your shell setup.

## Deploy with GitHub Pages

1. In the GitHub repository, open **Settings → Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**.
2. Push the project to `master`, including `.github/workflows/pages.yml`, the lockfile, themes and test fixtures. Leave `dist/` and `node_modules/` untracked.
3. Open **Actions → Deploy Shellcoat to GitHub Pages**. Follow the deployment URL after the run succeeds. To redeploy manually, choose **Run workflow** on `master`.

Each push to `master` runs the tests and production build on Ubuntu. Only the standalone HTML is uploaded as `index.html`, so repository subpaths work without a custom Vite base. The workflow uses GitHub’s built-in deployment credentials. A failed test or build leaves the previous deployment in place.

Drafts stay in browser storage. To transfer a localhost draft, export JSON locally and import it on the hosted site.
