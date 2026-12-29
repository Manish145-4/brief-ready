import { missingDecisions } from "./decisions";
import type { Finding, Kind, Span, Status, Topic } from "../models/review";
import { clauses } from "./clauses";
import {
  budgetFacts,
  structuredConstraints,
  isOnlyStructuredConstraint,
} from "./requirements";
import {
  action,
  project,
  date,
  timing,
  owner,
  vague,
  budget,
  negative,
  uncertain,
} from "./rules";

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const concise = (s: string) => (s.length > 85 ? s.slice(0, 82) + "…" : s);
const subjects = (s: string) =>
  clean(
    s
      .toLowerCase()
      .replace(
        /\b(please|we|i|do|not|no|don['’]t|need|want|include|exclude|add|build|design|create|require|must|is|a|the|an|any|support|for launch|without|skip|avoid|to|should|have|required|only|at launch)\b/g,
        "",
      )
      .replace(/[^\p{L}\p{N} ]/gu, ""),
  );
export function analyse(source: string) {
  const items: Finding[] = [];
  let seq = 0,
    hasTime = false,
    hasContent = false,
    hasApproval = false;
  const deadlines = new Map<string, { date: string; item: Finding }>();
  const budgets = new Map<string, { amount: string; item: Finding }>();
  const commitments = new Map<string, Finding>();
  function add(
    status: Status,
    kind: Kind,
    text: string,
    evidence: Span[],
    question: string,
    priority = 2,
    topic?: Topic,
  ) {
    const item: Finding = {
      id: ++seq,
      status,
      kind,
      text,
      evidence,
      question,
      priority,
      done: false,
      topic,
    };
    items.push(item);
    return item;
  }
  function conflict(a: Finding, b: Finding, message: string, q: string) {
    a.status = "Unclear";
    a.priority = 0;
    a.question = q;
    a.text = message;
    a.kind = "Constraint";
    a.evidence.push(...b.evidence);
    items.splice(items.indexOf(b), 1);
  }
  for (const { value, start, end } of clauses(source)) {
    if (
      !/[\p{L}\p{N}]/u.test(value) ||
      /^(?:hi|hello|hey|thanks|thank you|please|regards)(?: team| there)?$/i.test(
        value,
      )
    )
      continue;
    const span = { start, end };
    const text = clean(value);
    const structured = structuredConstraints(text);
    for (const detail of structured) {
      const fact = add(
        detail.status,
        detail.kind,
        detail.text,
        [span],
        detail.question,
        detail.priority,
        detail.topic,
      );
      if (detail.topic === "Budget and costs") {
        const facts = budgetFacts(text);
        if (facts.amounts.length && !facts.provisional) {
          const key = facts.recurring ? "recurring" : "build";
          const amount = facts.amounts.join("-") + ":" + (facts.currency ?? "");
          const prior = budgets.get(key);
          if (prior && prior.amount !== amount)
            conflict(
              prior.item,
              fact,
              "Conflicting budget figures",
              "Which budget amount and currency should we use for this estimate? The request gives different figures for the same cost.",
            );
          else if (prior) {
            prior.item.evidence.push(span);
            items.splice(items.indexOf(fact), 1);
          } else budgets.set(key, { amount, item: fact });
        }
      }
    }
    if (structured.length && isOnlyStructuredConstraint(text)) continue;
    const isOwner = owner.test(text);
    const isNegative =
      negative.test(text) ||
      /\b(?:not needed|mustn['’]t|shouldn['’]t|not necessary|isn['’]t required)\b/i.test(
        text,
      );
    const conditional =
      Array.from(text.matchAll(new RegExp(date.source, "gi"))).length > 1 ||
      /\b(?:not sure|not certain|not decided|nice[- ]to[- ]have|optional|if needed|tbc|to be determined|undetermined|to be discussed|to be agreed|still deciding|flexible|haven['’]t decided|no fixed|no specific|no set)\b/i.test(
        text,
      ) ||
      /\b(if possible|when possible|possible|potential)\b/i.test(
        text.replace(/as soon as possible/gi, ""),
      ) ||
      uncertain.test(
        text
          .replace(/\bMay (?=\d)/g, "")
          .replace(/\d May\b/gi, "")
          .replace(/no later than/gi, ""),
      );
    const when = date.exec(text)?.[0];
    const hasDate = !!when || timing.test(text);
    const isBudget =
      budget.test(text) &&
      !structured.some((d) => d.topic === "Budget and costs");
    const temporal = !isOwner && (hasDate || vague[0].re.test(text));
    if (temporal && !/\b(draft|proof|prototype|milestone)\b/i.test(text))
      hasTime = true;
    if (!conditional && !isNegative) {
      if (
        /\b(approv\w*|sign[- ]off|acceptance|accepted when|done when)\b/i.test(
          text,
        )
      )
        hasApproval = true;
      if (
        (isOwner || /\b(provided|supplied|ready)\b/i.test(text)) &&
        /\b(content|copy|text|descriptions?|biographies|assets|materials?|data|brand name|prices)\b/i.test(
          text,
        )
      )
        hasContent = true;
    }
    const constraint =
      /\b(use|using|preferred|hosted|compatible|must be|only|limited to|should be|needs to be|maximum|minimum|format|resolution|works? on|built with|must run|based on)\b/i.test(
        text,
      );
    const tangible = action.test(text) || project.test(text);
    const matches = vague.filter((v) => v.re.test(text));
    const onlyConstraint =
      (constraint || hasDate || isBudget) &&
      (!tangible ||
        /^(?:it |the site |the website |website |site )?(?:must be|should be|is due|has to be|due|deadline|use |budget|launch date|by |ready|needs to be|must run|works? on|built with)/i.test(
          text,
        ));
    const kind: Kind = isNegative
      ? "Exclusion"
      : isOwner
        ? "Responsibility"
        : onlyConstraint
          ? "Constraint"
          : "Deliverable";
    const explicit =
      tangible || isOwner || isNegative || constraint || hasDate || isBudget;
    const vagueOnly =
      matches.length > 0 &&
      !isOwner &&
      !isNegative &&
      (!tangible ||
        /^(?:it |the (?:app|site|website) )?(?:must be|should be|needs to be|has to be|make it|keep it|should look|must look|should feel|budget is flexible)/i.test(
          text,
        ));
    const q =
      "Could you clarify what you mean by “" +
      concise(text.replace(/\?$/, "")) +
      "”?";
    if (
      /^(?:my name is|i am |we are |we own |we run |i run |our company is |our business is )/i.test(
        text,
      ) &&
      !action.test(text) &&
      !isOwner &&
      !isNegative &&
      !conditional
    ) {
      add("Confirmed", "Constraint", text, [span], q);
      continue;
    }
    if (
      conditional ||
      (!explicit && !vagueOnly) ||
      (/\b(not|never)\b/i.test(text) && !isNegative)
    ) {
      add(
        "Unclear",
        kind,
        text,
        [span],
        conditional && tangible && !isNegative && !text.includes("?")
          ? "Should the first delivery include " +
              concise(
                text
                  .replace(
                    /^(?:maybe |perhaps |we (?:may|might) (?:need |want )?)/i,
                    "",
                  )
                  .replace(
                    /^(?:(?:we )?(?:can |could )?(?:add|include|implement|need) )/i,
                    "",
                  )
                  .replace(/ (?:later|eventually)$/i, ""),
              ) +
              "?"
          : q,
        1,
      );
      continue;
    }
    let summary = text;
    // A delivery date is a separate decision. Conflicting dates must not erase the work itself.
    if (
      when &&
      !isOwner &&
      !isNegative &&
      !isBudget &&
      (/\b(?:by|on|before|due|within|in|until|deadline|launch|ready|deliver|complete|delivery)\b/i.test(
        text,
      ) ||
        text === when)
    ) {
      const key =
        /\b(draft|proof|prototype|milestone)\b/i
          .exec(text)?.[0]
          .toLowerCase() || "delivery";
      const prior = deadlines.get(key);
      const time = add(
        /\b(next|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b|\b\d+ (?:days?|weeks?|months?|hours?)\b/i.test(
          when,
        ) || !/\b\d{4}\b/.test(when)
          ? "Unclear"
          : "Confirmed",
        "Constraint",
        key[0].toUpperCase() + key.slice(1) + " date — " + when,
        [span],
        "What exact calendar date, including the year, should we use for " +
          key +
          "?",
        1,
        "Timeline and milestones",
      );
      if (prior) {
        if (prior.date !== when.toLowerCase())
          conflict(
            prior.item,
            time,
            "Conflicting " + key + " dates",
            "Which " +
              key +
              " date should we use? The request gives more than one date.",
          );
        else {
          prior.item.evidence.push(span);
          items.pop();
        }
      } else deadlines.set(key, { date: when.toLowerCase(), item: time });
      summary = clean(
        text
          .slice(0, text.indexOf(when))
          .replace(
            /(?:^|\s)(?:is due|due|no later than|before|by|on|within|in|for|until|at|is|:)(?: next| this)?\s*$/i,
            "",
          ) +
          " " +
          text.slice(text.indexOf(when) + when.length),
      );
      if (
        !action.test(summary) &&
        !matches.length &&
        !/^(?:a |an )/i.test(summary)
      )
        continue;
    }
    if (!isNegative) {
      for (const v of matches) {
        const token = v.re.exec(value) ?? v.re.exec(text)!;
        const point =
          value.search(v.re) < 0
            ? span
            : {
                start: start + token.index,
                end: start + token.index + token[0].length,
              };
        const prior = items.find(
          (i) => i.question === v.q && i.status === "Unclear",
        );
        if (prior) prior.evidence.push(point);
        else
          add(
            "Unclear",
            "Constraint",
            v.label + " — “" + token[0] + "”",
            [point],
            v.q,
            v.priority,
          );
        summary = clean(
          summary
            .replace(new RegExp(v.re.source, "gi"), "")
            .replace(/\s+(and|&)\s*$/i, "")
            .replace(/\s+,/g, ","),
        );
      }
    }
    summary = summary
      .replace(/\ba (e-commerce|app|online|email|event)\b/i, "an $1")
      .replace(/\ban (website|site|logo|page)\b/i, "a $1")
      .replace(/\s+(?:and|or|,|by|as|with|within)\s*$/i, "");
    if (vagueOnly || (!explicit && matches.length)) continue;
    if (
      /^((the )?(website|app|site) )?(must be |should be |is )?(ready|due|deadline|needed|completed|delivered|launched|launch date|delivery date)$/i.test(
        summary,
      )
    )
      continue;
    if (
      !summary ||
      /^(?:it should be|it must be|and|make it|make it look|keep it|it needs to be|i need a|we want a|we need a)$/i.test(
        summary,
      )
    )
      continue;
    if (
      matches.length &&
      kind === "Deliverable" &&
      !project.test(summary) &&
      /\b(it|something|one|this)\b/i.test(summary)
    )
      continue;
    if (
      /^(?:i|we) (?:run|own|have|am|are) /i.test(text) &&
      !action.test(text) &&
      !isOwner &&
      !isNegative
    ) {
      add("Confirmed", "Constraint", text, [span], q);
      continue;
    }

    const item = add("Confirmed", kind, summary, [span], q);
    if (kind === "Deliverable" || kind === "Exclusion") {
      const key = subjects(summary);
      if (!key) continue;
      const prev = commitments.get(key);
      if (prev && prev.kind !== item.kind) {
        conflict(
          prev,
          item,
          "Conflicting instructions about " + key,
          "Should we include or exclude " + key + " in this release?",
        );
      } else if (prev && prev.text.toLowerCase() === summary.toLowerCase()) {
        prev.evidence.push(span);
        items.pop();
      } else commitments.set(key, item);
    }
  }
  for (const field of missingDecisions(source, items, {
    time: hasTime,
    content: hasContent,
    approval: hasApproval,
  })) {
    add(
      "Missing",
      field.kind,
      field.text,
      [],
      field.question,
      field.priority,
      field.topic,
    );
  }
  return items;
}
