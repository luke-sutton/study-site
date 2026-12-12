# What Happens When You Visit a URL

> **Remember:** You type a URL → DNS finds the IP → a TCP (and TLS) connection is made → the browser sends an HTTP request → the server sends a response → the browser renders it.

This is the classic interview question. It ties together the last two pages and introduces the next ones.

## The steps

1. **Parse the URL** — `https://shop.example.com:443/products?id=5#reviews`
2. **DNS lookup** — turn `shop.example.com` into an IP address (browser cache → OS cache → resolver → root → TLD → authoritative server).
3. **TCP connection** — a three-way handshake: SYN → SYN-ACK → ACK.
4. **TLS handshake** (for HTTPS) — agree on encryption, verify the server's certificate.
5. **HTTP request** — `GET /products?id=5` with headers.
6. **Server processing** — load balancer → web server → app → database…
7. **HTTP response** — status, headers, body (HTML).
8. **Rendering** — the browser parses HTML, fetches CSS/JS/images, and paints the page.

## Each step in a little more detail

| Step | What to say | Read more |
|---|---|---|
| Parse the URL | The browser checks it's a URL (not a search) and works out scheme, host and path | [URLs & DNS](/notes/web-fundamentals/urls-and-dns) |
| DNS | Caches first, then a resolver walks root → TLD → authoritative server | [URLs & DNS](/notes/web-fundamentals/urls-and-dns) |
| TCP + TLS | Handshakes to open a reliable, encrypted connection to port 443 | [Networking Basics](/notes/web-fundamentals/networking-basics) |
| HTTP request | `GET /path` with headers such as `Host`, `Accept`, `Cookie` | [HTTP Requests & Responses](/notes/web-fundamentals/http-requests-and-responses) |
| Server | Load balancer → web server → application code → database → builds a response | [Architecture](/notes/architecture/getting-started) |
| HTTP response | Status code, headers (caching, cookies), HTML body | [HTTP Headers & Caching](/notes/web-fundamentals/http-headers-and-caching) |
| Render | HTML → DOM, CSS → CSSOM, run JavaScript, layout, paint | [How Browsers Work](/notes/web-fundamentals/how-browsers-work) |
| More requests | The HTML references CSS, JS, images and fonts, each a new request (often from a CDN) | [Web Performance](/notes/web-fundamentals/web-performance) |

## Things that make it faster

- **Caching** at every level: DNS answers, connections (keep-alive), files (`Cache-Control`).
- **Reusing connections**: HTTP/2 sends many requests over one connection.
- **CDNs**: serve files from a server near the user.

## Quick recap

- URL → DNS → TCP → TLS → HTTP request → server work → response → render → more requests.
- Every step can be cached or sped up.
- Be ready to go one level deeper on any step in an interview.
