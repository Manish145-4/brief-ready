import type { Finding, Topic } from "../models/review";
import { budgetFacts, budgetLanguage } from "./requirements";

/** Shared by the review and exports, so explanations follow reviewer changes. */
export function findingTopic(item: Finding): Topic {
  if (item.topic) return item.topic;
  if (item.kind === "Deliverable" || item.kind === "Exclusion")
    return "Scope and deliverables";
  const text = item.text;
  if (
    /\b(budget|cost|currency|spend|price cap|INR|USD|rupees|dollars)\b|[₹$€£]/i.test(
      text,
    )
  )
    return "Budget and costs";
  if (
    /\b(deadline|delivery date|launch date|milestone|draft date|timing|turnaround)\b/i.test(
      text,
    )
  )
    return "Timeline and milestones";
  if (
    /\b(users?|audience|concurrent|traffic|visitors?|shoppers|patients|staff|subscribers|accounts|capacity|usage|volume)\b/i.test(
      text,
    )
  )
    return "Users and usage";
  if (
    /\b(roles?|permissions?|log[- ]?in|sign[- ]?in|authentication|admin|access control)\b/i.test(
      text,
    )
  )
    return "Access and permissions";
  if (
    /\b(approv\w*|acceptance|sign[- ]off|success criteria|done when)\b/i.test(
      text,
    )
  )
    return "Approval and success criteria";
  if (
    item.kind === "Responsibility" &&
    /\b(content|copy|photos?|assets?|materials?|brand|prices|data)\b/i.test(
      text,
    )
  )
    return "Content and ownership";
  if (/\b(content ownership|content supply|materials)\b/i.test(text))
    return "Content and ownership";
  if (/\b(hosting|domain|deployment|go[- ]live|launch ownership)\b/i.test(text))
    return "Hosting and launch";
  if (
    /\b(maintenance|ongoing support|post[- ]launch|handover|bug fixes)\b/i.test(
      text,
    )
  )
    return "Support and maintenance";
  if (
    /\b(integrations?|third[- ]party|API|migration|data source|payment provider)\b/i.test(
      text,
    )
  )
    return "Integrations and data";
  if (
    /\b(devices?|browsers?|platforms?|iOS|Android|mobile|desktop|accessibility|WCAG)\b/i.test(
      text,
    )
  )
    return "Devices and accessibility";
  if (
    /\b(design direction|style|quality target|modern|simple|fast|scalable|secure|performance|visual|branding|colours|colors)\b/i.test(
      text,
    )
  )
    return "Design and quality";
  return "Scope and deliverables";
}

const guidance: Record<
  Topic,
  { clear: string; unclear: string; missing: string; impact: string }
