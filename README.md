# BriefReady
## Live Demo

[Visit BriefReady](https://brief-ready-omega-one.vercel.app/)


A project request reviewer for freelancers and small teams. Paste one English message, check the quoted evidence and copy a working brief, deliverables list or prioritised questions.

## Run locally

Install Node.js 22.12+ or 24 LTS with npm. Development was tested on Node 24. Extract the archive and open the **BriefReady** folder containing both `index.js` and `package.json` in VS Code. In the integrated terminal run:

```sh
npm ci
npm run dev
```

Open **http://localhost:3000**. Stop with Ctrl+C. No database, API key, paid service, environment file or global installation of nodemon is needed. Internet access is required for the first package installation.

`index.js` starts Express. In development, nodemon restarts the server after server-side JS changes. Vite handles client changes. Opening index.html directly will not work.

## Local production build

From the same directory, stop the development process, then run:

```sh
npm run build
npm start
```

Visit http://localhost:3000 again. The build command type-checks the application and writes static assets to `dist/`. Start runs `node index.js`. Rebuild after changing the client. GET /health reports whether Express is running. To change ports in PowerShell use `$env:PORT=3100` before starting. In Bash use `PORT=3100 npm run dev`.

For a static hosting service the build command is `npm run build` and the output directory is `dist`. Only the frontend runs on a static host. The health route and Express response headers require the Node server or equivalent host configuration. The project has not been published or tested on Vercel.

## Try the workflow

1. Choose **Café website** or paste a request of up to 5,000 characters. Select **Analyse request** or press Ctrl+Enter / Command+Enter.
2. In **Brief**, read the two-sentence explanation for each finding: what is clear or unresolved, and why it matters. The analysis checks budget, currency and cost coverage; intended users and expected usage; devices; and relevant permissions, integrations, launch responsibilities and support. Select a quotation to highlight its original wording. **Confirmed** means clearly stated, not proven feasible or formally approved.
3. Use the pencil to edit a finding or its question. Set an item to **Confirmed** and type **Deliverable** to make it a task. Changing the status to **Unclear** removes the task and makes its question available. Edit the wording when resolving a decision. Reviewer edits are labelled separately from original evidence.
4. In **Checklist**, tick a task, edit it or add one. In **Questions**, inspect the four highest-ranked questions first and expand the rest. Copy questions includes the entire ranked list. Delete irrelevant items or edit their priority before sending.
5. Choose **Create a question** from any review tab to prepare one client message. It groups all open questions by topic, includes questions hidden under “Show more”, removes repeated wording and uses your latest edits. Edit the preview and select **Copy message** to paste it into an email or chat. Reopening creates a fresh preview from the current review. The button is disabled when no questions remain.
6. **Copy full brief** includes the original, findings and explanations, task states and questions. The other tabs copy only their own output. Clipboard access generally needs localhost or HTTPS. If blocked, the client message is selected for manual copying; other exports use the manual copy dialog. Press Ctrl+C / Command+C to copy.
7. Copy your work before starting over. **Edit request** returns to the original input and discards the review after confirmation. Refreshing the page clears the in-memory review.

## Code organisation

| Path                         | Purpose                                                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `index.js`                   | Express entry point, development and production wiring                                                                               |
| `controllers/application.js` | Serves the compiled entry page                                                                                                       |
| `controllers/useReview.ts`   | Review state, edit lifecycle and clipboard actions                                                                                   |
| `middleware/headers.js`      | Response headers for the Node server                                                                                                 |
| `models/`                    | TypeScript domain types, selectors and samples                                                                                       |
| `services/`                  | Clause boundaries, quantitative constraints, evidence, relevant decision gaps, explanations, conflicts and grouped plain-text export |
| `views/`                     | React input, review, editor and modal components                                                                                     |
| `styles/`, `public/`         | Responsive CSS and original local SVG artwork                                                                                        |
| `tests/`                     | Vitest and Playwright regression tests                                                                                               |
| `docs/ROUND_2.md`            | Implementation notes, limitations and next round proposals                                                                           |

## Tests

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

Unit tests require no browser download. The browser suite builds the site and starts its own production server on port 3276. It checks source highlighting, edits across tabs, grouped client messages, clipboard operations and fallback selection, mobile controls, validation and reset. If Chromium or Chrome is already installed, the optional CHROMIUM_PATH variable can point to the browser executable. On Linux, Playwright may also require its documented browser system dependencies.

## Privacy and limitations

The analysis engine uses local English rules. It does not send request text to an AI provider, database or analysis endpoint. It stores no project history. Browser extensions, device clipboards and third-party software are outside the app's control. Fonts and icons are bundled locally. Use fictional or redacted requests while testing.

BriefReady currently uses no API keys or other application secrets. Keep that true when adding integrations: never put a secret in frontend code, a `VITE_` variable, or a committed file. For a future server-side integration, store its secret in the hosting provider's encrypted environment-variable or secret-store settings and read it only on the server. Local `.env` files are ignored by Git, but that does not remove a file that was already committed. Enable GitHub secret scanning and push protection in the repository settings. If a secret is exposed, revoke and rotate it immediately; deleting it from the latest commit is not enough.

Always review the draft. Conditional and compound sentences, indirect references, ambiguous ownership, date formats and unusual vocabulary can cause mistakes. Relative deadlines require an exact calendar date. A bare dollar sign needs a currency code when the locale is unknown; a monthly hosting allowance does not establish the build budget, and total accounts do not establish peak simultaneous usage. These are completeness checks, not cost estimates, capacity tests or legal assessments. No automated output is a contract or a client approval. See [round notes](docs/ROUND_2.md) for earlier implementation notes.
