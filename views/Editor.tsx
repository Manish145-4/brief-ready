import { useState } from "react";
import { Modal } from "./Modal";
import {
  statuses,
  kinds,
  topics,
  type Finding,
  isTask,
} from "../models/review";
import { findingTopic } from "../services/insights";
import type { useReview } from "../controllers/useReview";
export function Editor({
  model,
  entry,
}: {
  model: ReturnType<typeof useReview>;
  entry: Finding;
}) {
  const [v, set] = useState(entry);
  const existing = model.items.includes(entry);
  const [deleting, ask] = useState(false);
  const close = () => model.edit(null);
  return (
    <Modal title={existing ? "Edit item" : "Add item"} close={close}>
      {deleting ? (
        <>
          <p>Remove this item from the brief and all linked outputs?</p>
          <div className="actions">
            <button onClick={() => ask(false)}>Cancel</button>
            <button className="primary" onClick={() => model.remove(v.id)}>
              Remove item
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (
              v.text.trim() &&
              (v.status === "Confirmed" || v.question.trim())
            )
              model.save({
                ...v,
                edited: true,
                done: isTask(v) && v.done,
                text: v.text.trim(),
                question: v.question.trim(),
              });
          }}
        >
          <label>
            Brief entry
            <textarea
              required
              value={v.text}
              onChange={(e) => set({ ...v, text: e.target.value })}
            />
          </label>
          <div className="pair">
            <label>
              Status
              <select
                value={v.status}
                onChange={(e) =>
                  set({
                    ...v,
                    status: e.target.value as Finding["status"],
                    question:
                      v.question || "Could you clarify “" + v.text + "”?",
                  })
                }
              >
                {statuses.map((s) => (
                  <option
                    key={s}
                    disabled={s === "Missing" && !!v.evidence.length}
                  >
                    {s}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Type
              <select
                value={v.kind}
                onChange={(e) =>
                  set({ ...v, kind: e.target.value as Finding["kind"] })
                }
              >
                {kinds.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Question group
            <select
              value={findingTopic(v)}
              onChange={(e) =>
                set({ ...v, topic: e.target.value as Finding["topic"] })
              }
            >
              {topics.map((topic) => (
                <option key={topic}>{topic}</option>
              ))}
            </select>
          </label>
          {v.status !== "Confirmed" ? (
            <>
              <label>
                Client question
                <textarea
                  required
                  value={v.question}
                  onChange={(e) => set({ ...v, question: e.target.value })}
                />
              </label>
              <label>
                Priority
                <select
                  value={v.priority}
                  onChange={(e) =>
                    set({ ...v, priority: Number(e.target.value) })
                  }
                >
                  {["Resolve first", "High", "Medium", "Low"].map((p, i) => (
                    <option key={p} value={i}>
                      {p}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : (
            <p>
              {isTask(v)
                ? "Included in the deliverables checklist."
                : "Recorded in the brief only."}
            </p>
          )}
          <div className="actions">
            {existing && (
              <button
                type="button"
                className="danger"
                onClick={() => ask(true)}
              >
                Remove
              </button>
            )}
            <button type="button" onClick={close}>
              Cancel
            </button>
            <button
              className="primary"
              disabled={
                !v.text.trim() ||
                (v.status !== "Confirmed" && !v.question.trim())
              }
            >
              Save changes
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
