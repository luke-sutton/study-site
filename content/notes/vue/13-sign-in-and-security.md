# Sign-in & Security

> **Remember:** A Vue app runs on the **user's device**, so it can't keep secrets and anything it checks can be bypassed: the **API** must enforce sign-in and permissions. In the app, keep the signed-in user in a Pinia store, protect pages with a route guard (for user experience), handle 401 in one place, prefer `HttpOnly` cookies or a BFF over tokens in `localStorage`, and never use `v-html` with user content unless it's sanitised.

## Cheat sheet

| I want to… | Do this |
|---|---|
| Decide how users sign in | Cookie session (same site), a BFF, or OIDC + PKCE with a library (table below) |
| Sign in with Microsoft, Google, Auth0… | OIDC **Authorization Code + PKCE** via `oidc-client-ts`, MSAL or the provider's SDK |
| Know who's signed in | A Pinia `auth` store: `user`, `isSignedIn`, `signIn()`, `signOut()`, `loadUser()` |
| Protect pages | `meta: { requiresAuth: true }` + `router.beforeEach` (see below) |
| Pages for some roles only | `meta: { roles: ['admin'] }`, checked in the same guard |
| Return to the page after signing in | `?redirect=` + only follow local paths |
| Sign out when the session expires | Catch 401 in the API client → clear the user → go to sign-in |
| Hide buttons the user can't use | `v-if="auth.can('rooms:delete')"` (the API still checks) |
| Show user-written content | `{{ }}` (escaped); `v-html` only after DOMPurify |
| Use user-supplied links | Allow only `http:` / `https:` URLs |
| Cookie sign-in | `credentials: 'include'`, `SameSite` cookies + an anti-forgery header |
| Clear data on sign-out | Reset stores, clear caches |
| Keep packages safe | `npm audit`, Dependabot or Renovate |

## Choose how users sign in

| Approach | How it works | Pros | Cons |
|---|---|---|---|
| **Cookie session** (API on the same site) | The API sets an `HttpOnly`, `Secure`, `SameSite` cookie on sign-in; the browser sends it automatically | JavaScript can't read the cookie, so XSS can't steal it | Needs CSRF protection; API must be same-site |
| **Backend for Frontend (BFF)** | A small server handles the OIDC sign-in and keeps tokens server-side; the SPA uses a cookie | Most secure option for SPAs | An extra server to run |
| **Tokens in memory** (OIDC + PKCE) | The SPA gets an access token from an identity provider, keeps it in memory, sends it as `Authorization: Bearer` | Works across domains and with any API | Any injected script can use the token; refresh handling is fiddly |
| Tokens in `localStorage` | Like the above, but kept between visits | Simple | **Any XSS can steal the token**: avoid for anything sensitive |

> **Tip:** If your API is yours and on the same site, cookie sessions are the simplest safe choice. If you must call APIs on other domains, use OIDC with a well-known library, or a BFF.

## Sign in with an identity provider

SPAs use the **Authorization Code flow with PKCE** (never the old implicit flow). The user is sent to the provider's sign-in page and comes back with a code that the library swaps for tokens. Libraries such as **`oidc-client-ts`**, **MSAL** (Microsoft Entra ID) or a provider's own SDK (Auth0, Okta) handle the redirects, token storage and silent refresh:

```ts
// src/auth/oidc.ts
import { UserManager } from 'oidc-client-ts'

export const userManager = new UserManager({
  authority: 'https://login.example.com',       // the identity provider
  client_id: 'roombook-spa',                    // public: SPAs have no client secret
  redirect_uri: `${location.origin}/signin-callback`,
  scope: 'openid profile roombook.api',
})

// Start sign-in:            userManager.signinRedirect()
// On /signin-callback:      await userManager.signinRedirectCallback()
// Get the token for a call: (await userManager.getUser())?.access_token
```

## Keep track of the signed-in user

A Pinia store holds the user and the sign-in actions. This one uses a cookie session: the API sets the cookie, and `/api/auth/me` says who it belongs to:

```ts
// src/stores/auth.ts
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api } from '@/api/client'

interface User {
  id: number
  name: string
  roles: string[]
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const checked = ref(false)   // have we asked the API yet?
  const isSignedIn = computed(() => user.value !== null)

  async function loadUser() {
    user.value = await api<User>('/api/auth/me').catch(() => null)
    checked.value = true
  }

  async function signIn(email: string, password: string) {
    await api('/api/auth/sign-in', { method: 'POST', body: JSON.stringify({ email, password }) })
    await loadUser()   // the cookie is now set
  }

  async function signOut() {
    await api('/api/auth/sign-out', { method: 'POST' })
    user.value = null
  }

  const hasRole = (role: string) => user.value?.roles.includes(role) ?? false

  return { user, checked, isSignedIn, loadUser, signIn, signOut, hasRole }
})
```

## Protect pages that need sign-in

Mark routes with `meta` and check them in a global guard. The first time, ask the API who the user is:

```ts
// src/router/index.ts
router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.checked) await auth.loadUser()

  if (to.meta.requiresAuth && !auth.isSignedIn) {
    return { name: 'sign-in', query: { redirect: to.fullPath } }
  }
  if (to.meta.roles && !to.meta.roles.some((role) => auth.hasRole(role))) {
    return { name: 'forbidden' }
  }
})
```

