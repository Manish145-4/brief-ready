import type { Kind, Status, Topic } from "../models/review";

export const budgetLanguage =
  /\b(budget|cost limit|spend|price cap|allocated|build cost|project cost)\b/i;
export const currency =
  /\b(?:USD|INR|EUR|GBP|CAD|AUD|NZD|SGD|AED|rupees|dollars|euros|pounds)\b|[₹$€£]/i;
const namedCurrency =
  /\b(?:USD|INR|EUR|GBP|CAD|AUD|NZD|SGD|AED|rupees|dollars|euros|pounds)\b/i;
const currencyAliases: Record<string, string> = {
  "₹": "INR",
  "€": "EUR",
  "£": "GBP",
  RUPEES: "INR",
  EUROS: "EUR",
  POUNDS: "GBP",
};
export const userCount =
  /\b(?:\d[\d,]*(?:\.\d+)?\s*[km]?|one|two|three|four|five|six|seven|eight|nine|ten|twenty|fifty|hundred|thousand)\s+(?:(?:registered|active|concurrent|simultaneous|daily|monthly|annual|expected|peak|staff|warehouse|internal|external)\s+)*(?:users?|accounts?|visitors?|shoppers|patients|subscribers|staff(?:\s+(?:members|accounts))?|employees|seats|donations|orders|transactions)\b(?:\s+(?:(?:per|a|each)\s+(?:day|week|month|year)|at (?:a|one|the same) time|online at once))?/i;
export const userLanguage =
  /\b(users?|accounts?|visitors?|traffic|concurrent|simultaneous|staff|shoppers|patients|subscribers|seats)\b/i;
const provisional =
  /\b(maybe|might|possibly|perhaps|if|unless|tbd|tbc|not sure|not yet|undecided|unknown|not decided|to be (?:confirmed|decided|agreed)|depending|flexible|no (?:fixed|set|specific)|haven['’]t decided)\b|\?/i;

export function budgetFacts(text: string) {
  const relevant = text.slice(text.search(budgetLanguage));
  const denomination = (
    namedCurrency.exec(relevant)?.[0] ?? currency.exec(relevant)?.[0]
  )?.toUpperCase();
  const amounts = Array.from(
    relevant.matchAll(/\b\d[\d,]*(?:\.\d+)?\s*[km]?\b/gi),
  ).map(([value]) => {
    const plain = value.replace(/[\s,]/g, "");
    return (
      Number.parseFloat(plain) *
      (/m$/i.test(plain) ? 1_000_000 : /k$/i.test(plain) ? 1_000 : 1)
    );
  });
  return {
    amounts,
    currency: denomination
      ? (currencyAliases[denomination] ?? denomination)
      : undefined,
    recurring:
      /\b(monthly|annually|yearly|recurring|per month|per year)\b|\/\s*(?:mo(?:nth)?|yr|year)\b|\b(?:hosting|maintenance) budget\b|\bbudget (?:is |of )?for (?:hosting|maintenance)\b/i.test(
        text,
      ),
    provisional: provisional.test(text),
  };
}

export interface Requirement {
  status: Status;
  kind: Kind;
  text: string;
  question: string;
  priority: number;
  topic: Topic;
}

/** Extract decision facts without turning quantitative constraints into tasks. */
export function structuredConstraints(text: string): Requirement[] {
  const results: Requirement[] = [];
  if (budgetLanguage.test(text)) {
    const facts = budgetFacts(text);
    const hasAmount = facts.amounts.some((n) => n > 0);
    const ambiguousCurrency =
      facts.currency === "$" || facts.currency === "DOLLARS";
    const clear =
      hasAmount && !!facts.currency && !ambiguousCurrency && !facts.provisional;
    results.push({
      status: clear ? "Confirmed" : "Unclear",
      kind: "Constraint",
      text,
      question:
        !hasAmount || facts.provisional
          ? "What approved budget amount or range should we work within, and in which currency?"
          : !facts.currency || ambiguousCurrency
            ? "Which currency applies to the stated budget (for example, USD, CAD or INR)?"
            : "What is the approved budget for this scope?",
      priority: 1,
      topic: "Budget and costs",
    });
  }
  const count = Array.from(
    text.matchAll(new RegExp(userCount.source, "gi")),
    ([value]) => value,
  ).join("; ");
  // An organisation's headcount alone does not establish product usage.
  const organisationOnly =
    /\b(?:company|business|organisation|organization) (?:has|employs)\b/i.test(
      text,
    ) && !/\b(accounts?|use|access|log[- ]?in|support)\b/i.test(text);
  if (
    !organisationOnly &&
    (count ||
      (/^(?:(?:expected|peak|total|number of) )?(?:users?|user count|traffic|audience|concurrent users?)\b/i.test(
        text,
      ) &&
        userLanguage.test(text)))
  ) {
    const ambiguous = provisional.test(text) || !count;
    results.push({
      status: ambiguous ? "Unclear" : "Confirmed",
      kind: "Constraint",
      text: count ? "Expected usage — " + text : text,
      question:
        "How many users or visitors should we plan for at launch, and does that figure mean total accounts, visits per month, or simultaneous users?",
      priority: 1,
      topic: "Users and usage",
    });
  }
  return results;
}

export function isOnlyStructuredConstraint(text: string) {
  return !/\b(build|design|create|develop|redesign|include|add|integrate|implement|send|deliver|produce|prepare|install|write|fix|migrate|export|generate)\b/i.test(
    text,
  );
}
