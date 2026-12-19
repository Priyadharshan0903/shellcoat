import {
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Check, ChevronDown } from "lucide-react";

function Picker({
  label,
  trigger,
  menu = false,
  disabled = false,
  className,
  children,
}: {
  label: string;
  trigger: ReactNode;
  menu?: boolean;
  disabled?: boolean;
  className?: string;
  children: (close: () => void) => ReactNode;
}) {
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  function close() {
    setOpen(false);
    button.current?.focus({ preventScroll: true });
  }
  useLayoutEffect(() => {
    if (!open) return;
    const anchor = button.current!,
      box = panel.current!;
    function place() {
      const r = anchor.getBoundingClientRect();
      const above = r.top - 14,
        below = innerHeight - r.bottom - 14;
      const up = below < box.scrollHeight && above > below;
      box.style.setProperty(
        "--available",
        Math.max(80, up ? above : below) + "px",
      );
      box.style.left =
        Math.max(
          8,
          Math.min(innerWidth - box.offsetWidth - 8, r.right - box.offsetWidth),
        ) + "px";
      box.style.top = (up ? r.top - box.offsetHeight - 6 : r.bottom + 6) + "px";
    }
    place();
    const initial = box.querySelector<HTMLElement>(
      '[aria-checked="true"], [role=menuitem], input[type=text]',
    );
    initial?.focus({ preventScroll: true });
    if (menu && initial)
      box.scrollTop = initial.offsetTop - box.clientHeight / 2;
    function outside(e: Event) {
      if (!box.contains(e.target as Node) && !anchor.contains(e.target as Node))
        setOpen(false);
    }
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open, menu]);
  return (
    <div className="picker">
      <button
        ref={button}
        disabled={disabled}
        className={className ?? (menu ? "choice" : "hex")}
        aria-label={label}
        aria-haspopup={menu ? "menu" : "dialog"}
        aria-controls={open ? id : undefined}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        onKeyDown={(e) => {
          if (menu && ["ArrowDown", "ArrowUp"].includes(e.key)) {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {trigger}
      </button>
      {open && (
        <div
          ref={panel}
          className={menu ? "popup options" : "popup colors"}
          id={id}
          role={menu ? "menu" : "dialog"}
          aria-label={label}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              close();
              return;
            }
            if (!menu) return;
            const items = Array.from(
              e.currentTarget.querySelectorAll("button"),
            );
            const i = items.indexOf(
              document.activeElement as HTMLButtonElement,
            );
            const next: Record<string, number> = {
              ArrowDown: (i + 1) % items.length,
              ArrowUp: (i + items.length - 1) % items.length,
              Home: 0,
              End: items.length - 1,
            };
            if (Object.hasOwn(next, e.key)) {
              e.preventDefault();
              items[next[e.key]].focus();
            } else if (e.key.length === 1 && /[a-z0-9]/i.test(e.key)) {
              [...items.slice(i + 1), ...items.slice(0, i + 1)]
                .find((b) =>
                  b.textContent?.toLowerCase().startsWith(e.key.toLowerCase()),
                )
                ?.focus();
            }
          }}
        >
          {children(close)}
        </div>
      )}
    </div>
  );
}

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

const swatches = [
  "#9FF5FF",
  "#BDFFD5",
  "#FFE1A3",
  "#FF9795",
  "#BCA8FF",
  "#F1B76D",
  "#FFFFFF",
  "#BAC3D3",
  "#A0AFC4",
  "#191F2B",
  "#17221F",
  "#272127",
];
function chip(color: string) {
  return <i style={{ background: color }} />;
}
function Mixer({
  value,
  set,
  close,
}: {
  value: string;
  set: (value: string) => void;
  close: () => void;
}) {
  const [original] = useState(value);
  const [draft, write] = useState(value);
  const valid = /^#?[0-9a-f]{6}$/i.test(draft);
  const rgb = [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
  function change(color: string) {
    write(color);
    set(color);
  }
  return (
    <>
      <div className="row">
        {chip(value)}
        <input
          aria-label="Hex color"
          type="text"
          spellCheck={false}
          value={draft}
          aria-invalid={!valid}
          onFocus={(e) => e.target.select()}
          onChange={(e) => {
            const s = e.target.value.trim();
            write(s);
            if (/^#?[0-9a-f]{6}$/i.test(s))
              set("#" + s.replace("#", "").toUpperCase());
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && valid) close();
          }}
        />
        <button onClick={() => change(original)}>Reset</button>
      </div>
      {!valid && <small role="alert">Use six hex digits, like #9FF5FF.</small>}
      <div className="swatches">
        {swatches.map((color) => (
          <button
            key={color}
            title={color}
            aria-label={color}
            aria-pressed={color === value}
            onClick={() => change(color)}
          >
            {chip(color)}
          </button>
        ))}
      </div>
      {["Red", "Green", "Blue"].map((name, i) => {
        function hex(n: number) {
          return (
            "#" +
            rgb
              .map((v, k) => (k === i ? n : v).toString(16).padStart(2, "0"))
              .join("")
              .toUpperCase()
          );
        }
        return (
          <label key={name}>
            {name}
            <input
              type="range"
              min={0}
              max={255}
              value={rgb[i]}
              style={{
                background:
                  "linear-gradient(to right," + hex(0) + "," + hex(255) + ")",
              }}
              onChange={(e) => change(hex(+e.target.value))}
            />
            <output>{rgb[i]}</output>
          </label>
        );
      })}
      <button className="primary" disabled={!valid} onClick={close}>
        Done
      </button>
    </>
  );
}
export function Color({
  label,
  value,
  set,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
}) {
  return (
    <div className="row">
      {label}
      <Picker
        label={label + ", " + value}
        trigger={
          <>
            {chip(value)}
            {value}
          </>
        }
      >
        {(close) => <Mixer value={value} set={set} close={close} />}
      </Picker>
    </div>
  );
}
