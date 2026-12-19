import { labels, place, type Project } from "./project.ts";

/** The prompt in plain words, so nobody has to read Zsh to know what it does. */
export function describe(p: Project) {
  const words: string[] = [];
  const positions = place(p.components);
  for (const [i, c] of p.components.entries()) {
    if (!c.enabled || positions[i].note) continue;
    switch (c.kind) {
      case "host":
        words.push("your user and machine, only over SSH");
        break;
      case "directory":
        words.push(c.depth === 1 ? "the current folder" : "the folder path");
        break;
      case "branch":
        words.push("the Git branch inside a repository");
        break;
      case "dirty":
        words.push(`“${c.text}” when anything changed`);
        break;
      case "staged":
        words.push(`“${c.text}” when files are staged`);
        break;
      case "unstaged":
        words.push(`“${c.text}” for edits not staged yet`);
        break;
      case "untracked":
        words.push(`“${c.text}” for new files`);
        break;
      case "conflicts":
        words.push(`“${c.text}” during a merge conflict`);
        break;
      case "ahead":
      case "behind":
        words.push(c.kind === "ahead" ? "local commits to push" : "upstream commits to pull");
        break;
      case "package":
        words.push("the package release version");
        break;
      case "jobs":
        words.push("the number of background jobs");
        break;
      case "node":
      case "go":
      case "python":
        words.push("the " + labels[c.kind] + " version in matching projects");
        break;
      case "exit":
        words.push("the exit code after a failed command");
        break;
      case "duration":
        words.push(
          c.threshold
            ? `how long the last command took, past ${c.threshold} s`
            : "how long every command took",
        );
        break;
      case "symbol":
        words.push(`“${c.text}” to type after`);
        break;
      case "literal":
        if (c.text.trim()) words.push(`the text “${c.text.trim()}”`);
        break;
      case "newline":
        words.push("then a new line");
        break;
      case "right":
        words.push("and on the right edge:");
        break;
    }
  }
  return words;
}
