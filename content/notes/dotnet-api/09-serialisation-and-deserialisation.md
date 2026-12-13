# Serialisation & Deserialisation

> **Remember:** **Serialisation** turns an object into text (usually JSON) to send or store; **deserialisation** turns the text back into an object. .NET uses **System.Text.Json**. ASP.NET Core uses **web defaults** (camelCase names, case-insensitive reading); a bare `JsonSerializer` call **doesn't**. Shape your JSON with **DTOs** and a few attributes, and never deserialise untrusted data into "any type".

## What and why

Objects live in your program's memory. To send one over HTTP, save it to a file or put it in a cache, you need to turn it into **text or bytes**: that's serialisation. The other side reads the text and builds a new object: deserialisation.

```text
Product object  ──serialise──▶  {"id":1,"name":"Desk lamp","price":24.99}  ──deserialise──▶  Product object
```

ASP.NET Core does this for you all the time: it **deserialises** the request body into your DTO parameter, and **serialises** whatever you return into the response. Knowing the rules explains most "why is this field null?" bugs.

## System.Text.Json basics

```csharp
using System.Text.Json;

public record Product(int Id, string Name, decimal Price, Category Category, string? Notes);
public enum Category { Home, Garden }

var product = new Product(1, "Desk lamp", 24.99m, Category.Home, null);

string json = JsonSerializer.Serialize(product);
// {"Id":1,"Name":"Desk lamp","Price":24.99,"Category":0,"Notes":null}

Product? back = JsonSerializer.Deserialize<Product>(json);
```

## Web defaults vs plain defaults

This is the most common surprise:

| | `JsonSerializer` on its own | ASP.NET Core (requests and responses) |
|---|---|---|
| Property names written as | `PascalCase` (`"Name"`) | **camelCase** (`"name"`) |
| Reading names | **Case-sensitive** | Case-**in**sensitive |
| Numbers in quotes (`"42"`) | Rejected | Accepted |

So `JsonSerializer.Deserialize<Product>("{\"id\":2,\"name\":\"Pen\"}")` gives a product with `Id = 0` and `Name = null`: the names don't match exactly, and **nothing fails**. Use the web defaults whenever you work with JSON from or for the web:

```csharp
var web = new JsonSerializerOptions(JsonSerializerDefaults.Web);

JsonSerializer.Serialize(product, web);
// {"id":1,"name":"Desk lamp","price":24.99,"category":0,"notes":null}
```

> **Tip:** Create your `JsonSerializerOptions` **once** and reuse it (for example as a `static readonly` field). Building a new one for every call is slow, because it caches type information internally.

## Configuring JSON for the whole API

```csharp
// Minimal APIs
builder.Services.ConfigureHttpJsonOptions(o =>
{
    o.SerializerOptions.Converters.Add(new JsonStringEnumConverter());          // "Home" instead of 0
    o.SerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull; // leave out nulls
});

// Controllers
builder.Services.AddControllers().AddJsonOptions(o =>
    o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));
```

With those settings, the product is returned as:

```json
{
  "id": 1,
  "name": "Desk lamp",
  "price": 24.99,
  "category": "Home"
}
```

> **Note:** Enums as **strings** are easier to read and safer: adding a new value in the middle of the enum doesn't silently change what `2` means.

## Shaping JSON with attributes

```csharp
public class User
{
    public int Id { get; set; }

    [JsonPropertyName("email_address")]   // a different name in JSON
    public string Email { get; set; } = "";

    [JsonIgnore]                           // never written or read
    public string PasswordHash { get; set; } = "";

    public string DisplayName { get; set; } = "";
}
// {"id":7,"email_address":"ann@example.com","displayName":"Ann"}
```

| Attribute | Effect |
|---|---|
| `[JsonPropertyName("x")]` | Use `x` as the JSON name |
| `[JsonIgnore]` | Leave the property out (also `Condition = WhenWritingNull`) |
| `[JsonRequired]` | Fail if the property is **missing** from the JSON |
| `[JsonPropertyOrder(1)]` | Control the order of properties |
| `[JsonConverter(typeof(…))]` | Use a custom converter for this property or type |

> **Warning:** `[JsonIgnore]` on a class you also store in the database is a sticking plaster. The better fix is a **DTO** that simply doesn't have a `PasswordHash` property, so it can never leak by accident.

## Missing and extra properties

By default, deserialisation is **forgiving**:

- A property **missing** from the JSON keeps its default (`0`, `false`, `null`). `{"email":"a@b.c"}` into a record with `bool AcceptTerms` gives `AcceptTerms = false`, without an error.
- An **extra** property that the type doesn't have is ignored.

Make it stricter when that matters:

