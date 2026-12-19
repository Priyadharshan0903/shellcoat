# Shellcoat guide

How each part of the editor works, and what the exported code does. For a quick look, start with the [README](../README.md).

- [The editor](#the-editor)
- [Help me choose](#help-me-choose)
- [Edit with your AI](#edit-with-your-ai)
- [Terminal colors](#terminal-colors)
- [Project versions](#project-versions)
- [Git & jobs](#git--jobs)
- [Export](#export)
- [Deploy with GitHub Pages](#deploy-with-github-pages)

## The editor

The page is a dark desktop. The **menu bar** holds **File** (Copy Zsh, Export, Import JSON, Reset), and **Help** (Quick start, Full tour, Keyboard shortcuts), plus undo and redo. First-time visitors get a three-step quick start that moves on as they act: run `false`, click a part of the prompt, copy the code.

**Focus mode**, the arrows button in the terminal’s title bar, expands the terminal and hides the headline, side windows and dock. Press it again to bring them back. Your command history and unfinished input stay in place. Finish or dismiss Quick start first.

**The terminal** is pretend. Type a command and press Return, use ↑ to recall, or click a **Try** chip. `help` lists every command; the restart button in the terminal's title bar starts over. Everything you type is treated as text and never run. Dimmed parts in the Prompt window are hidden right now. Press the command beside one to run it and show the part. **Set values directly**, under the terminal, changes the path, branch, Git changes, exit code, duration or SSH by hand. Package, Ahead, Behind and Jobs add fields when enabled. None of this is exported.

**Edit the prompt** by clicking any part in the terminal's last line, or a row in the **Prompt** window: its settings open beside it (a bottom sheet on phones). In the terminal, drag a part sideways or press Alt+←/→ on it to move it. In the Prompt window, drag a row's handle, or press ↑/↓ on it; × or Delete removes a row. **New line** breaks the prompt; parts below **Right side** go to the right edge (Zsh `RPROMPT`). **Export** describes the prompt as a sentence above the code.

**Add parts** from the dock under the terminal (click, press Enter, or drag onto the terminal). **More** shows every part. Git markers land after your branch, User & host goes first, and anything else goes before a trailing symbol.

**Start from** Everyday Git, Minimal, Remote work, Long builds, Project versions, Git & jobs or Start empty. Some are under **More**. During a preview, File, undo, redo and export are paused. Choose **Use this design** to edit it, or **Keep mine** to go back to your own (**Cancel** if you have not made one yet). Every change, including applying, importing and resetting, can be undone with ↶ or ⌘Z (Ctrl+Z) and redone with ↷ or ⇧⌘Z. Typing in one field or one drag counts as one step.

The **Look** window has **Lines** (One line, Two lines), **Style** (Plain, Words) and **Accent** (nine colours or a custom one for the path). **Reset accent** restores the default directory color. **File → Reset to defaults** replaces the whole draft. Ghostty background, text, font size, cursor (bar, block or underline, blinking, color) and ANSI colors sit under **Terminal settings**. Drafts save in your browser. Export a JSON backup before moving the HTML file or switching browsers.

## Help me choose

Not sure what you want? Press **Help me choose** next to **Start from**. Pick what you work on, how much to show and a mood, then choose one of three designs to preview. It works offline and needs no AI. Your answers stay on the page until you reload.

## Edit with your AI

1. Choose **Edit with AI**. **Open in Claude** and **Open in ChatGPT** start a chat with the message filled in. For Claude Code or Codex, click its command to copy it, then run it in your terminal. **Copy** takes the message to any other chat. The dialog shows the whole message, which holds nothing from your design. Claude may warn you to check it, because it came from a link. ChatGPT may send it as soon as it opens.
2. Answer a few questions about your work, how much to show and the mood you like. Your AI replies with two or three designs as links. Claude Code and Codex can open one in your browser.
3. Switch the terminal between **Preview** and **Yours**, and check **What changes** beside it. **Use this design** replaces your draft, and Undo brings it back. **Keep mine** leaves it alone.

Open links in the browser you design in, because each browser keeps its own draft. The AI edits the design only. Shellcoat checks every value and writes the Zsh. If a value is wrong, **Copy problem for AI** gives you a message to send back.

If you already know what you want, open the **I know what I want** tab, describe it and press **Copy for AI**. That message includes your current design and all the rules, so it also works in chats that cannot open the guide. If a chat answers without a link, paste its reply in the **Paste a reply** tab.

### Start from a chat

If your AI can open web pages, you can start there instead:

> Read https://priyadharshan0903.github.io/shellcoat/llms.txt and send me a Shellcoat link for a two-line prompt with the Node version.

The link opens the design as a preview with a list of what changes. Your draft stays as it is until you choose **Use this design**. Settings sit after the `#`, which browsers do not send to the site. [`llms.txt`](https://priyadharshan0903.github.io/shellcoat/llms.txt) describes the link format and [`schema.json`](https://priyadharshan0903.github.io/shellcoat/schema.json) describes a full design. Both are written by `npm run build`.

## Terminal colors

1. Run `colors` in the simulated terminal to see all 16 numbered colors. Run `git diff` in the opening session to see additions and deletions, or try `ls`, `git status` and `go test ./...`.
2. Open **Look → Terminal settings → ANSI colors**. Select a number in **Normal** (0–7) or **Bright** (8–15). Use the swatches, RGB sliders or a six-digit hex value. For example, change slot 1 and watch the deletion in the diff change color.
3. Choose **Preview in terminal** to show the color chart again. **Reset** next to ANSI colors restores only those 16 colors. You can undo the reset.

Prompt parts use their own colors. The simulated commands show examples of how applications can use the palette. Real applications can also choose their own RGB values. The `colors` command is a browser demo and the Zsh export does not install it.

## Project versions

Choose **Project versions** under **Start from**, or add a language from the dock. Switch folders with the buttons below the terminal. Each sample checkout remembers its own branch and Git changes. Choose **Home** to see the language parts disappear.

| Simulated folder | Try these commands | Prompt segment |
| --- | --- | --- |
| `cd ~/dev/web` | `cat .nvmrc`, `npm test` | Node 22.14.0 v2.4.1 |
| `cd ~/dev/shellcoat` | `cat go.mod`, `go test ./...` | Go 1.24 |
| `cd ~/dev/analysis` | `cat .python-version`, `pytest` | Python 3.13.2 v0.1.0 |

Use that design and click a language in the prompt to change its label, color, weight or surrounding text. Clear **Label** for version numbers alone.

The three language parts read **declared runtime versions** directly from files. A machine can have a different version installed.

- **Node.js** reads the first line of `.nvmrc` or `.node-version`. A `package.json` alone shows the label.
- **Go** reads the `go` directive in `go.mod` or `go.work`.
- **Python** reads the first line of `.python-version`. A `pyproject.toml` or `requirements.txt` alone shows the label.

For each enabled language the nearest matching file wins, in the order above. Numeric versions are supported. An alias such as `lts/*` shows just the label. A blank label hides a part with no version. Zsh checks up to 12 directories starting with the current one, including the Git root but excluding the home and filesystem roots. It skips symlinked files and reads at most 4,096 characters from each selected version file.

**Package** adds the project’s release. Try `cat package.json` in web or `cat pyproject.toml` in analysis. The default prefix adds `v`. The nearest manifest wins, with `package.json` taking priority in the same directory. Only a top-level JSON `version` or a static TOML `[project]` version is supported.

The optional Package part uses `zsh/stat` and isolated `python3` (3.11+ for TOML). It caches the last result until the file path or metadata changes. It hides when tools or versions are missing, files exceed 256 KiB, or values fail validation. A version can have a leading `v` followed by up to 80 characters starting with a digit and containing ASCII letters, digits, dots, plus signs, underscores or hyphens. Shellcoat never evaluates project files as code.

## Git & jobs

Choose **Git & jobs** under **Start from**. In the simulated terminal, try these steps.

1. Run `touch notes.md`, `git add .` and `git commit -m wip`. **Ahead** shows `↑1`.
2. Run `git fetch`. The simulator adds one upstream commit so **Behind** shows `↓1`. Try `git pull --rebase` and then `git push` to clear both counts.
3. Run `sleep 5 &` twice. **Jobs** shows `jobs 2`. Simulated jobs stay active until `wait`. A simulated SSH session has its own job count.

In real Zsh, Ahead and Behind share one local `git rev-list` comparison with the configured upstream. Counts reflect the last known state. Shellcoat never runs fetch, pull or push. Zero counts, detached HEAD and branches without an upstream hide the corresponding parts. Jobs uses Zsh’s `%j` to count running and stopped jobs and hides when none remain.

## Export

Choose **Export…** (or **Copy Zsh** for the code alone) and select a format. Each tab gives numbered steps. The full output is shown beside the steps, so you can read it before copying or downloading.

- **Zsh** sets the left prompt with a precmd hook. To test, start a fresh `zsh -f` and paste the reviewed code there; `exit` returns you to your usual shell. It enables PROMPT_PERCENT, disables PROMPT_SUBST and PROMPT_BANG and may conflict with an existing theme.
  - Pasting changes only that terminal. To keep the prompt, download it, move `shellcoat.zsh` to your home folder and add `source ~/shellcoat.zsh` as the last line of `~/.zshrc`. Export shows the two commands. Remove the line to undo it.
  - **User & host** appears only when `SSH_CONNECTION`, `SSH_CLIENT` or `SSH_TTY` is set, using Zsh's own `%n@%m`. Exports contain no real names.
  - **Git markers** (Dirty, Staged, Unstaged, Untracked, Conflicts) share one `git status --porcelain` call per prompt, which skips the untracked scan when no marker needs it. Git status runs at each prompt and can be slow in very large repositories.
  - **Right side** makes the code own `RPROMPT` too; without it your existing right prompt is left alone. New line uses `$'\n'`.
  - **Duration** loads zsh/datetime and adds a preexec hook that times each command. Set **Show after** to choose the threshold.
- **Ghostty** includes background, foreground, font size, cursor settings and the 16 [indexed colors](https://ghostty.org/docs/config/reference#palette). Each `palette = N=#RRGGBB` line sets one slot. When merging, replace entries 0–15 and keep any higher entries you already have. Review and merge only the settings you want. The preview uses browser fonts and approximate sizing. The decorative backdrop is only part of the website.
- **JSON** saves the full v2 project, including the 16 colors. Older drafts get defaults based on their original theme. Use Import JSON to restore it. Invalid files leave the current draft intact.

## Deploy with GitHub Pages

1. In the GitHub repository, open **Settings → Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**.
2. Push the project to `master`, including `.github/workflows/pages.yml`, the lockfile, themes and test fixtures. Leave `dist/` and `node_modules/` untracked.
3. Open **Actions → Deploy Shellcoat to GitHub Pages**. Follow the deployment URL after the run succeeds. To redeploy manually, choose **Run workflow** on `master`.

Each push to `master` runs the tests and production build on Ubuntu, and every pull request runs them too (`.github/workflows/test.yml`). To count visits, create a free [GoatCounter](https://www.goatcounter.com) site and run `gh variable set GOATCOUNTER_CODE --body <your-code>`; the next deploy turns counting on. Only the standalone HTML is uploaded as `index.html`, so repository subpaths work without a custom Vite base. The workflow uses GitHub’s built-in deployment credentials. A failed test or build leaves the previous deployment in place.

Drafts stay in browser storage. To transfer a localhost draft, export JSON locally and import it on the hosted site.
