# Shellcoat

Dress your shell. Shellcoat is a Zsh prompt editor you use like a terminal: type commands into a pretend shell, click any part of the prompt to style it, and copy Zsh you can read before you use it. It runs entirely in the browser, with no account or server.

**[Open Shellcoat →](https://priyadharshan0903.github.io/shellcoat/)** · or open `dist/Shellcoat.html` offline after a build. If it helps you, a ⭐ on this repository helps other people find it.

![Shellcoat: a menu bar, the headline “Dress your shell”, a central terminal showing a two-line prompt with “✗ 1 took 4.2s” on the right after a failing test, the Prompt and Look windows beside it, and a dock of prompt parts](docs/images/desktop.png)

## Features

- **A terminal you can type into.** `touch notes.md`, `git add .`, `false`, `sleep 5`, `go test ./...`, `git merge feature`, `ssh build-box`: the prompt reacts like real Zsh. Nothing runs on your computer.
- **Edit where you look.** Click any part of the prompt and its settings open beside it. Drag a part sideways to move it, or press Alt+←/→.
- **A dock of parts.** Directory, Git branch, dirty marker, staged `+`, unstaged `!`, untracked `?`, conflicts `=`, exit status, duration, user and host, symbols, text, **New line** and **Right side**. Click one or drag it onto the terminal.
- **One line or two, Plain or Words, any accent.** **One line** keeps the symbol beside the path; **Two lines** puts the path above and a `→` or `❯` below where you type. **Plain** (`~/dev │ main* [1] →`) or **Words** (`~/dev on main * ✗ 1 ❯`). Pick an accent colour for the path. None of them change what the prompt does.
- **Readable Zsh output.** Each part only adds code when enabled. All Git markers share one `git status` per prompt. Duration uses a `preexec` hook and never shows a stale time.
- **Undo everything**, a three-step quick start for first visits, and a full tour under **Help**.

| Settings open beside what you click | A quick start that follows along |
| --- | --- |
| ![The Exit status settings open next to “✗ 1” in the terminal](docs/images/settings.png) | ![A small card under the menu bar: “Type false, then press Return”](docs/images/intro.png) |
| **Export with steps to try it safely** | **On a phone** |
| ![Export dialog showing the generated Zsh code](docs/images/export.png) | <img src="docs/images/mobile.png" alt="Shellcoat on a phone: the terminal with a dock of icons" width="260"> |

## Try it

The page is a dark desktop. The **menu bar** holds **File** (Copy Zsh, Export, Import JSON, Reset), **Look** (one or two lines, Plain or Words) and **Help** (Quick start, Full tour, Keyboard shortcuts), plus undo, redo and a decorative clock. First-time visitors get a three-step quick start that moves on as they act: run `false`, click a part of the prompt, copy the code.

**Focus mode** expands the terminal and hides the headline, side windows and dock. Use **Show desktop** to bring them back. Your command history and unfinished input stay in place. Finish or dismiss Quick start first.

**The terminal** is pretend. Type a command and press Return, use ↑ to recall, or click a **Try** chip. `help` lists every command; the restart button in the terminal's title bar starts over. Everything you type is treated as text and never run. Hidden parts in the Prompt window name a command that would reveal them. **Set values directly**, under the terminal, changes the path, branch, Git changes, exit code, duration or SSH by hand. None of this is exported.

**Edit the prompt** by clicking any part in the terminal's last line, or a row in the **Prompt** window: its settings open beside it (a bottom sheet on phones). In the terminal, drag a part sideways or press Alt+←/→ on it to move it. In the Prompt window, drag a row's handle, or press ↑/↓ on it; × or Delete removes a row. **New line** breaks the prompt; parts below **Right side** go to the right edge (Zsh `RPROMPT`). **In plain words** describes the prompt as a sentence.

**Add parts** from the dock at the bottom (click, press Enter, or drag onto the terminal) or the **Add** menu in the Prompt window. Git markers land after your branch, User & host goes first, and anything else goes before a trailing symbol.

**Start from** Everyday Git, Minimal, Remote work, Long builds or Start empty. During a preview, File, Look, undo, redo and export are paused. Apply the example to edit it or cancel to resume your draft. Every change, including applying, importing and resetting, can be undone with ↶ or ⌘Z (Ctrl+Z) and redone with ↷ or ⇧⌘Z. Typing in one field or one drag counts as one step.

The **Look** window has **Lines** (One line, Two lines), **Style** (Plain, Words) and **Accent** (nine colours or a custom one for the path). **Reset accent** restores the default directory color. **File → Reset to defaults** replaces the whole draft. Ghostty background, text, font size and cursor sit under **Terminal settings**. Drafts save in your browser. Export a JSON backup before moving the HTML file or switching browsers.

## Export

Choose **Export…** (or **Copy Zsh** for the code alone) and select a format. Each tab gives numbered steps. Open **View Zsh code**, **View Ghostty settings** or **View JSON data** to inspect the full output before copying or downloading.

- **Zsh** sets the left prompt with a precmd hook. To test, start a fresh `zsh -f` and paste the reviewed code there; `exit` returns you to your usual shell. It enables PROMPT_PERCENT, disables PROMPT_SUBST and PROMPT_BANG and may conflict with an existing theme.
  - **User & host** appears only when `SSH_CONNECTION`, `SSH_CLIENT` or `SSH_TTY` is set, using Zsh's own `%n@%m`. Exports contain no real names.
  - **Git markers** (Dirty, Staged, Unstaged, Untracked, Conflicts) share one `git status --porcelain` call per prompt, which skips the untracked scan when no marker needs it. Git status runs at each prompt and can be slow in very large repositories.
  - **Right side** makes the code own `RPROMPT` too; without it your existing right prompt is left alone. New line uses `$'\n'`.
  - **Duration** loads zsh/datetime and adds a preexec hook that times each command. Set **Show after** to choose the threshold.
- **Ghostty** provides background, foreground, font size and cursor settings. Review and merge only the settings you want. The preview uses browser fonts and approximate sizing. The decorative backdrop is only part of the website.
- **JSON** saves the full v2 project. Use Import JSON to restore it. Invalid files leave the current draft intact.

## Privacy

The editor runs in your browser. Your prompt, the pretend terminal and everything you type stay in your browser's local storage and are never sent anywhere.

The hosted site makes at most two network requests, and the offline file and local builds make none:

- **Star count.** The menu bar asks the public GitHub API how many stars the repository has: at most every ten minutes, and again right after a visitor clicks Star and returns to the tab.
- **Visit count, if enabled.** When the site is built with a [GoatCounter](https://www.goatcounter.com) code, it counts page views and a few anonymous moments (copied the prompt, opened export, started the tour, clicked star). GoatCounter uses no cookies and does not track people across sites. Visitors with Do Not Track or Global Privacy Control turned on are not counted. The footer says so whenever counting is on.

## Development

Use Node 22.18+ and npm. From this directory run `npm install`, then `npm run dev`. Run `npm test` with Git and Zsh available. Run `npm run build` for the Vite site and standalone HTML.

| Path | Purpose |
| --- | --- |
| `src/main.tsx` | React editor, scenarios and export dialog |
| `src/project.ts` | Project schema, validation, migration and simulated segments |
| `src/generate.ts` | Zsh, Ghostty and JSON output |
| `src/shell.ts` | The pretend shell behind the terminal |
| `src/desktop.tsx` | Windows, settings popover, dock, clock and the plain-words summary |
| `src/tour.tsx` | Full tour and the passive quick start |
| `src/community.tsx` | Star button, one-time star prompt, optional GoatCounter visit counts |
| `themes/` | Glacier, Matcha and Ember presets |
| `tests/` | Expanded Zsh compared with the preview, in disposable shells and Git repositories |
| `docs/` | Product knowledge base, implementation plan and README images |

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to help. Tests run the generated code in `zsh -f` and in temporary Git repositories with your Git configuration disabled. They never touch your shell setup.

## Deploy with GitHub Pages

1. In the GitHub repository, open **Settings → Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**.
2. Push the project to `master`, including `.github/workflows/pages.yml`, the lockfile, themes and test fixtures. Leave `dist/` and `node_modules/` untracked.
3. Open **Actions → Deploy Shellcoat to GitHub Pages**. Follow the deployment URL after the run succeeds. To redeploy manually, choose **Run workflow** on `master`.

Each push to `master` runs the tests and production build on Ubuntu, and every pull request runs them too (`.github/workflows/test.yml`). To count visits, create a free [GoatCounter](https://www.goatcounter.com) site and run `gh variable set GOATCOUNTER_CODE --body <your-code>`; the next deploy turns counting on. Only the standalone HTML is uploaded as `index.html`, so repository subpaths work without a custom Vite base. The workflow uses GitHub’s built-in deployment credentials. A failed test or build leaves the previous deployment in place.

Drafts stay in browser storage. To transfer a localhost draft, export JSON locally and import it on the hosted site.

## License

[MIT](LICENSE) © 2026 Priyadharshan. Contributions are welcome under the same license; see [CONTRIBUTING.md](CONTRIBUTING.md).
