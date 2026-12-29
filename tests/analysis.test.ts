import { it, expect, describe } from "vitest";
import { analyse } from "../services/analyse";
import { examples } from "../models/examples";
import { isTask, questions } from "../models/review";
import { formatOutput } from "../services/export";

const tasks = (s: string) =>
  analyse(s)
    .filter(isTask)
    .map((i) => i.text);
describe("Scope and source evidence", () => {
  it("separates the deliverable from vague timing and style", () => {
    const s = "Build a modern website quickly.";
    expect(tasks(s)).toEqual(["Build a website"]);
    expect(
      analyse(s)
        .filter((f) => f.status === "Unclear")
        .map((f) => s.slice(f.evidence[0].start, f.evidence[0].end)),
    ).toEqual(["quickly", "modern"]);
  });
  it.each([
    "Maybe add payments later.",
    "We might need login.",
    "Do not arrange printing.",
    "If possible, include checkout.",
    "Could we include booking?",
    "No authentication.",
    "We will provide the photos.",
    "A chat feature would be nice.",
    "Budget: $3000.",
    "We may need a store and include a cart.",
    "We do not need an app.",
  ])("does not create a task from %s", (s) => expect(tasks(s)).toEqual([]));
  it("separates a negative instruction and conditional from explicit work", () => {
    expect(
      tasks(
        "Build a website without login. Include a menu page but maybe add online ordering later.",
      ),
    ).toEqual(["Build a website", "Include a menu page"]);
  });
  it("flags mixed instructions for a feature", () => {
    const r = analyse("Include booking. Do not include booking.");
    expect(r.filter(isTask)).toHaveLength(0);
    expect(questions(r)[0].evidence).toHaveLength(2);
  });
  it("keeps repeated phrases at distinct offsets", () => {
    const s = "🌵 Include a menu. Include a menu.";
    const f = analyse(s).find(isTask)!;
    expect(f.evidence[0].start).not.toBe(f.evidence[1].start);
    expect(f.evidence.map((r) => s.slice(r.start, r.end))).toEqual([
      "Include a menu",
      "Include a menu",
    ]);
  });
  it("keeps original wording with punctuation and names", () => {
    const s = "We’ll send the café photos. Design a logo.";
    const r = analyse(s).find((i) => i.kind === "Responsibility")!;
    expect(s.slice(r.evidence[0].start, r.evidence[0].end)).toBe(
      "We’ll send the café photos",
    );
  });
  it("leaves unknown requests open", () =>
    expect(tasks("Something special for the big day")).toEqual([]));
  it.each(examples)("keeps $title grounded", ({ request }) => {
    const findings = analyse(request);
    expect(findings.some(isTask)).toBe(true);
    expect(findings.some((f) => f.status === "Missing")).toBe(true);
    for (const f of findings) {
      expect(f.evidence.length === 0).toBe(f.status === "Missing");
      for (const e of f.evidence)
        expect(request.slice(e.start, e.end).trim()).toBeTruthy();
    }
  });
  it("includes a measurable budget and audience size in a sample", () => {
    const store = examples.find(({ title }) => title === "Online store");
    expect(store).toBeDefined();
    const findings = analyse(store!.request);
    expect(findings.some((f) => f.text.includes("$7,500"))).toBe(true);
    expect(
      findings.some((f) => f.text.includes("100 concurrent shoppers")),
    ).toBe(true);
  });
});
describe("Dates and decisions", () => {
  it("keeps work when dates disagree and prioritises the conflict", () => {
    const r = analyse(
      "Build a clean website by 8 March 2027. Deadline is 11 March 2027.",
    );
    expect(questions(r)[0].text).toMatch(/Conflicting/);
    expect(r.filter(isTask).map((f) => f.text)).toEqual(["Build a website"]);
    expect(questions(r)[0].evidence).toHaveLength(2);
  });
  it("keeps supply dates separate", () => {
    const r = analyse("We will send photos by 12 June 2027. Build a website.");
    expect(
      r.some((i) => i.status === "Missing" && i.text === "Delivery date"),
    ).toBe(true);
  });
  it("distinguishes a first proof from final delivery", () => {
    const r = analyse(
      "Send a draft by 12 June 2027. Deliver the final PDF by 20 June 2027.",
    );
    expect(r.some((i) => i.text.includes("Conflicting"))).toBe(false);
  });
  it("does not ask for irrelevant web features", () => {
    expect(
      questions(analyse("Design a logo."))
        .map((q) => q.question)
        .join(" "),
    ).not.toMatch(/page|checkout|login/i);
  });
});
describe("Copy and edit consistency", () => {
  it("updates all outputs after a change", () => {
    const r = analyse("Build a website. Include chat.");
    const f = r.find((i) => i.text === "Include chat")!;
    f.status = "Unclear";
    f.question = "Should we include chat?";
    expect(formatOutput("Checklist", r, "")).not.toMatch(/chat/);
    expect(formatOutput("Questions", r, "")).toContain(f.question);
    expect(formatOutput("Brief", r, "")).toContain("To be confirmed");
  });
  it("exports checked tasks without including exclusions", () => {
    const r = analyse("Create a logo. No printing.");
    r.find(isTask)!.done = true;
    expect(formatOutput("Checklist", r, "")).toBe("[x] Create a logo");
  });
});
it("flags conflicting budgets", () => {
  const r = analyse("Build a website. Budget: $800. Budget: $1300.");
  expect(questions(r)[0].text).toBe("Conflicting budget figures");
  expect(questions(r)[0].evidence).toHaveLength(2);
});
it("keeps dates for different milestones apart", () => {
  const r = analyse(
    "Build a logo by 5 May 2027. We will send the references by 4 May 2027.",
  );
  expect(r.some((f) => f.text === "Delivery date — 5 May 2027")).toBe(true);
});
it("gives an actionable question for the example", () => {
  expect(
    questions(analyse(examples[0].request)).map((f) => f.question),
  ).toContain("Should the first delivery include online ordering?");
});
