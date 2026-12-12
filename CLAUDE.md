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
  build-a-web-app.md             the Build an App guide (/build): # Title, Remember line, intro, `## N. Stage` sections (**Why now:** line, `- [ ]` checklist, **Read:** links), production-ready table, ## Quick recap
  build-examples/NN-<id>.md      worked examples for the guide: the RoomBook app as a Vue app only, Vue + .NET API, API only, MVC app, Umbraco site
  challenges/NN-slug.md          challenge guides, e.g. how to approach an interview (/challenges/<slug>)
  challenges/NN-section/         a pattern section: index.md intro + NN-slug.md, one challenge per page (/challenges/<section>/<slug>)
scripts/validate-content.mjs     content checks (incl. challenge steps and internal links), run by `npm run build`
src/lib/content.ts               loads content via import.meta.glob (topics and groups, notes, questions, flashcards, build guide, challenges); codeLangByTopic
src/lib/markdown.ts              marked + highlight.js renderer: heading ids/TOC, callouts, code tabs, entity decoding
src/lib/quiz.ts                  question filtering/picking; typed-answer normalisation
src/components/MarkdownBody.vue  renders note/guide HTML: internal links via router, code-tab switching
src/views/                       HomeView (topic cards → /topics/<id>), TopicView (topic landing page: description + Notes/Flashcards/Quiz buttons), NotesView (desktop sidebar with search — hidden on phones; "Compare with" links between same-slug pages of the languages and of the databases), QuizView, FlashcardsView, ChallengesView, BuildView (the /build guide as collapsible stage cards with Previous/Next, ticks saved in localStorage, three controls in order: Checklist (Personal project / Production app), Type of app (Frontend only / Backend only / Full stack) and an optional worked example (off by default; only examples of the chosen type are offered); old /projects URLs redirect there)
public/_redirects                SPA fallback for Netlify drag-and-drop deploys (netlify.toml has the same for repo deploys)
```

## Content conventions (follow these when adding or editing content)

- **UK English**, plain and friendly; aimed at a learner.
- **Every notes topic starts with the basics and builds up to advanced material.** Page 01 is `Getting Started` (what it is, why use it, setup/tools, a first small example, syntax basics). It's followed by the fundamentals in the order a beginner needs them, then intermediate pages, then advanced and specialist pages, then **Interview Questions** last. A page should only rely on ideas from earlier pages (link forward rather than explaining later material early). Prefer more, focused pages (one main idea each) over a few dense pages that mix basics with advanced topics. When adding to or restructuring a topic, keep this order.
- Every notes page: `# Title`, then `> **Remember:** …` one-line summary, `##` sections, and a final `## Quick recap`.
- Callouts: blockquotes starting `**Tip:**`, `**Note:**`, `**Warning:**`, `**Gotcha:**`, `**Remember:**`.
- Headings are plain descriptive text. Don't use a bare SQL keyword as a heading (`## SELECT`) — write `## Selecting rows with \`SELECT\``. Acronyms (CORS, ACID) are fine.
- **Language topics share a uniform structure** (javascript, typescript, python, csharp): 01 Getting Started, 02 Variables & Data Types, 03 Operators, 04 Strings, 05 Conditionals, 06 Loops, 07 Functions, 08 Collections, 09 Classes & Objects, 10 Error Handling, 11 Asynchronous Programming, 12 Modules & Packages, then language-specific pages, then **Interview Questions** last. Keep titles/slugs identical so "Compare with" links work. TypeScript pages focus on typing each construct.
- **Database topics share a uniform structure** (`mssql`, `postgres`), basics first: 01 Getting Started, 02 Tables & Data Types, 03 Inserting, Updating & Deleting, 04 Selecting & Filtering Rows, 05 Built-in Functions & Expressions, 06 Aggregates & Grouping, 07 Joins, 08 Subqueries & Set Operators, 09 Keys, Relationships & Normalisation, 10 CTEs & Window Functions, 11 Indexes, 12 Query Performance, 13 Transactions & Concurrency, 14 Views, 15 Stored Procedures & Functions, 16 Triggers, 17 Create, Seed & Teardown Scripts, then database-specific pages (e.g. T-SQL Programming; JSONB & Arrays, MVCC & VACUUM), then **Interview Questions** last. Keep titles/slugs identical so "Compare with" links work (`DATABASES` in `src/views/NotesView.vue`). Postgres examples can be tested with PGlite (`npm i @electric-sql/pglite` in a scratch directory).
- **Every topic ends with an `Interview Questions` page.**
- **Every topic has a `group`** from `content/topic-groups.json`; Home, Notes (sidebar and overview), Quiz and Flashcards list topics under these groups. Put a new topic in the best-fitting group rather than adding a one-topic group.
- `.NET` is one topic (`dotnet`) covering Minimal APIs, controller APIs and MVC.
- `Umbraco` is its own topic (`umbraco`, Frameworks group), written for **Umbraco 17 (LTS) on .NET 10**. Umbraco's APIs change between major versions, so test Umbraco code against a real site: create one in a scratch directory with `dotnet new install Umbraco.Templates --debug:custom-hive <dir>` (keeps the global templates untouched) and `dotnet new umbraco -r LTS --development-database-type SQLite` plus the unattended-install options. The backoffice needs HTTPS.
- **General skills topics** (not languages): `reading-code`, `debugging`, `testing`, `clean-code`, `code-reviews`, `security`, `command-line`, `devops`. They have notes, flashcards and a quiz like every other topic. Their code examples use the js/python/csharp tabs where it makes sense (`command-line` uses bash, `devops` uses yaml/dockerfile). "What does this print?" practice also lives in each language's own quiz. Run every snippet and check its output matches before adding it.
- **Every topic has a quiz file.** Aim for ~30 questions per new topic with a mix of difficulties, and keep each file's "answer is the longest option" rate near 17% (the distractors need to be as specific as the answer).
- **Code tabs:** 2+ adjacent fenced blocks in *different* languages from {js, ts, python, csharp} render as tabs. Coding Challenge solutions use js/python/csharp; Design Patterns uses csharp/ts. If two adjacent blocks are *not* translations of each other (e.g. server + client), put a sentence between them.
- Internal links use absolute paths: `[Loops](/notes/javascript/loops)`, `/build`. Check links resolve after edits.
- **Coding Challenges** (`content/challenges/`, not a notes topic): one folder per pattern section (`NN-section/index.md` = intro with `# Title`, `> **Remember:**`, "Spot it when…", "How it works"; node types for Linked Lists/Trees live here). Each challenge is its own `NN-slug.md` with a `---` block (`difficulty: Easy|Medium|Hard`, `pattern`, optional `leetcode`, `summary` = one sentence describing the task) and exactly these sections: `## The task` (plain statement + `- **Input:**` / `- **Output:**` / `- **Rules:**` list), `## Examples` (`**Example 1**`… with an `Input:/Output:` text block and a sentence saying why; include an edge case), `## Solving it step by step` with `### Step 1: Understand` … `### Step 8: Complexity & pitfalls`, then `## Quick recap`. Pseudocode lines are numbered (`1.`, `2.`…) and the code carries matching `// 1.` comments. `npm run validate` enforces this structure.
- **Build an App guide** (`content/build-a-web-app.md`): one page, not a specific app. Each `## N. Stage` (numbered 1, 2, 3…) has a `**Why now:** …` line (shown on the collapsed card), a short intro, **one unbroken** `- [ ]` checklist and a `**Read:**` line of links to notes pages. Items can start with tags, in any order: `{later}` if a personal (learning/portfolio) project can skip it, `{frontend}` if only apps with a front end need it, `{backend}` if only apps with a server, API or database need it (never both; untagged = every app), e.g. `- [ ] {later} {backend} …`. The page hides items the chosen checklist and type of app don't need, and any stage left empty. Progress is saved by each item's text, so rewording an item resets its tick, and item texts must be unique. `npm run validate` checks all of this. When a stage needs a topic the notes don't cover, add a notes page for it (with flashcards and quiz questions) rather than explaining it only in the guide.
- **Build an App worked examples** (`content/build-examples/NN-<id>.md`): one example app, **RoomBook** (meeting-room booking for a small office; rooms, bookings, no overlapping bookings in a room), built as each kind of app. Front matter `id`, `label`, `type` (`frontend`, `backend` or `fullstack`: the picker only offers examples matching the chosen type of app), `summary`; `# Title`; an intro (what this version is, stack, folder tree); then **exactly one `## N. Title` section per guide stage, with the guide's titles, in order** (validate enforces this, so renaming or adding a guide stage means updating every example). A section that starts `**Skip this stage:** reason` marks a stage that kind of app doesn't need: its checklist is hidden and its items leave the progress count. Keep each section short and concrete (what this app does at this stage), reuse the same domain names across files, and compile/run every snippet before adding it (.NET 10, PostgreSQL via PGlite, TypeScript via `tsc`/Vitest).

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

