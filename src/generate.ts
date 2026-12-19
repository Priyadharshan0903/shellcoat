import { valid, changes, place, type Project, type Part } from "./project.ts";
import { runtimeKinds, runtimes, type Runtime } from "./runtimes.ts";

// Look up each enabled language once, including when left and right prompts
// share it. Only fixed file names and numeric captures reach the prompt.
function detectRuntime(kind: Runtime) {
  const { pins, markers } = runtimes[kind];
  const files = [...pins, ...markers].map((file) => '"$sc_dir/' + file + '"');
  const pin = pins
    .map((file) => '$sc_file == "$sc_dir/' + file + '"')
    .join(" || ");
  const pattern =
    kind === "go"
      ? "^go[[:blank:]]+([0-9]+[.][0-9]+([.][0-9]+)?)[[:space:]]*(//.*)?$"
      : "^[[:blank:]]*v?([0-9]+([.][0-9]+){0,2})[[:space:]]*$";
  const scan =
    kind === "go"
      ? 'for sc_line in "${(@f)sc_data}"; do'
      : "for sc_line in \"${sc_data%%$'\\n'*}\"; do";
  return `
    if (( ! sc_${kind} )); then
      for sc_file in ${files.join(" ")}; do
        [[ -f $sc_file && ! -L $sc_file ]] || continue
        sc_${kind}=1
        if [[ -r $sc_file && ( ${pin} ) ]]; then
          sc_data=''
          IFS= read -r -k 4096 -u 0 sc_data 2>/dev/null < "$sc_file" || :
          ${scan}
            if [[ $sc_line =~ '${pattern}' ]]; then
              sc_${kind}_version=$match[1]
              break
            fi
          done
        fi
        break
      done
    fi`;
}

// Keep the last parsed result across redraws, including missing versions.
// Python runs in isolated mode without site packages or project imports.
const detectPackage = `
    if (( ! sc_package )); then
      for sc_file in "$sc_dir/package.json" "$sc_dir/pyproject.toml"; do
        [[ -f $sc_file && ! -L $sc_file ]] || continue
        sc_package=1
        [[ -r $sc_file ]] || break
        zstat -H sc_meta -F '%s.%9.' "$sc_file" 2>/dev/null || break
        (( sc_meta[size] <= 262144 )) || break
        sc_key="$sc_meta[device]:$sc_meta[inode]:$sc_meta[size]:$sc_meta[mtime]:$sc_meta[ctime]:$sc_file"
        if [[ $sc_key != "$_shellcoat_pkg_key" ]]; then
          _shellcoat_pkg_key=$sc_key
          _shellcoat_pkg_version=$(command python3 -I -S -c '
import re, sys
with open(sys.argv[1], "rb") as f:
    data = f.read(262145)
if len(data) > 262144:
    sys.exit(1)
if sys.argv[1].endswith(".json"):
    import json
    version = json.loads(data)["version"]
else:
    import tomllib
    version = tomllib.loads(data.decode("utf-8"))["project"]["version"]
m = re.fullmatch(r"v?([0-9][0-9A-Za-z.+_-]{0,79})", version)
if m:
    print(m[1])
' "$sc_file" 2>/dev/null) || _shellcoat_pkg_version=''
        fi
        sc_package_version=$_shellcoat_pkg_version
        break
      done
    fi`;

