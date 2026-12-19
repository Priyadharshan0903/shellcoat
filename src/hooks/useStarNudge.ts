import { useState } from "react";
import { markSeen, seen } from "../lib/storage.ts";

/** Asks for a star once, after the prompt has been copied. */
export function useStarNudge() {
  const [nudge, setNudge] = useState(false);
  function askForStar() {
    if (seen("starAsked")) return;
    setTimeout(() => {
      if (!document.querySelector(".tour:not(.passive)")) setNudge(true);
    }, 1400);
  }
  function closeNudge() {
    setNudge(false);
    markSeen("starAsked");
  }
  return { nudge, askForStar, closeNudge };
}
