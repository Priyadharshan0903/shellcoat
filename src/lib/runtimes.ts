/** Static file names only. These are also used to generate Zsh file checks. */
export const runtimes = {
  node: {
    name: "Node.js",
    label: "Node",
    badge: "JS",
    color: "#A6E3A1",
    pins: [".nvmrc", ".node-version"],
    markers: ["package.json"],
  },
  go: {
    name: "Go",
    label: "Go",
    badge: "Go",
    color: "#89DCEB",
    pins: ["go.mod", "go.work"],
    markers: [],
  },
  python: {
    name: "Python",
    label: "Python",
    badge: "Py",
    color: "#F9E2AF",
    pins: [".python-version"],
    markers: ["pyproject.toml", "requirements.txt"],
  },
};
export type Runtime = keyof typeof runtimes;
export const runtimeKinds = Object.keys(runtimes) as Runtime[];
export const isRuntime = (kind: string): kind is Runtime =>
  Object.hasOwn(runtimes, kind);

// An absent entry means no project. An empty version means a marker only.
export type Versions = Partial<Record<Runtime, string>>;

export const demos = {
  node: { path: "~/dev/web", version: "22.14.0", branch: "feature/nav" },
  go: { path: "~/dev/shellcoat", version: "1.24", branch: "main" },
  python: { path: "~/dev/analysis", version: "3.13.2", branch: "notebooks" },
};

export const packages = {
  node: { file: "package.json", version: "2.4.1" },
  python: { file: "pyproject.toml", version: "0.1.0" },
};

export function demoAt(path: string) {
  return runtimeKinds.find(
    (k) => path === demos[k].path || path.startsWith(demos[k].path + "/"),
  );
}
