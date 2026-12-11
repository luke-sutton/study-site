# Passwords & Authentication

> **Remember:** **Authentication** answers "who are you?". Store passwords only as a **salted, slow hash** (Argon2, bcrypt, scrypt or PBKDF2), never encrypted or in plain text. Limit login attempts, offer **multi-factor authentication**, keep sessions in **`HttpOnly`, `Secure`, `SameSite`** cookies, and prefer a proven library or identity provider over building it yourself.

## Authentication vs authorisation

| | Authentication (AuthN) | Authorisation (AuthZ) |
|---|---|---|
| Question | **Who** are you? | **What** are you allowed to do? |
| Example | Logging in with email and password | Only the order's owner can cancel it |
| Fails with | **401** Unauthorized (really "unauthenticated") | **403** Forbidden |

This page is about authentication. The next, [Authorisation & Access Control](/notes/security/authorisation-and-access-control), is about permissions.

## Storing passwords

Your database **will** leak one day: a backup left public, a SQL injection, an insider. What matters is what the attacker can do with it.

| Storage | When the database leaks… |
|---|---|
| Plain text | Every password is readable immediately. People reuse passwords, so their email and bank are at risk too |
| Encrypted | The key is usually on the same server, so the attacker decrypts them all |
| Fast hash (MD5, SHA-256) | A graphics card tries **billions** of guesses a second; common passwords fall in minutes |
| Fast hash + salt | Each password must be attacked separately, but guesses are still very fast |
| **Slow hash + salt** (Argon2, bcrypt, scrypt, PBKDF2) | Each guess is deliberately expensive; strong passwords stay safe |

- A **hash** is one-way: you can't turn it back into the password. To log in, you hash what the user typed and compare.
- A **salt** is random data added to each password before hashing, stored next to the hash. Two people with the password `Summer2026!` get different hashes, so one guess can't crack both, and pre-computed tables of hashes ("rainbow tables") are useless.
- A **slow** hash takes, say, 100 ms. That's nothing for one login, but it turns billions of guesses a second into thousands.

### Hashing a password

Each language has a safe option built in. The numbered comments show the same four steps:

```js
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

function hashPassword(password) {
  const salt = randomBytes(16)                          // 1. a new random salt per password
  const hash = scryptSync(password, salt, 64)           // 2. a slow, memory-hard hash
  return `${salt.toString('hex')}:${hash.toString('hex')}` // 3. store the salt with the hash
}

function verifyPassword(password, stored) {
  const [saltHex, hashHex] = stored.split(':')
  const hash = scryptSync(password, Buffer.from(saltHex, 'hex'), 64)
  return timingSafeEqual(hash, Buffer.from(hashHex, 'hex'))   // 4. constant-time comparison
}

const stored = hashPassword('correct horse battery staple')
console.log(verifyPassword('correct horse battery staple', stored)) // true
console.log(verifyPassword('Password1!', stored))                   // false
console.log(hashPassword('same') === hashPassword('same'))          // false: different salts
```

```python
import hashlib
import hmac
import os


def hash_password(password):
    salt = os.urandom(16)                                                   # 1. a new random salt per password
    hashed = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)  # 2. a slow, memory-hard hash
    return f"{salt.hex()}:{hashed.hex()}"                                   # 3. store the salt with the hash


def verify_password(password, stored):
    salt_hex, hash_hex = stored.split(":")
    hashed = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt_hex), n=2**14, r=8, p=1)
    return hmac.compare_digest(hashed, bytes.fromhex(hash_hex))             # 4. constant-time comparison


stored = hash_password("correct horse battery staple")
print(verify_password("correct horse battery staple", stored))  # True
print(verify_password("Password1!", stored))                    # False
print(hash_password("same") == hash_password("same"))           # False: different salts
```

```csharp
using System.Security.Cryptography;

static string HashPassword(string password)
{
    byte[] salt = RandomNumberGenerator.GetBytes(16);                     // 1. a new random salt per password
    byte[] hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 600_000,      // 2. a slow hash (many iterations)
        HashAlgorithmName.SHA256, 32);
    return $"{Convert.ToHexString(salt)}:{Convert.ToHexString(hash)}";    // 3. store the salt with the hash
}

static bool VerifyPassword(string password, string stored)
{
    string[] parts = stored.Split(':');
    byte[] salt = Convert.FromHexString(parts[0]);
    byte[] hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, 600_000, HashAlgorithmName.SHA256, 32);
    return CryptographicOperations.FixedTimeEquals(hash, Convert.FromHexString(parts[1])); // 4. constant-time comparison
}

string stored = HashPassword("correct horse battery staple");
Console.WriteLine(VerifyPassword("correct horse battery staple", stored)); // True
Console.WriteLine(VerifyPassword("Password1!", stored));                   // False
Console.WriteLine(HashPassword("same") == HashPassword("same"));           // False: different salts
```

Step 4 uses a **constant-time** comparison. A normal `==` stops at the first different byte, and an attacker measuring tiny timing differences could learn about the hash.

