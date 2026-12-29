import {
  statuses,
  isTask,
  questions,
  type Finding,
  type Tab,
} from "../models/review";
import { explainFinding, findingTopic } from "./insights";

/** Group current open decisions while preserving their priority within each topic. */
export function formatClientQuestions(items: Finding[]): string {
  const seen = new Set<string>();
  const groups = new Map<string, string[]>();
  for (const item of questions(items)) {
    const question = item.question.trim();
    const key = question
      .toLocaleLowerCase()
      .replace(/\s+/g, " ")
      .replace(/[?!.]+$/, "");
    if (!question || seen.has(key)) continue;
    seen.add(key);
    const topic = findingTopic(item);
    const group = groups.get(topic) ?? [];
    group.push(question);
    groups.set(topic, group);
  }
  if (!groups.size) return "";
  let count = 0;
  return [
    "Hi, thanks for sharing the project request. Before we confirm the scope, estimate and delivery plan, could you clarify the following?",
    ...Array.from(
      groups,
      ([topic, list]) =>
        topic + "\n" + list.map((q) => ++count + ". " + q).join("\n"),
    ),
    "If any item is not applicable, please let us know. Your answers will help us prepare an accurate brief and estimate. Thank you.",
  ].join("\n\n");
}
export function formatOutput(
  tab: Tab,
  items: Finding[],
  source: string,
): string {
  if (tab === "Questions")
    return questions(items)
      .map((i, n) => n + 1 + ". " + i.question)
      .join("\n");
  if (tab === "Checklist")
    return items
      .filter(isTask)
      .map((i) => (i.done ? "[x] " : "[ ] ") + i.text)
      .join("\n");
  const groups = statuses.map((s) => {
    const rows = items
      .filter((i) => i.status === s)
      .map((i) => {
        const refs = i.evidence
          .map((r) => "“" + source.slice(r.start, r.end) + "”")
          .join(" / ");
        return (
          "- " +
          (s === "Confirmed" ? i.kind + ": " : "") +
          i.text +
          (s === "Confirmed" ? "" : " (To be confirmed)") +
          (i.edited ? " [Reviewer edit]" : "") +
          "\n  Analysis: " +
          explainFinding(i).join(" ") +
          (refs ? "\n  Source: " + refs : "")
        );
      });
    return s + "\n" + (rows.join("\n") || "None identified");
  });
  return [
    "PROJECT BRIEF",
    ...groups,
    "DELIVERABLES\n" +
      (formatOutput("Checklist", items, source) || "None confirmed"),
    "CLIENT QUESTIONS\n" +
      (formatOutput("Questions", items, source) || "None pending"),
    "ORIGINAL REQUEST\n" + source,
  ].join("\n\n");
}
