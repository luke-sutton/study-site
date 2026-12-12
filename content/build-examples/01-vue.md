---
id: vue
label: Vue app only
type: frontend
summary: A single-page Vue app with no back end. Bookings are saved in the browser on one shared device.
---

# RoomBook as a Vue app (no back end)

**RoomBook** lets staff at a small office (about 40 people, 6 meeting rooms) book a meeting room for a time slot. Two bookings can't overlap in the same room.

In this version, RoomBook runs on **one shared tablet at reception**. Everything happens in the browser, and the bookings are saved in `localStorage`. There's no server, no database and no sign-in. That makes it a great first project, because you can focus on Vue, TypeScript and testing.

- **Stack:** Vue 3, TypeScript, Vite, Vue Router, Pinia, Vitest; deployed as static files to Netlify
- **Limits:** the data lives on one device, and anyone using the tablet is trusted. When several people need to book from their own laptops, move to the **Vue + .NET API** version. Your components and booking rules carry straight over.

```text
roombook/
  src/
    domain/        types.ts, bookingRules.ts (+ tests)
    storage/       storage.ts, backup.ts
    stores/        bookings.ts, rooms.ts (Pinia)
    views/         TodayView, BookView, RoomsView
    components/    RoomTimeline, BookingForm
  public/          _redirects, _headers
  README.md
```

## 1. Plan the app

Keep the plan to one page:

- **Users:** reception staff and anyone booking at the desk. There are no separate roles, because there's no sign-in.
- **User stories:** "As a member of staff, I can see today's bookings for every room." "I can book a free room for up to 4 hours." "I can cancel a booking."
- **An acceptance criterion:** *Given Oak is booked 09:00–10:00, when I book Oak 09:30–10:30, then I see "already booked" and nothing is saved.*
- **Out of scope:** sign-in, email reminders, sharing bookings between devices.
- **Data:** `Room` (name, capacity) and `Booking` (room, title, booked by, start, end).
- **Shape:** a single-page app with no back end.

## 2. Set up the repository and conventions

`npm create vue@latest` can add **ESLint** and **Prettier** for you, and the template already has a `.gitignore`. Create the GitHub repository, push the first commit, then turn on Dependabot alerts and secret scanning in the repository settings. Even a solo project benefits from small pull requests: they give you a record of why each change was made.

## 3. Create the app (front end and/or back end)

```bash
npm create vue@latest roombook   # choose TypeScript, Router, Pinia, Vitest, ESLint, Prettier
cd roombook
npm install
npm run dev
```

There's no back end to split into layers, but the same idea applies in the front end. **`domain/`** holds the types and rules, with no Vue code. **`storage/`** is the only code that touches `localStorage`. The views and components only talk to the Pinia stores.

**Walking skeleton:** a Today page that loads the rooms from storage and lists them, adding two sample rooms the first time it runs.

## 4. Automate builds and tests from day one

A GitHub Actions workflow runs the same scripts the template gave you:

```yaml
name: CI
on:
  pull_request:
  push:
    branches: [main]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-node@v5
        with:
          node-version: 24
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm run test:unit -- --run
      - run: npm run build
```

The build output (`dist/`) is the artefact you deploy.

## 5. Configuration, environments and secrets

There's very little to configure, and that's by design. A Vue app is downloaded to the user's browser, so **every value in it is public**. RoomBook has no secrets at all. Values like the office name go in `.env` as `VITE_OFFICE_NAME` and are read with `import.meta.env.VITE_OFFICE_NAME`. Netlify's **deploy previews** (one per pull request) are your staging environment.

## 6. Design the database

There's no database server, but the data still needs designing, because changing its shape later means converting what's already saved.

The types are your schema. Store times as **UTC ISO strings**, and create ids with `crypto.randomUUID()`:

```ts
export interface Room {
  id: string
  name: string
  capacity: number
}

export interface Booking {
  id: string
  roomId: string
  title: string
  bookedBy: string
  startsAt: string // ISO 8601 in UTC, e.g. "2030-03-01T09:00:00.000Z"
  endsAt: string
}
```

The storage module saves everything under one key, with a **version number** so you can convert old data when the shape changes:

