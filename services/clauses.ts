import { uncertain } from "./rules";
import type { Span } from "../models/review";

// Split only at independent boundaries. Keep conditions attached to their governed action.
export function clauses(source: string) {
  const result: (Span & { value: string })[] = [];
  const boundary =
    /(?:[.!?;]+(?=\s|$)|\n+|\s+[•]|,?\s+(?:but|and)\s+(?=(?:we\b|i\b|you\b|the client|maybe|make it|do not|don['’]t|no |exclude|include|add|must|it should|it must|need|provide|send|create|build|design|without))|,\s+(?=(?:we\b|i\b|make it |maybe|no |do not|add |include |budget|deadline|you\b))|\s+(?=(?:maybe|perhaps|without|excluding)\s))/gi;
  let pos = 0;
  function push(end: number) {
    const raw = source.slice(pos, end);
    const value = raw
      .replace(
        /^[\s\p{Extended_Pictographic}\uFE0F]*(?:[-•*]\s*|\d+[)]\s*)?/u,
        "",
      )
      .replace(/[.,;!\s]+$/, "");
    if (!value) return;
    const start = pos + raw.indexOf(value);
    result.push({ start, end: start + value.length, value });
  }
  for (const m of source.matchAll(boundary)) {
    const at = m.index!;
    const hard = /^[.!?;\n]/.test(m[0]);
    if (
      !hard &&
      uncertain.test(source.slice(pos, at)) &&
      !/\bbut\b/i.test(m[0])
    )
      continue;
    push(at + (hard ? m[0].length : 0));
    pos = at + m[0].length;
  }
  push(source.length);
  return result;
}
