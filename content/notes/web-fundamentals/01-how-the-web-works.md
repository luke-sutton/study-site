# How the Web Works

> **Remember:** You type a URL → DNS finds the IP → a TCP (and TLS) connection is made → the browser sends an HTTP request → the server sends a response → the browser renders it.

## What happens when you visit a URL

1. **Parse the URL** — `https://shop.example.com:443/products?id=5#reviews`
2. **DNS lookup** — turn `shop.example.com` into an IP address (browser cache → OS cache → resolver → root → TLD → authoritative server).
3. **TCP connection** — a three-way handshake: SYN → SYN-ACK → ACK.
4. **TLS handshake** (for HTTPS) — agree on encryption, verify the server's certificate.
5. **HTTP request** — `GET /products?id=5` with headers.
6. **Server processing** — load balancer → web server → app → database…
7. **HTTP response** — status, headers, body (HTML).
8. **Rendering** — the browser parses HTML, fetches CSS/JS/images, and paints the page.

## Anatomy of a URL

```text
https://user@shop.example.com:443/products/list?sort=price&page=2#top
└─┬─┘   └┬─┘ └──────┬───────┘└┬┘└─────┬──────┘└───────┬────────┘└┬┘
scheme  user      host       port    path            query     fragment
```

- **Origin** = scheme + host + port. Used for security rules (same-origin policy, CORS).
- The **fragment** (`#top`) is never sent to the server.

## DNS record types

| Record | Purpose |
|---|---|
| `A` | Name → IPv4 address |
| `AAAA` | Name → IPv6 address |
| `CNAME` | Alias to another name |
| `MX` | Mail servers |
| `TXT` | Arbitrary text (domain verification, SPF) |
| `NS` | Which name servers are authoritative |

Records have a **TTL** (time to live) saying how long they can be cached.

## The network layers (simplified)

| Layer | Example protocols | Job |
|---|---|---|
| Application | HTTP, DNS, SMTP, WebSocket | What apps say |
| Transport | **TCP** (reliable, ordered), **UDP** (fast, no guarantees) | Getting data between programs |
| Internet | IP | Routing packets between machines |
| Link | Ethernet, Wi-Fi | Local delivery |

## HTTP versions

| Version | Key idea |
|---|---|
| HTTP/1.1 | Text-based; one request at a time per connection (keep-alive reuses connections) |
| HTTP/2 | Binary, **multiplexing** many requests over one connection, header compression |
| HTTP/3 | Runs over **QUIC** (UDP) — faster setup, no head-of-line blocking at TCP level |

## Client-server, statelessness and cookies

HTTP is **stateless** — each request stands alone. To remember users, servers use:

- **Cookies** — the server sets `Set-Cookie`; the browser sends `Cookie` back on later requests.
- **Tokens** — e.g. a JWT in an `Authorization: Bearer ...` header.

```http
Set-Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax; Max-Age=3600; Path=/
```

| Cookie flag | Effect |
|---|---|
| `HttpOnly` | JavaScript can't read it (protects against XSS theft) |
| `Secure` | Only sent over HTTPS |
| `SameSite=Strict/Lax/None` | Controls sending on cross-site requests (CSRF protection) |
| `Max-Age` / `Expires` | Lifetime; without them it's a session cookie |

## Rendering approaches

| Approach | How | Pros | Cons |
|---|---|---|---|
| **SSR** (server-side rendering) | Server sends full HTML per request | Fast first paint, SEO | Server work per request |
| **CSR** (client-side / SPA) | Server sends a JS app that renders in the browser | Rich interactivity | Slower first load, SEO harder |
| **SSG** (static site generation) | HTML built at build time | Very fast, cheap hosting (CDN) | Rebuild to change content |
| **Hydration** | SSR HTML + JS takes over in browser | Best of both | Complexity |

> **Note:** This study site is a CSR single-page app built by Vite — Netlify just serves static files.

## CDNs

A **Content Delivery Network** caches your static files on servers around the world, so users download from somewhere close. Lower latency and less load on your origin server.

## Quick recap

- URL → DNS → TCP → TLS → HTTP request → response → render.
- Origin = scheme + host + port.
- HTTP is stateless; cookies/tokens add state. Know `HttpOnly`, `Secure`, `SameSite`.
- HTTP/2 multiplexes; HTTP/3 uses QUIC over UDP.