```ts
const KEY = 'roombook'

export interface SavedData {
  version: 1 // bump this when the shape changes, and convert old data on load
  rooms: Room[]
  bookings: Booking[]
}

const empty = (): SavedData => ({ version: 1, rooms: [], bookings: [] })

export function load(): SavedData {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    return data?.version === 1 ? data : empty()
  } catch {
    return empty() // corrupted or edited by hand
  }
}

export function save(data: SavedData): void {
  localStorage.setItem(KEY, JSON.stringify(data))
}
```

The **seed data** is two sample rooms added on first run, and a "Reset demo data" button (shown in development only) acts as your teardown script. Indexes and database users don't apply here. The only personal data is the `bookedBy` name.

## 7. Build the API or server side

**Skip this stage:** a Vue-only app has no server and no API.

What takes the API's place is the **Pinia store**. Components call store actions such as `addBooking()` and `cancelBooking()` and never touch `localStorage` directly. If you later add a real API, only the store changes: it calls `fetch` instead of `save()`.

## 8. Validate every input

With no server, these rules are the only checks, which is fine because nothing is shared between devices. Keep them in plain TypeScript so they're easy to test, and return one message per field so the form can show each one next to its input:

```ts
type Slot = Pick<Booking, 'startsAt' | 'endsAt'>
export type NewBooking = Omit<Booking, 'id'>

// Two bookings clash when each one starts before the other ends
export function overlaps(a: Slot, b: Slot): boolean {
  return Date.parse(a.startsAt) < Date.parse(b.endsAt) && Date.parse(b.startsAt) < Date.parse(a.endsAt)
}

/** Returns an error message per field; an empty object means the booking is valid. */
export function validateBooking(input: NewBooking, existing: Booking[], now = new Date()): Record<string, string> {
  const errors: Record<string, string> = {}
  const starts = Date.parse(input.startsAt)
  const ends = Date.parse(input.endsAt)

  if (!input.title.trim()) errors.title = 'Give the booking a title.'
  else if (input.title.length > 100) errors.title = 'Keep the title under 100 characters.'
  if (!input.roomId) errors.roomId = 'Choose a room.'
  if (Number.isNaN(starts)) errors.startsAt = 'Choose a start time.'
  else if (starts < now.getTime()) errors.startsAt = 'Bookings must start in the future.'
  if (Number.isNaN(ends) || ends <= starts) errors.endsAt = 'The end must be after the start.'
  else if (ends - starts > 4 * 60 * 60 * 1000) errors.endsAt = 'A booking can last at most 4 hours.'

  const clash = existing.some((b) => b.roomId === input.roomId && overlaps(b, input))
  if (!Object.keys(errors).length && clash) errors.startsAt = 'The room is already booked at that time.'
  return errors
}
```

When you add a server, it must repeat these rules, because anyone can bypass checks that run in the browser.

## 9. Handle errors consistently

- Set `app.config.errorHandler` to log the error and show a friendly "Something went wrong" message.
- Wrap `save()` in `try`/`catch`, because `localStorage` can be full or blocked. Tell the user the booking **wasn't** saved rather than failing silently.
- Every view has an empty state, such as "No bookings today. Tap a time to book."

There are no calls to other services, so timeouts and retries don't apply.

## 10. Add authentication and authorisation

**Skip this stage:** there are no accounts. Everyone using the reception tablet is trusted, and `bookedBy` is just a name they type.

**Don't** fake security with a password hard-coded in the front end, because anyone can read the JavaScript. Real sign-in needs a server. That's the point at which you move to the Vue + .NET API version.

## 11. Build the front end

