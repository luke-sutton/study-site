# Structural Patterns

> **Remember:** Structural patterns are about **combining objects**: make an incompatible interface fit (**Adapter**), wrap an object to add behaviour (**Decorator**), hide a complex subsystem behind one entry point (**Facade**), control access through a stand-in (**Proxy**) and treat groups and single items alike (**Composite**).

## Adapter

**Problem:** You want to use a class (often a **third-party SDK**) whose interface doesn't match the one your code expects.

```csharp
// Your app's interface
public interface IFileStorage
{
    Task SaveAsync(string path, byte[] data);
}

// A third-party SDK with a different shape (imagine you can't change it)
public class CloudBlobClient
{
    public Task UploadBlobAsync(string container, string name, Stream content) => Task.CompletedTask;
}

// The adapter translates between them
public class CloudStorageAdapter(CloudBlobClient client) : IFileStorage
{
    public Task SaveAsync(string path, byte[] data)
        => client.UploadBlobAsync("files", path, new MemoryStream(data));
}

// Usage — the rest of the app only knows IFileStorage
IFileStorage storage = new CloudStorageAdapter(new CloudBlobClient());
await storage.SaveAsync("reports/march.pdf", [1, 2, 3]);
```

```ts
// What your app expects
interface Logger { log(level: 'info' | 'error', message: string): void }

// A third-party library with a different API
const vendorLogger = {
  write(entry: { severity: number; text: string }) { console.log(entry.severity, entry.text) },
}

// The adapter
const loggerAdapter: Logger = {
  log(level, message) {
    vendorLogger.write({ severity: level === 'error' ? 3 : 1, text: message })
  },
}

// Usage
loggerAdapter.log('info', 'App started')
```

**You've seen it in:** EF Core database providers, wrapping `fetch` in your own `api()` helper.

**Use when:** integrating code you don't control. It also lets you **swap vendors** later by writing a new adapter.

## Decorator

**Problem:** You want to **add behaviour** (caching, logging, retries) to an object **without changing its class**, and be able to stack several behaviours.

```csharp
public interface IProductRepository
{
    Task<string?> GetNameAsync(int id);
}

public class SqlProductRepository : IProductRepository
{
    public Task<string?> GetNameAsync(int id) => Task.FromResult<string?>($"Product {id} from SQL");
}

// Decorator: same interface, wraps another implementation
public class CachedProductRepository(IProductRepository inner) : IProductRepository
{
    private readonly Dictionary<int, string?> _cache = new();

    public async Task<string?> GetNameAsync(int id)
    {
        if (_cache.TryGetValue(id, out var cached)) return cached;
        var name = await inner.GetNameAsync(id);       // delegate to the real one
        _cache[id] = name;
        return name;
    }
}

// Usage — callers can't tell the difference
IProductRepository repo = new CachedProductRepository(new SqlProductRepository());
var name = await repo.GetNameAsync(1);
```

```ts
type Fetcher = (url: string) => Promise<string>

const fetchText: Fetcher = async (url) => (await fetch(url)).text()

// Decorators: take a Fetcher, return a Fetcher with extra behaviour
const withLogging = (next: Fetcher): Fetcher => async (url) => {
  console.time(url)
  try { return await next(url) } finally { console.timeEnd(url) }
}

const withRetry = (next: Fetcher, attempts = 3): Fetcher => async (url) => {
  for (let i = 1; ; i++) {
    try { return await next(url) } catch (e) { if (i >= attempts) throw e }
  }
}

// Usage — stack them
const robustFetch = withLogging(withRetry(fetchText))
```

**You've seen it in:** ASP.NET Core middleware wrapping the next handler, `DelegatingHandler`s on `HttpClient`, Python's `@decorators`, and C# `Stream`s (`GZipStream` wrapping a `FileStream`).

**Use when:** you need optional, combinable behaviour around an existing interface. Prefer it to subclassing (`CachedLoggedRetryingRepository`).

## Facade

**Problem:** A task needs **several subsystems** in the right order, and you don't want every caller to know the details.

```csharp
public class InventoryService { public bool Reserve(int productId) => true; }
public class PaymentService { public bool Charge(int customerId, decimal amount) => true; }
public class EmailService { public void SendReceipt(int customerId) { } }

// Facade: one simple method hides the coordination
public class CheckoutFacade(InventoryService inventory, PaymentService payments, EmailService email)
{
    public bool PlaceOrder(int customerId, int productId, decimal amount)
    {
        if (!inventory.Reserve(productId)) return false;
        if (!payments.Charge(customerId, amount)) return false;
        email.SendReceipt(customerId);
        return true;
    }
}

// Usage
var checkout = new CheckoutFacade(new InventoryService(), new PaymentService(), new EmailService());
var ok = checkout.PlaceOrder(customerId: 7, productId: 42, amount: 19.99m);
```

