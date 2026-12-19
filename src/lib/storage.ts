import Glacier from "../themes/Glacier.json";
import { key, migrate, restore } from "./project.ts";

/** One-time messages that have been shown. Blocked storage counts as shown. */
type Flag = "starAsked" | "introSeen" | "tourSeen";
export function seen(flag: Flag) {
  try {
    return localStorage.getItem("shellcoat." + flag) === "1";
  } catch {
    return true;
  }
}
export function markSeen(flag: Flag) {
  try {
    localStorage.setItem("shellcoat." + flag, "1");
  } catch {
    /* Shown again next visit. */
  }
}

/** The saved draft, or the default. Unreadable drafts come back as `raw`. */
export function loadDraft() {
  let raw: string | null = null;
  try {
    const current = localStorage.getItem(key);
    raw = current ?? localStorage.getItem("shellcoat");
    return {
      project: raw === null ? migrate(Glacier) : restore(current, raw),
      raw: null,
      fresh: raw === null,
    };
  } catch {
    return { project: migrate(Glacier), raw, fresh: false };
  }
}
