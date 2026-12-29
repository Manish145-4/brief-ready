import type { Finding, Kind, Topic } from "../models/review";
import { budgetFacts, budgetLanguage, userCount } from "./requirements";

/** Only ask for absent decisions relevant to this request. No feature is inferred here. */
export function missingDecisions(
  source: string,
  items: Finding[],
  known: { time: boolean; content: boolean; approval: boolean },
) {
  const results: {
    text: string;
    question: string;
    priority: number;
    kind: Kind;
    topic?: Topic;
  }[] = [];
  function missing(
    text: string,
    question: string,
    priority: number,
    kind: Kind = "Constraint",
    topic?: Topic,
  ) {
    results.push({ text, question, priority, kind, topic });
  }
  const hasWork = items.some(
    (i) => i.kind === "Deliverable" && i.status === "Confirmed",
  );
  const confirmed = items.filter((i) => i.status === "Confirmed");
  const agreedText = confirmed.map((i) => i.text).join(". ");
  const positiveText = confirmed
    .filter((i) => i.kind !== "Exclusion")
    .map((i) => i.text)
    .join(". ");
  const workText = confirmed
    .filter((i) => i.kind === "Deliverable")
    .map((i) => i.text)
    .join(". ");
  const digital =
    /\b(website|web site|site|web app|app|application|portal|store|dashboard|platform|software)\b/i.test(
      workText,
    );
  const pageDetails =
    /\b(single[- ]page|one[- ]page|(?:one|two|three|four|five|six|seven|eight|nine|ten|\d+)[- ]pages?|pages?:|pages? (?:are|include)|no other pages|only (?:a |one )?page|home,? (?:about|services))\b/i.test(
      agreedText,
    );
  if (!hasWork)
    missing(
      "Project deliverables",
      "What should be delivered in the first version?",
      1,
      "Deliverable",
    );
  else if (
    digital &&
    !pageDetails &&
    !items.some((i) => i.text.startsWith("Scope —"))
  )
    missing(
      "Page and feature list",
      "Which pages or features must be available at launch?",
      1,
    );
  if (!known.time)
    missing("Delivery date", "When should the final work be delivered?", 1);
  if (
    !known.content &&
    /\b(website|site|brochure|menu|pages?|catalogue|app|presentation|report|poster|programme|video|blog|logo|flyer|dashboard)\b/i.test(
      agreedText,
    )
  ) {
    const subject = /\bmenu\b/i.test(source)
      ? "menu descriptions and prices"
      : /dashboard/i.test(source)
        ? "data and access details"
        : /logo/i.test(source)
          ? "brand references and exact name"
          : "text and other required materials";
    missing(
      "Content ownership",
      "Who will supply the " + subject + ", and when?",
      2,
      "Responsibility",
    );
  }
  if (!known.approval)
    missing(
      "Acceptance criteria",
      "Who will approve the work, and what will they check?",
      2,
      "Constraint",
      "Approval and success criteria",
    );
  else if (
    !/\b(acceptance|accepted when|done when|success criteria|pass(?:es)? (?:the )?tests?|approved (?:if|when))\b/i.test(
      agreedText,
    )
  )
    missing(
      "Acceptance checks",
      "What specific checks must pass for the work to be accepted as complete?",
      2,
      "Constraint",
      "Approval and success criteria",
    );

  const budgetItems = items.filter(
    (i) => i.topic === "Budget and costs" && budgetLanguage.test(i.text),
  );
  const buildBudget = budgetItems.some(
    (i) =>
      !budgetFacts(i.text).recurring ||
      /\b(build|development|upfront|one[- ](?:off|time)|total project)\b/i.test(
        i.text,
      ),
  );
  if (!buildBudget)
    missing(
      "Project budget",
      "What budget amount or range is approved for the project, and in which currency?",
      1,
      "Constraint",
      "Budget and costs",
    );
  if (
    digital &&
    !/\b(?:includ\w*|covers?|exclud\w*|separate|extra|only|not included)\b[^.!?]*(?:hosting|domain|subscriptions?|tax|maintenance|running costs)|\b(?:hosting|domain|subscriptions?|maintenance|running costs)\b[^.!?]*(?:included|excluded|separate|extra)|\b(?:build|development) only\b/i.test(
      agreedText,
    )
  )
    missing(
      "Budget coverage",
      "Should the project budget cover hosting, domain, paid tools and ongoing support, or will those costs be paid separately?",
      2,
      "Constraint",
      "Budget and costs",
    );

  if (digital) {
    if (
      !/\b(customers|visitors|shoppers|patients|donors|students|staff|employees|subscribers|members|administrators|public|internal team|target audience|intended users)\b/i.test(
        agreedText,
      )
    )
      missing(
        "Intended users",
        "Who will use the website or app, and what main task should they be able to complete?",
        1,
        "Constraint",
        "Users and usage",
      );
    const usage = items.filter((i) => i.topic === "Users and usage");
    if (!usage.length)
      missing(
        "Expected user count",
        "How many users, accounts or visitors should we plan for at launch, and over what period?",
        1,
        "Constraint",
        "Users and usage",
      );
    else if (
      usage.some((i) => i.status === "Confirmed" && userCount.test(i.text)) &&
      !/\b(concurrent|simultaneous|daily|monthly|annual|staff|accounts?|subscribers|seats)\b|\b(?:per|a|each) (?:day|week|month|year)\b|at (?:a|one|the same) time|online at once/i.test(
        usage.map((i) => i.text).join(" "),
      )
    )
      missing(
        "User count measure",
        "Does the stated user count mean registered accounts, visits per month, or people using the service at the same time?",
        1,
        "Constraint",
        "Users and usage",
      );
    const capacityRelevant =
      /\b(app|application|dashboard|portal|platform|accounts?|login|log[- ]in|checkout|booking|payments?|database)\b/i.test(
        positiveText,
      );
    if (
      capacityRelevant &&
      !/\b(concurrent|simultaneous)\b|at (?:a|one|the same) time|online at once/i.test(
        agreedText,
      ) &&
      !usage.some((i) => i.status === "Unclear")
    )
      missing(
        "Peak simultaneous users",
        "What is the expected peak number of people using the service at the same time?",
        2,
        "Constraint",
        "Users and usage",
      );
    if (
      !/\b(mobile|responsive|desktop|browsers?|devices?|iOS|Android|Windows|macOS|WCAG|accessibility)\b/i.test(
        positiveText,
      )
    )
      missing(
        "Devices and accessibility",
        "Which devices and browsers must be supported, and are there any specific accessibility requirements?",
        2,
        "Constraint",
        "Devices and accessibility",
      );
    if (
      /\b(accounts?|login|log[- ]in|staff|admin|roles?|permissions?|authentication)\b/i.test(
        positiveText,
      ) &&
      !/\b(permissions?|can (?:view|edit|delete|manage)|only .* can|read[- ]only|full access)\b/i.test(
        positiveText,
      )
    )
      missing(
        "Roles and permissions",
        "Which user roles are needed, and what may each role view, create, edit or delete?",
        1,
        "Constraint",
        "Access and permissions",
      );
    if (
      /\b(payments?|checkout|donations?|booking|integrat\w*|API|imports?|migrat\w*|data source|contact form|database|dashboard)\b/i.test(
        workText,
      ) &&
      !/\b(Stripe|PayPal|Razorpay|Shopify|Salesforce|HubSpot|Google Sheets|data (?:source|from)|API (?:access|documentation)|form (?:submissions?|messages?) (?:go|sent)|send (?:form|enquiries|inquiries).*(?:to|email))\b/i.test(
        positiveText,
      )
    )
      missing(
        "Integrations and data flow",
        "Which existing tools or data sources must connect to this project, where should submitted data go, and who will provide access?",
        2,
        "Constraint",
        "Integrations and data",
      );
    if (
      !/\b(hosting|domain|deploy\w*|go[- ]live|publish\w*)\b/i.test(agreedText)
    )
      missing(
        "Hosting and launch ownership",
        "Who will provide and manage the domain, hosting and deployment accounts, and who is responsible for going live?",
        2,
        "Responsibility",
        "Hosting and launch",
      );
    if (
      !/\b(maintenance|post[- ]launch|ongoing support|handover|bug fixes|support (?:period|for|after))\b/i.test(
        agreedText,
      )
    )
      missing(
        "Support and maintenance",
        "Do you need maintenance or support after launch? If so, who will handle it and for how long?",
        3,
        "Responsibility",
        "Support and maintenance",
      );
  }
  return results;
}
