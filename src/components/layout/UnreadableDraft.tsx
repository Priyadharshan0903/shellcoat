/** Offers the original text of a draft that could not be read. */
export function UnreadableDraft({ raw, replace }: { raw: string; replace: () => void }) {
  return (
    <aside role="alert">
      Unreadable draft. Saving is paused. Download the original before
      replacing it.
      <div className="row">
        <a
          download="shellcoat-recovery.txt"
          href={
            "data:text/plain;charset=utf-8," +
            encodeURIComponent(raw.replace(/[\ud800-\udfff]/gu, "�"))
          }
        >
          Download original
        </a>
        <button onClick={replace}>
          Replace with current draft
        </button>
      </div>
    </aside>
  );
}
