import { useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Modal } from "./Modal";

export function QuestionMessage({
  initial,
  close,
}: {
  initial: string;
  close: () => void;
}) {
  const [message, setMessage] = useState(initial);
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const field = useRef<HTMLTextAreaElement>(null);
  const version = useRef(0);
  const handleClose = () => {
    version.current++;
    close();
  };
  async function copy() {
    const request = ++version.current;
    try {
      await navigator.clipboard.writeText(message);
      if (request === version.current) setState("copied");
    } catch {
      if (request !== version.current) return;
      setState("manual");
      field.current?.focus();
      field.current?.select();
    }
  }
  return (
    <Modal title="Client questions" close={handleClose} wide>
      <p>
        Open decisions are grouped by topic. Edit this message before copying it
        to send to your client.
      </p>
      <label>
        Client message
        <textarea
          className="client-message"
          ref={field}
          value={message}
          onChange={(e) => {
            version.current++;
            setMessage(e.target.value);
            setState("idle");
          }}
        />
      </label>
      <p className="copy-status" role="status">
        {state === "copied"
          ? "Message copied. Ready to paste and send."
          : state === "manual"
            ? "Clipboard access is unavailable. The text is selected; press Ctrl+C or Command+C to copy."
            : "Includes all open questions, including those hidden under “Show more”."}
      </p>
      <div className="actions">
        <button onClick={handleClose}>Close</button>
        <button className="primary" disabled={!message.trim()} onClick={copy}>
          {state === "copied" ? <Check size={16} /> : <Copy size={16} />}
          {state === "copied" ? "Copied!" : "Copy message"}
        </button>
      </div>
    </Modal>
  );
}
