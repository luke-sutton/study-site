# Design Patterns

> **Remember:** Patterns are **named, reusable solutions to common design problems** — a shared vocabulary ("let's use a decorator for caching"). The "Gang of Four" grouped them into **Creational** (making objects), **Structural** (combining objects) and **Behavioural** (how objects communicate). Use a pattern when it solves a real problem, not to show you know it.

Each pattern below has the **problem** it solves, an example in **C# and TypeScript** (switch with the tabs), where you've **already met it**, and **when to use it**.

## Overview

| Category | Pattern | One-line idea |
|---|---|---|
| Creational | Singleton | Exactly one shared instance |
| | Factory Method | A method decides which class to create |
| | Abstract Factory | Create families of related objects |
| | Builder | Build a complex object step by step |
| | Prototype | Create objects by copying an existing one |
| Structural | Adapter | Make an incompatible interface fit |
| | Decorator | Wrap an object to add behaviour |
| | Facade | One simple entry point to a complex subsystem |
| | Proxy | A stand-in that controls access to the real object |
| | Composite | Treat groups and single items the same way |
| Behavioural | Strategy | Swap algorithms behind one interface |
| | Observer | Notify subscribers when something changes |
| | Command | Wrap a request as an object (undo, queues) |
| | Mediator | Objects talk through a central hub |
| | Template Method | A base class fixes the steps; subclasses fill some in |
| | Chain of Responsibility | Pass a request along a chain of handlers |
| | State | Behaviour changes with the object's state |
| | Iterator | Walk a collection without knowing its internals |

---

## Creational patterns

### Singleton

**Problem:** You need exactly **one** shared instance — a configuration object, a cache, a logger — and every part of the app should get the same one.

```csharp
// Classic singleton (thread-safe, lazily created)
public sealed class AppConfig
{
    private static readonly Lazy<AppConfig> _instance = new(() => new AppConfig());
    public static AppConfig Instance => _instance.Value;

    public string ApiUrl { get; } = "https://api.example.com";
    private AppConfig() { }                 // nobody else can call `new`
}

// Usage
var url = AppConfig.Instance.ApiUrl;
```

```ts
// In TypeScript an ES module is already a singleton: it runs once, and every import shares it.
class AppConfig {
  readonly apiUrl = 'https://api.example.com'
}
export const appConfig = new AppConfig()

// Usage (in any file)
// import { appConfig } from './config'
console.log(appConfig.apiUrl)
```

**Better in modern .NET:** register a normal class with `builder.Services.AddSingleton<ICache, MemoryCache>()` — you get one instance *and* it stays testable, because callers depend on the interface.

**You've seen it in:** DI singleton lifetimes, Pinia stores (one instance per app), ES modules.

**Use when:** there must be one shared instance. **Avoid** static singletons holding mutable state — they're global variables in disguise and hard to test.

### Factory Method

**Problem:** Code needs to create an object, but **which class** depends on input or configuration — and you don't want `new` and `if/else` chains scattered everywhere.

```csharp
public interface IPaymentProcessor { string Pay(decimal amount); }
public class CardProcessor : IPaymentProcessor { public string Pay(decimal a) => $"Charged £{a} to card"; }
public class PayPalProcessor : IPaymentProcessor { public string Pay(decimal a) => $"Sent £{a} via PayPal"; }

public static class PaymentFactory
{
    public static IPaymentProcessor Create(string method) => method switch
    {
        "card" => new CardProcessor(),
        "paypal" => new PayPalProcessor(),
        _ => throw new ArgumentException($"Unknown payment method: {method}")
    };
}

// Usage
var processor = PaymentFactory.Create("paypal");
Console.WriteLine(processor.Pay(20m));
```

```ts
interface PaymentProcessor { pay(amount: number): string }
class CardProcessor implements PaymentProcessor { pay(a: number) { return `Charged £${a} to card` } }
class PayPalProcessor implements PaymentProcessor { pay(a: number) { return `Sent £${a} via PayPal` } }

function createProcessor(method: 'card' | 'paypal'): PaymentProcessor {
  switch (method) {
    case 'card': return new CardProcessor()
    case 'paypal': return new PayPalProcessor()
  }
}

// Usage
console.log(createProcessor('paypal').pay(20))
```

