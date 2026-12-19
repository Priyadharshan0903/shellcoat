# Shellcoat

A local visual editor for Zsh prompts and Ghostty colors. Open dist/Shellcoat.html in a modern browser to try the bundled build. No account or server is required.

## Try it

Choose **Tour** in the header for a guided walkthrough of the editor. It highlights each area, briefly previews the Remote work example, and puts the scenario and example view back when it ends. Your draft is never changed. Esc closes it; ← and → move between steps.

Choose **System**, **Light** or **Dark** in the header. System follows your device. The website preference is saved separately from the terminal palette and stays out of exports.

Preview Everyday Git, Minimal, Remote work or Start empty. Apply an example to replace the composition, or cancel to keep editing. Undo replacement restores the previous draft after applying an example, resetting or importing.

Use **Add** in Prompt order to insert a component. Duplicate or remove the selected one from the icons in its settings header. Drag a row's handle to reorder it, or focus the handle and press ↑ or ↓. Select a row or a visible segment to edit its settings. Use prefixes and suffixes for punctuation that should disappear with a segment. Use the **Scenario** menu to compare Session, Directory, Clean Git, Dirty Git, Failure, Recovery and Remote. Open **Simulated values** to change the path, branch, staged, unstaged, untracked or conflicted files, exit code or how long the last command took; editing switches to the Custom scenario. These values are fictional and never exported. The preview uses fictional data and never executes commands.

Appearance includes Glacier, Matcha and Ember. Ghostty colors, font size and cursor sit under **Terminal settings**. Selecting a palette updates normal component and terminal colors while keeping prompt behavior and font size. Drafts save locally when supported. The editor migrates the original shellcoat draft to shellcoat.v2 and leaves the old key intact. Export a JSON backup before moving the HTML file or switching browsers.

Choose **Export theme** and select a format. Each tab gives numbered steps. Open **View Zsh code**, **View Ghostty settings** or **View JSON data** to inspect the full output before copying or downloading.

- **Zsh** sets the left prompt and a precmd hook. User & host appears only when an SSH variable is set, using Zsh's own `%n@%m`. Git markers (Dirty, Staged, Unstaged, Untracked, Conflicts) share one `git status --porcelain` call per prompt, which skips the untracked scan when no marker needs it. With Duration enabled it also loads zsh/datetime and adds a preexec hook that times each command; set **Show after** to choose the threshold. To test, start a fresh `zsh -f` and paste the reviewed Zsh text there. Use `exit` to return. It enables PROMPT_PERCENT, disables PROMPT_SUBST and PROMPT_BANG and may conflict with an existing theme. With the dirty marker enabled, Git status runs at each prompt and can slow down large repositories.
- **Ghostty** provides background, foreground, font size and cursor settings. Review and merge only the settings you want. The preview uses browser fonts and approximate sizing. The decorative backdrop is only part of the website.
- **JSON** saves the full v2 project. Use Import JSON to restore it. Invalid files leave the current draft intact.

## Development

Use Node 22.18+ and npm. From this directory run `npm install`, then `npm run dev`. Run `npm test` with Git and Zsh available. Run `npm run build` for the Vite site and standalone HTML.

Preset files live in themes/. The React editor is in src/main.tsx. src/project.ts validates projects and renders simulated segments. src/generate.ts generates all three exports. Tests use a disposable Git repository.

This is a local web prototype. No CLI or cloud storage is required.

## Deploy with GitHub Pages

1. In the GitHub repository, open **Settings → Pages**. Under **Build and deployment**, set **Source** to **GitHub Actions**.
2. Push the project to `main`, including `.github/workflows/pages.yml`, the lockfile, themes and test fixtures. Leave `dist/` and `node_modules/` untracked.
3. Open **Actions → Deploy Shellcoat to GitHub Pages**. Follow the deployment URL after the run succeeds. To redeploy manually, choose **Run workflow** on `main`.

Each push to `main` runs the tests and production build on Ubuntu. Only the standalone HTML is uploaded as `index.html`, so repository subpaths work without a custom Vite base. The workflow uses GitHub’s built-in deployment credentials. A failed test or build leaves the previous deployment in place.

Drafts stay in browser storage. To transfer a localhost draft, export JSON locally and import it on the hosted site.
# shellcoat
