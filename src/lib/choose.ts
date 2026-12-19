import { demos, runtimeKinds } from "./runtimes.ts";
import type { Context, Kind } from "./project.ts";

/**
 * Three questions for people who do not know what they want. Help me choose
 * asks them on the page, and llms.txt gives the same ones to assistants.
 */
export const works = {
  web: { label: "Web", adds: "node" },
  go: { label: "Go", adds: "go" },
  python: { label: "Python", adds: "python" },
  servers: { label: "Remote servers", adds: "host" },
} satisfies Record<string, { label: string; adds: Kind }>;

export const levels = {
  basics: { label: "Just the basics", shows: ["directory", "branch", "symbol"] },
  git: { label: "Git details", shows: ["directory", "branch", "dirty", "ahead", "behind", "symbol"] },
  all: {
    label: "Everything useful",
    shows: ["directory", "branch", "dirty", "ahead", "behind", "exit", "duration", "symbol"],
  },
} satisfies Record<string, { label: string; shows: Kind[] }>;

/** Starting colors for people who can name a mood but not a color. */
export const moods = {
  warm: {
    label: "Warm and dark",
    hash: "accent=E8A765&branch.color=C9AD8D&symbol.color=E5B567&background=231A18&foreground=E8DCCB",
  },
  cool: {
    label: "Cool and calm",
    hash: "accent=86C5DA&branch.color=A3B8CC&symbol.color=8FD0C0&background=17202B&foreground=D5DFEA",
  },
  contrast: {
    label: "High contrast",
    hash: "accent=FFD84D&branch.color=FFFFFF&symbol.color=7CFFB2&background=000000&foreground=FFFFFF",
  },
};

export type Answers = {
  work: (keyof typeof works)[];
  level: keyof typeof levels;
  /** "current" keeps the colors already in the draft. */
  mood: keyof typeof moods | "current";
};
export const firstAnswers: Answers = { work: [], level: "git", mood: "warm" };

const order: Kind[] = [
  "host", "directory", "branch", "dirty", "ahead", "behind", "node", "go", "python", "exit", "duration", "symbol",
];

/** Three different designs for the answers, as ordinary Shellcoat links. */
export function designs({ work, level, mood }: Answers) {
  const wanted = new Set<Kind>([...levels[level].shows, ...work.map((w) => works[w].adds)]);
  const parts = "#parts=" + order.filter((k) => wanted.has(k)).join(",");
  const colors = mood === "current" ? "" : "&" + moods[mood].hash;
  return [
    { name: "One line", hash: parts + "&style=plain&lines=1" + colors },
    { name: "Two lines", hash: parts + "&style=plain&lines=2" + colors },
    { name: "Words", hash: parts + "&style=words&lines=1" + colors },
  ];
}

/** A busy moment in a matching project, so the samples show most parts. */
export function sampleContext(work: Answers["work"]): Context {
  const used = runtimeKinds.filter((k) => work.some((w) => works[w].adds === k));
  const { path } = demos[used[0] ?? "go"];
  return {
    path,
    branch: "main",
    dirty: true,
    ahead: 2,
    behind: 1,
    status: 0,
    duration: 8.2,
    versions: Object.fromEntries(used.map((k) => [k, demos[k].version])),
    ssh: work.includes("servers"),
    user: "dev",
    host: "build-box",
  };
}
