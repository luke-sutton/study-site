# Interview Questions

> **Remember:** Expect the classic **"what happens when you type a URL?"**, plus HTTP methods and status codes, caching, CORS, security attacks and performance.

### What happens when you type a URL and press Enter?
The browser parses the URL → **DNS** resolves the domain to an IP → a **TCP** connection (and **TLS** handshake for HTTPS) is made → an **HTTP request** is sent → the server responds → the browser parses HTML into the DOM, CSS into the CSSOM, runs JavaScript, then lays out and paints the page. → [What Happens When You Visit a URL](/notes/web-fundamentals/what-happens-when-you-visit-a-url)

### What's the difference between HTTP and HTTPS?
HTTPS is HTTP over **TLS**, which adds encryption, integrity and server authentication via certificates.

### Explain the HTTP methods and idempotency.
GET reads, POST creates, PUT replaces, PATCH partially updates, DELETE removes. **Idempotent** methods (GET, PUT, DELETE) have the same effect however many times they're repeated; POST isn't. → [HTTP Requests & Responses](/notes/web-fundamentals/http-requests-and-responses)

### 401 vs 403?
401 = **not authenticated** (who are you?). 403 = authenticated but **not allowed**.

### What do the status code ranges mean?
1xx informational, 2xx success, 3xx redirect, 4xx client error, 5xx server error.

### How does HTTP caching work?
`Cache-Control` sets rules (`max-age`, `no-cache` = revalidate, `no-store` = never store). `ETag` + `If-None-Match` let the server reply **304 Not Modified**.

### What is CORS?
The same-origin policy blocks scripts from reading responses from other origins. CORS lets a server opt in with `Access-Control-Allow-Origin`. Non-simple requests send an `OPTIONS` **preflight** first.

### Cookies vs localStorage vs sessionStorage?
Cookies are small and **sent with every request** (use `HttpOnly`, `Secure`, `SameSite`). `localStorage` persists; `sessionStorage` lasts for the tab. Neither storage API is sent to the server.

### What is XSS and how do you prevent it?
Injecting malicious scripts into a page. Prevent it by encoding output, avoiding `innerHTML` with user data, a Content Security Policy, and `HttpOnly` cookies. → [Web Security](/notes/web-fundamentals/web-security)

### What is CSRF and how do you prevent it?
Another site making the user's browser send an authenticated request to yours. Prevent it with `SameSite` cookies and anti-forgery tokens.

### How do you prevent SQL injection?
Parameterised queries (or an ORM), never string concatenation.

### What is the critical rendering path?
DOM + CSSOM → render tree → layout → paint → composite. CSS is render-blocking; plain scripts are parser-blocking, so use `defer`. → [How Browsers Work](/notes/web-fundamentals/how-browsers-work)

### What are Core Web Vitals?
**LCP** (loading, ≤ 2.5 s), **INP** (responsiveness, ≤ 200 ms) and **CLS** (visual stability, ≤ 0.1).

### How would you make a slow site faster?
Measure first (Lighthouse, DevTools), then: compress and minify, code-split and lazy-load, optimise images, cache with fingerprinted filenames, use a CDN, defer scripts and avoid long main-thread tasks.

### HTTP/1.1 vs HTTP/2 vs HTTP/3?
HTTP/2 adds binary framing and **multiplexing** over one connection; HTTP/3 runs over **QUIC** (UDP), avoiding TCP head-of-line blocking and speeding up connection setup.

## Quick recap

- URL → DNS → TCP/TLS → HTTP → render.
- Methods, idempotency, status codes, caching headers, CORS.
- XSS, CSRF, SQL injection defences; Core Web Vitals; performance checklist.
