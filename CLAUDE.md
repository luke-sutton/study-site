# Dev Study — project guide for Claude Code

A static study site for learning web development: **Notes** (Markdown), a **Quiz** (random questions per topic), **Flashcards** (flip cards per topic), **Coding Challenges** (interview problems grouped by pattern) and **Build an App** (one guide page: every part of a complete web app, in order, linked to the notes). Vue 3 + Vite + TypeScript, no backend. Deployed to Netlify (free plan) by drag-and-drop of `dist/` or a connected repo.

## Commands

```bash
npm run validate   # checks content/ (questions, notes folders, groups, the build guide, internal links) — fast, run after content edits
npm run build      # validate + vue-tsc type-check + vite build → dist/
npx vue-tsc --build
```

- Don't start or leave dev/preview servers running unless asked; prefer `npm run build`. If one is needed for checking, stop it afterwards and confirm nothing is listening.
- After changes, tell the user to run `npm run build` and upload `dist/` to Netlify (Deploys tab).

## Structure

```text
content/
  topic-groups.json              sections topics are listed under (Languages, The Web, Databases…), in display order
  topics.json                    topic id, group, name, short, color, description (order within a group = display order)
  notes/<topic-id>/NN-slug.md    one notes page per file; NN = order; slug = URL (/notes/<topic>/<slug>)
  questions/<topic-id>.json      quiz questions (topics without a file are "notes only")
  flashcards/<topic-id>.json     flashcards, one file per topic (required for every topic)
  build-a-web-app.md             the Build an App guide (/build): # Title, Remember line, intro, `## N. Stage` sections (**Why now:** line, `- [ ]` checklist, **Read:** links); no closing sections after the last stage
  challenges/NN-slug.md          challenge guides, e.g. how to approach an interview (/challenges/<slug>)
  challenges/NN-section/         a pattern section: index.md intro + NN-slug.md, one challenge per page (/challenges/<section>/<slug>)
