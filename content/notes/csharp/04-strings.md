# Strings

> **Remember:** `string` is an **immutable** reference type. Use `$"..."` **interpolation** to build strings, and `StringBuilder` when appending many times in a loop.

## Creating strings

```csharp
string name = "Ann";
string greeting = $"Hello, {name}! 2 + 2 = {2 + 2}";   // interpolation
string path = @"C:\files\new";                          // verbatim: no escapes
string json = """
    { "name": "Ann" }
    """;                                                // raw string literal (C# 11)
string both = $@"C:\users\{name}";                     // interpolated + verbatim
char letter = 'A';                                      // a single character
```

Escapes: `\n` newline, `\t` tab, `\"` quote, `\\` backslash.

## Formatting

```csharp
decimal price = 1234.5m;
$"{price:C}"          // "£1,234.50" (culture-dependent currency)
$"{price:N2}"         // "1,234.50"
$"{0.256:P0}"         // "26%"
$"{42:D5}"            // "00042"
$"{DateTime.Now:yyyy-MM-dd}"
$"{name,10}"          // right-aligned in 10 characters
$"{name,-10}|"        // left-aligned
```

## Common members

| Member | Example | Result |
|---|---|---|
| `Length` | `"hello".Length` | `5` |
| `ToUpper()` / `ToLower()` | `"Hi".ToUpper()` | `"HI"` |
| `Trim()` / `TrimStart()` / `TrimEnd()` | `"  hi ".Trim()` | `"hi"` |
| `Contains(x)` | `"hello".Contains("ell")` | `true` |
| `StartsWith(x)` / `EndsWith(x)` | `"file.cs".EndsWith(".cs")` | `true` |
| `IndexOf(x)` | `"hello".IndexOf('l')` | `2` (or `-1`) |
| `Substring(start, length)` | `"hello".Substring(1, 3)` | `"ell"` |
| `Replace(a, b)` | `"a-b-c".Replace("-", "+")` | `"a+b+c"` |
| `Split(sep)` | `"a,b,c".Split(',')` | `["a", "b", "c"]` |
| `string.Join(sep, items)` | `string.Join(", ", list)` | `"a, b"` |
| `PadLeft(n, c)` | `"5".PadLeft(3, '0')` | `"005"` |
| `string.IsNullOrWhiteSpace(s)` | | null, empty or spaces? |

```csharp
string s = "hello";
s[0];            // 'h'
s[^1];           // 'o'
s[1..4];         // "ell"
```

## Comparing strings

```csharp
a == b                                                     // value comparison, case-sensitive
string.Equals(a, b, StringComparison.OrdinalIgnoreCase)    // case-insensitive
a.CompareTo(b)                                             // <0, 0, >0 for sorting
```

> **Tip:** Specify a `StringComparison` for case-insensitive checks rather than calling `ToLower()` on both sides.

## StringBuilder

Strings are immutable, so `+=` in a loop creates a new string every time. Use `StringBuilder`:

```csharp
var sb = new StringBuilder();
foreach (var item in items)
{
    sb.Append(item).Append(", ");
}
sb.AppendLine("done");
string result = sb.ToString();
```

## Reversing a string

```csharp
var reversed = new string("hello".Reverse().ToArray());   // "olleh"
```

## Regular expressions

```csharp
using System.Text.RegularExpressions;
Regex.IsMatch("ABC123", @"^[A-Z]{3}\d{3}$");    // true
Regex.Replace("a1b2", @"\d", "#");              // "a#b#"
```

## Quick recap

- `$"..."` interpolation with format specifiers (`:C`, `:N2`, `:yyyy-MM-dd`).
- `@"..."` verbatim, `"""..."""` raw strings.
- `Split`, `Join`, `Substring`, `Replace`, `Contains`, `Trim`.
- Immutable — use `StringBuilder` in loops.
- Use `StringComparison.OrdinalIgnoreCase` for case-insensitive equality.
