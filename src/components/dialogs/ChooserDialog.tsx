import type { ReactNode } from "react";
import { Compass } from "lucide-react";
import { PromptSample, ThemeDots } from "../terminal/PromptSamples.tsx";
import { Modal } from "../ui/Modal.tsx";
import { Question } from "../ui/Question.tsx";
import { TerminalTheme } from "../../context/TerminalTheme.tsx";
import { designs, levels, moods, sampleContext, works, type Answers } from "../../lib/choose.ts";
import { readLink } from "../../lib/link.ts";
import type { Project } from "../../lib/project.ts";

type Labelled = Record<string, { label: string }>;
const labelsOf = <T extends Labelled>(options: T) =>
  Object.fromEntries(Object.entries(options).map(([k, v]) => [k, v.label])) as Record<keyof T & string, string>;

/** Three questions on the page, with designs that follow the answers. */
export function ChooserDialog({
  t,
  answers,
  set,
  preview,
  close,
}: {
  t: Project;
  answers: Answers;
  set: (answers: Answers) => void;
  preview: (project: Project, name: string) => void;
  close: () => void;
}) {
  const { work, level, mood } = answers;
  const ctx = sampleContext(work);
  const made = (from: Answers) =>
    designs(from).map(({ name, hash }) => ({ name, project: readLink(hash, t)!.project }));
  const offers = made(answers);
  const tones = Object.fromEntries(
    Object.entries({ ...labelsOf(moods), current: "Current colors" }).map(([k, label]) => [
      k,
      <TerminalTheme value={made({ ...answers, mood: k as Answers["mood"] })[0].project}>
        <ThemeDots /> {label}
      </TerminalTheme>,
    ]),
  ) as Record<Answers["mood"], ReactNode>;
  return (
    <Modal
      title="Help me choose"
      icon={<Compass />}
      className="choose"
      accent={offers[0].project.path}
      close={close}
    >
      <div className="questions">
        <Question
          title="What do you work on?"
          note="Pick any"
          options={labelsOf(works)}
          on={(k) => work.includes(k)}
          pick={(k) => set({ ...answers, work: work.includes(k) ? work.filter((w) => w !== k) : [...work, k] })}
        />
        <Question
          title="How much should it show?"
          options={labelsOf(levels)}
          on={(k) => level === k}
          pick={(level) => set({ ...answers, level })}
        />
        <Question
          title="What mood do you like?"
          className="even"
          options={tones}
          on={(k) => mood === k}
          pick={(mood) => set({ ...answers, mood })}
        />
      </div>
      <div className="designs" role="group" aria-labelledby="choose-designs">
        <h3 id="choose-designs">Pick one to try</h3>
        {offers.map(({ name, project }) => (
          <TerminalTheme key={name} value={project}>
            <button onClick={() => preview(project, name)}>
              <PromptSample ctx={ctx} command="git status" />
              <b>{name}</b>
            </button>
          </TerminalTheme>
        ))}
        <p className="hint">
          You can change everything afterwards. Background and text colors need
          Ghostty.
        </p>
      </div>
    </Modal>
  );
}
