import {
  valid,
  changes,
  place,
  type Project,
  type Part,
} from "./project.ts";

// Quote once for Zsh parsing, double percent signs for the later prompt expansion.
function quote(s: string) {
  return (
    "$'" +
    s.replaceAll("\\", "\\\\").replaceAll("'", "\\'").replaceAll("%", "%%") +
    "'"
  );
}
function emit(c: Part, target = "PROMPT") {
  if (c.kind === "newline") return "  " + target + "+=$'\\n'\n";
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
    case "staged":
    case "unstaged":
    case "untracked":
    case "conflicts":
      condition = "(( " + c.kind + " ))";
      break;
    case "exit":
      value = '"$last"';
      condition = "(( last ))";
      break;
    case "host":
      // Zsh fills in the real user and host on the machine it runs on.
      value = "'%n@%m'";
      condition = "(( remote ))";
      break;
    case "duration":
      // threshold is validated as a number with at most one decimal.
      value = '"$took"';
      condition = "(( elapsed >= " + c.threshold + " ))";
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
    target +
    "+=" +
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
  // Split by side using the same rule as the preview. Layout markers and
  // parts the layout drops (a second Right side, New line on the right)
  // emit nothing.
  const where = place(t.components);
  const left: Part[] = [],
    right: Part[] = [];
  t.components.forEach((c, i) => {
    if (!c.enabled || where[i].note || c.kind === "right") return;
    (where[i].side === "right" ? right : left).push(c);
  });
  const owns = t.components.some((c) => c.kind === "right" && c.enabled);
  const branch = active.some((c) => c.kind === "branch");
  const dirty = active.some((c) => c.kind === "dirty");
  const split = changes.filter((k) => active.some((c) => c.kind === k));
  // Skip the untracked scan (slow in large trees) unless something shows it.
  const scan = dirty || split.includes("untracked") ? "" : " -uno";
  const timed = active.some((c) => c.kind === "duration");
  const host = active.some((c) => c.kind === "host");
  // Any of these is set by sshd for a remote login.
  const remote = host
    ? `
  local -i remote=0
  [[ -n $SSH_CONNECTION || -n $SSH_CLIENT || -n $SSH_TTY ]] && remote=1`
    : "";
  // elapsed stays -1 when no command ran since the last prompt, so an empty
  // Return never shows a stale duration.
  const timing = timed
    ? `
  local -F elapsed=-1
  local took=''
  if (( _shellcoat_start > 0 )); then
    elapsed=$(( EPOCHREALTIME - _shellcoat_start ))
    _shellcoat_start=0
    if (( elapsed < 60 )); then
      local -i tenths=$(( elapsed * 10 ))
      took="$(( tenths / 10 )).$(( tenths % 10 ))s"
    else
      local -i whole=$(( elapsed ))
      took="$(( whole / 60 ))m $(( whole % 60 ))s"
    fi
  fi`
    : "";
  const git =
    (branch
      ? `
  local ref
  ref=$(command git symbolic-ref --quiet --short HEAD 2>/dev/null || command git rev-parse --short HEAD 2>/dev/null) || ref=''
  ref=\${ref//\\%/%%}`
      : "") +
    (dirty || split.length
      ? `
  local dirty
  dirty=$(command git status --porcelain${scan} 2>/dev/null) || dirty=''`
      : "") +
    // One porcelain call feeds every marker. XY is the two-letter status.
    (split.length
      ? `
  local -i staged=0 unstaged=0 untracked=0 conflicts=0
  local line xy
  for line in \${(f)dirty}; do
    xy=\${line[1,2]}
    case $xy in
      '??') untracked=1 ;;
      DD|AU|UD|UA|DU|AA|UU) conflicts=1 ;;
      *)
        [[ \${xy[1]} != ' ' ]] && staged=1
        [[ \${xy[2]} != ' ' ]] && unstaged=1 ;;
    esac
  done`
      : "");
  return {
    Zsh: `# Load after your existing theme. Owns the left prompt${owns ? " and the right prompt" : ""}.
autoload -Uz add-zsh-hook
unsetopt prompt_subst prompt_bang
setopt prompt_percent
${
  timed
    ? `zmodload zsh/datetime
typeset -gF _shellcoat_start=0
_shellcoat_preexec() { _shellcoat_start=$EPOCHREALTIME }
add-zsh-hook preexec _shellcoat_preexec
`
    : ""
}_shellcoat_prompt() {
  local last=$?
  emulate -L zsh
  local shade${timing}${remote}${git}
  PROMPT=''
${left.map((c) => emit(c)).join("")}${
    owns ? "  RPROMPT=''\n" + right.map((c) => emit(c, "RPROMPT")).join("") : ""
  }  return 0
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
