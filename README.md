# Shellcoat

[![Deploy](https://github.com/Priyadharshan0903/shellcoat/actions/workflows/pages.yml/badge.svg)](https://github.com/Priyadharshan0903/shellcoat/actions/workflows/pages.yml) [![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Dress your shell.** Shellcoat is a Zsh prompt editor you use like a terminal. Type commands into a pretend shell, click any part of the prompt to style it, and copy Zsh you can read before you use it. It runs in your browser, with no account.

**[Open Shellcoat →](https://priyadharshan0903.github.io/shellcoat/)**

![Shellcoat: a terminal in the center shows a two-line prompt with “✗ 1 took 4.2s” on the right after a failing test. The Prompt window is on its left, the Look window on its right, and a dock of prompt parts sits below it.](docs/images/desktop.png)

## Quick start

1. [Open Shellcoat](https://priyadharshan0903.github.io/shellcoat/) and run `false` or `go test ./...` in the terminal to see the prompt react. Nothing runs on your computer.
2. Click any part of the prompt to change it, or add parts from the dock.
3. Press **Copy Zsh**. In your own terminal, run `zsh -f` and paste. `exit` takes you back to your usual shell.

To keep the prompt, choose **Export… → Download Zsh**, then run:

```sh
mv ~/Downloads/shellcoat.zsh ~/
printf '\nsource ~/shellcoat.zsh\n' >> ~/.zshrc
```

Open a new terminal to see it. To undo it, remove that `source` line from `~/.zshrc`.

## Three ways to design

- **By hand.** Click a part of the prompt to open its settings, and drag parts to reorder them. Start from an example such as Everyday Git or Long builds, or start empty.
- **Help me choose.** Answer three questions and pick one of three designs. It needs no AI.
- **Edit with AI.** Claude, ChatGPT, Claude Code or Codex asks what you like and replies with designs as links. The AI only picks settings. Shellcoat checks every value and writes the Zsh itself.

Examples, links and AI replies open as a preview with a list of what changes. Your own design stays as it is until you choose **Use this design**, and you can undo that too.

| Click a part to change it | Help me choose |
| --- | --- |
| ![The Exit status settings open beside “✗ 1” in the terminal](docs/images/settings.png) | ![Three questions about work, detail and mood, next to three sample prompts](docs/images/choose.png) |
| **Edit with AI** | **Preview before you use it** |
| ![A short message to open in Claude or ChatGPT, and commands for Claude Code and Codex](docs/images/ai.png) | ![A design from a link, with Use this design, Keep mine and a list of what changes](docs/images/preview.png) |
| **Export with steps to try it safely** | **On a phone** |
| ![The export window with steps on the left and the generated Zsh on the right](docs/images/export.png) | <img src="docs/images/mobile.png" alt="Shellcoat on a phone: the terminal above a dock of parts" width="260"> |

## What your prompt can show

| Group | Parts |
| --- | --- |
| Place | Directory, plus user and host over SSH |
| Git | Branch, dirty `*`, staged `+`, unstaged `!`, untracked `?`, conflicts `=`, ahead `↑`, behind `↓` |
| Project | Node.js, Go and Python versions declared in your project files, and the package version |
| Last command | Exit status, and duration past a time you set |
| Session | Background jobs |
| Layout | Symbol, your own text, a new line and a right side |

Choose one line or two, **Plain** (`~/dev │ main* →`) or **Words** (`~/dev on main * ❯`), and an accent color. You can also set Ghostty’s background, text, font size, cursor and 16 ANSI colors.

## What you get

- **Zsh** with no framework or plugin to install. Each part adds code only when you use it, and Git change markers share one `git status` per prompt. Git parts need Git, and the package version needs Python 3.
- **Ghostty** settings to merge into your own configuration.
- **JSON** to back up a design or move it to another browser.

The code sets your left prompt, and your right prompt if you use **Right side**, so it can conflict with an existing Zsh theme. The [guide](docs/GUIDE.md#export) explains what each export changes.

## Start from an AI chat

If your AI can open web pages, send it this:

> Read https://priyadharshan0903.github.io/shellcoat/llms.txt and send me a Shellcoat link for a two-line prompt with the Node version.

[`llms.txt`](https://priyadharshan0903.github.io/shellcoat/llms.txt) describes the link format, and [`schema.json`](https://priyadharshan0903.github.io/shellcoat/schema.json) describes a full design.

## Privacy

The editor runs in your browser. Your prompt, the pretend terminal and everything you type stay in your browser's local storage and are never sent anywhere.

The hosted site makes at most two network requests, and the offline file and local builds make none:

- **Star count.** The menu bar asks the public GitHub API how many stars the repository has: at most every ten minutes, and again right after a visitor clicks Star and returns to the tab.
- **Visit count, if enabled.** When the site is built with a [GoatCounter](https://www.goatcounter.com) code, it counts page views and a few anonymous moments (copied the prompt, opened export, started the tour, clicked star). GoatCounter uses no cookies and does not track people across sites. Visitors with Do Not Track or Global Privacy Control turned on are not counted. The footer says so whenever counting is on.

**Edit with AI** sends nothing by itself. **Open in Claude** and **Open in ChatGPT** open that site with a short message that holds nothing from your design. **Copy for AI** includes your design, and you choose where to paste it.

## Development

Shellcoat uses React, TypeScript and Vite. You need Node 22.18+ and npm. The tests also need Git, Zsh and Python 3.11+.

```sh
git clone https://github.com/Priyadharshan0903/shellcoat.git
cd shellcoat
npm ci
npm run dev     # local site at http://localhost:5173
npm test        # runs the generated Zsh in disposable shells
npm run build   # the site and the offline dist/Shellcoat.html
```

| Path | Purpose |
| --- | --- |
| `src/main.tsx` | React editor, scenarios and export dialog |
| `src/project.ts` | Project schema, validation, migration and simulated segments |
| `src/generate.ts` | Zsh, Ghostty and JSON output |
| `src/link.ts`, `src/ai.ts` | Design links and replies from an AI, with every value checked |
| `src/choose.ts`, `src/chooser.tsx` | Help me choose |
| `src/preview.tsx`, `src/changes.ts` | Preview of a design and the list of what it changes |
| `src/guide.ts`, `src/invite.ts` | `llms.txt` and the message that starts an AI chat |
| `src/ansi.ts` | ANSI slot names, default palettes and swatch text contrast |
| `src/runtimes.ts` | Project markers, default labels and sample checkouts |
| `src/shell.ts` | The pretend shell behind the terminal |
| `src/desktop.tsx` | Windows, settings popover, dock and the plain-words summary |
| `src/tour.tsx` | Full tour and the passive quick start |
| `src/community.tsx` | Star button, one-time star prompt, optional GoatCounter visit counts |
| `themes/` | Glacier, Matcha and Ember presets |
| `tests/` | Expanded Zsh compared with the preview, in disposable shells and Git repositories |
| `docs/` | User guide, product knowledge base, implementation plan and README images |

Tests run the generated code in `zsh -f` and in temporary Git repositories with your Git configuration disabled. They never touch your shell setup.

Every push to `master` is tested, built and published to GitHub Pages. To host your own copy, see [Deploy with GitHub Pages](docs/GUIDE.md#deploy-with-github-pages).

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). If Shellcoat helps you, a ⭐ helps other people find it.

## License

[MIT](LICENSE) © 2026 Priyadharshan
