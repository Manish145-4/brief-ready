# BriefReady · Round 2 build notes

Team manishbojja56 · Solo entry · Bojja Manish, IIT Kharagpur

## Implemented in the local build

- Single request input, three samples, local validation and a responsive review.
- Confirmed, Unclear and Missing findings. Confirmed exclusions, responsibilities and constraints are labelled separately from tasks.
- Source highlighting based on character offsets, including multiple passages for conflicting instructions.
- Tentative feature filtering and checks for some contradictory inclusion decisions, deadlines and budgets.
- Linked editing, deletion, manual additions, task completion and priority changes.
- Plain-text exports with a manual fallback when the Clipboard API is unavailable.

## Technical approach and changes to the plan

The original browser-first React and TypeScript design remains. Express now provides a local production entry point, response middleware and a health check. A Node backend is optional for hosting because client analysis remains local. The planned GitHub Pages deployment is deferred while hosting options are considered. No hosted service is required for analysis.

The controller retains a single set of findings. Checklist and question selectors derive their outputs from the current findings. A confirmed exclusion cannot become a task unless the reviewer changes its type. Evidence offsets always reference the unmodified input. A manual addition has no invented source. Exports label reviewer changes.

The rule engine splits common independent clauses, checks uncertainty and exclusions before adding tasks, and looks for absent decisions relevant to the request. Questions are ordered by assigned priority and original finding order. This is a heuristic ranking, not a probability. Tests cover representative inputs, not arbitrary natural language.

## Remaining risks

A time reference might describe an event instead of a delivery date. Conflicts are recognised for selected patterns and similar wording only. The scope of a negation spanning multiple clauses may be misread. A short project-specific vocabulary can miss specialised deliverables. Reviewers should verify quotes and correct any misclassification. User-study metrics have not been collected.

## Three proposed Round 3 improvements

1. **Client reply reconciliation.** Attach a reply to an open question, show the proposed change and require approval before updating the checklist. Preserve both original and reply evidence.
2. **Version and scope comparison.** Compare two approved briefs. Report additions, removals, changed responsibilities and deadlines so a freelancer can revise an estimate.
3. **Domain-specific gap review.** Let users select a project type and apply tested prompts for that domain. For instance, ask about print dimensions for a brochure and input data for a dashboard. Never auto-confirm unstated features.

## Implementation disclosure

ChatGPT assisted with design, implementation, test creation, debugging and documentation. The implementation includes AI-generated code. Review and record individual contributions accurately before the event submission. The product itself uses deterministic browser rules with no hosted model, external dataset or paid API. Package versions are pinned by package-lock.json. Dependencies include React, TypeScript, Vite, Express, nodemon, Vitest, Playwright, Prettier, Lucide and Fontsource distributions of DM Sans and Instrument Serif. The package licences are distributed with their npm packages.

This document records the build. Public hosting, repository publication and the final submission PDF are separate steps.