**You've seen it in:** `IHttpClientFactory.CreateClient()`, `ILoggerFactory.CreateLogger<T>()`, `document.createElement('div')`.

**Use when:** the exact type is decided at runtime, or creation needs logic you want in one place.

### Abstract Factory

**Problem:** You need **families of related objects** that must match — e.g. light-theme button + light-theme dialog — without the code knowing which family it's using.

```csharp
public interface IButton { string Render(); }
public interface IDialog { string Render(); }

public interface IThemeFactory
{
    IButton CreateButton();
    IDialog CreateDialog();
}

public class DarkThemeFactory : IThemeFactory
{
    public IButton CreateButton() => new DarkButton();
    public IDialog CreateDialog() => new DarkDialog();
}
public class DarkButton : IButton { public string Render() => "[dark button]"; }
public class DarkDialog : IDialog { public string Render() => "[dark dialog]"; }

// Usage — the UI code only knows about IThemeFactory
IThemeFactory theme = new DarkThemeFactory();
Console.WriteLine(theme.CreateButton().Render() + theme.CreateDialog().Render());
```

```ts
interface Button { render(): string }
interface Dialog { render(): string }
interface ThemeFactory { createButton(): Button; createDialog(): Dialog }

const darkTheme: ThemeFactory = {
  createButton: () => ({ render: () => '[dark button]' }),
  createDialog: () => ({ render: () => '[dark dialog]' }),
}

// Usage
function buildUi(theme: ThemeFactory) {
  return theme.createButton().render() + theme.createDialog().render()
}
console.log(buildUi(darkTheme))
```

**You've seen it in:** ADO.NET's `DbProviderFactory` (SQL Server vs PostgreSQL connections, commands and parameters that belong together).

**Use when:** several related objects must be created as a consistent set.

### Builder

**Problem:** An object has **many optional parts**, and a constructor with ten parameters (`new Email("a", null, null, true, ...)`) is unreadable.

```csharp
public class Email
{
    public string To { get; init; } = "";
    public string Subject { get; init; } = "";
    public string Body { get; init; } = "";
    public List<string> Cc { get; init; } = [];
    public bool IsHtml { get; init; }
}

public class EmailBuilder
{
    private string _to = "", _subject = "", _body = "";
    private readonly List<string> _cc = [];
    private bool _html;

    public EmailBuilder To(string to) { _to = to; return this; }          // return `this` for chaining
    public EmailBuilder Subject(string s) { _subject = s; return this; }
    public EmailBuilder Body(string b, bool html = false) { _body = b; _html = html; return this; }
    public EmailBuilder Cc(string cc) { _cc.Add(cc); return this; }

    public Email Build()
    {
        if (string.IsNullOrWhiteSpace(_to)) throw new InvalidOperationException("Recipient required");
        return new Email { To = _to, Subject = _subject, Body = _body, Cc = _cc, IsHtml = _html };
    }
}

// Usage
var email = new EmailBuilder()
    .To("ann@example.com")
    .Subject("Welcome!")
    .Body("<h1>Hi Ann</h1>", html: true)
    .Cc("team@example.com")
    .Build();
```

```ts
interface Email { to: string; subject: string; body: string; cc: string[]; isHtml: boolean }

class EmailBuilder {
  private email: Email = { to: '', subject: '', body: '', cc: [], isHtml: false }
  to(to: string) { this.email.to = to; return this }
  subject(s: string) { this.email.subject = s; return this }
  body(b: string, isHtml = false) { Object.assign(this.email, { body: b, isHtml }); return this }
  cc(address: string) { this.email.cc.push(address); return this }
  build(): Email {
    if (!this.email.to) throw new Error('Recipient required')
    return { ...this.email, cc: [...this.email.cc] }
  }
}

// Usage
const email = new EmailBuilder().to('ann@example.com').subject('Welcome!').body('<h1>Hi Ann</h1>', true).build()
```

