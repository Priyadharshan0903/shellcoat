import { ColorMixer, chip } from "./ColorMixer.tsx";
import { Picker } from "./Picker.tsx";

export function ColorField({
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
        {(close) => <ColorMixer value={value} set={set} close={close} />}
      </Picker>
    </div>
  );
}
