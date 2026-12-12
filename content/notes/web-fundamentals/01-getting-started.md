# Getting Started

> **Remember:** The **internet** is a global network of computers; the **web** is the set of pages and apps you reach over it with a **browser**. A **client** (the browser) sends a **request**, a **server** sends back a **response**, and they talk using **HTTP**.

## The internet vs the web

| | What it is |
|---|---|
| **Internet** | The network itself: millions of connected computers that can send data to each other |
| **Web** | One thing that runs on the internet: pages and apps linked by URLs and fetched over HTTP |

Email, online games and video calls also use the internet, but they aren't "the web".

## Clients and servers

- A **client** asks for something. Usually it's a browser, but it can also be a mobile app or another program.
- A **server** is a computer (or program) that waits for requests and answers them.
- The conversation is always **request → response**: the client asks, the server answers.

```text
Browser (client)                         Server
      │  GET /index.html  ───────────────►   │
      │  ◄──────────────  200 OK + HTML      │
```

## What a web page is made of

| Part | Job | Notes |
|---|---|---|
| **HTML** | Structure and content: headings, text, links, images | [HTML notes](/notes/html/getting-started) |
| **CSS** | Appearance: colours, layout, fonts | [CSS notes](/notes/css/getting-started) |
| **JavaScript** | Behaviour: reacting to clicks, loading data | [JavaScript notes](/notes/javascript/getting-started) |

The browser downloads these files and turns them into the page you see.

## Front end and back end

| | Runs on | Examples |
|---|---|---|
| **Front end** | The user's browser | HTML, CSS, JavaScript, Vue |
| **Back end** | The server | C#/.NET, Python, Node.js, databases |

A **full-stack** developer works on both. The two halves usually talk through an **API**: the front end requests data (often JSON) and the back end returns it.

## Key words

| Word | Meaning |
|---|---|
| **URL** | The address of something on the web: `https://example.com/about` |
| **Domain name** | The human-friendly name: `example.com` |
| **IP address** | The numeric address of a computer: `93.184.215.14` |
| **DNS** | The "phone book" that turns domain names into IP addresses |
| **HTTP / HTTPS** | The language browsers and servers speak (HTTPS is the encrypted version) |
| **Browser** | The program that fetches and shows web pages: Chrome, Firefox, Safari, Edge |
| **Hosting** | Running your site on a server so others can reach it |

## See it for yourself

1. Open any site and press **F12** (or right-click → **Inspect**) to open the browser's **DevTools**.
2. Go to the **Network** tab and reload the page.
3. Each row is one request: the HTML, then CSS, JavaScript, images and API calls. Click one to see its headers and response.

From the command line, `curl -i https://example.com` shows a raw HTTP response.

## How these notes are ordered

1. Addresses: [URLs & DNS](/notes/web-fundamentals/urls-and-dns) and [Networking Basics](/notes/web-fundamentals/networking-basics).
2. The full journey: [What Happens When You Visit a URL](/notes/web-fundamentals/what-happens-when-you-visit-a-url).
3. HTTP itself: requests, responses, headers, caching, cookies.
4. The browser: how it renders pages.
5. Building on top: APIs, CORS, rendering approaches, security and performance.

## Quick recap

- The internet is the network; the web is pages and apps on it.
- Clients send requests; servers send responses; they speak HTTP.
- HTML = structure, CSS = style, JavaScript = behaviour.
- Front end runs in the browser; back end runs on the server; APIs connect them.
- DevTools' Network tab shows every request a page makes.
