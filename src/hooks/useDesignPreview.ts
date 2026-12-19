import { useCallback, useEffect, useRef, useState } from "react";
import { readAnswer, readLink } from "../lib/link.ts";
import { create, examples, type Example, type Project } from "../lib/project.ts";

type Proposal = ReturnType<typeof readAnswer> & { from?: string };

/**
 * Examples, links and AI replies are previewed. The draft changes only when
 * one is used.
 */
export function useDesignPreview({
  draft,
  clearNotice,
  linkOpened,
}: {
  draft: Project;
  clearNotice: () => void;
  /** Runs when a link in the address bar is read, whether or not it works. */
  linkOpened: () => void;
}) {
  const [example, setExample] = useState<Example>();
  const [proposal, setProposal] = useState<Proposal>();
  const [linkProblem, setLinkProblem] = useState("");
  // While previewing, the terminal can show the draft again to compare.
  const [mine, setMine] = useState(false);
  const browse = useCallback((next?: Example) => {
    setExample(next);
    setProposal(undefined);
    setLinkProblem("");
    setMine(false);
    clearNotice();
    // The link has been used, so a reload should open the draft.
    if (location.hash)
      window.history.replaceState(null, "", location.href.split("#")[0]);
  }, []);
  function propose(found: Proposal) {
    setExample(undefined);
    setProposal(found);
    setMine(false);
  }
  // Open a design from the address bar, now and whenever the link changes.
  const openLink = useRef(() => {});
  openLink.current = () => {
    try {
      const found = readLink(location.hash, draft);
      if (!found) return;
      setProposal({ ...found, from: "a design from a link" });
      setLinkProblem("");
      setMine(false);
    } catch (e) {
      setProposal(undefined);
      setLinkProblem(e instanceof Error ? e.message : "Unable to read this link.");
    }
    setExample(undefined);
    linkOpened();
  };
  useEffect(() => {
    const read = () => openLink.current();
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const offer = proposal?.project ?? (example ? create(draft, example) : undefined);
  return {
    example,
    proposal,
    offer,
    /** The design on screen: the offered one, or the draft. */
    view: offer && !mine ? offer : draft,
    previewing: !!(example || proposal),
    previewName: example ? examples[example] : proposal?.from ?? "your AI’s design",
    linkProblem,
    mine,
    setMine,
    browse,
    propose,
  };
}
