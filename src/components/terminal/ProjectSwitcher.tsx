import { demoAt, demos, runtimes, type Runtime } from "../../lib/runtimes.ts";

/** Use the same command path as typed input, including the recall history. */
export function ProjectSwitcher({
  projects,
  path,
  submit,
}: {
  projects: Runtime[];
  path: string;
  submit: (command: string) => void;
}) {
  if (!projects.length) return null;
  const current = demoAt(path);
  return (
    <div className="project-switcher" role="group" aria-label="Simulated projects">
      <span className="eyebrow">Try a project</span>
      {projects.map((k) => {
        const command = "cd " + demos[k].path;
        return (
          <button
            key={k}
            title={command}
            aria-pressed={current === k}
            onClick={() => submit(command)}
          >
            <i aria-hidden="true" style={{ background: runtimes[k].color }} />
            {runtimes[k].name}
          </button>
        );
      })}
      <button title="cd ~" aria-pressed={path === "~"} onClick={() => submit("cd ~")}>
        Home
      </button>
    </div>
  );
}
