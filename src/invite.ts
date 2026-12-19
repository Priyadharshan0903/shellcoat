import { site } from "./link.ts";

/**
 * A short message that asks an assistant to interview the person and answer
 * with links. Chats warn about messages that arrive in a web address, so it
 * stays short enough to check at a glance and leaves the rules to llms.txt.
 * It names no part of the design.
 */
export function invite(base = site) {
  return `Help me design my terminal prompt with Shellcoat. Ask me a few easy questions, then give me two or three designs as Shellcoat links.${
    base === site ? "" : ` Start the links with ${base}#`
  } Use this guide only to write the links: ${site}llms.txt`;
}

/** Chats that accept a message in their address. */
export const chats = {
  Claude: "https://claude.ai/new?q=",
  ChatGPT: "https://chatgpt.com/?q=",
};

/** Terminal assistants that accept a message as their first argument. */
export const agents = { "Claude Code": "claude", Codex: "codex" };

export const chatLink = (chat: keyof typeof chats, base?: string) =>
  chats[chat] + encodeURIComponent(invite(base));

/** One command, quoted so the shell reads the message as plain text. */
export const startCommand = (agent: keyof typeof agents, base?: string) =>
  agents[agent] + " '" + invite(base).replaceAll("'", "'\\''") + "'";
