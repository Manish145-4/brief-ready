import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  ClipboardList,
  HeartHandshake,
  LayoutDashboard,
  LockKeyhole,
  Globe,
  Mail,
  Package,
  PenTool,
  ShoppingCart,
  Smartphone,
  ArrowUpRight,
  Trash2,
} from "lucide-react";
import { examples } from "../models/examples";
import { limit, type Finding } from "../models/review";
import { analyse } from "../services/analyse";
import { Modal } from "./Modal";
import { Review } from "./Review";
import "@fontsource-variable/dm-sans";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "../styles/app.css";

const sampleIcons = [
  Globe,
  PenTool,
  Smartphone,
  ShoppingCart,
  LayoutDashboard,
  CalendarDays,
  HeartHandshake,
  Package,
  Mail,
];

function App() {
  const [text, setText] = useState("");
  const [review, setReview] = useState<{
    source: string;
    items: Finding[];
  } | null>(null);
  const [help, setHelp] = useState(false);
  const [error, setError] = useState("");
  const [sample, setSample] = useState(-1);
  const field = React.useRef<HTMLTextAreaElement>(null);
  function change(value: string, id = -1) {
    setText(value);
    setSample(id);
    setError("");
  }
  function run() {
    if (!/[\p{L}]/u.test(text)) {
      setError("Enter a project request with a few words to review.");
      field.current?.focus();
      return;
    }
    if (text.length > limit) {
      setError("Shorten your request to 5,000 characters.");
      return;
    }
    setReview({ source: text, items: analyse(text) });
    window.scrollTo(0, 0);
  }
  return (
    <>
      <header>
        <nav>
          <div className="brand">
            <img src="/mark.svg" alt="" />
            BriefReady
          </div>
          <button className="help" onClick={() => setHelp(true)}>
            <BookOpen size={17} />
            How it works
          </button>
        </nav>
      </header>
      {review ? (
        <Review
          key={review.source}
          source={review.source}
          initial={review.items}
          back={(reset) => {
            if (reset) change("");
            setReview(null);
            window.scrollTo(0, 0);
          }}
        />
      ) : (
        <main className="landing">
          <div className="hero">
            <div>
              <h1>
                From request to <em>clear brief.</em>
              </h1>
              <p>
                Turn a client’s message into a project brief, a checklist and
                the right questions to ask.
              </p>
            </div>
            <img src="/plane.svg" alt="" />
          </div>
          <section className="composer">
            <div className="compose-head">
              <label htmlFor="request">
                <ClipboardList size={20} />
                Client request
              </label>
              {text && (
                <button
                  className="quiet"
                  onClick={() => {
                    change("");
                    field.current?.focus();
                  }}
                >
                  <Trash2 size={15} />
                  Clear
                </button>
              )}
            </div>
            <textarea
              id="request"
              autoComplete="off"
              spellCheck={false}
              ref={field}
              value={text}
              placeholder="Paste your client’s email, chat or project description here…"
              onChange={(e) => change(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) run();
              }}
            />
            <div className={"counter " + (text.length > limit ? "danger" : "")}>
              {text.length.toLocaleString("en-US")} / 5,000
            </div>
            {error && (
              <div role="alert" className="danger">
                {error}
              </div>
            )}
            <div className="action-row">
              <span>
                <LockKeyhole size={15} /> Your text stays in this browser
              </span>
              <button className="primary" onClick={run}>
                Analyse request <ArrowRight size={19} />
              </button>
            </div>
          </section>
          <section className="examples">
            <h2>Try an example</h2>
            <div className="samples">
              {examples.map(({ title, label, request }, i) => {
                const Icon = sampleIcons[i] ?? Globe;
                return (
                  <button
                    key={title}
                    className={"sample " + (sample === i ? "selected" : "")}
                    onClick={() => {
                      change(request, i);
                      field.current?.focus();
                      field.current?.scrollIntoView({ block: "nearest" });
                    }}
                  >
                    <span className={"tile t" + i}>
                      <Icon size={22} />
                    </span>
                    <span>
                      {title}
                      <small>{label}</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                );
              })}
            </div>
          </section>
        </main>
      )}
      {help && (
        <Modal title="How it works" close={() => setHelp(false)}>
          <div className="guide">
            <h3>1. Paste a request</h3>
            <p>
              Use one English message, or try a sample. Choose Analyse request
              to start.
            </p>
            <h3>2. Check the evidence</h3>
            <p>
              Select a quote to locate it in the original message. Use the
              pencil to correct any missed context. Each finding explains what
              is clear or unresolved and why it matters. Budget, users and other
              practical decisions are checked where relevant.
            </p>
            <h3>3. Share your review</h3>
            <p>
              Choose Create a question to group all open questions into one
              editable client message, then copy it to send. You can also copy
              the full brief or just the checklist or questions.
            </p>
            <p className="notice">
              Analysis uses local rules and can miss nuance. Review before
              sharing. Copy anything you need before refreshing or closing the
              page.
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
