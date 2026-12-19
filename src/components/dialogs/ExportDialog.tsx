import { useRef, useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { ExportGuide } from "./ExportGuide.tsx";
import { Modal } from "../ui/Modal.tsx";
import { Tabs } from "../ui/Tabs.tsx";
import { describe } from "../../lib/describe.ts";
import { formats } from "../../lib/formats.ts";
import { generate } from "../../lib/generate.ts";
import type { Project } from "../../lib/project.ts";

export function ExportDialog({ t, close }: { t: Project; close: () => void }) {
  const pre = useRef<HTMLPreElement>(null);
  const [tab, set] = useState<(typeof formats)[number]>("Zsh");
  const [state, msg] = useState("");
  const code = generate(t)[tab];
  const words = describe(t);
  return (
    <Modal
      title="Export your design"
      icon={<Download />}
      className="export"
      close={close}
      tools={
        <Tabs
          label="Format"
          options={Object.fromEntries(formats.map((f) => [f, f])) as Record<(typeof formats)[number], string>}
          value={tab}
          set={(f) => {
            set(f);
            msg("");
          }}
        />
      }
      footer={
        <>
          <a
            href={"data:application/octet-stream;charset=utf-8," + encodeURIComponent(code)}
            className={tab === "JSON" ? "primary" : ""}
            download={"shellcoat." + tab.toLowerCase()}
          >
            <Download />
            Download {tab}
          </a>
          <button
            className={tab === "JSON" ? "" : "primary"}
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                msg("Copied");
              } catch {
                if (!pre.current) return;
                window.getSelection()?.selectAllChildren(pre.current);
                msg("Press ⌘C or Ctrl+C");
              }
            }}
          >
            {state === "Copied" ? <Check /> : <Copy />}
            <span aria-live="polite">
              {state ||
                (tab === "JSON"
                  ? "Copy JSON"
                  : tab === "Ghostty"
                    ? "Copy settings"
                    : "Copy code")}
            </span>
          </button>
        </>
      }
    >
      <div>
        {words.length > 0 && (
          <p className="words">
            Shows {words.join(", ").replace(", and on the right edge:,", " — and on the right edge:")}.
          </p>
        )}
        <ExportGuide key={tab} tab={tab} t={t} />
      </div>
      <pre ref={pre} key={"code" + tab} tabIndex={0} aria-label={tab + " to copy"}>{code}</pre>
    </Modal>
  );
}
