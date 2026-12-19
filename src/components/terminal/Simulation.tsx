import { NumberField } from "../ui/NumberField.tsx";
import { changes, clean, labels, type Context, type Kind } from "../../lib/project.ts";

/** Browser-only values for the Custom scenario. */
export function Simulation({
  active,
  ctx,
  edit,
}: {
  active: Kind[];
  ctx: Context;
  edit: (d: Partial<Context>) => void;
}) {
  return (
    <details className="terminal simulate">
      <summary>
        Set values directly <span className="tag">Browser only</span>
      </summary>
      <div className="fields">
        <label>
          Path
          <input
            type="text"
            value={ctx.path}
            onChange={(e) => edit({ path: clean(e.target.value) })}
          />
        </label>
        <label>
          Branch
          <input
            type="text"
            value={ctx.branch}
            placeholder="Outside Git"
            onChange={(e) => edit({ branch: clean(e.target.value) })}
          />
        </label>
        {changes.map((k) => (
          <label key={k}>
            {labels[k]}
            <input
              type="checkbox"
              checked={!!ctx[k]}
              disabled={!ctx.branch}
              onChange={() => edit({ [k]: !ctx[k] })}
            />
          </label>
        ))}
        {(["ahead", "behind", "jobs"] as const).map((k) =>
          active.includes(k) && (k === "jobs" || ctx.branch) ? (
            <NumberField
              key={k}
              label={k === "jobs" ? "Background jobs" : "Commits " + k}
              value={ctx[k] ?? 0}
              max={999999}
              integer
              set={(n) => edit({ [k]: n ?? 0 })}
            />
          ) : null
        )}
        {active.includes("package") && (
          <label>
            Package version
            <input
              type="text"
              placeholder="No release"
              value={ctx.packageVersion ?? ""}
              onChange={(e) => edit({ packageVersion: clean(e.target.value) })}
            />
          </label>
        )}
        <NumberField
          label="Exit code"
          value={ctx.status}
          max={255}
          integer
          set={(status) => edit({ status: status ?? 0 })}
        />
        <NumberField
          label="Last command took (s)"
          value={ctx.duration}
          max={86400}
          placeholder="No command"
          set={(duration) => edit({ duration })}
        />
        <label>
          SSH session
          <input
            type="checkbox"
            checked={!!ctx.ssh}
            onChange={() => edit({ ssh: !ctx.ssh })}
          />
        </label>
        <label>
          User
          <input
            type="text"
            value={ctx.user ?? ""}
            disabled={!ctx.ssh}
            onChange={(e) => edit({ user: clean(e.target.value) })}
          />
        </label>
        <label>
          Host
          <input
            type="text"
            value={ctx.host ?? ""}
            disabled={!ctx.ssh}
            onChange={(e) => edit({ host: clean(e.target.value) })}
          />
        </label>
      </div>
    </details>
  );
}
