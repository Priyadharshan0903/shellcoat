import { valid, type Project, type Part } from "./project.ts";

// Quote once for Zsh parsing, double percent signs for the later prompt expansion.
function quote(s: string) {
  return (
    "$'" +
    s.replaceAll("\\", "\\\\").replaceAll("'", "\\'").replaceAll("%", "%%") +
    "'"
  );
}
function emit(c: Part) {
  let value = quote(c.text),
    condition = "";
  switch (c.kind) {
    case "directory":
      value = "'%" + (c.depth || "") + "~'";
      break;
    case "branch":
      value = '"$ref"';
      condition = "[[ -n $ref ]]";
      break;
    case "dirty":
      condition = "[[ -n $dirty ]]";
      break;
    case "exit":
      value = '"$last"';
      condition = "(( last ))";
      break;
  }
  const ink = c.failureColor ? '"%F{${shade}}"' : "'%F{" + c.color + "}'";
  const shade = c.failureColor
    ? "  shade=" +
      quote(c.color) +
      "\n  (( last )) && shade=" +
      quote(c.failureColor) +
      "\n"
    : "";
  const style = (c.bold ? "'%B'" : "") + ink;
  const end = c.bold ? "'%f%b'" : "'%f'";
  return (
    shade +
    "  " +
    (condition ? condition + " && " : "") +
    "PROMPT+=" +
    style +
    quote(c.prefix) +
    value +
    quote(c.suffix) +
    end +
    "\n"
  );
}
export function generate(t: Project) {
  if (!valid(t)) throw Error("Invalid project");
  const active = t.components.filter((c) => c.enabled);
  const branch = active.some((c) => c.kind === "branch");
  const dirty = active.some((c) => c.kind === "dirty");
  const git =
    (branch
      ? `
  local ref
  ref=$(command git symbolic-ref --quiet --short HEAD 2>/dev/null || command git rev-parse --short HEAD 2>/dev/null) || ref=''
  ref=\${ref//\\%/%%}`
      : "") +
    (dirty
      ? `
  local dirty
  dirty=$(command git status --porcelain 2>/dev/null) || dirty=''`
      : "");
  return {
    Zsh: `# Load after your existing theme. Owns the left prompt.
autoload -Uz add-zsh-hook
unsetopt prompt_subst prompt_bang
setopt prompt_percent
_shellcoat_prompt() {
  local last=$?
  emulate -L zsh
  local shade${git}
  PROMPT=''
${active.map(emit).join("")}  return 0
}
add-zsh-hook precmd _shellcoat_prompt
`,
    Ghostty: `background = ${t.background.slice(1)}
foreground = ${t.foreground.slice(1)}
font-size = ${t.size}
cursor-style = bar
cursor-color = ${t.foreground.slice(1)}
`,
    JSON: JSON.stringify(t, null, 2),
  };
}