```csharp
public class Signup
{
    public string Email { get; set; } = "";

    [JsonRequired]                     // missing → JsonException → 400 Bad Request
    public bool AcceptTerms { get; set; }
}

var strict = new JsonSerializerOptions(JsonSerializerDefaults.Web)
{
    UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow, // unknown property → error
};
```

`required` members in C# (`public required string Email { get; set; }`) are treated the same way as `[JsonRequired]`.

## Dates and times

System.Text.Json writes dates in **ISO 8601** format, which every language can read:

```csharp
public record Event(string Title, DateTimeOffset StartsAt, DateOnly Day);
// {"title":"Launch","startsAt":"2026-03-01T09:30:00+00:00","day":"2026-03-01"}
```

- Prefer **`DateTimeOffset`** (or UTC `DateTime`) for moments in time, so the time zone isn't lost.
- Use **`DateOnly`** for dates without a time, such as a birthday.
- JavaScript's `JSON.parse` leaves dates as **strings**; the front end must convert them (see [Serialisation & Deserialisation](/notes/vue/serialisation-and-deserialisation) in Vue).

## Polymorphism: a list of different types

If you serialise a `Shape[]` that holds circles and squares, .NET needs to know which is which when reading it back. Add a **type discriminator**:

```csharp
[JsonPolymorphic(TypeDiscriminatorPropertyName = "type")]
[JsonDerivedType(typeof(Circle), "circle")]
[JsonDerivedType(typeof(Square), "square")]
public abstract record Shape;
public record Circle(double Radius) : Shape;
public record Square(double Side) : Shape;

// [{"type":"circle","radius":2},{"type":"square","side":3}]
```

Only the types you list are allowed, which keeps it safe.

## Reference cycles

Classes that model database tables often point at each other (you'll see this in [Entity Framework Core](/notes/dotnet-api/entity-framework-core)): an `Order` has a `Customer`, and the `Customer` has a list of `Orders`. Serialising that loops for ever, so .NET throws **"A possible object cycle was detected"**.

- **Best fix:** return a DTO with only the fields the client needs. It also stops you leaking columns.
- **Quick fix:** `ReferenceHandler = ReferenceHandler.IgnoreCycles` in the options.

## Calling other APIs

`HttpClient` has JSON helpers that use the web defaults:

```csharp
var product = await http.GetFromJsonAsync<Product>("https://api.example.com/products/1");

var response = await http.PostAsJsonAsync("https://api.example.com/orders", newOrder);
response.EnsureSuccessStatusCode();
var created = await response.Content.ReadFromJsonAsync<Order>();
```

## Faster: source generation

By default, System.Text.Json uses **reflection** to discover your properties at run time. A **source generator** does that work at compile time instead: faster start-up, less memory, and required for **Native AOT** apps.

```csharp
[JsonSerializable(typeof(Product))]
[JsonSerializable(typeof(List<Product>))]
public partial class AppJsonContext : JsonSerializerContext;

string json = JsonSerializer.Serialize(product, AppJsonContext.Default.Product);

// Use it for the whole API:
builder.Services.ConfigureHttpJsonOptions(o =>
    o.SerializerOptions.TypeInfoResolverChain.Insert(0, AppJsonContext.Default));
```

## Newtonsoft.Json

Older projects use **Newtonsoft.Json** (`JsonConvert.SerializeObject`). It has more features but is slower; System.Text.Json is the default for new code. You can switch controllers to it with `AddNewtonsoftJson()` if an old library depends on it.

> **Warning:** Never turn on Newtonsoft's `TypeNameHandling` (anything other than `None`) for data you don't control. It lets the JSON choose **which .NET type to create**, which attackers have used to run code on servers. This is **insecure deserialisation** (see [The OWASP Top 10](/notes/security/owasp-top-10)).

## Quick recap

- Serialise = object → JSON; deserialise = JSON → object. ASP.NET Core does both for every request.
- `JsonSerializer` alone is PascalCase and **case-sensitive**; ASP.NET Core uses web defaults (camelCase, case-insensitive). Use `JsonSerializerDefaults.Web`.
- Configure once with `ConfigureHttpJsonOptions` / `AddJsonOptions`: string enums, ignore nulls.
- `[JsonPropertyName]`, `[JsonIgnore]`, `[JsonRequired]`; but prefer DTOs.
- Missing properties become defaults silently; use `[JsonRequired]` and `UnmappedMemberHandling.Disallow` to be strict.
- ISO 8601 dates; `DateTimeOffset` for moments, `DateOnly` for dates.
- Polymorphism with `[JsonPolymorphic]`; avoid cycles with DTOs; source generation for speed and AOT.
