import { Keyboard } from "lucide-react";
import { Modal } from "../ui/Modal.tsx";

export function ShortcutsDialog({ close }: { close: () => void }) {
  const mac = /Mac|iPhone|iPad/.test(navigator.platform);
  const groups: [string, [string[], string][]][] = [
    ["Anywhere", [
      [mac ? ["⌘", "Z"] : ["Ctrl", "Z"], "Undo a change"],
      [mac ? ["⇧", "⌘", "Z"] : ["Ctrl", "Y"], "Redo"],
      [["Esc"], "Close a window, menu or tour"],
    ]],
    ["In the terminal", [
      [["Return"], "Run a command"],
      [["↑", "↓"], "Recall earlier commands"],
    ]],
    ["On a prompt part", [
      [["Return"], "Open its settings"],
      [[mac ? "⌥" : "Alt", "←", "→"], "Move it"],
    ]],
    ["On a handle in the Prompt window", [
      [["↑", "↓"], "Move the row"],
      [["Delete"], "Remove the row"],
    ]],
  ];
  return (
    <Modal title="Keyboard shortcuts" icon={<Keyboard />} className="keys" close={close}>
      {groups.map(([name, rows]) => (
        <section key={name}>
          <h3>{name}</h3>
          <dl>
            {rows.map(([keys, does]) => (
              <div key={does}>
                <dt>{does}</dt>
                <dd>{keys.map((k) => <kbd key={k}>{k}</kbd>)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </Modal>
  );
}
