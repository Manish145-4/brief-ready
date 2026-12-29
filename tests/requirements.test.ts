import { describe, expect, it } from "vitest";
import { analyse } from "../services/analyse";
import { isTask, questions, type Finding } from "../models/review";
import { explainFinding } from "../services/insights";
import { formatClientQuestions, formatOutput } from "../services/export";

const missing = (source: string) =>
  analyse(source)
    .filter((f) => f.status === "Missing")
    .map((f) => f.text);
const topicItems = (source: string, topic: Finding["topic"]) =>
  analyse(source).filter((f) => f.topic === topic && f.evidence.length);

describe("Practical project decisions", () => {
  it("asks for an absent build budget and expected user count", () => {
    expect(missing("Build a website.")).toEqual(
      expect.arrayContaining([
        "Project budget",
        "Expected user count",
        "Budget coverage",
        "Hosting and launch ownership",
        "Support and maintenance",
      ]),
    );
  });
  it("keeps quantitative budgets and capacity out of the task list", () => {
    const source =
      "Build a portal. Budget: INR 50,000. Support 100 concurrent users.";
    expect(
      analyse(source)
        .filter(isTask)
        .map((f) => f.text),
    ).toEqual(["Build a portal"]);
    expect(topicItems(source, "Budget and costs")[0].status).toBe("Confirmed");
    expect(topicItems(source, "Users and usage")[0].status).toBe("Confirmed");
    expect(missing(source)).not.toEqual(
      expect.arrayContaining(["Project budget"]),
    );
    expect(missing(source)).not.toContain("Expected user count");
    expect(missing(source)).not.toContain("Peak simultaneous users");
  });
  it.each([
    "Budget is flexible",
    "Budget: 5000",
    "Budget: $5,000",
    "Budget is INR 5000 if approved",
    "Maybe the budget is INR 5000",
  ])("leaves incomplete budget open: %s", (budget) => {
    const source = "Build a website. " + budget + ".";
    expect(topicItems(source, "Budget and costs")[0].status).toBe("Unclear");
    expect(missing(source)).not.toContain("Project budget");
  });
  it("does not treat a monthly hosting allowance as the project budget", () => {
    const source = "Build a website. Hosting budget is INR 2000/month.";
    expect(missing(source)).toContain("Project budget");
    expect(
      missing("Build a website. Monthly hosting budget: INR 2000."),
    ).toContain("Project budget");
  });
  it("keeps build and recurring budgets separate without a false conflict", () => {
    const source =
      "Build a website. Build budget: INR 50000. Monthly hosting budget: INR 2000.";
    expect(
      analyse(source).some((f) => f.text.startsWith("Conflicting budget")),
    ).toBe(false);
    expect(missing(source)).not.toContain("Project budget");
  });
  it("recognises explicit currency codes after symbols and equivalent currency notation", () => {
    expect(
      topicItems("Build a website. Budget: $5000 USD.", "Budget and costs")[0]
        .status,
    ).toBe("Confirmed");
    const source = "Build a website. Budget: INR 5000. Budget: ₹5k.";
    expect(
      analyse(source).some((f) => f.text.startsWith("Conflicting budget")),
    ).toBe(false);
    expect(topicItems(source, "Budget and costs")[0].evidence).toHaveLength(2);
  });
  it("does not mistake coverage wording for a recurring-only budget", () => {
    const source = "Build a website. Budget is INR 50000 including hosting.";
    expect(missing(source)).not.toContain("Project budget");
    expect(missing(source)).not.toContain("Budget coverage");
  });
  it("does not infer a project budget from product prices", () => {
    expect(missing("Build a menu website. Menu items cost USD 5.")).toContain(
      "Project budget",
    );
  });
  it("does not infer product users from company headcount", () => {
    expect(missing("Build a website. Our company has 20 employees.")).toContain(
      "Expected user count",
    );
  });
  it("keeps total accounts separate from peak usage", () => {
    const source = "Create a portal for 100 registered accounts.";
    expect(missing(source)).not.toContain("Expected user count");
    expect(missing(source)).toContain("Peak simultaneous users");
    expect(missing(source + " Support 10 simultaneous users.")).not.toContain(
      "Peak simultaneous users",
    );
  });
  it("captures two distinct usage measures in one clause", () => {
    const source =
      "Build an app. Support 100 registered users and 10 concurrent users.";
    expect(topicItems(source, "Users and usage")[0].text).toContain(
      "10 concurrent users",
    );
    expect(missing(source)).not.toContain("Peak simultaneous users");
  });
  it("leaves a provisional user count open without a duplicate missing question", () => {
    const source = "Build an app. Maybe support 100 concurrent users.";
    expect(topicItems(source, "Users and usage")[0].status).toBe("Unclear");
    expect(missing(source)).not.toContain("Expected user count");
  });
  it("only asks technical decisions when relevant", () => {
    const qs = questions(analyse("Design a logo. No mobile app."))
      .map((f) => f.question)
      .join(" ");
    expect(qs).not.toMatch(
      /hosting|simultaneous|accounts|browsers|maintenance/i,
    );
    expect(qs).toMatch(/budget/);
    expect(missing("Build an app with staff accounts.")).toContain(
      "Roles and permissions",
    );
    expect(missing("Build a website. Include a contact form.")).toContain(
      "Integrations and data flow",
    );
  });
  it("asks for an exact date without losing the deliverable", () => {
    const items = analyse("Build a website by next month.");
    expect(
      items.find((f) => f.topic === "Timeline and milestones")?.status,
    ).toBe("Unclear");
    expect(items.filter(isTask).map((f) => f.text)).toEqual([
      "Build a website",
    ]);
    expect(missing("Build a website by next month.")).not.toContain(
      "Delivery date",
    );
  });
});

describe("Explanations and a client-ready message", () => {
  it("gives every finding two explanatory lines and includes them in the full brief", () => {
    const source =
      "Build a modern website next month. Budget is flexible. No login.";
    const items = analyse(source);
    const exported = formatOutput("Brief", items, source);
    for (const item of items) {
      const explanation = explainFinding(item);
      expect(explanation).toHaveLength(2);
      for (const line of explanation) {
        expect(line.length).toBeGreaterThan(20);
        expect(exported).toContain(line);
      }
    }
  });
  it("groups all open questions and deduplicates matching wording", () => {
    const items = analyse("Build a website. Budget is flexible.");
    const q = questions(items)[0];
    items.push({
      ...q,
      id: 500,
      question: "  " + q.question.toUpperCase() + "  ",
    });
    const message = formatClientQuestions(items);
    expect(message).toContain("Hi, thanks");
    expect(message).toContain("Budget and costs\n");
    expect(message).toContain("Users and usage\n");
    expect(message.split(q.question)).toHaveLength(2);
    for (const item of questions(items).filter((i) => i.id !== 500))
      expect(message).toContain(item.question);
  });
  it("uses current edits and excludes resolved or removed questions", () => {
    const items = analyse("Build a website. Add booking.");
    const booking = items.find((f) => f.text === "Add booking")!;
    booking.status = "Unclear";
    booking.question = "Is booking essential at launch?";
    expect(formatClientQuestions(items)).toContain(booking.question);
    booking.status = "Confirmed";
    expect(formatClientQuestions(items)).not.toContain(booking.question);
    const first = questions(items)[0];
    expect(
      formatClientQuestions(items.filter((f) => f.id !== first.id)),
    ).not.toContain(first.question);
    expect(
      formatClientQuestions(items.map((f) => ({ ...f, status: "Confirmed" }))),
    ).toBe("");
  });
});
