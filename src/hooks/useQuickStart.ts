import { useCallback, useEffect, useState } from "react";
import { markSeen, seen } from "../lib/storage.ts";

/** First visit: a three-step intro that follows along as people act. */
export function useQuickStart() {
  const [intro, setIntro] = useState(false);
  useEffect(() => {
    if (seen("introSeen")) return;
    // Someone opening a design came to see it. Quick start can wait.
    if (location.hash.includes("=")) return;
    const timer = setTimeout(() => setIntro(true), 900);
    return () => clearTimeout(timer);
  }, []);
  const endIntro = useCallback(() => {
    setIntro(false);
    markSeen("introSeen");
  }, []);
  return { intro, setIntro, endIntro };
}
