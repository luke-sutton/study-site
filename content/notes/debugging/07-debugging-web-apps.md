# Debugging Web Apps

> **Remember:** A web app has two halves. Use the browser's **DevTools** for the front end (Console, Elements, Network, Sources) and the **server logs** for the back end. The **Network** tab connects them: it shows every request, its status code and the exact response.

## Which half is broken?

When a page doesn't work, the first job is to decide **where** the problem is:

```text
Browser (front end)  ──── request ────▶  Server (back end)  ──▶  Database
                     ◀─── response ────
```

Open DevTools (**F12**, or **Cmd + Option + I** on a Mac), go to the **Network** tab, repeat the action, and click the request:

| What you see | Where to look next |
|---|---|
| No request was sent | front end: the click handler, a JavaScript error in the Console |
| Status **4xx** (400, 401, 403, 404, 422) | the request is wrong: URL, method, body, login token |
| Status **5xx** (500, 502, 503) | the server failed: read the **server logs** |
| Status **200** but the wrong data | the server's logic or the database query |
| Status **200**, right data, wrong screen | front end: how the response is used or displayed |
| The request shows **(failed)** or **CORS error** | server not running, wrong address, or CORS settings |

## The DevTools tabs

| Tab | Use it to |
|---|---|
| **Console** | see JavaScript errors and your `console.log` output; run code against the live page |
| **Elements** (Inspector) | see the real HTML and CSS; edit styles live to test a fix |
| **Network** | see every request: URL, method, status, headers, request body, response and timing |
| **Sources** (Debugger) | set breakpoints in your JavaScript and step through it |
| **Application** (Storage) | look at cookies, `localStorage`, `sessionStorage` and service workers |

> **Tip:** In the Network tab, tick **Preserve log** so requests aren't cleared when the page navigates, and **Disable cache** to make sure you're loading the latest code.

## Common front-end problems

| Symptom | Likely cause |
|---|---|
| Your change doesn't appear | browser cache, the dev server isn't running, or you edited a different file |
| A button does nothing | an error in the Console, or the event handler isn't attached |
| Styles don't apply | a more specific CSS rule wins (check the crossed-out rules in Elements), or a typo in the selector |
| The page is blank | a JavaScript error stopped the app starting: check the Console first |
| Data shows as `undefined` | the response has a different shape than the code expects: compare it in the Network tab |
| `Unexpected token '<'` … `is not valid JSON` | the server sent an HTML page, not JSON (see below) |

## An HTML page where JSON was expected

This error comes from `res.json()` (or `JSON.parse`):

```text
SyntaxError: Unexpected token '<', "<!DOCTYPE "... is not valid JSON
```

The `<` is the first character of an **HTML page**. The code asked for JSON, but the server sent back a web page instead, usually because:

- the URL is wrong, and the server (or the dev server's SPA fallback) returned its 404 page or `index.html`;
- the server crashed and sent an HTML error page;
- you're not logged in, and you were redirected to a login page.

**How to debug it:** open the request in the **Network** tab and look at the **Response**: you'll see the HTML, and its status code usually tells you which of these it is. Then check `res.ok` (or the status) **before** calling `res.json()`, so the next failure gives a clear message.

## CORS errors

A **CORS** error appears when a page on one **origin** (for example `http://localhost:5173`) calls an API on a different origin (`http://localhost:3000`) and the API doesn't say that's allowed. The browser blocks the response, for security.

- The fix is on the **server**: it must send an `Access-Control-Allow-Origin` header for your site's origin. (Or, in development, use your dev server's proxy so both are on the same origin.)
- The request may still have **reached** the server. CORS stops the browser **reading** the response.

See [Web Fundamentals](/notes/web-fundamentals) for how CORS works.

## Debugging the server side

- **Read the server's logs** first: the terminal where the server runs, or your hosting provider's log viewer. A 500 error in the browser almost always has a stack trace in the server log.
- **Call the API directly** to cut the front end out: use `curl`, a REST client in your editor, or Postman.

```bash
curl -i http://localhost:3000/api/orders/1234      # -i shows the status and headers too
```

- **Check configuration:** environment variables, database connection strings and API keys are different in each environment, and a missing one is a common cause of "works on my machine".
- **Attach a debugger** to the server process, the same way as any other program (see [Using a Debugger](/notes/debugging/using-a-debugger)).

## Quick recap

- Network tab first: was the request sent, and what status came back?
- 4xx → the request is wrong; 5xx → read the server logs.
- Console for JavaScript errors, Elements for HTML/CSS, Sources for breakpoints.
- `Unexpected token '<'` from `res.json()` means an HTML page came back: check the URL and the status in the Network tab.
- CORS is fixed on the server (or with a dev proxy).
- Use `curl` to test the API without the front end.
