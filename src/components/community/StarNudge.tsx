import { Star, X } from "lucide-react";
import { starredJustNow } from "../../hooks/useStars.ts";
import { track } from "../../lib/analytics.ts";
import { repoUrl } from "../../lib/repository.ts";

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
