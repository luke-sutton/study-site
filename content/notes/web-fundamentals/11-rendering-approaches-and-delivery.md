# Rendering Approaches & Delivery

> **Remember:** Pages can be built on the server for each request (**SSR**), in the browser (**CSR**/SPA) or ahead of time at build time (**SSG**). **CDNs** serve files from near the user. **HTTP/2** multiplexes requests over one connection, and **HTTP/3** runs over QUIC.

## Rendering approaches

| Approach | How | Pros | Cons |
|---|---|---|---|
| **SSR** (server-side rendering) | Server sends full HTML per request | Fast first paint, SEO | Server work per request |
| **CSR** (client-side / SPA) | Server sends a JS app that renders in the browser | Rich interactivity | Slower first load, SEO harder |
| **SSG** (static site generation) | HTML built at build time | Very fast, cheap hosting (CDN) | Rebuild to change content |
| **Hydration** | SSR HTML + JS takes over in browser | Best of both | Complexity |

> **Note:** This study site is a CSR single-page app built by Vite — Netlify just serves static files.

### Which to choose?

| Site | Good fit |
|---|---|
| Blog, docs, marketing pages | SSG |
| Logged-in dashboard, app-like tools | CSR (SPA) |
| Shop or news site needing SEO and fresh data | SSR (or SSG + revalidation) |

Frameworks such as **Nuxt** (Vue) and **Next.js** (React) can mix approaches per page.

## CDNs

A **Content Delivery Network** caches your static files on servers around the world, so users download from somewhere close. Lower latency and less load on your origin server.

## HTTP versions

| Version | Key idea |
|---|---|
| HTTP/1.1 | Text-based; one request at a time per connection (keep-alive reuses connections) |
| HTTP/2 | Binary, **multiplexing** many requests over one connection, header compression |
| HTTP/3 | Runs over **QUIC** (UDP) — faster setup, no head-of-line blocking at TCP level |

## Quick recap

- SSR = HTML per request; CSR = JavaScript renders in the browser; SSG = HTML at build time.
- Hydration makes server-rendered HTML interactive.
- CDNs cache static files close to users.
- HTTP/2 multiplexes; HTTP/3 uses QUIC over UDP.