**You've seen it in:** `WebApplication.CreateBuilder()`, `StringBuilder`, `new HubConnectionBuilder().withUrl(...).build()`, EF Core's `modelBuilder.Entity<T>().HasKey(...)`.

**Use when:** objects need many optional settings or validation before they're complete. (In C#, object initialisers and `required` cover simpler cases.)

### Prototype

**Problem:** Creating an object from scratch is expensive or complicated, and you want **a copy of an existing one** with small changes.

```csharp
public record Document(string Title, string Template, IReadOnlyList<string> Sections);

// Usage — `with` creates a modified copy (a shallow clone)
var invoiceTemplate = new Document("Invoice", "corporate", ["Header", "Items", "Totals"]);
var march = invoiceTemplate with { Title = "Invoice — March" };
```

```ts
interface Doc { title: string; template: string; sections: string[] }

const invoiceTemplate: Doc = { title: 'Invoice', template: 'corporate', sections: ['Header', 'Items', 'Totals'] }

// Usage
const march = { ...invoiceTemplate, title: 'Invoice — March' }   // shallow copy
const deepCopy = structuredClone(invoiceTemplate)                // independent nested arrays/objects
```

**You've seen it in:** C# records with `with`, JavaScript's spread and `structuredClone`, and JavaScript's own **prototype chain** (`Object.create(proto)`).

**Use when:** copying a configured object is simpler than rebuilding it. Watch out for **shallow vs deep** copies.

---

## Structural patterns

### Adapter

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

**You've seen it in:** EF Core database providers, wrapping `fetch` in your own `api()` helper, `UIViewRepresentable` (UIKit inside SwiftUI).

**Use when:** integrating code you don't control. It also lets you **swap vendors** later by writing a new adapter.

### Decorator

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

### Facade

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

### Proxy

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

### Composite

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

**You've seen it in:** the **DOM** (elements contain elements), Vue/SwiftUI component trees, nested route configs.

**Use when:** your data is naturally a tree and operations should work the same at every level.

---

## Behavioural patterns

### Strategy

**Problem:** There are **several ways to do one thing** (shipping costs, sorting, discounts) and you want to choose at runtime — without a growing `switch` statement.

```csharp
public interface IShippingStrategy
{
    decimal Cost(decimal weightKg);
}

public class StandardShipping : IShippingStrategy { public decimal Cost(decimal kg) => 4.99m + kg * 0.5m; }
public class ExpressShipping : IShippingStrategy { public decimal Cost(decimal kg) => 14.99m + kg * 1.2m; }
public class FreeShipping : IShippingStrategy { public decimal Cost(decimal kg) => 0m; }

public class Checkout(IShippingStrategy shipping)
{
    public decimal Total(decimal subtotal, decimal weightKg) => subtotal + shipping.Cost(weightKg);
}

// Usage — swap behaviour without changing Checkout (Open/Closed principle)
var total = new Checkout(new ExpressShipping()).Total(50m, 2m);
```

```ts
type ShippingStrategy = (weightKg: number) => number

const standard: ShippingStrategy = (kg) => 4.99 + kg * 0.5
const express: ShippingStrategy = (kg) => 14.99 + kg * 1.2

const strategies: Record<string, ShippingStrategy> = { standard, express, free: () => 0 }

function total(subtotal: number, weightKg: number, method: string) {
  return subtotal + (strategies[method] ?? standard)(weightKg)
}

// Usage
console.log(total(50, 2, 'express'))
```

**You've seen it in:** `array.sort((a, b) => a - b)` (the comparator is a strategy), `IComparer<T>`, LINQ's `OrderBy(x => ...)`, ASP.NET Core authentication schemes.

**Use when:** you have interchangeable algorithms. In TypeScript a plain function is often all you need.

### Observer

**Problem:** When something changes, **several other parts** need to know — but the thing that changes shouldn't depend on all of them.