scripts/validate-content.mjs     content checks (incl. challenge steps and internal links), run by `npm run build`
src/lib/content.ts               content API: topics/groups, build guide and challenges are bundled; notes pages, quiz questions and flashcards are lazy-loaded per page/topic (loadNoteBody, loadAllNotes for search, loadQuestions, loadFlashcards) using the `virtual:content-index` summary (titles + counts) built by the plugin in vite.config.ts; codeLangByTopic; build-guide tags (appProfile, tagsMatch, tailorMarkdown)
src/lib/markdown.ts              marked + highlight.js renderer: heading ids/TOC, callouts, code tabs, entity decoding
src/lib/quiz.ts                  question filtering/picking; typed-answer normalisation
src/components/MarkdownBody.vue  renders note/guide HTML: internal links via router, code-tab switching
src/views/                       HomeView (topic cards → /topics/<id>), TopicView (topic landing page: description + Notes/Summary/Flashcards/Quiz buttons), NotesView (desktop sidebar with search — hidden on phones; `/notes/<topic>/summary` = the topic summary: every page's Remember line and Quick recap on one page, so no notes page may use the slug `summary`; "Compare with" links between same-slug pages of the languages and of the databases), QuizView, FlashcardsView, ChallengesView, BuildView (the /build guide as collapsible stage cards with Previous/Next, ticks and choices saved in localStorage, three controls in order: Checklist (Personal project / Production app), Type of app (Frontend, the default / Backend / Full-stack) and "What does it need?" switches for that type (Frontend: calls an API, users sign in (only once it calls an API), stores personal data; Backend and Full-stack: has its own database, users sign in, stores personal data, uploads files or sends email). Hidden stages leave no gaps: visible stages are numbered in order. Old /projects URLs redirect there)
public/_redirects                SPA fallback for Netlify drag-and-drop deploys (netlify.toml has the same for repo deploys)
```

## Content conventions (follow these when adding or editing content)

- **UK English**, plain and friendly; aimed at a learner.
- **Every notes topic starts with the basics and builds up to advanced material** (framework topics instead follow the project-order skeleton in "Framework topics" below). Page 01 is `Getting Started` (what it is, why use it, setup/tools, a first small example, syntax basics). It's followed by the fundamentals in the order a beginner needs them, then intermediate pages, then advanced and specialist pages, then **Interview Questions** last. A page should only rely on ideas from earlier pages (link forward rather than explaining later material early). Prefer more, focused pages (one main idea each) over a few dense pages that mix basics with advanced topics. When adding to or restructuring a topic, keep this order.
- Every notes page: `# Title`, then `> **Remember:** …` one-line summary, `##` sections, and a final `## Quick recap`.
- Callouts: blockquotes starting `**Tip:**`, `**Note:**`, `**Warning:**`, `**Gotcha:**`, `**Remember:**`.
- Headings are plain descriptive text. Don't use a bare SQL keyword as a heading (`## SELECT`) — write `## Selecting rows with \`SELECT\``. Acronyms (CORS, ACID) are fine.
- **Language topics share a uniform structure** (javascript, typescript, python, csharp): 01 Getting Started, 02 Variables & Data Types, 03 Operators, 04 Strings, 05 Conditionals, 06 Loops, 07 Functions, 08 Collections, 09 Classes & Objects, 10 Error Handling, 11 Asynchronous Programming, 12 Modules & Packages, then language-specific pages, then **Interview Questions** last. Keep titles/slugs identical so "Compare with" links work. TypeScript pages focus on typing each construct.
- **Database topics share a uniform structure** (`mssql`, `postgres`), basics first: 01 Getting Started, 02 Tables & Data Types, 03 Inserting, Updating & Deleting, 04 Selecting & Filtering Rows, 05 Built-in Functions & Expressions, 06 Aggregates & Grouping, 07 Joins, 08 Subqueries & Set Operators, 09 Keys, Relationships & Normalisation, 10 CTEs & Window Functions, 11 Indexes, 12 Query Performance, 13 Transactions & Concurrency, 14 Views, 15 Stored Procedures & Functions, 16 Triggers, 17 Create, Seed & Teardown Scripts, then database-specific pages (e.g. T-SQL Programming; JSONB & Arrays, MVCC & VACUUM), then **Interview Questions** last. Keep titles/slugs identical so "Compare with" links work (`DATABASES` in `src/views/NotesView.vue`). Postgres examples can be tested with PGlite (`npm i @electric-sql/pglite` in a scratch directory).
- **Every topic ends with an `Interview Questions` page.**
- **Every topic has a `group`** from `content/topic-groups.json`; Home, Notes (sidebar and overview), Quiz and Flashcards list topics under these groups. Put a new topic in the best-fitting group rather than adding a one-topic group.
- **.NET is two topics:** `dotnet-api` (.NET API: Minimal APIs and controller APIs) and `dotnet-mvc` (.NET MVC: server-rendered apps with controllers and Razor views). Each is complete on its own. Pages both need exist in **both** with identical titles and slugs (so "Compare with" links pair them: `DOTNET` in `src/views/NotesView.vue`). Both use the task-based slugs in the skeleton table below (Services & Dependency Injection, Middleware, Configuration & Environments, Database with EF Core, Stored Procedures, Sign-in & Security, Errors & Logging, Caching & Performance, Background Jobs, Files & Email, Testing, Build & Deploy…). Each is written for its own kind of app (e.g. API security = tokens/CORS, MVC security = cookies/Identity/anti-forgery). Old `/notes/dotnet/…` URLs redirect in `src/router.ts`.
- **Framework topics are task-based** (see "Framework topics" below). `vue`, `dotnet-api`, `dotnet-mvc` and `umbraco` have all been converted.
- `Umbraco` is its own topic (`umbraco`, Frameworks group), written for **Umbraco 17 (LTS) on .NET 10**. Umbraco's APIs change between major versions, so test Umbraco code against a real site: create one in a scratch directory with `dotnet new install Umbraco.Templates --debug:custom-hive <dir>` (keeps the global templates untouched) and `dotnet new umbraco -r LTS --development-database-type SQLite` plus the unattended-install options. The backoffice needs HTTPS.
- **General skills topics** (not languages): `reading-code`, `debugging`, `testing`, `clean-code`, `code-reviews`, `security`, `command-line`, `devops`. They have notes, flashcards and a quiz like every other topic. Their code examples use the js/python/csharp tabs where it makes sense (`command-line` uses bash, `devops` uses yaml/dockerfile). "What does this print?" practice also lives in each language's own quiz. Run every snippet and check its output matches before adding it.
- **Every topic has a quiz file with at least 150 questions: at least 50 at each difficulty** (50 easy, 50 medium, 50 hard). Keep each file's "answer is the longest option" rate near 17% (the distractors need to be as specific as the answer). `npm run validate` fails if a topic has no quiz, has fewer than 50 at any difficulty, or a file's answer-longest rate reaches 25%. When a topic is below this, top it up (verify every code snippet by running it).
- **Cover the basics, skip the rarities.** A topic's notes, quiz questions and flashcards must together cover **all** of its basics. Quiz questions and flashcards should test what learners will actually meet and use; don't write them about features or corner cases that are very rarely used in real code (obscure operator tricks like `x++ + ++x`, rarely used APIs or settings, language trivia). Hard questions should be hard because they need careful reasoning about common code, not because they're about something obscure.
- **Code tabs:** 2+ adjacent fenced blocks in *different* languages from {js, ts, python, csharp} render as tabs. Coding Challenge solutions use js/python/csharp; Design Patterns uses csharp/ts. If two adjacent blocks are *not* translations of each other (e.g. server + client), put a sentence between them.
- Internal links use absolute paths: `[Loops](/notes/javascript/loops)`, `/build`. Check links resolve after edits.
- **Coding Challenges** (`content/challenges/`, not a notes topic): one folder per pattern section (`NN-section/index.md` = intro with `# Title`, `> **Remember:**`, "Spot it when…", "How it works"; node types for Linked Lists/Trees live here). Each challenge is its own `NN-slug.md` with a `---` block (`difficulty: Easy|Medium|Hard`, `pattern`, optional `leetcode`, `summary` = one sentence describing the task) and exactly these sections: `## The task` (plain statement + `- **Input:**` / `- **Output:**` / `- **Rules:**` list), `## Examples` (`**Example 1**`… with an `Input:/Output:` text block and a sentence saying why; include an edge case), `## Solving it step by step` with `### Step 1: Understand` … `### Step 8: Complexity & pitfalls`, then `## Quick recap`. Pseudocode lines are numbered (`1.`, `2.`…) and the code carries matching `// 1.` comments. `npm run validate` enforces this structure.
- **Build an App guide** (`content/build-a-web-app.md`): one page, generic (no specific example app) and **framework-neutral**: describe each step as a concept ("one client class per API", "a config file overridden by environment variables"), not in Vue or .NET terms; if an example helps, name several ecosystems ("Vue, React, Angular…"). Vue/.NET specifics belong in the linked notes; the Read links can keep labels like "(Vue)" or "(.NET)". Each `## N. Stage` (numbered 1, 2, 3…) has a `**Why now:** …` line (shown on the collapsed card), a short intro, **one unbroken** `- [ ]` checklist and a `**Read:**` line of links to notes pages. Don't refer to other stages by number in the text (the page renumbers the stages it shows).
  - **Tags tailor the page** to the visitor's answers. `{frontend}` = has a front end (Frontend or Full-stack), `{backend}` = has its own server/API (Backend or Full-stack), `{auth}` = users sign in, `{database}` = has its own database, `{api}` = the front end calls an API (always for Full-stack; Frontend + "Calls an API"), `{personal}` = stores personal data or tracks visitors, `{files}` = accepts uploads or sends email (needs a back end). `{!x}` means "not x" (e.g. `{!backend}` = Frontend only), and several tags must **all** match (`{frontend} {backend}` = Full-stack only). Untagged = every app.
  - Where tags go: checklist items (`- [ ] {later} {database} …`; `{later}` = a personal project can skip it, items only), other list items and table rows (`- {auth} …`, `| {database} **Data** | …`), links on the Read line (`{backend} [Logging (.NET)](/notes/dotnet/logging)`), and blocks of prose or code between `::: {tags}` and `:::` lines. Use them so the intro text, code/folder examples and Read links match the chosen app, not just the checklist (e.g. a Frontend-only app should never see .NET or database material).
  - The page hides items that don't match and any stage left empty. Ticks are saved by each item's text, so rewording an item resets its tick, and item texts must be unique (write separate tagged variants of an item rather than one that hedges). `npm run validate` checks stages, tags, `:::` blocks and Read lines. When a stage needs a topic the notes don't cover, add a notes page for it (with flashcards and quiz questions) rather than explaining it only in the guide.

## Framework topics (task-based notes)

Framework notes exist so the user can **come back to a framework after a break and quickly remember how to do things** ("add a page", "add a Pinia store", "add a partial view"). So each page is a set of small, practical tasks in the order you meet them when building a project, not a concept-by-concept course. Converted: `vue`, `dotnet-api`, `dotnet-mvc`, `umbraco` (listed in `TASK_BASED_TOPICS` in `scripts/validate-content.mjs`; add any new framework topic there).

**Page format** (every page except Interview Questions; `npm run validate` checks the first and last sections):

1. `# Title`, then `> **Remember:**` (the whole page in 2–3 sentences).
2. `## Cheat sheet`: a table `| I want to… | Do this |` with the one-line answer to every task on the page (Folder Structure's cheat sheet is its `| I want to add… | Put it in… |` table).
3. One `##` section per task, headed with what you're trying to do in plain words ("Add a new page", "Show the server's validation errors", "Only let signed-in users see a page"), never just the technical term. The first sentence names the feature in **bold**. Code starts with a file-path comment (`// src/stores/basket.ts`, `<!-- src/views/RoomsView.vue -->`); show the **whole file** the first time something appears on a page and snippets after that. Usually one `> **Gotcha:**`/`**Tip:**` per task: the mistake you'd actually make. Install commands and `main.ts`/`Program.cs` registration go in the task that needs them.
4. `## How it works`: the short theory (with `###` subsections and comparison tables, e.g. `ref` vs `reactive`, lifecycle order). This is where interview-style concepts live.
5. `## Quick recap`.

**.NET API pages show both styles in every task:** a **Minimal API:** version and then a **Controller:** version (bold labels before each code block; a three-column cheat sheet `| I want to… | Minimal API | Controller |`; one shared block when the code is identical). Point out where the two behave differently (e.g. controllers read arrays from the body unless `[FromQuery]`, and a missing `int` becomes `0` instead of a 400). There's no separate Controller APIs page.

**Umbraco pages give step-by-step backoffice instructions:** for any task done in the backoffice (document types, templates, partial views, data types, dictionary items, members, content), write a numbered list under **In the backoffice:** with the section, tree path and exact button names (bold), then the code or file. The cheat sheet has three columns (`| I want to… | Backoffice | Code |`). Check button and menu names against the Umbraco 17 backoffice's English strings (`umbraco.cms.staticassets/<version>/…/backoffice/packages/core/en-*.js` in the NuGet cache) and data type names against a real site.

Use one running example app per topic where it helps (Vue uses RoomBook, the meeting-room app from Folder Structure; the Pinia page uses a basket).

**Shared skeleton:** every framework topic follows these stages in this order. Use the shared slug where the stage exists, skip stages that don't apply, and put framework-specific pages (e.g. API Versioning, Multilingual Sites, Search with Examine) straight after the stage they extend.

| # | Stage | Vue | .NET API | .NET MVC | Umbraco |
|---|---|---|---|---|---|
| 1 | Getting Started | `getting-started` | `getting-started` | `getting-started` | `getting-started` |
| 2 | Folder Structure | `folder-structure` | `folder-structure` | `folder-structure` | `folder-structure` |
| 3 | Pages / endpoints | `pages-and-routing` | `endpoints-and-routing` (+ `api-versioning` after stage 4) | `pages-and-routing` | `content-modelling` (document & data types), `content-media-and-publishing` |
| 4 | Building the UI / responses | `showing-data`, `components`, `layouts` | `requests-and-responses` | `razor-views`, `layouts-and-partials` | `templates-and-partials`, `models-builder`, `block-lists-and-grids` |
| 5 | Forms & validation | `forms-and-validation` | `input-validation` | `forms-and-validation` | `forms-and-validation` (surface controllers) |
| 6 | Data & state | `state-and-reactivity`, `pinia-stores` | `database-with-ef-core`, `stored-procedures` | `database-with-ef-core`, `stored-procedures` | `querying-content`, `search-with-examine`, `custom-database-tables` |
| 7 | Reusable logic & services | `composables` | `services-and-dependency-injection`, `middleware` | `services-and-dependency-injection`, `middleware` | `composers-services-and-notifications`, `route-hijacking-and-custom-controllers` |
| 8 | Configuration & environments | `configuration-and-environments` | same | same | same |
| 9 | Calling other APIs | `calling-apis` | `calling-other-apis`, `real-time-updates` | — (not yet; link to the .NET API page) | `the-delivery-api` (+ `multilingual-sites`) |
| 10 | Sign-in & security | `sign-in-and-security` | same | same | same (members, backoffice users) |
| 11 | Errors & logging | `errors-and-logging` | same | same | — |
| 12 | Caching & performance | `caching-and-performance` | same | same | same (+ `extending-the-backoffice`) |
| 13 | Background jobs, files & email | — | `background-jobs-files-and-email` | same | — |
| 14 | Testing | `testing` | `testing` | `testing` | — |
| 15 | Build & deploy | `build-and-deploy` | same | same | same |
| last | Interview Questions | `interview-questions` | same | same | same |

All four columns are built. `dotnet-api` and `dotnet-mvc` keep **identical slugs** for the stages they share, so "Compare with" links (`DOTNET` in `src/views/NotesView.vue`) keep working. There's no separate Common Tasks page: every page is tasks.

**When converting a topic:** keep everything the quiz and flashcards test (re-point every question's `note` to the new `page#heading`, and every flashcard's `note`), add flashcards and a few quiz questions for any new page, update links from other topics and `build-a-web-app.md` (labels too), add old-slug redirects in `src/router.ts` (a `…_MOVED` map passed to `movedPages()`, like `VUE_MOVED`, `DOTNET_API_MOVED` and `DOTNET_MVC_MOVED`), add the topic to `TASK_BASED_TOPICS`, and type-check or run new code in a scratch project created with the framework's own template (`npm create vue@latest`, `dotnet new …`).

## Adding a new programming language

When a new language topic is added (e.g. Go, Kotlin, Rust), it must match the existing languages:

1. **Notes follow the shared structure** — the same 12 core pages with identical titles and slugs (01 Getting Started … 12 Modules & Packages), then any language-specific pages, then **Interview Questions** last. Cover the same basics as the other languages (e.g. every Loops page has a "Which loop should I use?" table).
2. **Link it with the other languages:**
   - Add its topic id to `LANGUAGES` in `src/views/NotesView.vue` so "Compare with" links appear both ways.
   - Register its syntax highlighting in `src/lib/markdown.ts` (`hljs.registerLanguage` + aliases).
   - Add it to `TAB_LANGS` / `TAB_LABELS` in `src/lib/markdown.ts` so its code blocks can appear in tabs.
   - Add it to `codeLangByTopic` in `src/lib/content.ts` for quiz and flashcard code highlighting.
3. **Update Coding Challenges:** add a solution in the new language to **every** challenge's Step 6 code tabs in `content/challenges/*/` (and to the ListNode/TreeNode types in the Linked Lists and Trees `index.md`), and add it to the "Common built-ins across languages" table on page 01. Compile/run and test every new solution before adding it.
4. Add a quiz file (`content/questions/<id>.json`), a flashcards file (`content/flashcards/<id>.json`), a `topics.json` entry, and update the topic list in `README.md`.
5. Run `npm run build` and check all internal links resolve.

## Quiz questions format

```json
{ "type": "choice", "difficulty": 1, "question": "…", "answer": "…", "wrong": ["5 distinct wrong options"], "explain": "optional" }
{ "type": "text", "difficulty": 2, "question": "…", "answers": ["accepted", "spellings"], "code": "optional", "lang": "optional" }
```

- **Every question has a `note`**: the notes section that teaches the point being tested, as `"<page-slug>#<heading-id>"` (or just `"<page-slug>"` when a whole page covers it). The quiz shows "Read about this in the notes" after each answer and on the results screen (opens in a new tab). Link where the idea is **taught**, not a section that merely mentions the words; not `interview-questions` or `#quick-recap`. Heading ids are the site's (lower-case, punctuation dropped except `#` and `-`, spaces → `-`, repeats get `-1`, `-2`); only the first `#` splits page from section. `npm run validate` fails if the page or heading doesn't exist.

- `difficulty`: 1 easy, 2 medium, 3 hard. Choice questions need exactly 5 `wrong` options, all different from `answer`.
- **Don't let the correct answer stand out.** It must not usually be the longest or most detailed option — learners spot that pattern. Write at least two wrong options that are about as long and specific as the answer (plausible but clearly wrong), and keep all six options similar in style (all code, or all phrases of similar length). `npm run validate` reports the percentage of questions where the answer is the longest option; keep it near 1 in 6 (≈17%) and below 25%.
- Use backticks for code in questions/options. Keep files sorted by difficulty.
- Typed answers are normalised (case, quotes, spacing around punctuation, trailing `()`), so list genuinely different spellings only.

## Flashcards format

```json
{ "front": "question", "back": "short answer (1–3 sentences)", "code": "optional, shown under the question", "lang": "optional", "note": "optional notes slug in the same topic" }
```

- Every topic needs a `content/flashcards/<topic-id>.json` (validate fails otherwise). Aim for **about 40 or more cards, with at least one for every notes page** (more for big topics); when you add a notes page or section, add cards for it.
- One fact per card; answers short enough to read at a glance. No settings on the Flashcards page: pick a topic, cards are shuffled and reshuffled until the user exits.

## Verifying changes

- Content: `npm run validate`, then `npm run build`.
- Code examples in notes should be correct. When adding substantial code (e.g. Coding Challenge solutions, pattern examples), compile/run them in a scratch directory (node, python3, dotnet are installed) — don't add untested solutions.
- **`localStorage` is used only for** the light/dark theme (`src/lib/theme.ts`) and the Build an App page's ticks and choices (`build-*` keys in `BuildView.vue`). Quiz settings and code-tab choices are not saved between visits.
- **Keep the first download small:** don't import notes, questions or flashcards eagerly (no `eager: true` globs or direct JSON imports of them); load them through the functions in `content.ts`. The build warns if the main chunk passes 700 kB.
- UI changes: test at phone widths (390px and 320px) as well as desktop; the site defaults to dark mode with a light toggle.
