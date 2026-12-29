import { useState } from "react";
import {
  ArrowLeft,
  Copy,
  Pencil,
  Plus,
  Check,
  FileText,
  RotateCcw,
  Quote,
  ArrowDown,
  ArrowUp,
  MessageSquareText,
} from "lucide-react";
import {
  type Finding,
  statuses,
  tabs,
  isTask,
  questions,
} from "../models/review";
import { useReview } from "../controllers/useReview";
import { Editor } from "./Editor";
import { Modal } from "./Modal";
import { QuestionMessage } from "./QuestionMessage";
import { explainFinding, findingTopic } from "../services/insights";
import { formatClientQuestions } from "../services/export";
export function Review({
  source,
  initial,
  back,
}: {
  source: string;
  initial: Finding[];
  back: (reset: boolean) => void;
}) {
  const m = useReview(initial, source);
  const [leaving, leave] = useState<"new" | "change" | null>(null);
  const [more, expand] = useState(false);
  const [clientMessage, setClientMessage] = useState<string | null>(null);
  const todo = m.items.filter(isTask);
  const qs = questions(m.items);
  const message = formatClientQuestions(m.items);
  const active = m.items.find((i) => i.id === m.active);
  function locate(i: Finding) {
    m.setActive(i.id);
    requestAnimationFrame(() =>
      document.querySelector("mark")?.scrollIntoView({ block: "center" }),
    );
  }
  function row(i: Finding, index: number) {
    const explanation = explainFinding(i);
    return (
      <div
        key={i.id}
        className={"finding " + (i.id === m.active ? "focused" : "")}
      >
        {m.tab === "Checklist" && (
          <input
            type="checkbox"
            aria-label={"Complete " + i.text}
            checked={i.done}
            onChange={() => m.save({ ...i, done: !i.done })}
          />
        )}
        {m.tab === "Questions" && <span className="number">{index + 1}.</span>}
        <div className="content">
          <strong className={m.tab === "Checklist" && i.done ? "done" : ""}>
            {m.tab === "Questions" ? i.question : i.text}
          </strong>
          <small>
            {m.tab === "Questions"
              ? [
                  "Resolve first",
                  "High priority",
                  "Medium priority",
                  "Low priority",
                ][i.priority]
              : i.kind}
            {i.edited ? " · Reviewer edit" : ""}
          </small>
          {m.tab !== "Checklist" && (
            <div className={"analysis-note " + i.status.toLowerCase()}>
              <span className="analysis-label">
                {m.tab === "Questions"
                  ? findingTopic(i)
                  : i.status === "Confirmed"
                    ? "Why this is clear"
                    : i.status === "Unclear"
                      ? "Why this needs clarification"
                      : "Why this is needed"}
              </span>
              <p>{explanation[0]}</p>
              <p>{explanation[1]}</p>
            </div>
          )}
          {m.tab === "Brief" &&
            i.evidence.map((r) => (
              <button key={r.start} className="quote" onClick={() => locate(i)}>
                <Quote size={13} />
                <span>“{source.slice(r.start, r.end)}”</span>
              </button>
            ))}
        </div>
        <button
          title="Edit item"
          aria-label={"Edit " + i.text}
          className="icon"
          onClick={() => m.edit(i)}
        >
          <Pencil size={16} />
        </button>
      </div>
    );
  }
  return (
    <main className="review">
      <div className="between">
        <button className="quiet" onClick={() => leave("change")}>
          <ArrowLeft size={16} />
          Edit request
        </button>
        <button className="quiet" onClick={() => leave("new")}>
          <RotateCcw size={15} />
          New request
        </button>
      </div>
      <div className="between title">
        <h1>
          Draft <em>brief.</em>
        </h1>
        <button className="primary" disabled={!m.output} onClick={m.copy}>
          {m.copied ? <Check size={17} /> : <Copy size={17} />}
          <span aria-live="polite">
            {m.copied
              ? "Copied!"
              : "Copy " +
                (m.tab === "Brief" ? "full brief" : m.tab.toLowerCase())}
          </span>
        </button>
      </div>
      <section className="review-overview" aria-label="Analysis summary">
        <div>
          <p className="status-counts">
            <span>
              <b>{m.items.filter((i) => i.status === "Confirmed").length}</b>{" "}
              clear
            </span>
            <span>
              <b>{m.items.filter((i) => i.status === "Unclear").length}</b> need
              clarification
            </span>
            <span>
              <b>{m.items.filter((i) => i.status === "Missing").length}</b>{" "}
              missing decisions
            </span>
          </p>
          <small>
            Confirmed means clearly stated. Feasibility and final approval still
            need review.
          </small>
        </div>
        <div className="question-action">
          <button
            className="secondary"
            disabled={!message}
            onClick={() => setClientMessage(message)}
          >
            <MessageSquareText size={17} /> Create a question
          </button>
          <small>
            {qs.length
              ? "Group open questions into one client message"
              : "No open questions to include"}
          </small>
        </div>
      </section>
      <div className="columns">
        <aside>
          <section className="paper source">
            <h2>
              <FileText size={19} />
              Original request
            </h2>
            <div className="original">
              {active?.evidence.length
                ? active.evidence
                    .slice()
                    .sort((a, b) => a.start - b.start)
                    .map((r, j, list) => (
                      <span key={r.start}>
                        {source.slice(j ? list[j - 1].end : 0, r.start)}
                        <mark>{source.slice(r.start, r.end)}</mark>
                        {j === list.length - 1 && source.slice(r.end)}
                      </span>
                    ))
                : source}
            </div>
            <small>Select a quote in the brief to find its source.</small>
          </section>
          <p className="tip">
            Review the draft before sharing. Changes stay in this tab until you
            refresh or start over.
          </p>
        </aside>
        <section className="paper results">
          <div className="tabs">
            {tabs.map((t, j) => (
              <button
                key={t}
                aria-pressed={m.tab === t}
                onClick={() => m.setTab(t)}
              >
                {t} {j > 0 && <span>{j === 1 ? todo.length : qs.length}</span>}
              </button>
            ))}
          </div>
          <div className="inner">
            <div className="between intro">
              <small>
                {m.tab === "Brief"
                  ? "Each finding includes its reason and impact. Use the pencil to edit."
                  : m.tab === "Checklist"
                    ? todo.filter((i) => i.done).length +
                      " of " +
                      todo.length +
                      " completed"
                    : "Ordered by priority · Copy includes all questions"}
              </small>
              <button className="quiet" onClick={m.add}>
                <Plus size={16} />
                Add item
              </button>
            </div>
            {m.tab === "Brief" ? (
              statuses.map((s) => {
                const list = m.items.filter((i) => i.status === s);
                return (
                  <section className="group" key={s}>
                    <h3 className={s}>
                      <span />
                      {s} <small>{list.length}</small>
                    </h3>
                    {list.length ? (
                      list.map(row)
                    ) : (
                      <p className="empty">
                        No {s.toLowerCase()} items identified.
                      </p>
                    )}
                  </section>
                );
              })
            ) : m.tab === "Checklist" ? (
              todo.length ? (
                todo.map(row)
              ) : (
                <p className="empty">
                  No confirmed deliverables yet. Review the open items or add a
                  task.
                </p>
              )
            ) : qs.length ? (
              <>
                {qs.slice(0, more ? undefined : 4).map(row)}
                {qs.length > 4 && (
                  <button className="quiet more" onClick={() => expand(!more)}>
                    {more ? <ArrowUp size={16} /> : <ArrowDown size={16} />}
                    {more
                      ? "Show top four"
                      : "Show " + (qs.length - 4) + " more questions"}
                  </button>
                )}
              </>
            ) : (
              <p className="empty">
                No open questions. Add any decisions you still need to clarify.
              </p>
            )}
          </div>
        </section>
      </div>
      {m.editing && <Editor model={m} entry={m.editing} />}
      {clientMessage !== null && (
        <QuestionMessage
          initial={clientMessage}
          close={() => setClientMessage(null)}
        />
      )}
      {m.fallback && (
        <Modal title="Copy manually" close={() => m.setFallback("")}>
          <p>
            Clipboard access is unavailable. Select and copy the text below.
          </p>
          <textarea
            aria-label="Text to copy"
            readOnly
            value={m.fallback}
            onFocus={(e) => e.target.select()}
          />
        </Modal>
      )}
      {leaving && (
        <Modal
          title={
            leaving === "new"
              ? "Start a new request?"
              : "Return to your request?"
          }
          close={() => leave(null)}
        >
          <p>
            This will discard the current review and any edits. Copy the brief
            first if you need to keep it.
          </p>
          <div className="actions">
            <button onClick={() => leave(null)}>Cancel</button>
            <button className="primary" onClick={() => back(leaving === "new")}>
              {leaving === "new" ? "Start over" : "Edit request"}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
