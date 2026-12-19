# Shellcoat CLI handoff

Read [the product knowledge base](docs/KNOWLEDGE.md) and [the implementation plan](docs/PLAN.md) before changing the editor. The README describes the working v0.1 prototype. The two documents describe where to take it.

**Start here** — inspect the current files and local changes, run npm test and npm run build, then work through milestone 1 in the plan. The first deliverable is an editable, use-case-driven prompt that survives reload and exports working Zsh. Keep the current editor usable throughout.

- The project root contains package.json. The Desktop copy had package-lock.json and node_modules on 19 December 2026. Check for a Git root before assuming one exists. Do not overwrite user changes.
- Use npm, React, TypeScript and Vite. Run npm run dev for local review. Run npm test and npm run build after changes. Keep dist/Shellcoat.html usable offline.
- Preview data is simulated. Treat user text as data. Test generated prompts in a disposable Zsh session and temporary repository. Leave the user's shell, terminal preferences and installed tools alone unless they explicitly ask for changes.
- Distinguish generated Zsh behavior from Ghostty styling and browser-only decoration. Label unsupported settings. Preserve the draft when browsing examples.
- At handoff, summarize the changes, tests actually run, unresolved gaps and next step. Update the plan when a milestone is complete.
