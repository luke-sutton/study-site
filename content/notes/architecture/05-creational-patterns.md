# Creational Patterns

> **Remember:** Creational patterns control **how objects are created**: one shared instance (**Singleton**), letting a method decide the class (**Factory Method**), families of related objects (**Abstract Factory**), step-by-step construction (**Builder**) and copying (**Prototype**). In modern apps, a DI container handles much of this.

## Singleton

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

## Factory Method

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

## Abstract Factory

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

## Builder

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

## Prototype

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

## Quick recap

- Singleton: one shared instance; prefer a DI-registered singleton to static state.
- Factory Method / Abstract Factory: decide which class (or family) to create at runtime.
- Builder: build objects with many optional parts step by step.
- Prototype: create by copying an existing object.
