# Contributing to Shellcoat

Thanks for helping. Shellcoat is a small React and TypeScript app that builds Zsh prompts in the browser. Issues and pull requests are welcome. By contributing you agree that your work is released under the [MIT License](LICENSE).

## Run it

You need Node 22.18 or newer, npm, Git and Zsh.

```sh
npm ci
npm run dev     # local site at http://localhost:5173
npm test        # runs generated Zsh in disposable shells and Git repositories
npm run build   # type check, Vite build and the offline dist/Shellcoat.html
```

Tests never touch your own shell setup: they use `zsh -f`, temporary folders and Git with your configuration disabled.

## Where things live

| Path | What goes there |
| --- | --- |
| `src/App.tsx` | Puts the page together. Keep details in components and hooks |
| `src/components/` | React components, one per file, grouped by area of the page |
| `src/components/ui/` | Controls that know nothing about prompts, such as the modal and menus |
| `src/hooks/` | State and browser behavior used by the page |
| `src/lib/` | Logic with no React. The tests import these files directly |
| `src/styles/` | Stylesheets. `index.css` sets the order, and later files override earlier ones |
| `scripts/` | Build steps that run in Node |
| `tests/` | Node tests that run generated Zsh in disposable shells |
| `docs/` | User guide, product notes, plans and README images |

Name components and their files in `PascalCase`, hooks `useSomething.ts`, and everything else in `camelCase`.

## Ground rules

- **The preview and the Zsh must agree.** If you change how a part renders, add or update a test that expands the generated Zsh and compares it with the preview.
- **Nothing real runs in the browser.** The pretend terminal treats input as text. Preview data is fictional.
- **Keep the offline file working.** No new runtime dependencies or network calls without a reason in the pull request.
- **Every pointer action needs a keyboard path.**
- Run `npm test` and `npm run build` before opening a pull request. GitHub Actions runs both on every pull request.

## Ideas that would help

- More pretend commands that change prompt state.
- Language versions (Node, Go, Python) read from project files.
- An optional "Blocks" style, with a clear Nerd Font requirement.