> = {
  "Scope and deliverables": {
    clear: "The request explicitly identifies this work or scope boundary.",
    unclear: "The wording leaves the required work or its inclusion undecided.",
    missing:
      "The request does not define the deliverables or launch scope in enough detail.",
    impact:
      "Agree on the first delivery before estimating effort, so additions can be priced separately.",
  },
  "Budget and costs": {
    clear:
      "The request states a budget figure or a specific spending constraint.",
    unclear:
      "The budget is incomplete, tentative, or inconsistent, so it is not a dependable spending limit.",
    missing:
      "The request does not state this part of the budget or cost coverage.",
    impact:
      "Confirm the amount, currency and included costs before quoting; a stated amount alone does not prove the scope is affordable.",
  },
  "Users and usage": {
    clear: "The request specifies an audience or a measurable usage target.",
    unclear:
      "The audience or usage level is not specific enough to plan capacity.",
    missing: "This audience or usage target is absent from the request.",
    impact:
      "User totals, traffic per period and simultaneous users mean different things; agree on the relevant measure before sizing the solution.",
  },
  "Timeline and milestones": {
    clear: "A delivery date or milestone is explicitly stated.",
    unclear:
      "The timing is relative, incomplete, tentative, or conflicting, so a single delivery commitment is not established.",
    missing: "The request does not give a final delivery date.",
    impact:
      "Agree on a calendar date and any review milestones before scheduling work and dependencies.",
  },
  "Content and ownership": {
    clear: "The request assigns responsibility for supplying these materials.",
    unclear:
      "The required materials, supplier, or handover timing still need clarification.",
    missing:
      "Responsibility for the required content or source materials is not stated.",
    impact:
      "Name the owner and supply date so missing copy, images or data do not delay delivery.",
  },
  "Approval and success criteria": {
    clear:
      "The request identifies an approval step, approver, or acceptance condition.",
    unclear:
      "Approval ownership or the conditions for accepting delivery are unresolved.",
    missing:
      "This part of the approval process or acceptance criteria is not specified.",
    impact:
      "Agree on who signs off and what they will check to make completion and revision decisions clear.",
  },
  "Devices and accessibility": {
    clear:
      "The request explicitly names a device, platform, or accessibility requirement.",
    unclear:
      "Device coverage or the expected accessibility standard is not precise enough to test.",
    missing:
      "The request does not specify the required devices, browsers, or accessibility expectations.",
    impact:
      "Define the supported environments and any accessibility standard so design and testing have a clear target.",
  },
  "Access and permissions": {
    clear:
      "The request explicitly identifies an account, role, or access requirement.",
    unclear: "The permissions or account behaviour are not fully defined.",
    missing:
      "The request does not define who can access which actions or data.",
    impact:
      "Confirm each role and its permissions before building account flows and access checks.",
  },
  "Integrations and data": {
    clear:
      "The request explicitly identifies an integration or data dependency.",
    unclear:
      "The provider, data source, access, or integration behaviour remains undecided.",
    missing:
      "The tools, data sources, or access needed for this integration are not identified.",
    impact:
      "Confirm the provider, access owner and data format because external dependencies affect effort and delivery.",
  },
  "Hosting and launch": {
    clear:
      "The request states a hosting, deployment, or launch responsibility.",
    unclear: "The launch setup or responsible owner is not yet clear.",
    missing:
      "The request does not assign the hosting, domain, or deployment responsibility.",
    impact:
      "Agree on who supplies the accounts, pays the running costs and publishes the work before launch.",
  },
  "Support and maintenance": {
    clear: "The request explicitly sets a support or handover expectation.",
    unclear: "The scope, owner, or duration of ongoing support is undecided.",
    missing: "Support and handover expectations after delivery are not stated.",
    impact:
      "Confirm whether support is needed, who handles it and for how long, so ongoing work can be priced.",
  },
  "Design and quality": {
    clear: "The request states a design constraint or quality expectation.",
    unclear: "The description is subjective or lacks a measurable target.",
    missing:
      "The request does not provide a reference or testable quality target.",
    impact:
      "Agree on references or measurable checks so the client and delivery team can judge the same result.",
  },
};

export function explainFinding(item: Finding): readonly [string, string] {
  const topic = findingTopic(item);
  const g = guidance[topic];
  if (item.edited)
    return [
      item.status === "Confirmed"
        ? "A reviewer has marked this entry as confirmed" +
          (item.evidence.length
            ? "; its source quote remains the original wording."
            : "; no original source quote is attached.")
        : "A reviewer has left this decision open; the current question reflects their edits.",
      g.impact,
    ];
  if (/^Conflicting\b/.test(item.text))
    return [
      "The request gives incompatible instructions for the same decision.",
      "Resolve the conflict with the client before using either version in the estimate or delivery plan.",
    ];
  if (item.status === "Confirmed" && item.kind === "Exclusion")
    return [
      "The request explicitly excludes this work from the current scope.",
      "Keep it out of the estimate and checklist unless the client approves a scope change.",
    ];
  if (
    topic === "Budget and costs" &&
    item.status === "Unclear" &&
    budgetLanguage.test(item.text)
  ) {
    const facts = budgetFacts(item.text);
    return [
      !facts.amounts.some((n) => n > 0)
        ? "No numeric spending limit or range is established, so the budget cannot guide an estimate."
        : facts.provisional
          ? "The stated budget is provisional or flexible, so the amount available for approval is still uncertain."
          : "A budget figure is given, but its currency is not identified unambiguously.",
      g.impact,
    ];
  }
  if (item.text === "Budget coverage" && item.status === "Missing")
    return [
      "The brief does not say which setup and running costs the project budget includes.",
      "Separate the build price from hosting, paid tools and support so the client can see the total commitment.",
    ];
  if (item.text === "Intended users" && item.status === "Missing")
    return [
      "The people who will use the finished product and their main goal are not identified.",
      "Confirm the audience and their main task so the scope, navigation and priorities serve the right users.",
    ];
  if (item.text === "Peak simultaneous users" && item.status === "Missing")
    return [
      "A peak simultaneous-user target is not specified; an account total alone cannot establish it.",
      "Confirm the expected busiest period so hosting and load testing can be planned against a measurable target.",
    ];
  if (item.text === "User count measure" && item.status === "Missing")
    return [
      "A user number is stated, but the brief does not define what that number measures.",
      "Clarify whether it means accounts, traffic over a period or simultaneous activity before sizing the service.",
    ];
  return [
    item.status === "Confirmed"
      ? g.clear
      : item.status === "Missing"
        ? g.missing
        : g.unclear,
    g.impact,
  ];
}