- **Views:** `TodayView` (a timeline per room), `BookView` (the form) and `RoomsView` (add or retire rooms; lazy-loaded, as it's rarely used).
- **Components:** `RoomTimeline` takes `rooms` and `bookings` as props and emits `select-slot`. `BookingForm` emits `submit`.
- **Accessibility:** the timeline's slots are real `<button>`s with labels like "Oak, 09:00 to 09:30, free", and every input has a `<label>`.
- **Dates:** a `datetime-local` input gives local time. Convert it with `new Date(value).toISOString()` before saving, and display times with `Intl.DateTimeFormat('en-GB', { timeStyle: 'short' })`.

## 12. Logging, monitoring and health checks

Most of this stage is for apps with a server. What still applies: log errors with `console.error` in development, and consider a front-end error tracker (Sentry has a free tier) so you hear about errors on the tablet. Health checks and server metrics don't apply.

## 13. Fill in the tests

Unit-test the rules with Vitest, including the edge cases from your acceptance criteria:

```ts
import { describe, expect, it } from 'vitest'
import { overlaps, validateBooking } from './bookingRules'

const slot = (from: string, to: string) => ({ startsAt: `2030-03-01T${from}:00Z`, endsAt: `2030-03-01T${to}:00Z` })
const now = new Date('2030-02-01T00:00:00Z')

describe('overlaps', () => {
  it('allows back-to-back bookings', () => {
    expect(overlaps(slot('09:00', '10:00'), slot('10:00', '11:00'))).toBe(false)
  })
  it('spots a partial overlap', () => {
    expect(overlaps(slot('09:00', '11:00'), slot('10:00', '12:00'))).toBe(true)
  })
})

describe('validateBooking', () => {
  const existing = [{ id: '1', roomId: 'oak', title: 'Stand-up', bookedBy: 'Sam', ...slot('09:00', '10:00') }]

  it('rejects a clash in the same room', () => {
    const input = { roomId: 'oak', title: 'Retro', bookedBy: 'Ali', ...slot('09:30', '10:30') }
    expect(validateBooking(input, existing, now)).toEqual({ startsAt: 'The room is already booked at that time.' })
  })
  it('accepts the same time in another room', () => {
    const input = { roomId: 'elm', title: 'Retro', bookedBy: 'Ali', ...slot('09:30', '10:30') }
    expect(validateBooking(input, existing, now)).toEqual({})
  })
})
```

Add a component test for `BookingForm`: does it show the clash message? Then add one Playwright test that books a room, reloads the page and checks the booking is still there.

## 14. Harden security

With no server, the main risk is **XSS**. Vue escapes `{{ title }}` for you, so never render a booking title with `v-html`. Add security headers with a `public/_headers` file, which Netlify reads:

```text
/*
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'
  X-Content-Type-Options: nosniff
  Referrer-Policy: same-origin
```

Netlify serves everything over HTTPS. Run `npm audit` in CI and keep `package-lock.json` committed.

## 15. Performance and scale

The data is tiny, so the work is mostly front-end hygiene. Filter bookings to the visible day with a `computed`, lazy-load `RoomsView`, and check the Lighthouse score on a tablet-sized screen. Deleting bookings older than 90 days on start-up keeps storage small, and it's good for privacy too.

## 16. Background work, files and email

**Skip this stage:** there's no server to send email or run scheduled jobs.

A browser can only show reminders while the page is open, so it's not reliable. If reminders become a requirement, that's another reason to add a back end.

## 17. Privacy and data protection

- The only personal data is a first name per booking, and it **never leaves the device**.
- Bookings older than 90 days are deleted automatically.
- A short notice on the Book page explains what's stored and for how long.
- `localStorage` that's used only to make the app work counts as strictly necessary, so it needs no consent banner. Mention it in the notice.

## 18. Containerise and deploy

No container is needed: `npm run build` produces static files in `dist/`. Connect the repository to Netlify (or drag `dist/` onto it), and add `public/_redirects` so refreshing a page like `/rooms` still loads the app:

```text
/*    /index.html   200
```

Netlify builds every merge to `main` and gives every pull request its own preview address.

## 19. Backups and disaster recovery

This is the weak spot of a browser-only app: clearing the browser's data deletes every booking. Give reception an **Export** button that downloads a JSON backup, and an **Import** button that checks the file before using it:

```ts
export function downloadBackup(data: SavedData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `roombook-backup-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(link.href)
}

export async function readBackup(file: File): Promise<SavedData> {
  const data = JSON.parse(await file.text())
  // Never trust a file: check its shape before replacing the user's data
  if (data?.version !== 1 || !Array.isArray(data.rooms) || !Array.isArray(data.bookings)) {
    throw new Error('This file is not a RoomBook backup.')
  }
  return data
}
```

Show a reminder like "Last backup: 9 days ago" and **test a restore** on a second browser.

## 20. Release safely and operate

Netlify keeps every deploy, so a rollback is one click ("Publish deploy" on an older one). The risky part of a release is a **change to the saved data's shape**. Bump `version`, convert old data in `load()`, and test the conversion with a real old backup file before you release.

## 21. Document and maintain

The README explains how to run the app, run the tests and take a backup. Write one ADR, "No back end (yet)", recording why and when you'd add one. Let Dependabot or Renovate open small npm update pull requests, and remove the demo-only reset button from production builds.
