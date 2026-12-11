---
level: 3
time: 4–6 weekends
stack: Vue, TypeScript, .NET API, PostgreSQL, authentication, image uploads
summary: A full-stack recipe site with accounts, image uploads, search, ratings and favourites — Vue front end, .NET API, Postgres database.
---
# Recipe Sharing Platform

> **Remember:** Your first full-stack app connects everything: a **Vue SPA**, a **.NET API**, a **database**, **authentication** and **file uploads**. The hard parts are the seams between them — CORS, auth cookies or tokens, validation in both places, and deployment.

## Overview

Users sign up, post recipes with ingredients, steps and photos, search and filter recipes, rate them, and save favourites. Visitors can browse without an account.

**User stories**

- As a visitor, I can search recipes by name, ingredient or tag and filter by cooking time.
- As a member, I can create, edit and delete **my own** recipes with a photo.
- As a member, I can rate a recipe once and save favourites.
- As a member, I can't edit someone else's recipe — even by calling the API directly.

## What you'll learn

- Vue API calls and loading states — [APIs & Real-time (Vue)](/notes/vue/apis-and-real-time)
- SPA authentication — [Security & Authentication (Vue)](/notes/vue/security-and-authentication)
- API authentication and authorization — [Security & Authentication (.NET)](/notes/dotnet/security-and-authentication)
- Postgres features: arrays, full-text search, indexes — [Types, JSON & Arrays](/notes/postgres/types-json-arrays), [Indexes & Performance](/notes/postgres/indexes-and-performance)
- Deploying both halves — [Deployment & DevOps (.NET)](/notes/dotnet/deployment-and-devops), [Deployment & DevOps (Vue)](/notes/vue/deployment-and-devops)

## Core features

- [ ] Register, log in, log out (ASP.NET Core Identity with cookie auth)
- [ ] Recipe CRUD with ownership checks on the server
- [ ] Ingredients and ordered steps
- [ ] Image upload with size/type validation and resized thumbnails
- [ ] Search (full-text) + filters (tags, max time) + paging
- [ ] Ratings (one per user per recipe) and average rating
- [ ] Favourites
- [ ] Form validation on client **and** server; server errors shown next to fields

## Step-by-step plan

### Step 1 — Architecture decisions

```text
Vue SPA (Vite)  ──HTTPS──▶  .NET API  ──▶  PostgreSQL
                                  └──▶  Blob storage / disk for images
```

- **Auth:** host the SPA and API on the **same site** (or serve the SPA from the API's `wwwroot`) and use Identity's **cookie** auth — simplest and safest. Add CSRF protection for state-changing requests.
- **Images:** store files in blob storage (Azure Blob / S3) or a folder; store only the **path** in the database.

### Step 2 — Data model

```text
Users (Identity)
Recipes(Id, AuthorId → Users, Title, Description, Minutes, Servings, Tags TEXT[], ImagePath, CreatedAt, SearchVector TSVECTOR)
Ingredients(Id, RecipeId, Position, Quantity, Unit, Name)
Steps(Id, RecipeId, Position, Text)
Ratings(RecipeId, UserId, Stars 1–5)  PK (RecipeId, UserId)
Favourites(RecipeId, UserId)          PK (RecipeId, UserId)
```

Composite primary keys enforce "one rating per user" in the database.

### Step 3 — API first

Build and test endpoints with `.http` files before the UI: recipes CRUD, search, ratings, favourites, `/api/auth/me`. Check ownership in handlers: `if (recipe.AuthorId != userId) return TypedResults.Forbid();`

### Step 4 — Search

Add a generated `tsvector` column over title, description and ingredients, a GIN index, and query with `websearch_to_tsquery`. Paginate results.

### Step 5 — Image uploads

Accept `IFormFile`, check size (e.g. ≤ 5 MB) and **content type and file signature**, generate a new random file name (never trust the uploaded name), resize with ImageSharp, save, store the path.

### Step 6 — Vue front end

Routes: `/`, `/recipes/:id`, `/recipes/new`, `/recipes/:id/edit`, `/login`, `/me/favourites`. An `api/` module, a Pinia `auth` store, route guards for "requires login", and composables for loading recipes. Handle loading, error, empty and success states everywhere.

### Step 7 — Test and deploy

API integration tests (including "can't edit someone else's recipe"), component tests for the recipe form, one Playwright journey (sign up → create recipe → search for it). Deploy with Docker or Azure App Service + managed Postgres.

## Tips & gotchas

> **Gotcha:** Hiding the Edit button isn't security. The **API** must check ownership on every update and delete — test it by calling the endpoint as another user.

> **Tip:** Get the API → database → UI flow working for **one feature end to end** (e.g. create and view a recipe) before building everything else.

- Configure CORS only if the SPA is on a different origin — and then list exact origins.
- Return validation errors as ProblemDetails and map them to form fields in Vue.
- Never serve uploaded files from a path users can control (path traversal).

## Stretch goals

- Comments with moderation.
- Shopping list generated from several recipes (combining quantities).
- Social login with OpenID Connect.
- Server-side rendering or prerendering for SEO.

## Show it off

- Talking points: auth design choice (cookies vs tokens), ownership checks, upload security, full-text search, how the front end handles API errors.
