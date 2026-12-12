# Behavioural Patterns

> **Remember:** Behavioural patterns are about **how objects communicate and share work**: swap algorithms (**Strategy**), notify subscribers (**Observer**), wrap requests as objects (**Command**), route through a hub (**Mediator**), fix the steps of an algorithm (**Template Method**), pass along a chain (**Chain of Responsibility**), change behaviour with state (**State**) and walk collections (**Iterator**).

## Strategy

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

## Observer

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

## Command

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

## Mediator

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

## Template Method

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

## Chain of Responsibility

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

## State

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

## Iterator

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

## Quick recap

- Strategy: swappable algorithms behind one interface.
- Observer: events and subscriptions.
- Command: requests as objects for undo and queues.
- Mediator: talk through a central hub.
- Template Method: base class fixes the steps.
- Chain of Responsibility: middleware pipelines.
- State: behaviour depends on the current state.
- Iterator: walk any collection the same way.