```csharp
public class OrderPlacedEventArgs(int orderId) : EventArgs
{
    public int OrderId { get; } = orderId;
}

public class OrderService
{
    public event EventHandler<OrderPlacedEventArgs>? OrderPlaced;     // the subject

    public void PlaceOrder(int orderId)
    {
        // ...save the order...
        OrderPlaced?.Invoke(this, new OrderPlacedEventArgs(orderId)); // notify observers
    }
}

// Usage — observers subscribe; OrderService doesn't know who they are
var orders = new OrderService();
orders.OrderPlaced += (_, e) => Console.WriteLine($"Email receipt for {e.OrderId}");
orders.OrderPlaced += (_, e) => Console.WriteLine($"Update stock for {e.OrderId}");
orders.PlaceOrder(42);
```

```ts
type Listener<T> = (payload: T) => void

class EventEmitter<T> {
  private listeners = new Set<Listener<T>>()
  subscribe(listener: Listener<T>) {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)          // return an "unsubscribe" function
  }
  emit(payload: T) { this.listeners.forEach((l) => l(payload)) }
}

// Usage
const orderPlaced = new EventEmitter<{ orderId: number }>()
const unsubscribe = orderPlaced.subscribe(({ orderId }) => console.log(`Email receipt for ${orderId}`))
orderPlaced.emit({ orderId: 42 })
unsubscribe()
```

**You've seen it in:** C# `event`s, `addEventListener`, Vue's `watch` and reactivity, component `emit`, SignalR, RxJS observables, message queues (pub/sub).

**Use when:** one change should trigger many independent reactions. **Unsubscribe** when observers go away, or they leak memory.

### Command

**Problem:** You want to treat a **request as an object** — so it can be queued, logged, retried or **undone**.

```csharp
public interface ICommand
{
    void Execute();
    void Undo();
}

public class TextDocument { public string Text { get; set; } = ""; }

public class AppendTextCommand(TextDocument doc, string text) : ICommand
{
    public void Execute() => doc.Text += text;
    public void Undo() => doc.Text = doc.Text[..^text.Length];
}

public class Editor
{
    private readonly Stack<ICommand> _history = new();
    public void Run(ICommand command) { command.Execute(); _history.Push(command); }
    public void Undo() { if (_history.TryPop(out var cmd)) cmd.Undo(); }
}

// Usage
var doc = new TextDocument();
var editor = new Editor();
editor.Run(new AppendTextCommand(doc, "Hello"));
editor.Run(new AppendTextCommand(doc, " World"));
editor.Undo();                   // doc.Text == "Hello"
```

```ts
interface Command { execute(): void; undo(): void }

const doc = { text: '' }
const append = (text: string): Command => ({
  execute: () => { doc.text += text },
  undo: () => { doc.text = doc.text.slice(0, -text.length) },
})

const history: Command[] = []
function run(cmd: Command) { cmd.execute(); history.push(cmd) }
function undo() { history.pop()?.undo() }

// Usage
run(append('Hello'))
run(append(' World'))
undo()                // doc.text === 'Hello'
```

**You've seen it in:** undo/redo in editors, background job queues (Hangfire jobs), CQRS commands, MediatR requests.

**Use when:** you need undo, queuing, scheduling, or an audit log of actions.

### Mediator

**Problem:** Many objects talk to each other directly, creating a tangled web. A **mediator** sits in the middle so they only talk to it.

```csharp
// A tiny MediatR-style mediator: requests go to the mediator, which finds the handler
public interface IRequestHandler<TRequest, TResponse>
{
    TResponse Handle(TRequest request);
}

public record GetUserName(int UserId);
public class GetUserNameHandler : IRequestHandler<GetUserName, string>
{
    public string Handle(GetUserName request) => $"User {request.UserId}";
}

public class Mediator
{
    private readonly Dictionary<Type, object> _handlers = new();
    public void Register<TReq, TRes>(IRequestHandler<TReq, TRes> handler) => _handlers[typeof(TReq)] = handler;
    public TRes Send<TReq, TRes>(TReq request) => ((IRequestHandler<TReq, TRes>)_handlers[typeof(TReq)]).Handle(request);
}

// Usage — the caller doesn't know which class handles the request
var mediator = new Mediator();
mediator.Register(new GetUserNameHandler());
var name = mediator.Send<GetUserName, string>(new GetUserName(7));
```

