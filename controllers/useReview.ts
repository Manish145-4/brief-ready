import { useState, useEffect, useRef } from "react";
import { type Finding, type Tab } from "../models/review";
import { formatOutput } from "../services/export";

export function useReview(initial: Finding[], source: string) {
  const [items, setItems] = useState(initial);
  const [tab, switchTab] = useState<Tab>("Brief");
  const [active, setActive] = useState(-1);
  const [fallback, setFallback] = useState("");
  const [copied, setCopied] = useState(false);
  const [editing, edit] = useState<Finding | null>(null);
  const copyVersion = useRef(0);
  useEffect(() => {
    if (copied) {
      const t = setTimeout(() => setCopied(false), 2200);
      return () => clearTimeout(t);
    }
  }, [copied]);
  function setTab(t: Tab) {
    copyVersion.current++;
    switchTab(t);
    setCopied(false);
    setActive(-1);
  }
  const output = formatOutput(tab, items, source);
  async function copy() {
    const version = ++copyVersion.current;
    try {
      await navigator.clipboard.writeText(output);
      if (copyVersion.current === version) setCopied(true);
    } catch {
      if (copyVersion.current === version) setFallback(output);
    }
  }
  function save(value: Finding) {
    copyVersion.current++;
    setCopied(false);
    setItems((old) =>
      old.some((i) => i.id === value.id)
        ? old.map((i) => (i.id === value.id ? value : i))
        : [...old, value],
    );
    edit(null);
  }
  function add() {
    edit({
      id: Math.max(0, ...items.map((i) => i.id)) + 1,
      status: tab === "Questions" ? "Missing" : "Confirmed",
      kind: tab === "Questions" ? "Constraint" : "Deliverable",
      text: "",
      evidence: [],
      question: "",
      priority: 2,
      done: false,
    });
  }
  function remove(id: number) {
    copyVersion.current++;
    setItems(items.filter((i) => i.id !== id));
    edit(null);
    setCopied(false);
  }
  return {
    items,
    tab,
    setTab,
    editing,
    edit,
    active,
    setActive,
    save,
    remove,
    add,
    copy,
    copied,
    fallback,
    setFallback,
    output,
  };
}
