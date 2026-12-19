import { Fragment, useState } from "react";
import { Check, ClipboardPaste, Compass, Copy, MessagesSquare } from "lucide-react";
import { PromptSymbol, Terminal } from "../terminal/PromptSamples.tsx";
import { Modal } from "../ui/Modal.tsx";
import { Tabs } from "../ui/Tabs.tsx";
import { brief } from "../../lib/brief.ts";
import { agents, chatLink, chats, invite, startCommand } from "../../lib/invite.ts";
import { home, readAnswer } from "../../lib/link.ts";
import type { Project } from "../../lib/project.ts";

const askTabs = { unsure: "Not sure yet", ask: "I know what I want", reply: "Paste a reply" };

/** Start a chat that interviews the person, or copy a brief and preview the reply. */
export function AskAIDialog({
  t,
  chat,
  setChat,
  preview,
  choose,
  close,
}: {
  t: Project;
  chat: { request: string; reply: string };
  setChat: (chat: { request: string; reply: string }) => void;
  preview: (found: ReturnType<typeof readAnswer>) => void;
  choose: () => void;
  close: () => void;
}) {
  // Return to whatever was started before the window closed.
  const [tab, setTab] = useState<keyof typeof askTabs>(chat.reply ? "reply" : chat.request ? "ask" : "unsure");
  const [note, setNote] = useState({ at: "", text: "", manual: "" });
  const [problem, report] = useState("");
  const [blocked, setBlocked] = useState(false);
  const base = home(location);
  const text = brief(t, chat.request, base);
  async function copy(at: string, value: string, done: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNote({ at, text: done, manual: "" });
    } catch {
      setNote({ at, text: "Copy is blocked. Select the text below and copy it yourself.", manual: value });
    }
  }
  const status = (at: string) => (
    <>
      <p className="hint note" role="status">{note.at === at && note.text}</p>
      {note.at === at && note.manual && <pre className="manual" tabIndex={0}>{note.manual}</pre>}
    </>
  );
  return (
    <Modal
      title="Design it with your AI"
      icon={<MessagesSquare />}
      className="ask"
      close={close}
      tools={
        <Tabs label="How to start" options={askTabs} value={tab} set={setTab} />
      }
      footer={
        <>
          <span>Rather not use an AI?</span>
          <button onClick={choose}>
            <Compass /> Help me choose
          </button>
        </>
      }
    >
      {tab === "unsure" && (
        <>
          <p className="lead">
            Your AI asks a few easy questions, then gives you designs to open here.
          </p>
          <div className="composer">
            <p>{invite(base)}</p>
            <div className="composer-bar">
              <button onClick={() => copy("start", invite(base), "Copied. Paste it into any AI chat.")}>
                <Copy /> Copy
              </button>
              {(Object.keys(chats) as (keyof typeof chats)[]).map((name) => (
                <a key={name} className="primary" href={chatLink(name, base)} target="_blank" rel="noopener noreferrer">
                  Open in {name}
                </a>
              ))}
            </div>
          </div>
          <p className="hint">
            This message is all it gets. Claude may ask you to check it, because
            it came from a link. ChatGPT may send it right away.
          </p>
          <h3>Or start from your terminal</h3>
          <Terminal className="commands">
            {(Object.keys(agents) as (keyof typeof agents)[]).map((name) => (
              <button
                key={name}
                aria-label={"Copy the " + name + " command"}
                onClick={() => copy(name, startCommand(name, base), "Copied. Paste it into your terminal to start " + name + ".")}
              >
                <PromptSymbol />
                <code>{startCommand(name, base)}</code>
                {note.at === name && !note.manual ? <Check /> : <Copy />}
              </button>
            ))}
          </Terminal>
          {["start", ...Object.keys(agents)].map((at) => (
            <Fragment key={at}>{status(at)}</Fragment>
          ))}
        </>
      )}
      {tab === "ask" && (
        <>
          <label htmlFor="ask-request">What should change?</label>
          <textarea
            id="ask-request"
            rows={4}
            maxLength={2000}
            placeholder="Two lines, show the Node version, warmer colors"
            value={chat.request}
            onChange={(e) => {
              setChat({ ...chat, request: e.target.value });
              setNote({ at: "", text: "", manual: "" });
            }}
          />
          <div className="modal-actions">
            <button className="primary" onClick={() => copy("brief", text, "Copied. Paste it into your AI chat.")}>
              <Copy /> Copy for AI
            </button>
            <p className="hint">
              Includes your current design and all the rules, so it works in any
              chat.
            </p>
          </div>
          {status("brief")}
          <details className="source">
            <summary>See what gets copied</summary>
            <pre tabIndex={0}>{text}</pre>
          </details>
        </>
      )}
      {tab === "reply" && (
        <>
          <label htmlFor="ask-reply">Paste the whole reply</label>
          <textarea
            id="ask-reply"
            className="reply"
            rows={8}
            spellCheck={false}
            placeholder="Shellcoat finds the link or design in it."
            value={chat.reply}
            onChange={(e) => {
              setChat({ ...chat, reply: e.target.value });
              setBlocked(false);
              report("");
            }}
          />
          {problem && (
            <div role="alert">
              <p>{problem}</p>
              <button
                onClick={() =>
                  copy(
                    "problem",
                    problem + "\n\nPlease send a corrected link or the complete corrected design.",
                    "Copied. Send it to your AI.",
                  )
                }
              >
                <Copy /> Copy problem for AI
              </button>
              {status("problem")}
            </div>
          )}
          <div className="modal-actions">
            <button
              className="primary"
              disabled={!chat.reply.trim()}
              onClick={() => {
                try {
                  preview(readAnswer(chat.reply, t));
                } catch (e) {
                  report(e instanceof Error ? e.message : "Unable to read this reply.");
                }
              }}
            >
              Preview design
            </button>
            <button
              onClick={async () => {
                report("");
                try {
                  setChat({ ...chat, reply: await navigator.clipboard.readText() });
                  setBlocked(false);
                } catch {
                  setBlocked(true);
                  document.getElementById("ask-reply")?.focus();
                }
              }}
            >
              <ClipboardPaste /> Paste
            </button>
            <p className="hint" role="status">
              {blocked && "Paste is blocked. Press ⌘V or Ctrl+V in the box."}
            </p>
          </div>
        </>
      )}
    </Modal>
  );
}
