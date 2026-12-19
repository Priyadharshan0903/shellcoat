import { useCallback, useRef, useState } from "react";
import type { TerminalSession } from "./useTerminalSession.ts";
import { track } from "../lib/analytics.ts";
import type { Example } from "../lib/project.ts";
import { markSeen } from "../lib/storage.ts";

/**
 * The full tour. It only changes browser-only view state (scenario, example
 * preview, open panels) and puts it back when it ends.
 */
export function useGuidedTour({
  example,
  browse,
  term,
  setTerm,
  closePop,
}: {
  example?: Example;
  browse: (next?: Example) => void;
  term: TerminalSession;
  setTerm: (term: TerminalSession) => void;
  closePop: () => void;
}) {
  const [touring, setTouring] = useState(false);
  const before = useRef<{ example?: Example; term: TerminalSession; sim: boolean }>(undefined);
  function startTour() {
    track("tour");
    before.current = {
      example,
      term,
      sim: !!document.querySelector<HTMLDetailsElement>(".simulate")?.open,
    };
    browse(undefined);
    setTouring(true);
  }
  const endTour = useCallback(() => {
    setTouring(false);
    closePop();
    const b = before.current;
    if (b) {
      browse(b.example);
      setTerm(b.term);
      const sim = document.querySelector<HTMLDetailsElement>(".simulate");
      if (sim) sim.open = b.sim;
    }
    markSeen("tourSeen");
  }, []);
  return { touring, startTour, endTour };
}
