import { Copy } from "lucide-react";
import { site } from "../../lib/link.ts";

/** Explains why a design link could not be opened. */
export function LinkProblem({
  problem,
  announce,
  dismiss,
}: {
  problem: string;
  announce: (message: string) => void;
  dismiss: () => void;
}) {
  return (
    <aside role="alert" className="link-problem">
      {problem}
      <div className="row">
        <button
          onClick={() =>
            navigator.clipboard
              .writeText(
                problem + "\n\nRead " + site + "llms.txt and send a corrected link.",
              )
              .then(() => announce("Problem copied"), () => {})
          }
        >
          <Copy /> Copy problem for AI
        </button>
        <button onClick={dismiss}>Dismiss</button>
      </div>
    </aside>
  );
}
