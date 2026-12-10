# Hosting Options

> **Remember:** Choose hosting by what you're deploying. **Static hosting** (Netlify, Vercel, GitHub Pages) is ideal for front ends. A **platform as a service** (Render, Railway, Azure App Service, Heroku) runs your back end without managing servers. **Containers**, **serverless functions** and **virtual machines** give more control for more work. Then point a **domain** at it and use **HTTPS**.

## The main options

| Option | You provide | The provider handles | Good for | Examples |
|---|---|---|---|---|
| **Static hosting** | a folder of HTML/CSS/JS | servers, CDN, HTTPS | front ends, docs, marketing sites | Netlify, Vercel, GitHub Pages, Cloudflare Pages |
| **Platform as a service (PaaS)** | your code (or a container) | servers, scaling, HTTPS, logs | most web apps and APIs | Render, Railway, Fly.io, Azure App Service, Heroku |
| **Containers** | a container image | running and scaling containers | apps with several services | AWS ECS / Fargate, Google Cloud Run, Azure Container Apps, Kubernetes |
| **Serverless functions** | individual functions | everything; you pay per request | APIs with spiky traffic, background jobs | AWS Lambda, Azure Functions, Netlify / Vercel Functions |
| **Virtual machine (VM)** | the whole server setup | the hardware | full control, unusual needs | AWS EC2, DigitalOcean Droplets, Azure VMs |

Moving down the table gives you **more control** and **more to look after**. For learning and most small projects, static hosting plus a PaaS (or serverless functions) is plenty.

## Databases

Run your database as a **managed service** rather than on your own server: backups, updates and failover are handled for you.

| Type | Managed examples |
|---|---|
| PostgreSQL | Neon, Supabase, AWS RDS, Azure Database for PostgreSQL |
| SQL Server | Azure SQL Database, AWS RDS for SQL Server |
| Others | MongoDB Atlas, Upstash Redis, PlanetScale (MySQL) |

## Domains, DNS and HTTPS

1. **Buy a domain** from a registrar (Namecheap, Cloudflare, GoDaddy…).
2. **Point it at your host** with DNS records. The host tells you which:

   | Record | Points | Example |
   |---|---|---|
   | `A` | a name to an IPv4 address | `example.com → 203.0.113.10` |
   | `AAAA` | a name to an IPv6 address | |
   | `CNAME` | a name to another name | `www.example.com → my-app.netlify.app` |

3. **Turn on HTTPS.** Most hosts issue a free certificate automatically (usually from Let's Encrypt) once DNS points at them.

DNS changes can take minutes to hours to spread. See [Web Fundamentals](/notes/web-fundamentals) for how DNS works.

## Single-page apps need a fallback

A Vue or React app handles its own routes (`/notes/javascript`) in the browser. If someone loads that URL directly, the server must send back `index.html` instead of a 404. On Netlify that's a `_redirects` file containing `/* /index.html 200` (this site uses exactly that); other hosts have an equivalent "rewrite" setting. See [Vue deployment](/notes/vue/deployment-and-devops).

## Choosing

| If you're deploying… | Start with |
|---|---|
| a front end only (Vue, React, a static site) | Netlify, Vercel or GitHub Pages |
| a front end plus a small API | static hosting + serverless functions, or a PaaS |
| an API with a database | a PaaS + a managed database |
| several services that talk to each other | containers on a managed platform |
| something with special requirements | a VM, if you're ready to manage it |

> **Tip:** Check the free tier's limits and how the bill grows. Set a **spending alert** on any cloud account the day you create it.

## Quick recap

- Static hosting for front ends; PaaS for back ends; containers, serverless or VMs for more control.
- Use a managed database.
- Domain → DNS (`A` / `CNAME`) → automatic HTTPS.
- Single-page apps need an `index.html` fallback for their routes.
