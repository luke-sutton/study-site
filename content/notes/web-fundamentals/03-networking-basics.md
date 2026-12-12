# Networking Basics

> **Remember:** Computers find each other by **IP address** and reach a specific program through a **port**. **TCP** delivers data reliably and in order; **UDP** is faster with no guarantees. **TLS** adds encryption on top, which is what turns HTTP into HTTPS.

## IP addresses

Every device on a network has an **IP address**:

- **IPv4**: four numbers, e.g. `192.168.1.10`. There are only about 4 billion, so they've run out.
- **IPv6**: longer, e.g. `2001:db8::1`. Plenty for everyone.
- **Private addresses** (`192.168.x.x`, `10.x.x.x`) are used inside home and office networks; a router shares one **public** address between them (NAT).
- `127.0.0.1` / `localhost` always means "this computer".

## Ports

An IP address finds the machine; a **port** finds the program on it.

| Port | Used by |
|---|---|
| 80 | HTTP |
| 443 | HTTPS |
| 22 | SSH |
| 5432 / 1433 | PostgreSQL / SQL Server |
| 5173, 3000, 5000 | Common local development servers |

`http://localhost:5173` means "the program listening on port 5173 on my own computer".

## TCP and UDP

| | TCP | UDP |
|---|---|---|
| Connection | Set up first with a handshake | None: just send |
| Reliable | Yes: lost packets are re-sent | No |
| Ordered | Yes | No |
| Speed | Slower to start | Faster |
| Used for | HTTP/1.1 and HTTP/2, email, SSH | DNS, video calls, games, HTTP/3 (via QUIC) |

TCP's **three-way handshake**: the client sends **SYN**, the server replies **SYN-ACK**, the client replies **ACK**. Now data can flow.

## The network layers (simplified)

| Layer | Example protocols | Job |
|---|---|---|
| Application | HTTP, DNS, SMTP, WebSocket | What apps say |
| Transport | **TCP** (reliable, ordered), **UDP** (fast, no guarantees) | Getting data between programs |
| Internet | IP | Routing packets between machines |
| Link | Ethernet, Wi-Fi | Local delivery |

## TLS and HTTPS

**TLS** (Transport Layer Security) wraps a connection so it's:

- **Encrypted**: nobody in between can read it.
- **Tamper-proof**: changes are detected.
- **Authenticated**: the server's **certificate**, signed by a trusted Certificate Authority, proves it really is `example.com`.

During the **TLS handshake**, the browser and server use public/private key cryptography to agree a shared secret key, then switch to fast symmetric encryption for the actual data. The padlock in the address bar means TLS is in use.

> **Tip:** Free certificates come from **Let's Encrypt**, and most hosts (Netlify, Azure, Vercel) set up HTTPS for you automatically.

## Latency and bandwidth

- **Latency**: how long one round trip takes (ms). Distance and the number of handshakes matter.
- **Bandwidth**: how much data per second.

Websites usually feel slow because of **latency** (many round trips), which is why CDNs and fewer requests help so much.

## Quick recap

- IP address = which machine; port = which program; `localhost` = this machine.
- TCP: reliable, ordered, handshake first. UDP: fast, no guarantees.
- Layers: application (HTTP) → transport (TCP/UDP) → internet (IP) → link.
- TLS gives encryption, integrity and authentication via certificates.
- Latency (round trips) is usually the bottleneck, not bandwidth.
