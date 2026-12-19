import type { ReactNode } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Picker } from "./Picker.tsx";

export function Dropdown({
  label,
  options,
  index,
  set,
  icon,
}: {
  label: string;
  options: string[];
  index: number;
  set: (i: number) => void;
  icon?: ReactNode;
}) {
  return (
    <div className={icon ? "site-theme" : "row"}>
      {!icon && label}
      <Picker
        menu
        label={label + ", " + options[index]}
        trigger={
          <>
            {icon}
            {options[index]}
            <ChevronDown aria-hidden="true" />
          </>
        }
      >
        {(close) =>
          options.map((text, i) => (
            <button
              key={i}
              role="menuitemradio"
              aria-checked={i === index}
              tabIndex={i === index ? 0 : -1}
              onClick={() => {
                set(i);
                close();
              }}
            >
              {text}
              {i === index && <Check />}
            </button>
          ))
        }
      </Picker>
    </div>
  );
}
