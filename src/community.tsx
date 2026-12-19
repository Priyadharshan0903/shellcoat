import { useEffect, useState } from "react";
import { Star, X } from "lucide-react";

export const REPO = "Priyadharshan0903/shellcoat";
export const repoUrl = "https://github.com/" + REPO;

// Only the hosted site talks to the network. The offline file, local
// development and previews never fetch or count anything.
const online = () =>
  typeof location !== "undefined" &&
  location.protocol === "https:" &&
  !/^(localhost|127\.|\[::1\])/.test(location.hostname);

/**
 * Anonymous visit counting with GoatCounter (no cookies, no cross-site
 * tracking). Off unless the site was built with VITE_GOATCOUNTER set to a
 * GoatCounter code, and off for visitors who ask not to be tracked.
 */
const code = import.meta.env.VITE_GOATCOUNTER as string | undefined;
const declined = () =>
  navigator.doNotTrack === "1" ||
  (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl ===
    true;
export const counting = () =>
  !!code && /^[a-z0-9-]{2,50}$/.test(code) && online() && !declined();

export function startCounting() {
  if (!counting() || document.querySelector("script[data-goatcounter]")) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = "https://gc.zgo.at/count.js";
  s.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
  document.head.append(s);
}

/** Count a named moment, such as copying the prompt. No personal data. */
export function track(name: string) {
  if (!counting()) return;
  const gc = (window as { goatcounter?: { count?: (o: object) => void } })
    .goatcounter;
  gc?.count?.({ path: "event/" + name, title: name, event: true });
}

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

const compact = (n: number) =>
  n < 1000 ? String(n) : (n / 1000).toFixed(n < 10_000 ? 1 : 0) + "k";

/** Menu bar button: star the project on GitHub. */
export function StarButton({ stars }: { stars?: number }) {
  return (
    <a
      className="star"
      href={repoUrl}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        track("star-menubar");
        starredJustNow();
      }}
      title="Star Shellcoat on GitHub"
    >
      <Star />
      Star
      {stars !== undefined && <span className="count">{compact(stars)}</span>}
    </a>
  );
}

/**
 * Asked once, after someone has got value: their prompt is copied. Never
 * during a tour, and never again after Star or Not now.
 */
export function StarNudge({ close }: { close: (starred: boolean) => void }) {
  return (
    <aside className="nudge" role="status" aria-live="polite">
      <button
        className="icon close"
        aria-label="Not now"
        onClick={() => close(false)}
      >
        <X />
      </button>
      <p>
        <b>Your prompt is copied.</b> If Shellcoat helped, a star on GitHub
        helps other people find it.
      </p>
      <div className="row">
        <button onClick={() => close(false)}>Not now</button>
        <a
          className="primary"
          href={repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            track("star-nudge");
            starredJustNow();
            close(true);
          }}
        >
          <Star />
          Star on GitHub
        </a>
      </div>
    </aside>
  );
}
