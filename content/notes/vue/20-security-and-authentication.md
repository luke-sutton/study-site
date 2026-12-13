# Security & Authentication

> **Remember:** A Vue app runs on the **user's device**, so it can't keep secrets and anything it checks can be bypassed. The **server** must enforce authentication and authorization. On the client: avoid `v-html` with user content, store tokens carefully, and use route guards for **user experience**, not security.

## What the front end can and can't do

| Front end can | Front end can't |
|---|---|
| Hide buttons and pages the user isn't allowed to use | **Enforce** permissions — the API must check every request |
| Validate forms for a better experience | Replace server-side validation |
| Store a session cookie or token | Keep an API key or client secret hidden |

> **Warning:** Every `VITE_` environment variable is **bundled into the JavaScript** and visible to anyone. Never put secrets in front-end env files.

## XSS in Vue

Vue **escapes** everything in `{{ }}` and bound attributes automatically. The danger zones:

| Risky | Why | Safer alternative |
|---|---|---|
| `v-html="userContent"` | Renders raw HTML — scripts can run | Render text with `{{ }}`, or sanitise with **DOMPurify** first |
| `:href="userUrl"` | `javascript:` URLs run code | Only allow `http(s):` URLs |
| Building templates from user strings | Template injection | Never compile user input as a template |
| `innerHTML` in custom code | Same as `v-html` | `textContent` |

```ts
import DOMPurify from 'dompurify'
const safeHtml = computed(() => DOMPurify.sanitize(props.markdownHtml))
```

A **Content Security Policy** header on the server limits where scripts can load from — the strongest XSS backstop.

## Authentication approaches for SPAs

| Approach | How it works | Pros | Cons |
|---|---|---|---|
| **Cookie session** (same site as the API) | Server sets an `HttpOnly`, `Secure`, `SameSite` cookie on login; browser sends it automatically | JavaScript can't read the cookie → XSS can't steal it | Needs CSRF protection; API must be same-site |
| **Backend for Frontend (BFF)** | A small server handles OIDC and keeps tokens server-side; the SPA uses a cookie | Most secure option for SPAs | Extra server component |
| **Tokens in memory** (OIDC + PKCE) | SPA gets an access token from an identity provider, keeps it in memory, sends it as `Authorization: Bearer` | Works across domains and with any API | Tokens readable by any injected script; refresh handling is complex |
| Tokens in `localStorage` | Persists across reloads | Simple | **Any XSS can steal the token** — avoid for sensitive apps |

### OIDC login with PKCE

SPAs use the **Authorization Code flow with PKCE** (never the old implicit flow). Libraries such as `oidc-client-ts` or a provider's SDK (Auth0, MSAL for Microsoft Entra ID) handle the redirects, token storage and silent refresh.

## An auth store with Pinia

```ts
// stores/auth.ts
export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const isLoggedIn = computed(() => user.value !== null)

  async function login(email: string, password: string) {
    await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) })
    user.value = await api<User>('/api/auth/me')     // the cookie is now set
  }
  async function logout() {
    await api('/api/auth/logout', { method: 'POST' })
    user.value = null
  }
  async function loadUser() {
    user.value = await api<User>('/api/auth/me').catch(() => null)
  }
  return { user, isLoggedIn, login, logout, loadUser }
})
```

## Route guards

```ts
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (auth.user === null) await auth.loadUser()

  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.meta.roles && !to.meta.roles.some((r) => auth.user?.roles.includes(r))) {
    return { name: 'forbidden' }
  }
})
```

After login, redirect to `redirect` **only if it's a local path** (starts with `/`, not `//`) to avoid open redirects.

> **Remember:** Guards stop users from **seeing** pages. They don't protect data — the API must return 401/403 itself.

## Handling 401 and 403 globally

```ts
// in the api() helper
if (res.status === 401) {
  useAuthStore().user = null
  router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
}
```

## CSRF with cookie auth

If the API uses cookies, protect state-changing requests: `SameSite=Lax/Strict` cookies plus an **anti-forgery token** (e.g. ASP.NET Core's antiforgery sent in a header like `X-XSRF-TOKEN`).

## Other essentials

- Serve the app over **HTTPS** only.
- Keep dependencies updated (`npm audit`, Dependabot) — supply-chain attacks target npm packages.
- Don't log tokens or personal data to the console.
- Clear user data from stores (and caches) on logout.

## Quick recap

- The server enforces security; the client improves UX.
- `{{ }}` is safe; `v-html` with user content isn't — sanitise with DOMPurify; CSP as a backstop.
- Prefer `HttpOnly` cookies or a BFF; avoid tokens in `localStorage`; OIDC with PKCE for SPAs.
- Route guards + a Pinia auth store; handle 401/403 centrally; validate redirect targets.
- `VITE_` variables are public — no secrets.
