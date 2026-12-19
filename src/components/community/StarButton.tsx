import { Star } from "lucide-react";
import { starredJustNow } from "../../hooks/useStars.ts";
import { track } from "../../lib/analytics.ts";
import { repoUrl } from "../../lib/repository.ts";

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