```ts
// A chat room: users never reference each other, only the room
class ChatRoom {
  private users = new Map<string, (from: string, msg: string) => void>()
  join(name: string, receive: (from: string, msg: string) => void) { this.users.set(name, receive) }
  send(from: string, msg: string) {
    for (const [name, receive] of this.users) if (name !== from) receive(from, msg)
  }
}

// Usage
const room = new ChatRoom()
room.join('Ann', (from, msg) => console.log(`Ann got "${msg}" from ${from}`))
room.join('Bo', (from, msg) => console.log(`Bo got "${msg}" from ${from}`))
room.send('Ann', 'Hello!')
```

**You've seen it in:** the **MediatR** library in .NET, SignalR hubs, a Pinia store coordinating several components, air-traffic control.

**Use when:** many components interact and you want to decouple them. Beware the mediator turning into a god object.

### Template Method

**Problem:** Several classes follow the **same overall steps**, differing only in some of them.

```csharp
public abstract class ReportGenerator
{
    // The template method: fixed order of steps
    public string Generate() => Header() + Body() + Footer();

    protected virtual string Header() => "== Company Report ==\n";
    protected abstract string Body();                       // subclasses must provide this
    protected virtual string Footer() => "\n-- End --";
}

public class SalesReport : ReportGenerator
{
    protected override string Body() => "Sales: £10,000";
}

public class StaffReport : ReportGenerator
{
    protected override string Body() => "Staff: 12";
    protected override string Footer() => "\n-- Confidential --";
}

// Usage
Console.WriteLine(new SalesReport().Generate());
```

```ts
abstract class DataImporter {
  // Template method
  async run(source: string) {
    const raw = await this.read(source)
    const records = this.parse(raw)
    return records.filter((r) => this.isValid(r)).length
  }
  protected async read(source: string) { return (await fetch(source)).text() }
  protected abstract parse(raw: string): Record<string, string>[]
  protected isValid(_r: Record<string, string>) { return true }
}

class CsvImporter extends DataImporter {
  protected parse(raw: string) {
    const [header, ...rows] = raw.trim().split('\n')
    const keys = header!.split(',')
    return rows.map((row) => Object.fromEntries(row.split(',').map((v, i) => [keys[i], v])))
  }
}

// Usage
// await new CsvImporter().run('/data/users.csv')
```

**You've seen it in:** ASP.NET Core's `BackgroundService` (you override `ExecuteAsync`), `ControllerBase`, Vue lifecycle hooks (the framework runs the steps, you fill in `onMounted`).

**Use when:** an algorithm's skeleton is fixed but some steps vary. Strategy (composition) is often more flexible than Template Method (inheritance).

### Chain of Responsibility

**Problem:** A request should pass through **a series of handlers**, each deciding to handle it, change it, or pass it on.

```csharp
public abstract class Approver
{
    private Approver? _next;
    public Approver SetNext(Approver next) { _next = next; return next; }

    public virtual string Approve(decimal amount) =>
        _next?.Approve(amount) ?? $"£{amount}: needs board approval";
}

public class TeamLead : Approver
{
    public override string Approve(decimal amount) => amount <= 500 ? $"£{amount}: approved by team lead" : base.Approve(amount);
}

public class Manager : Approver
{
    public override string Approve(decimal amount) => amount <= 5_000 ? $"£{amount}: approved by manager" : base.Approve(amount);
}

// Usage
var chain = new TeamLead();
chain.SetNext(new Manager());
Console.WriteLine(chain.Approve(2_000));    // approved by manager
Console.WriteLine(chain.Approve(50_000));   // needs board approval
```

```ts
type Middleware = (req: { path: string; user?: string }, next: () => string) => string

const logging: Middleware = (req, next) => { console.log(req.path); return next() }
const auth: Middleware = (req, next) => (req.user ? next() : '401 Unauthorized')
const handler = () => '200 OK'

function runChain(req: { path: string; user?: string }, chain: Middleware[]): string {
  const [first, ...rest] = chain
  return first ? first(req, () => runChain(req, rest)) : handler()
}

// Usage
console.log(runChain({ path: '/orders' }, [logging, auth]))                 // 401 Unauthorized
console.log(runChain({ path: '/orders', user: 'ann' }, [logging, auth]))    // 200 OK
```