> **Tip:** In a real app, use your framework's tested helper instead of writing this yourself: ASP.NET Core Identity's `PasswordHasher`, Django's built-in auth, or the `argon2`/`bcrypt` packages for Node and Python. They also store the algorithm settings, so you can make hashing slower in future and upgrade old hashes when users next log in.

## Password rules that help

Modern guidance (such as NIST's) has moved away from annoying rules that don't help:

| Do | Don't |
|---|---|
| Require a **minimum length** (at least 8; 12–15+ is better) | Force a mix of symbols, numbers and capitals |
| Allow long passphrases (64+ characters) and any characters, including spaces | Set a low maximum length |
| **Check new passwords against lists of breached passwords** | Force regular password changes for no reason |
| Allow paste, so password managers work | Use security questions ("mother's maiden name") |

## Stopping guessing attacks

| Attack | What it is | Defence |
|---|---|---|
| **Brute force** | Try many passwords on one account | Rate limit and slow down after failures; temporary lockout |
| **Credential stuffing** | Try email/password pairs leaked from **other** sites | MFA; breached-password checks; detect many accounts failing from one source |
| **Password spraying** | Try one common password on **many** accounts | Rate limit per IP and overall; monitoring |
| **User enumeration** | Learn which emails have accounts | Same message for "wrong email" and "wrong password": *"Email or password is incorrect"* |

## Multi-factor authentication (MFA)

MFA asks for something **extra** besides the password, so a stolen password alone isn't enough:

| Factor | Example | Strength |
|---|---|---|
| Something you **know** | Password, PIN | Can be phished or reused |
| Something you **have** | Authenticator app code (TOTP), security key, passkey | Strong; passkeys and keys can't be phished |
| Something you **are** | Fingerprint, face (usually unlocking a device or passkey) | Convenient |

SMS codes are better than nothing but can be intercepted or moved to another SIM. **Passkeys** (WebAuthn) replace the password with a key stored on the user's device, and are the strongest option for most apps.

## Sessions and cookies

After login, the server must remember who you are on the next request. Two common ways:

| | Session cookie | Token (often a JWT) |
|---|---|---|
| What the browser holds | A random session ID | A signed token containing the user's details |
| Where the state lives | On the server (database, Redis) | Inside the token itself |
| Logging out | Delete the session on the server; instant | Hard: the token is valid until it expires (keep it short) |
| Good for | Websites and SPAs on the same site | APIs called by mobile apps and other services |

Whichever you use in a browser, keep it in a cookie with these flags:

```http
Set-Cookie: session=7f3a…; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=3600
```

| Flag | Protects against |
|---|---|
| `HttpOnly` | JavaScript can't read it, so an XSS attack can't steal it |
| `Secure` | Only sent over HTTPS |
| `SameSite=Lax` (or `Strict`) | Not sent on most cross-site requests, which blocks most CSRF (see [XSS & CSRF](/notes/security/xss-and-csrf)) |
| `Max-Age` / expiry | Limits how long a stolen cookie is useful |

Also:

- Create a **new session ID at login** (otherwise an attacker who planted an ID before login shares the session: **session fixation**).
- Expire sessions after inactivity, and **delete them on the server** at logout.
- Never put session IDs or tokens in URLs; they end up in logs and browser history.

## JWT pitfalls

**JSON Web Tokens** are signed, not encrypted: anyone can **read** the contents (paste one into a decoder), but can't **change** them without the signing key.

- Don't put secrets or personal data in a JWT.
- Always **verify the signature** and the expiry, issuer and audience; reject the `none` algorithm.
- Keep access tokens **short-lived** (minutes), with a refresh token to get new ones.
- In a browser, avoid `localStorage` for tokens, because any XSS can read it. Prefer `HttpOnly` cookies, or keep tokens in memory (see [Vue Security & Authentication](/notes/vue/security-and-authentication)).

## Password reset

A reset flow is a second way to log in, so it needs the same care:

1. The user enters their email. Always reply "If that email has an account, we've sent a link", whether or not it exists.
2. Generate a **long, random, single-use** token; store only its **hash**, with a short expiry (for example 30 minutes).
3. The link goes to the user's email. When used, check the token, let them set a new password, then **invalidate the token and the user's other sessions**.

## Don't build it yourself

Authentication has many small details, and each one is a chance to get it wrong. Prefer:

- your framework's built-in system (ASP.NET Core Identity, Django auth, Laravel, Devise), or
- an **identity provider** using **OpenID Connect**: Microsoft Entra ID, Auth0, Okta, Keycloak, Google. Users log in on the provider's page, which handles passwords, MFA and lockouts for you.

## Quick recap

- Authentication = who you are (401); authorisation = what you may do (403).
- Store passwords as **salted, slow hashes** (Argon2, bcrypt, scrypt, PBKDF2), compared in constant time. Never plain text, encrypted, or a fast hash.
- Long passwords, breach checks and paste allowed; no forced complexity or regular changes.
- Rate limiting, lockouts, same error message for wrong email or password, and MFA (ideally passkeys).
- Session cookies with `HttpOnly`, `Secure`, `SameSite`; new session ID at login; server-side logout.
- JWTs are readable: verify them, keep them short-lived, and keep them out of `localStorage`.
- Use a proven library or identity provider.
