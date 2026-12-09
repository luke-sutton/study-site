---
level: 1
time: 1 weekend
stack: HTML, CSS, Git, Netlify
summary: A responsive, accessible one-page site about you and your projects — deployed live with your own URL.
---
# Personal Portfolio Site

> **Remember:** Your portfolio is the first project employers see. Keep it **simple, fast, accessible and live** — a polished small site beats an unfinished fancy one.

## Overview

A single-page site with your name, a short introduction, your skills, a projects section (you'll fill it as you build the projects on this page) and a way to contact you. Plain HTML and CSS — no framework.

**User stories**

- As a recruiter, I can see who you are and what you do within 5 seconds.
- As a visitor on my phone, the site is easy to read and navigate.
- As a hiring manager, I can click through to your projects and GitHub.

## What you'll learn

- Semantic page structure — [Structure & Semantics](/notes/html/structure-and-semantics)
- Layout with Flexbox and Grid — [Flexbox & Grid](/notes/css/flexbox-and-grid)
- Mobile-first responsive design — [Responsive Design & Units](/notes/css/responsive-design-and-units)
- Accessibility basics — [Accessibility & ARIA](/notes/html/accessibility-and-aria)
- Version control and deployment — [Everyday Commands](/notes/git/everyday-commands)

## Core features

- [ ] Header with your name and navigation links to each section
- [ ] About section with a short bio and photo
- [ ] Skills section
- [ ] Projects section with cards (title, description, tech, links)
- [ ] Contact section (email link, GitHub, LinkedIn)
- [ ] Works on mobile, tablet and desktop
- [ ] Light/dark theme following the system setting
- [ ] Deployed with a public URL

## Step-by-step plan

### Step 1 — Plan the content

Write the text first: a one-sentence headline ("Junior full-stack developer who loves .NET and Vue"), a three-sentence bio, your skills, and placeholder project cards. Sketch the layout on paper for **mobile** and **desktop**.

### Step 2 — Set up the project

```bash
mkdir portfolio && cd portfolio
git init
touch index.html styles.css
```

Commit early and often with clear messages (`Add about section`).

### Step 3 — Write semantic HTML

```html
<header>
  <nav aria-label="Main"><a href="#about">About</a> <a href="#projects">Projects</a> <a href="#contact">Contact</a></nav>
</header>
<main>
  <section id="about" aria-labelledby="about-heading">
    <h1 id="about-heading">Hi, I'm Ann — a full-stack developer</h1>
    <img src="me.webp" alt="Ann smiling at a desk" width="240" height="240" />
  </section>
  <section id="projects"> <h2>Projects</h2> ... </section>
  <section id="contact"> <h2>Contact</h2> ... </section>
</main>
<footer>© 2025 Ann Lee</footer>
```

Get the structure right before any styling: one `h1`, logical `h2`s, real links and buttons, `alt` text.

### Step 4 — Style it, mobile first

- Start with CSS custom properties for colours, spacing and fonts.
- Base styles for small screens; add `@media (min-width: 768px)` for larger layouts.
- Project cards: `display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));`
- Respect `prefers-color-scheme` and `prefers-reduced-motion`.

### Step 5 — Check accessibility and performance

- Tab through the whole page with the keyboard — is the focus always visible?
- Run **Lighthouse** in Chrome DevTools; aim for 95+ in every category.
- Compress images (WebP/AVIF) and set `width`/`height` to avoid layout shift.

### Step 6 — Deploy

Push to GitHub, then deploy to **Netlify** (drag and drop, or connect the repo for automatic deploys). Optionally buy a domain.

## Tips & gotchas

> **Tip:** Write the content before the design. A beautiful site with "Lorem ipsum" isn't finished.

> **Gotcha:** Don't use `<div onclick>` for links or buttons, and don't remove focus outlines with `outline: none` without replacing them.

- Keep it to **one page** and one accent colour.
- Use a **real email link** (`mailto:`) or a form service (Netlify Forms) — avoid exposing a form that does nothing.
- Add a favicon, a `<title>` and a meta description — they show in browser tabs and search results.

## Stretch goals

- Add a small JavaScript enhancement: a theme toggle saved to `localStorage`.
- Animate sections in on scroll with `IntersectionObserver` (respecting reduced motion).
- Add Open Graph tags so links look good when shared.
- Rebuild it later in Vue and compare.

## Show it off

- Put the live link at the top of your CV and GitHub profile.
- Talking points: semantic HTML, mobile-first CSS, accessibility checks, Lighthouse scores, Git workflow.