**You've seen it in:** **ASP.NET Core middleware** (`await next(context)`), Express middleware, Vue Router navigation guards, DOM event bubbling.

**Use when:** several handlers may process a request in sequence and the order should be configurable.

### State

**Problem:** An object **behaves differently depending on its state**, and `if (status == ...)` checks are spreading through every method.

```csharp
public interface IOrderState
{
    IOrderState Pay();
    IOrderState Ship();
    string Name { get; }
}

public class Pending : IOrderState
{
    public string Name => "Pending";
    public IOrderState Pay() => new Paid();
    public IOrderState Ship() => throw new InvalidOperationException("Can't ship an unpaid order");
}

public class Paid : IOrderState
{
    public string Name => "Paid";
    public IOrderState Pay() => throw new InvalidOperationException("Already paid");
    public IOrderState Ship() => new Shipped();
}

public class Shipped : IOrderState
{
    public string Name => "Shipped";
    public IOrderState Pay() => throw new InvalidOperationException("Already paid");
    public IOrderState Ship() => throw new InvalidOperationException("Already shipped");
}

public class Order
{
    public IOrderState State { get; private set; } = new Pending();
    public void Pay() => State = State.Pay();
    public void Ship() => State = State.Ship();
}

// Usage
var order = new Order();
order.Pay();
order.Ship();
Console.WriteLine(order.State.Name);   // Shipped
```

```ts
// A state machine as a transition table — common in front-end code
type OrderState = 'pending' | 'paid' | 'shipped' | 'cancelled'
type OrderEvent = 'pay' | 'ship' | 'cancel'

const transitions: Record<OrderState, Partial<Record<OrderEvent, OrderState>>> = {
  pending: { pay: 'paid', cancel: 'cancelled' },
  paid: { ship: 'shipped', cancel: 'cancelled' },
  shipped: {},
  cancelled: {},
}

function next(state: OrderState, event: OrderEvent): OrderState {
  const target = transitions[state][event]
  if (!target) throw new Error(`Can't ${event} when ${state}`)
  return target
}

// Usage
let state: OrderState = 'pending'
state = next(state, 'pay')    // 'paid'
state = next(state, 'ship')   // 'shipped'
```

**You've seen it in:** order and payment workflows, UI states (idle → loading → success/error — see TypeScript's discriminated unions), XState, game characters.

**Use when:** an object has clear states with different allowed actions. It makes invalid transitions impossible or explicit.

### Iterator

**Problem:** You want to loop over a collection **without knowing how it's stored** — array, tree, paged API, infinite sequence.

```csharp
public class Countdown(int from) : IEnumerable<int>
{
    public IEnumerator<int> GetEnumerator()
    {
        for (var i = from; i > 0; i--)
            yield return i;                 // `yield return` builds the iterator for you
    }
    System.Collections.IEnumerator System.Collections.IEnumerable.GetEnumerator() => GetEnumerator();
}

// Usage
foreach (var n in new Countdown(3)) Console.WriteLine(n);   // 3, 2, 1
```

```ts
class Countdown implements Iterable<number> {
  constructor(private from: number) {}
  *[Symbol.iterator]() {                       // a generator makes the object iterable
    for (let i = this.from; i > 0; i--) yield i
  }
}

// Usage
for (const n of new Countdown(3)) console.log(n)   // 3, 2, 1
console.log([...new Countdown(3)])                 // [3, 2, 1]
```

**You've seen it in:** `foreach` / `IEnumerable<T>`, `for...of` / `Symbol.iterator`, generators, LINQ, `IAsyncEnumerable` for paged APIs.

**Use when:** you're building a custom collection or a lazy sequence. Most languages build this in, so you rarely write one by hand.

---

## Enterprise & application patterns

These come from building business applications rather than the Gang of Four book. Examples are in C#, where you'll use them most.

### Repository

**Problem:** Data access code (SQL, EF Core queries) gets scattered through business logic and is hard to test.

```csharp
public record Customer(int Id, string Name, string Email);

