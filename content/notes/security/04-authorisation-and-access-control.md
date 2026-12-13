# Authorisation & Access Control

> **Remember:** Authorisation decides **what a signed-in user may do**. Check it **on the server, on every request**, for every **record** (not just every page): "is this order **theirs**?". **Deny by default**, give the **least privilege** needed, never trust IDs, roles or prices sent by the client, and write tests proving one user can't reach another's data. Broken access control is the number 1 risk in the OWASP Top 10.

## What can go wrong

Authorisation bugs are easy to write and easy to exploit: no special tools, just a browser and curiosity.

| Bug | Example |
|---|---|
| **Insecure Direct Object Reference (IDOR)** | Ann opens `/api/orders/1041`, changes it to `1042`, and sees Ben's order |
| **Missing function-level check** | The "Delete user" button is hidden for non-admins, but `DELETE /api/users/7` works for anyone |
| **Privilege escalation** | A user edits their profile and adds `"role": "admin"` to the request |
| **Trusting the client** | The checkout sends `"price": 0.01` and the server uses it |
| **Checks only in the front end** | Vue route guards hide pages, but the API behind them is open |
| **Missing check on one path** | The web endpoint checks ownership; the CSV export or the mobile API doesn't |

## Where the check belongs

The front end can **hide** buttons to keep the interface tidy, but it can't **enforce** anything: anyone can call the API directly. The **server** must check, every time:

```text
Browser ──▶ API: authenticated? ──▶ allowed to do this action? ──▶ allowed on THIS record? ──▶ do it
                       │ no                    │ no                          │ no
                       ▼                       ▼                             ▼
                      401                     403                     404 (or 403)
```

## Checking access to a record

The most important check is the last one: does this user have access to **this particular** record? Keep the rule in one function so every endpoint uses the same logic:

```js
function canViewOrder(user, order) {
  if (!user) return false                         // 1. not signed in: deny
  if (user.roles.includes('admin')) return true   // 2. admins may see any order
  return order.customerId === user.id             // 3. everyone else: only their own
}

const ann = { id: 1, roles: ['customer'] }
const admin = { id: 9, roles: ['admin'] }
const order = { id: 1042, customerId: 2 }

console.log(canViewOrder(ann, order))    // false: it's not Ann's order
console.log(canViewOrder(admin, order))  // true
console.log(canViewOrder(null, order))   // false
```

```python
def can_view_order(user, order):
    if user is None:                       # 1. not signed in: deny
        return False
    if "admin" in user["roles"]:           # 2. admins may see any order
        return True
    return order["customer_id"] == user["id"]  # 3. everyone else: only their own


ann = {"id": 1, "roles": ["customer"]}
admin = {"id": 9, "roles": ["admin"]}
order = {"id": 1042, "customer_id": 2}

print(can_view_order(ann, order))    # False: it's not Ann's order
print(can_view_order(admin, order))  # True
print(can_view_order(None, order))   # False
```

```csharp
static bool CanViewOrder(User? user, Order order)
{
    if (user is null) return false;                 // 1. not signed in: deny
    if (user.Roles.Contains("admin")) return true;  // 2. admins may see any order
    return order.CustomerId == user.Id;             // 3. everyone else: only their own
}

var ann = new User(1, ["customer"]);
var admin = new User(9, ["admin"]);
var order = new Order(1042, CustomerId: 2);

Console.WriteLine(CanViewOrder(ann, order));    // False: it's not Ann's order
Console.WriteLine(CanViewOrder(admin, order));  // True
Console.WriteLine(CanViewOrder(null, order));   // False

record User(int Id, string[] Roles);
record Order(int Id, int CustomerId);
```

### Filter in the query

Even better: make it **impossible** to load someone else's record by including the user in the database query. A request for an order that isn't yours then simply finds nothing:

```sql
SELECT * FROM orders WHERE id = @orderId AND customer_id = @currentUserId;
```

Return **404 Not Found** in that case rather than 403. A 403 confirms the order **exists**, which tells an attacker something.

> **Gotcha:** Take the current user's ID from the **session or token**, never from the request body or query string. `?userId=2` is just as easy to change as `/orders/1042`.

