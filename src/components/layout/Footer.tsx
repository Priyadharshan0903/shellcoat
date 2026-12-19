import { Github } from "lucide-react";
import { counting } from "../../lib/analytics.ts";
import { authorUrl, repoUrl } from "../../lib/repository.ts";

export function Footer() {
  return (
    <footer>
      <span>
        Made by{" "}
        <a href={authorUrl} target="_blank" rel="noopener noreferrer">
          Priyadharshan
        </a>
      </span>
      {counting() && (
        <a
          className="quiet"
          href={repoUrl + "#privacy"}
          target="_blank"
          rel="noopener noreferrer"
        >
          Anonymous visit count · no cookies
        </a>
      )}
      <a href={repoUrl} target="_blank" rel="noopener noreferrer">
        <Github />
        Priyadharshan0903/shellcoat
      </a>
    </footer>
  );
}