```ts
const inventory = { reserve: async (_productId: number) => true }
const payments = { charge: async (_customerId: number, _amount: number) => true }
const emails = { sendReceipt: async (_customerId: number) => {} }

// Facade
export async function placeOrder(customerId: number, productId: number, amount: number) {
  if (!(await inventory.reserve(productId))) return false
  if (!(await payments.charge(customerId, amount))) return false
  await emails.sendReceipt(customerId)
  return true
}

// Usage
await placeOrder(7, 42, 19.99)
```

**You've seen it in:** `HttpClient.GetFromJsonAsync` (request + status check + deserialise), `File.ReadAllText`, a Vue app's `api/` module hiding `fetch` details, application services in clean architecture.

**Use when:** callers only need a simple operation over a complex set of steps. Don't let a facade become a "god class".

## Proxy

**Problem:** You need a **stand-in** for an object that controls access to it — loading it lazily, checking permissions, caching, or calling it remotely.

```csharp
public interface IReport { string Generate(); }

public class SalaryReport : IReport
{
    public string Generate() => "Salaries: ...";
}

// Protection proxy: same interface, checks access first
public class SecureReportProxy(IReport real, Func<bool> isAdmin) : IReport
{
    public string Generate() =>
        isAdmin() ? real.Generate() : throw new UnauthorizedAccessException("Admins only");
}

// Usage
IReport report = new SecureReportProxy(new SalaryReport(), isAdmin: () => true);
Console.WriteLine(report.Generate());
```

```ts
// JavaScript has a built-in Proxy object
const settings = { theme: 'dark', fontSize: 14 }

const loggedSettings = new Proxy(settings, {
  set(target, key, value) {
    console.log(`Setting ${String(key)} to ${value}`)
    return Reflect.set(target, key, value)
  },
})

// Usage
loggedSettings.theme = 'light'   // logs: Setting theme to light
```

**You've seen it in:** **Vue 3's reactivity system** (`reactive()` returns a `Proxy` that tracks reads and triggers updates), EF Core lazy-loading proxies, `Lazy<T>`, gRPC/HTTP client stubs.

**Use when:** you need lazy loading, access control, caching or logging around an object. Proxy and Decorator look similar: a proxy **controls access**, a decorator **adds behaviour**.

## Composite

**Problem:** You have a **tree** of items (folders and files, menus and menu items) and want to treat a single item and a group the same way.

```csharp
public interface IFileSystemItem
{
    string Name { get; }
    long Size { get; }
}

public record FileItem(string Name, long Size) : IFileSystemItem;

public class Folder(string name) : IFileSystemItem
{
    private readonly List<IFileSystemItem> _children = [];
    public string Name => name;
    public long Size => _children.Sum(c => c.Size);     // a folder's size = sum of its children
    public Folder Add(IFileSystemItem item) { _children.Add(item); return this; }
}

// Usage
var root = new Folder("root")
    .Add(new FileItem("a.txt", 100))
    .Add(new Folder("photos").Add(new FileItem("cat.jpg", 2_000)));
Console.WriteLine(root.Size);   // 2100
```

```ts
interface MenuNode { label: string; render(indent?: string): string }

class MenuItem implements MenuNode {
  constructor(public label: string) {}
  render(indent = '') { return `${indent}- ${this.label}\n` }
}

class SubMenu implements MenuNode {
  private children: MenuNode[] = []
  constructor(public label: string) {}
  add(node: MenuNode) { this.children.push(node); return this }
  render(indent = '') {
    return `${indent}+ ${this.label}\n` + this.children.map((c) => c.render(indent + '  ')).join('')
  }
}

// Usage
const menu = new SubMenu('File').add(new MenuItem('Open')).add(new SubMenu('Export').add(new MenuItem('PDF')))
console.log(menu.render())
```

**You've seen it in:** the **DOM** (elements contain elements), Vue and React component trees, nested route configs.

**Use when:** your data is naturally a tree and operations should work the same at every level.

## Quick recap

- Adapter: wrap a third-party API behind your own interface.
- Decorator: add caching, logging or retries without changing the class.
- Facade: one simple call in front of a multi-step process.
- Proxy: a stand-in that controls access (lazy loading, Vue reactivity).
- Composite: trees where groups and items share an interface.