function projectChecks(active: Part[], pkg: boolean) {
  const enabled = runtimeKinds.filter((k) => active.some((c) => c.kind === k));
  const checks = pkg ? [...enabled, "package"] : enabled;
  if (!checks.length) return "";
  // Versions are read as data, stopping at the repository boundary.
  return `
  local sc_dir="$PWD" sc_file sc_data sc_line MATCH MBEGIN MEND
  local -a match mbegin mend${pkg ? "\n  local -A sc_meta\n  local sc_key" : ""}
  local ${checks.map((k) => "sc_" + k + "=0 sc_" + k + "_version=''").join(" ")}
  repeat 12; do
    [[ $sc_dir == / || $sc_dir == "$HOME" ]] && break${enabled.map(detectRuntime).join("")}${pkg ? detectPackage : ""}
    (( ${checks.map((k) => "sc_" + k).join(" && ")} )) && break
    [[ -e "$sc_dir/.git" ]] && break
    sc_dir=\${sc_dir:h}
  done`;
}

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
    case "node":
    case "go":
    case "python": {
      const version = "sc_" + c.kind + "_version";
      condition = c.text
        ? "(( sc_" + c.kind + " ))"
        : "[[ -n $" + version + " ]]";
      value += c.text
        ? '"${' + version + ":+ $" + version + '}"'
        : '"$' + version + '"';
      break;
    }
    case "package":
      condition = "[[ -n $sc_package_version ]]";
      value = '"$sc_package_version"';
      break;
    case "jobs":
    case "ahead":
    case "behind":
      condition = "[[ $sc_" + c.kind + " == <1-> ]]";
      value = '"$sc_' + c.kind + '"';
      break;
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
/** True when the cursor differs from the bar Ghostty shows at a prompt. */
export const customCursor = (t: Project) =>
  t.cursor.shape !== "bar" || !t.cursor.blink;

/**
 * Commands that load a downloaded prompt in every terminal. The second starts
 * with a newline because ~/.zshrc may not end with one.
 */
export const install = [
  "mv ~/Downloads/shellcoat.zsh ~/",
  "printf '\\nsource ~/shellcoat.zsh\\n' >> ~/.zshrc",
];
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
  const pkg = active.some((c) => c.kind === "package");
  const jobs = active.some((c) => c.kind === "jobs")
    ? "\n  local sc_jobs=${(%):-%j}"
    : "";
  const upstream = active.some((c) => c.kind === "ahead" || c.kind === "behind")
    ? `
  local sc_ahead=0 sc_behind=0 sc_counts
  if sc_counts=$(GIT_NO_LAZY_FETCH=1 command git rev-list --left-right --count 'HEAD...@{upstream}' -- 2>/dev/null); then
    IFS=$'\\t' read -r sc_ahead sc_behind <<< "$sc_counts"
  fi`
    : "";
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
    // A pasted # line runs as a command unless INTERACTIVE_COMMENTS is on, so
    // the output has no comments and the note is an argument to ":".
    Zsh: `: 'Load after your existing theme. Owns the left prompt${owns ? " and the right prompt" : ""}.'
autoload -Uz add-zsh-hook
unsetopt prompt_subst prompt_bang
setopt prompt_percent
${
  pkg
    ? `zmodload -F zsh/stat b:zstat 2>/dev/null
typeset -g _shellcoat_pkg_key='' _shellcoat_pkg_version=''
`
    : ""
}${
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
  local shade${timing}${remote}${git}${jobs}${upstream}${projectChecks(active, pkg)}
  PROMPT=''
${left.map((c) => emit(c)).join("")}${
      owns
        ? "  RPROMPT=''\n" + right.map((c) => emit(c, "RPROMPT")).join("")
        : ""
    }  return 0
}
add-zsh-hook precmd _shellcoat_prompt
`,
    Ghostty: `background = ${t.background.slice(1)}
foreground = ${t.foreground.slice(1)}
font-size = ${t.size}
cursor-style = ${t.cursor.shape}
${t.cursor.blink ? "" : "cursor-style-blink = false\n"}${
      // Ghostty's shell integration otherwise forces a bar at the prompt.
      customCursor(t) ? "shell-integration-features = no-cursor\n" : ""
    }cursor-color = ${(t.cursor.color || t.foreground).slice(1)}
${t.ansi.map((color, i) => "palette = " + i + "=" + color).join("\n")}
`,
    JSON: JSON.stringify(t, null, 2),
  };
}