- `difficulty`: 1 easy, 2 medium, 3 hard. Choice questions need exactly 5 `wrong` options, all different from `answer`.
- **Don't let the correct answer stand out.** It must not usually be the longest or most detailed option — learners spot that pattern. Write at least two wrong options that are about as long and specific as the answer (plausible but clearly wrong), and keep all six options similar in style (all code, or all phrases of similar length). `npm run validate` reports the percentage of questions where the answer is the longest option; keep it near 1 in 6 (≈17%) and below 25%.
- Use backticks for code in questions/options. Keep files sorted by difficulty.
- Typed answers are normalised (case, quotes, spacing around punctuation, trailing `()`), so list genuinely different spellings only.

## Flashcards format

```json
{ "front": "question", "back": "short answer (1–3 sentences)", "code": "optional, shown under the question", "lang": "optional", "note": "optional notes slug in the same topic" }
```

- Every topic needs a `content/flashcards/<topic-id>.json` (validate fails otherwise). Aim for ~20–30 cards covering the topic's notes pages.
- One fact per card; answers short enough to read at a glance. No settings on the Flashcards page: pick a topic, cards are shuffled and reshuffled until the user exits.

## Verifying changes

- Content: `npm run validate`, then `npm run build`.
- Code examples in notes should be correct. When adding substantial code (e.g. Coding Challenge solutions, pattern examples), compile/run them in a scratch directory (node, python3, dotnet are installed) — don't add untested solutions.
- UI changes: test at phone widths (390px and 320px) as well as desktop; the site defaults to dark mode with a light toggle.
