---
level: 1
time: 1–2 weekends
stack: HTML, CSS, JavaScript, localStorage
summary: A flashcard and quiz app in plain JavaScript that tracks scores and saves progress in the browser.
---
# Flashcard Quiz App

> **Remember:** This is your "JavaScript without a framework" project. Keep your **data** (an array of cards), your **state** (current card, score) and your **rendering** (updating the DOM) clearly separated — it's the same idea frameworks use.

## Overview

Users create decks of flashcards (question + answer), flip through them, and take a quiz that shuffles the cards and keeps score. Progress is saved in the browser.

**User stories**

- As a learner, I can add, edit and delete flashcards.
- As a learner, I can flip a card to reveal the answer and mark whether I got it right.
- As a learner, I can see my score at the end and retry only the cards I missed.
- As a returning user, my cards are still there when I reload the page.

## What you'll learn

- DOM manipulation and events — [DOM & Events](/notes/javascript/dom-and-events)
- Arrays and array methods — [Collections](/notes/javascript/collections)
- Loops and conditionals — [Loops](/notes/javascript/loops), [Conditionals](/notes/javascript/conditionals)
- Forms and labels — [Forms](/notes/html/forms)
- Saving data with `localStorage` and JSON

## Core features

- [ ] Add a card with a question and answer (form with validation)
- [ ] List all cards with edit and delete buttons
- [ ] Study mode: show one card, click to flip, next/previous
- [ ] Quiz mode: shuffled cards, "I got it right / wrong" buttons, score at the end
- [ ] Retry only the missed cards
- [ ] Save cards to `localStorage`
- [ ] Keyboard shortcuts (Space to flip, arrows to move)

## Step-by-step plan

### Step 1 — Model the data

```js
// One card
{ id: crypto.randomUUID(), question: 'What is a closure?', answer: 'A function that remembers…' }

// App state
const state = {
  cards: [],          // all cards
  quiz: null,         // { order: [...ids], index: 0, correct: 0, missed: [] }
}
```

### Step 2 — Load and save

```js
const STORAGE_KEY = 'flashcards'
function load() { state.cards = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') }
function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.cards)) }
```

### Step 3 — Render from state

Write one `render()` function that rebuilds the list from `state.cards`. After **every** change: update state → `save()` → `render()`. Use `textContent`, not `innerHTML`, for user input (prevents XSS).

### Step 4 — Add, edit and delete

- A `<form>` with labelled inputs; `e.preventDefault()` on submit; trim and validate.
- Use **event delegation**: one click listener on the list that checks `e.target.closest('[data-id]')`.

### Step 5 — Study and quiz modes

- Shuffle with Fisher–Yates (not `sort(() => Math.random() - 0.5)`, which is biased).
- Track `index`, `correct` and `missed`; show progress ("Card 3 of 10").
- At the end show the score and a "Retry missed" button.

### Step 6 — Polish

Flip animation with CSS `transform: rotateY(180deg)`, keyboard shortcuts with a `keydown` listener, an empty state ("No cards yet — add one!").

## Tips & gotchas

> **Tip:** Write small functions with one job each: `addCard`, `deleteCard`, `startQuiz`, `nextCard`, `render`. It makes bugs much easier to find.

> **Gotcha:** `localStorage` only stores **strings** — always `JSON.stringify` / `JSON.parse`, and handle `null` the first time.

- Give each card an `id` instead of relying on array indexes — indexes change when you delete.
- Disable the "Next" button on the last card rather than letting the index run past the end.

## Stretch goals

- Multiple decks and import/export as JSON.
- Spaced repetition: show cards you get wrong more often.
- Convert it to TypeScript.
- Rebuild it in Vue and notice how much state-to-DOM code disappears.

## Show it off

- Talking points: separating state and rendering, event delegation, avoiding XSS with `textContent`, unbiased shuffling.
