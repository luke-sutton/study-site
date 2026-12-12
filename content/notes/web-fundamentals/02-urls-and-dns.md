# URLs & DNS

> **Remember:** A URL is made of a **scheme**, **host**, optional **port**, **path**, **query** and **fragment**. The **origin** is scheme + host + port. **DNS** turns the host name into an IP address, with results cached for their **TTL**.

## Anatomy of a URL

```text
https://user@shop.example.com:443/products/list?sort=price&page=2#top
└─┬─┘   └┬─┘ └──────┬───────┘└┬┘└─────┬──────┘└───────┬────────┘└┬┘
scheme  user      host       port    path            query     fragment
```

- **Origin** = scheme + host + port. Used for security rules (same-origin policy, CORS).
- The **fragment** (`#top`) is never sent to the server.

| Part | Example | Notes |
|---|---|---|
| Scheme | `https` | The protocol. Always use `https` |
| Host | `shop.example.com` | Domain name (or an IP address) |
| Port | `443` | Optional: 443 is the default for HTTPS, 80 for HTTP |
| Path | `/products/list` | Which resource on the server |
| Query string | `?sort=price&page=2` | `key=value` pairs separated by `&` |
| Fragment | `#top` | A place within the page; handled by the browser only |

### Encoding special characters

URLs can only contain certain characters. Others are **percent-encoded**: a space becomes `%20` and `&` inside a value becomes `%26`. In JavaScript, use `encodeURIComponent(value)` or `URLSearchParams` to build query strings safely.

### Absolute and relative URLs

| URL | Meaning on `https://example.com/blog/post-1` |
|---|---|
| `https://other.com/x` | Absolute: exactly this address |
| `/about` | Root-relative: `https://example.com/about` |
| `post-2` | Relative: `https://example.com/blog/post-2` |
| `../img/logo.png` | Up one folder: `https://example.com/img/logo.png` |

## Domain names

```text
shop.example.co.uk
└─┬┘ └──┬──┘ └─┬─┘
 sub   name   top-level domain (TLD)
```

You rent a domain from a **registrar** and point it at your hosting using DNS records.

## How DNS works

When the browser needs the IP address for `shop.example.com`:

1. Check the **browser cache**, then the **operating system cache**.
2. Ask a **recursive resolver** (usually your ISP's, or a public one like `1.1.1.1` or `8.8.8.8`).
3. If the resolver doesn't know, it asks a **root server**, which points to the `.com` **TLD server**, which points to the domain's **authoritative name server**.
4. The authoritative server answers with the IP address. Everyone along the way caches it for the record's TTL.

```bash
nslookup example.com      # or: dig example.com
```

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

> **Tip:** Lower a record's TTL a day before you move a site to a new server, so the change spreads quickly.

## Quick recap

- URL = scheme + host + port + path + query + fragment; the fragment never reaches the server.
- Origin = scheme + host + port; it's the unit of browser security.
- Percent-encode special characters; `encodeURIComponent` / `URLSearchParams` help.
- DNS: caches → resolver → root → TLD → authoritative; answers cached for the TTL.
- `A`/`AAAA` point to IPs, `CNAME` is an alias, `MX` handles mail.