### Unguessable IDs help, but aren't the fix

Using random IDs (GUIDs/UUIDs) instead of 1, 2, 3 makes IDOR **harder to find**, because an attacker can't just add one. But IDs leak through URLs, emails and logs, so you still need the ownership check.

## Roles, permissions and policies

| Model | Idea | Example |
|---|---|---|
| **Role-based (RBAC)** | Users have roles; roles allow actions | `admin`, `editor`, `customer` |
| **Permission-based** | Roles are made of fine-grained permissions; code checks permissions | `orders.refund`, `users.delete` |
| **Attribute/policy-based (ABAC)** | Rules use facts about the user, the record and the situation | "Managers may approve expenses under £500 in their own department" |
| **Resource-based** | Rules about this particular record | "Only the author or an admin can edit this post" |

Most apps use **roles or permissions** for "can this person use this feature?" and **resource-based** checks for "is this record theirs?". Checking a permission (`orders.refund`) rather than a role (`admin`) means you can create new roles later without changing code.

Frameworks help: ASP.NET Core has `[Authorize(Policy = "…")]` and `IAuthorizationService` for resource checks (see [.NET Security & Authentication](/notes/dotnet-api/security-and-authentication)); Django has permissions and decorators; Express apps usually add middleware.

## Deny by default

Make **"locked"** the starting point, and open things up on purpose:

- Require authentication for **every** endpoint by default, and mark the few public ones explicitly (ASP.NET Core: a fallback authorisation policy plus `[AllowAnonymous]`).
- New features start with **no** access until someone decides who should have it.
- If a permission check **fails with an error**, deny the request. Don't let a `catch` block carry on as if it passed.

## Mass assignment

Copying the whole request body onto a database object lets users set fields they shouldn't:

```js
const user = { id: 1, name: 'Ann', role: 'customer' }
const body = { name: 'Ann B', role: 'admin' }           // sent by the user

// ✗ copies every field, including role
const unsafe = { ...user, ...body }
console.log(unsafe.role)   // 'admin'

// ✓ copy only the fields users may change
const safe = { ...user, name: body.name }
console.log(safe.role)     // 'customer'
```

The fix in every language is the same: accept a **DTO** with only the editable fields (see [Input Validation](/notes/dotnet-api/input-validation)).

## Never trust the client with business values

Prices, discounts, totals, stock levels and "is this paid?" must come from the **server's** data:

- The basket sends **product IDs and quantities**; the server looks up the prices.
- A discount code is checked on the server, every time.
- Payment status comes from the payment provider's server-to-server notification, not a redirect URL the user could fake.

## Server-Side Request Forgery (SSRF)

If your server fetches a URL that the user supplies (an "import from URL" feature, a webhook, an image preview), an attacker can point it at **internal** addresses: `http://localhost/admin`, a database admin page, or the cloud metadata service at `169.254.169.254`, which can hand out credentials.

**Defences:** allow-list the domains you'll fetch from; block private and link-local IP ranges (after resolving the hostname); don't follow redirects blindly; and don't return the raw response to the user.

## Least privilege everywhere

The same idea applies beyond users:

- The app's **database account** can read and write its own tables, but not drop them or read other databases.
- Each **service** or API key can do only its job (a "send email" key can't delete the mailing list).
- **Staff** get admin access only while they need it, with MFA.

## Testing access control

Access control bugs don't show up in normal use, because normal users only click their own things. Write tests for the **unhappy** paths:

- A user requests **another user's** record → 404 (or 403).
- A normal user calls an **admin** endpoint → 403.
- A request **without** a token → 401.
- A request that tries to set `role`, `price` or `ownerId` → the value is ignored or rejected.

## Quick recap

- Authorisation = what a signed-in user may do. Check it on the server, every request, every record.
- IDOR (changing an ID in the URL) is the classic bug: check ownership, or filter queries by the current user and return 404.
- Take the user's identity from the session or token, never the request.
- Roles/permissions for features; resource-based checks for records; deny by default; fail closed.
- Prevent mass assignment with DTOs, and never trust prices or totals from the client.
- SSRF: don't let users make your server fetch internal URLs.
- Least privilege for users, services and database accounts; test the unhappy paths.
