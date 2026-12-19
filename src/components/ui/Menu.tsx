import type { ReactNode } from "react";
import { Picker } from "./Picker.tsx";

/** A menu of one-off actions, such as adding a component. */
export function Menu({
  label,
  trigger,
  items,
  disabled,
}: {
  disabled?: boolean;
  label: string;
  trigger: ReactNode;
  items: { text: string; icon?: ReactNode; run: () => void }[];
}) {
  return (
    <Picker menu disabled={disabled} label={label} className="action" trigger={trigger}>
      {(close) =>
        items.map((item, i) => (
          <button
            key={item.text}
            role="menuitem"
            tabIndex={i === 0 ? 0 : -1}
            onClick={() => {
              close();
              item.run();
            }}
          >
            {item.text}
            {item.icon}
          </button>
        ))
      }
    </Picker>
  );
}
