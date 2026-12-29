export const statuses = ["Confirmed", "Unclear", "Missing"] as const;
export type Status = (typeof statuses)[number];
export const kinds = [
  "Deliverable",
  "Responsibility",
  "Constraint",
  "Exclusion",
] as const;
export type Kind = (typeof kinds)[number];
export const topics = [
  "Scope and deliverables",
  "Budget and costs",
  "Users and usage",
  "Timeline and milestones",
  "Content and ownership",
  "Approval and success criteria",
  "Devices and accessibility",
  "Access and permissions",
  "Integrations and data",
  "Hosting and launch",
  "Support and maintenance",
  "Design and quality",
] as const;
export type Topic = (typeof topics)[number];
export interface Span {
  start: number;
  end: number;
}
export interface Finding {
  id: number;
  status: Status;
  kind: Kind;
  text: string;
  evidence: Span[];
  question: string;
  priority: number;
  done: boolean;
  edited?: boolean;
  topic?: Topic;
}
export const tabs = ["Brief", "Checklist", "Questions"] as const;
export type Tab = (typeof tabs)[number];
export const limit = 5000;
export function isTask(item: Finding) {
  return item.status === "Confirmed" && item.kind === "Deliverable";
}
export function questions(items: Finding[]) {
  return items
    .filter((i) => i.status !== "Confirmed")
    .sort((a, b) => a.priority - b.priority || a.id - b.id);
}