```ts
{ path: '/admin', component: AdminLayout, meta: { requiresAuth: true, roles: ['admin'] }, children: [ … ] }
```

Add `roles?: string[]` to the `RouteMeta` declaration ([Pages & Routing](/notes/vue/pages-and-routing#only-let-signed-in-users-see-a-page)).

> **Remember:** Guards stop users **seeing** pages. They don't protect data: the API must return 401/403 itself.

## Send users back where they were after signing in

The guard put the page they wanted in `?redirect=`. After signing in, go there, but **only if it's a path inside your app**. Otherwise a link like `/sign-in?redirect=https://evil.example` would send users to another site (an **open redirect**):

```ts
// src/views/SignInView.vue
const route = useRoute()
const router = useRouter()

function safeRedirect(value: unknown): string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/'
}

async function submit() {
  await auth.signIn(email.value, password.value)
  await router.replace(safeRedirect(route.query.redirect))   // replace: Back shouldn't return to sign-in
}
```

## Sign the user out when the session expires

When a session or token expires, every request starts returning **401**. Handle it once, in the API client:

```ts
// src/api/client.ts (inside api(), before the general !res.ok check)
if (res.status === 401) {
  const auth = useAuthStore()
  auth.user = null
  await router.push({ name: 'sign-in', query: { redirect: router.currentRoute.value.fullPath } })
  throw new ApiError(401, null)
}
```

**403** means "signed in, but not allowed": show a message rather than signing the user out.

## Hide buttons the user can't use

Showing only what the user may do is good user experience:

```vue
<button v-if="auth.hasRole('admin')" @click="deleteRoom(room.id)">Delete room</button>
```

It isn't security: anyone can call `DELETE /api/rooms/3` without the button. The API must check permissions on every request.

## Show user content safely

Vue **escapes** everything in `{{ }}` and bound attributes, so user text can't become HTML. The danger zones are the places where you opt out:

| Risky | Why | Safer alternative |
|---|---|---|
| `v-html="userContent"` | Renders raw HTML: scripts and `onerror` handlers can run | Show text with `{{ }}`, or sanitise with **DOMPurify** first |
| `:href="userUrl"` | `javascript:` URLs run code when clicked | Only allow `http:` / `https:` URLs |
| Building templates from user strings | Template injection | Never compile user input as a template |
| `innerHTML` in your own code | Same as `v-html` | `textContent` |

```ts
import DOMPurify from 'dompurify'

const safeHtml = computed(() => DOMPurify.sanitize(props.commentHtml))   // then v-html="safeHtml"

const safeUrl = (url: string) => (/^https?:\/\//i.test(url) ? url : '#')
```

A **Content Security Policy** header (set by the server or host) limits where scripts can load from, which is the strongest backstop against XSS.

## Protect cookie sign-in from CSRF

With cookie sign-in, the browser sends the cookie on **every** request to your API, including ones a malicious site triggers. Protect requests that change data:

- Cookies with `SameSite=Lax` or `Strict` (the API sets this).
- An **anti-forgery token**: the API gives the app a token (often in an `XSRF-TOKEN` cookie) that the app sends back in a header such as `X-XSRF-TOKEN`. Another site can't read it, so it can't send it.

```ts
// src/api/client.ts
function readCookie(name: string) {
  return document.cookie.split('; ').find((c) => c.startsWith(`${name}=`))?.split('=')[1]
}

headers: { 'X-XSRF-TOKEN': decodeURIComponent(readCookie('XSRF-TOKEN') ?? '') }
```

## Clear the user's data on sign-out

If Ann signs out and Ben signs in on the same computer, Ben mustn't see Ann's bookings:

```ts
async function signOut() {
  await api('/api/auth/sign-out', { method: 'POST' })
  user.value = null
  useBookingsStore().$reset()
  clearCache()                                  // see Caching & Performance
  await router.push({ name: 'sign-in' })
}
```

## How it works

### What the front end can and can't do

| The front end can | The front end can't |
|---|---|
| Hide buttons and pages the user isn't allowed to use | **Enforce** permissions: the API must check every request |
| Validate forms for a better experience | Replace server-side validation |
| Hold a session cookie or token | Keep an API key or client secret hidden |

Everything in the app, including every `VITE_` variable, is downloaded to the browser and can be read and changed. Treat the browser as untrusted.

### Other essentials

- Serve the app over **HTTPS** only.
- Keep dependencies updated (`npm audit`, Dependabot or Renovate): attackers target npm packages.
- Don't log tokens or personal data, even to the console.
- Don't put tokens in URLs: they end up in history, logs and error reports.

See the [Security](/notes/security/getting-started) topic for the attacks themselves (XSS, CSRF, open redirects) in more depth.

## Quick recap

- The API enforces security; the app improves the experience.
- Prefer `HttpOnly` cookies or a BFF; avoid tokens in `localStorage`; use OIDC with PKCE and a library for identity providers.
- A Pinia auth store + `router.beforeEach` with `meta.requiresAuth` / `meta.roles`; check the user once, then guard.
- Only follow local `redirect` paths; handle 401 centrally; 403 means "not allowed".
- `{{ }}` is safe; `v-html` with user content isn't (sanitise with DOMPurify); allow only `http(s):` links; CSP as a backstop.
- Cookie sign-in needs `SameSite` plus an anti-forgery header; clear stores and caches on sign-out.