public interface ICustomerRepository
{
    Task<Customer?> GetByIdAsync(int id);
    Task<IReadOnlyList<Customer>> SearchAsync(string name);
    Task AddAsync(Customer customer);
}

// An in-memory implementation — handy for tests; a real one would use EF Core or Dapper
public class InMemoryCustomerRepository : ICustomerRepository
{
    private readonly List<Customer> _items = [];
    public Task<Customer?> GetByIdAsync(int id) => Task.FromResult(_items.FirstOrDefault(c => c.Id == id));
    public Task<IReadOnlyList<Customer>> SearchAsync(string name) =>
        Task.FromResult<IReadOnlyList<Customer>>(_items.Where(c => c.Name.Contains(name)).ToList());
    public Task AddAsync(Customer customer) { _items.Add(customer); return Task.CompletedTask; }
}

// Usage — business code depends on the interface
ICustomerRepository repo = new InMemoryCustomerRepository();
await repo.AddAsync(new Customer(1, "Ann", "ann@example.com"));
var ann = await repo.GetByIdAsync(1);
```

> **Note:** EF Core's `DbSet<T>` already acts like a repository, and `DbContext` like a unit of work. Adding your own repository layer on top is a team choice — useful for hiding complex queries or switching data stores, but extra code otherwise.

### Unit of Work

**Problem:** Several changes must be **saved together** in one transaction — all succeed or none do.

```csharp
public interface IUnitOfWork
{
    ICustomerRepository Customers { get; }
    Task<int> SaveChangesAsync();          // commit everything at once
}

// With EF Core, DbContext already IS the unit of work:
// db.Orders.Add(order);
// db.Stock.Update(stock);
// await db.SaveChangesAsync();   ← one transaction for both changes
```

### Dependency Injection

**Problem:** Classes that create their own dependencies (`new SqlRepository()`) are tightly coupled and hard to test.

```csharp
public interface IClock { DateTime UtcNow { get; } }
public class SystemClock : IClock { public DateTime UtcNow => DateTime.UtcNow; }

public class GreetingService(IClock clock)          // the dependency is injected, not created
{
    public string Greet() => clock.UtcNow.Hour < 12 ? "Good morning" : "Good afternoon";
}

// Usage — in ASP.NET Core: builder.Services.AddSingleton<IClock, SystemClock>();
// In a test, pass a fake clock fixed at 9am to check "Good morning".
var service = new GreetingService(new SystemClock());
```

See [Dependency Injection & Middleware](/notes/dotnet/dependency-injection-and-middleware) in the .NET notes.

### CQRS (Command Query Responsibility Segregation)

**Problem:** One model trying to serve both **writes** (with validation and business rules) and **reads** (fast, shaped for screens) gets complicated.

```csharp
// Commands change state and return little or nothing
public record PlaceOrderCommand(int CustomerId, List<int> ProductIds);

// Queries return data and never change state
public record GetOrderSummaryQuery(int OrderId);
public record OrderSummaryDto(int OrderId, string CustomerName, decimal Total, string Status);

public class PlaceOrderHandler
{
    public Task<int> Handle(PlaceOrderCommand cmd)
    {
        // validate, apply business rules, save via the domain model / EF Core
        return Task.FromResult(42);
    }
}

public class GetOrderSummaryHandler
{
    public Task<OrderSummaryDto> Handle(GetOrderSummaryQuery q)
        // read side: often a fast query (Dapper, a view) shaped exactly for the screen
        => Task.FromResult(new OrderSummaryDto(q.OrderId, "Ann", 19.99m, "Paid"));
}

// Usage
var orderId = await new PlaceOrderHandler().Handle(new PlaceOrderCommand(7, [1, 2]));
var summary = await new GetOrderSummaryHandler().Handle(new GetOrderSummaryQuery(orderId));
```

Often combined with the Mediator pattern (MediatR) and vertical slices. Separate read/write **databases** are an optional, more advanced step.

### Specification

**Problem:** Business rules for **filtering** ("premium customer", "overdue invoice") get duplicated across queries.

```csharp
using System.Linq.Expressions;

