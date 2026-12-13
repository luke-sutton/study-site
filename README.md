# Dev Study

A study site with **notes** (written in Markdown), a **quiz** (random multiple-choice and typed-answer questions), **flashcards** (flip cards for every topic), **coding challenges** (interview-style problems grouped by pattern) and a **Build an App** guide (everything a complete, production-ready web app needs, in the order to add it, linked to the notes). The notes and quiz cover:

JavaScript · TypeScript · Python · C# · Reading Code · Debugging · Testing · Clean Code & Refactoring · Code Reviews · The Command Line · Vue · .NET API (Minimal APIs and controllers) · .NET MVC (server-rendered apps) · Umbraco · HTML · CSS · Web Fundamentals · Security · Architecture · Algorithms · MS SQL Server · PostgreSQL · Git · Deployment & DevOps

Built with Vue 3 + Vite + TypeScript. It's a static site, so it runs on Netlify's free plan with no server or database.

## Run it locally

```bash
npm install
npm run dev        # dev server with hot reload
npm run build      # validate content, type-check and build to dist/
npm run preview    # serve the built dist/ folder
npm run validate   # check the question and note files only
```

## Deploy to Netlify (free)

`netlify.toml` already has the build command, publish folder, Node version and the SPA redirect, so:

1. Push this folder to a GitHub/GitLab/Bitbucket repo.
2. In Netlify: **Add new site → Import an existing project** → pick the repo.
3. Accept the detected settings (`npm run build`, publish `dist`) and deploy.

Each push rebuilds the site. If the content checks fail, the build stops and Netlify keeps the last working version live.

To deploy without Git, run `npm run build` and drag the `dist/` folder onto <https://app.netlify.com/drop>.

## Editing content

All content is in `content/`. You never need to touch the app code to add notes or questions.

```text
content/
  topic-groups.json            the sections topics are listed under (Languages, The Web, Databases…)
  topics.json                  topic ids, groups, names, colours and descriptions
  notes/<topic-id>/NN-slug.md  one Markdown file per notes page
  questions/<topic-id>.json    the questions for that topic
  flashcards/<topic-id>.json   the flashcards for that topic
  build-a-web-app.md           the Build an App guide (/build)
  challenges/NN-slug.md        challenge guides (/challenges/<slug>)
  challenges/NN-section/       a pattern section: index.md + one NN-slug.md per challenge (/challenges/<section>/<slug>)
```

### Coding challenges

- Each folder in `content/challenges/` (e.g. `04-two-pointers/`) is a section. Its `index.md` is the intro page; every other `.md` file is one challenge. Number prefixes set the order.
- A challenge file starts with a `---` block (`difficulty`, `pattern`, optional `leetcode`, `summary`), then `## The task`, `## Examples`, `## Solving it step by step` (`### Step 1: Understand` … `### Step 8: Complexity & pitfalls`) and `## Quick recap`. `npm run validate` checks this.
- `.md` files directly in `content/challenges/` are guides, shown as "Start here".

### Notes

- Each `.md` file is one page. The number prefix (`01-`, `02-`) sets the order. The rest of the filename becomes the URL (`/notes/javascript/values-and-types`).
- The first `# Heading` is the page title.
- `##` and `###` headings appear in the "On this page" sidebar.
- Fenced code blocks are syntax highlighted (`js`, `ts`, `csharp`, `sql`, `html`, `vue`, `css`, `json`, `bash`, `http`).
- Callout boxes: start a blockquote with a bold label:

  ```md
  > **Tip:** Something helpful.
  > **Warning:** Something to watch out for.
  > **Gotcha:** A common trap.
  > **Remember:** The key idea.
  ```

### Questions

Each topic file is a JSON array. There are two question types:

```json
[
  {
    "type": "choice",
    "difficulty": 1,
    "question": "Which keyword declares a block-scoped constant?",
    "answer": "`const`",
    "wrong": ["`let`", "`var`", "`static`", "`final`", "`readonly`"],
    "explain": "Optional explanation shown after answering."
  },
  {
    "type": "text",
    "difficulty": 2,
    "question": "Which function makes a deep copy of an object?",
    "answers": ["structuredClone", "structuredClone()"],
    "code": "const copy = ???(original)"
  }
]
```

- `difficulty`: `1` easy, `2` medium, `3` hard.
- Multiple choice: put the correct option in `answer` and **exactly 5** wrong options in `wrong`. The six options are shuffled each time.
- Typed answer: list every accepted spelling in `answers`. Matching ignores case, quotes, extra spaces and a trailing `()`.
- `code` (optional) is shown as a highlighted code block. `lang` (optional) overrides the language.
- Use `` `backticks` `` and `**bold**` in questions, options and explanations.

Run `npm run validate` after editing. It catches invalid JSON, the wrong number of options, duplicate options and other mistakes.

### Flashcards

Each topic has a JSON array of cards in `content/flashcards/<topic-id>.json`. The Flashcards page shows them one at a time in a random order; tapping a card flips it to the answer.

```json
[
  {
    "front": "What is a closure?",
    "back": "A function together with the variables from the scope it was created in.",
    "note": "scope-and-closures"
  }
]
```

- `front` (the question) and `back` (the answer) are required. Keep answers short: one to three sentences.
- `code` (optional) is shown as a highlighted code block under the question; `lang` overrides the language.
- `note` (optional) is the slug of a notes page in the same topic, shown as a "Read more in the notes" link after flipping.
- Use `` `backticks` `` and `**bold**` as in questions.

### Adding a new topic

1. Add an entry to `content/topics.json` (the `id` is used in folder and file names).
2. Create `content/notes/<id>/01-something.md`.
3. Create `content/questions/<id>.json`.
4. Create `content/flashcards/<id>.json` (every topic needs flashcards).
