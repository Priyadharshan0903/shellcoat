import { meaning, textKinds } from "./ai.ts";
import { fieldHelp, partFields, settings, site } from "./link.ts";
import { cursorShapes, kinds, type Project } from "./project.ts";

/**
 * Copy for AI. One message that works in any chat: assistants that can open a
 * browser show the design themselves, and the rest answer with a link or JSON.
 */
export function brief(t: Project, request: string, base = site) {
  const { background, foreground, size, cursor, ansi, components } = t;
  const ask = request.trim();
  return `Help me customize my Zsh prompt. I design it in Shellcoat, a web page that previews a design from a link and generates the Zsh. Do not write Zsh yourself.

${ask ? "What I want:\n" + ask : "Start by asking me what I want to change."}

How to answer
1. Write a Shellcoat link: ${base}# followed by settings as name=value, joined with &.
2. If you can open a browser on my computer, open the link for me. Quote it in a shell, because it contains &. Otherwise give me the full link as plain text to click.
3. Tell me in a sentence or two what changes, and to press Apply to draft if I like it.
If you cannot write a link, reply with the complete updated design in one \`\`\`json code block instead. I can paste that.

Link settings
${Object.entries(settings).map(([k, v]) => "- " + k + ": " + v).join("\n")}
- part.setting changes one part, such as directory.color=D9A577. The settings are:
${partFields.map((f) => "  - " + fieldHelp(f)).join("\n")}
- Name only what changes. To add, remove or reorder parts, use keep=true and list all parts in order. Parts you leave out are removed.
- Write a space as %20, & as %26, % as %25 and # as %23. Colors need no #.

Parts
${kinds.map((k) => "- " + k + ": " + meaning[k]).join("\n")}

Rules
- prefix and suffix are plain text around a part, including any spaces. They appear only when the part does.
- Text is literal: no escape codes, variables, commands or line breaks.
- background, foreground, size, cursor and ansi are Ghostty terminal settings.
- Leave everything I did not ask about unchanged.
- In JSON, keep the field names below and the id of parts you keep. Colors are "#RRGGBB", cursor.shape is ${cursorShapes.join(", ")}, and only these kinds use text: ${textKinds.join(", ")}.

Current design:
\`\`\`json
${JSON.stringify({ background, foreground, size, cursor, ansi, components }, null, 1)}
\`\`\`
`;
}
