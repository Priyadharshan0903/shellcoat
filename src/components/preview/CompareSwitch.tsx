/** Switch the terminal between a previewed design and the person's own. */
export function CompareSwitch({ mine, set }: { mine: boolean; set: (mine: boolean) => void }) {
  return (
    <span className="compare" role="group" aria-label="Design shown in the terminal">
      <button aria-pressed={!mine} onClick={() => set(false)}>Preview</button>
      <button aria-pressed={mine} onClick={() => set(true)}>Yours</button>
    </span>
  );
}
