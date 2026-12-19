import { useEffect, useState } from "react";
import { online } from "../lib/analytics.ts";
import { REPO } from "../lib/repository.ts";

const KEY = "shellcoat.stars";
const FRESH = 10 * 60_000;
// Set when someone clicks a Star link, so the count is re-read as soon as
// they come back to this tab instead of waiting for the cache to expire.
let starClicked = false;
export function starredJustNow() {
  starClicked = true;
}

/**
 * The repository's star count. Shows a cached value at once, re-reads it
 * when older than ten minutes, and re-reads right away (twice, since the
 * API can lag) after a visitor clicks Star and returns. Hosted site only.
 */
export function useStars() {
  const [stars, setStars] = useState<number>();
  useEffect(() => {
    if (!online()) return;
    let ask: AbortController | undefined;
    const timers: ReturnType<typeof setTimeout>[] = [];
    function load() {
      ask?.abort();
      ask = new AbortController();
      fetch("https://api.github.com/repos/" + REPO, {
        signal: ask.signal,
        cache: "no-store",
      })
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .then((d: { stargazers_count?: unknown }) => {
          if (typeof d.stargazers_count !== "number") return;
          setStars(d.stargazers_count);
          try {
            localStorage.setItem(
              KEY,
              JSON.stringify({ n: d.stargazers_count, at: Date.now() }),
            );
          } catch {
            /* Not cached. */
          }
        })
        .catch(() => {});
    }
    let stale = true;
    try {
      const cached = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (cached && typeof cached.n === "number") {
        setStars(cached.n);
        stale = Date.now() - cached.at > FRESH;
      }
    } catch {
      /* Fetch instead. */
    }
    if (stale) load();
    function back() {
      if (document.visibilityState !== "visible" || !starClicked) return;
      starClicked = false;
      load();
      timers.push(setTimeout(load, 20_000));
    }
    document.addEventListener("visibilitychange", back);
    window.addEventListener("focus", back);
    return () => {
      ask?.abort();
      timers.forEach(clearTimeout);
      document.removeEventListener("visibilitychange", back);
      window.removeEventListener("focus", back);
    };
  }, []);
  return stars;
}