public record Invoice(int Id, DateTime DueDate, bool IsPaid);

public abstract class Specification<T>
{
    public abstract Expression<Func<T, bool>> ToExpression();
    public bool IsSatisfiedBy(T item) => ToExpression().Compile()(item);
}

public class OverdueInvoiceSpec(DateTime today) : Specification<Invoice>
{
    public override Expression<Func<Invoice, bool>> ToExpression() => i => !i.IsPaid && i.DueDate < today;
}

// Usage — the same rule works in memory and (with EF Core) in SQL
var spec = new OverdueInvoiceSpec(DateTime.Today);
var invoices = new List<Invoice> { new(1, DateTime.Today.AddDays(-5), false), new(2, DateTime.Today, true) };
var overdue = invoices.AsQueryable().Where(spec.ToExpression()).ToList();   // db.Invoices.Where(...) with EF
```

### Result pattern

**Problem:** Using exceptions for **expected** failures (validation, "not found") makes control flow hard to follow.

```csharp
public record Result<T>(bool IsSuccess, T? Value, string? Error)
{
    public static Result<T> Ok(T value) => new(true, value, null);
    public static Result<T> Fail(string error) => new(false, default, error);
}

public static class Accounts
{
    public static Result<decimal> Withdraw(decimal balance, decimal amount) =>
        amount > balance
            ? Result<decimal>.Fail("Insufficient funds")
            : Result<decimal>.Ok(balance - amount);
}

// Usage — the caller must handle both outcomes
var result = Accounts.Withdraw(50m, 80m);
Console.WriteLine(result.IsSuccess ? $"New balance {result.Value}" : result.Error);
```

The TypeScript equivalent is a **discriminated union** — see [Error Handling](/notes/typescript/error-handling) in the TypeScript notes.

### Event Sourcing (briefly)

Instead of storing only the **current** state, store every **event** that happened (`OrderPlaced`, `ItemAdded`, `OrderShipped`) and rebuild the state by replaying them. You get a full audit history and can rebuild read models, but it adds a lot of complexity. Usually paired with CQRS.

---

## Anti-patterns

| Anti-pattern | What it looks like | Better |
|---|---|---|
| **God object** | One class that knows and does everything | Split by responsibility (SRP) |
| **Service Locator** | `ServiceLocator.Get<IEmail>()` inside methods — hidden dependencies | Constructor injection |
| **Singleton abuse** | Static global state everywhere | DI-managed singletons behind interfaces |
| **Anemic domain model** | Entities with only data; all logic in "manager" services | Put behaviour with the data when the domain is rich |
| **Golden hammer** | Using one favourite pattern or tool for everything | Choose the simplest thing that fits |
| **Pattern overuse** | Factories, builders and strategies for code with one implementation | YAGNI — add the pattern when the need appears |
| **Big ball of mud** | No recognisable structure | Layers, modules, vertical slices |

## Choosing a pattern

| If you need to… | Consider |
|---|---|
| Pick an algorithm at runtime | Strategy |
| Add caching/logging/retries without changing a class | Decorator |
| Use a third-party API behind your own interface | Adapter |
| Hide a multi-step process behind one call | Facade |
| React to changes in several places | Observer |
| Support undo or queue actions | Command |
| Build objects with many optional parts | Builder |
| Decide which class to create at runtime | Factory |
| Model allowed transitions between statuses | State |
| Process a request through ordered steps | Chain of Responsibility |

## Quick recap

- **Creational:** Singleton, Factory Method, Abstract Factory, Builder, Prototype.
- **Structural:** Adapter (fit an interface), Decorator (add behaviour), Facade (simplify), Proxy (control access), Composite (trees).
- **Behavioural:** Strategy, Observer, Command, Mediator, Template Method, Chain of Responsibility, State, Iterator.
- **Enterprise:** Repository, Unit of Work, DI, CQRS, Specification, Result.
- You already use many: middleware = Chain of Responsibility, events = Observer, Vue reactivity = Proxy, `DbContext` = Unit of Work.
- Reach for a pattern to solve a real problem — not by default.
