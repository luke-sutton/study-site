# Strings

> **Remember:** Swift strings are **Unicode-correct value types**. Build them with **interpolation** `"\(value)"`. Because characters can be different sizes, you **can't index with integers** — use `String.Index`, or convert to an `Array` for random access.

## Creating strings

```swift
let name = "Ann"
let greeting = "Hello, \(name)! 2 + 2 = \(2 + 2)"     // interpolation
let multi = """
    Line one
    Line two
    """                                              // multi-line
let raw = #"C:\new\folder and "quotes""#             // raw string: no escapes
var message = ""                                     // empty, mutable
message += "Hi"
message.append("!")
```

Escapes: `\n` newline, `\t` tab, `\"` quote, `\\` backslash.

## Common properties and methods

| Member | Example | Result |
|---|---|---|
| `count` | `"hello".count` | `5` |
| `isEmpty` | `"".isEmpty` | `true` |
| `uppercased()` / `lowercased()` | `"Hi".uppercased()` | `"HI"` |
| `capitalized` (Foundation) | `"hello world".capitalized` | `"Hello World"` |
| `hasPrefix` / `hasSuffix` | `"file.swift".hasSuffix(".swift")` | `true` |
| `contains` | `"hello".contains("ell")` | `true` |
| `split(separator:)` | `"a,b,c".split(separator: ",")` | `["a", "b", "c"]` (Substrings) |
| `components(separatedBy:)` | `"a, b".components(separatedBy: ", ")` | `["a", "b"]` |
| `joined(separator:)` | `["a", "b"].joined(separator: "-")` | `"a-b"` |
| `replacingOccurrences(of:with:)` | `"a-b".replacingOccurrences(of: "-", with: "+")` | `"a+b"` |
| `trimmingCharacters(in:)` | `" hi ".trimmingCharacters(in: .whitespaces)` | `"hi"` |
| `reversed()` | `String("abc".reversed())` | `"cba"` |

(Several of these come from **Foundation** — `import Foundation`.)

## Accessing characters

```swift
let word = "Swift"
word.first                                   // Optional("S")
word.last                                    // Optional("t")
let i = word.index(word.startIndex, offsetBy: 2)
word[i]                                      // "i"
word.prefix(3)                               // "Swi"
word.suffix(2)                               // "ft"
word[0]                                      // ❌ can't subscript with an Int

let chars = Array(word)                      // [Character] — integer indexing works
chars[2]                                     // "i"
```

> **Why no integer indexes?** A `Character` like "👨‍👩‍👧" can be many bytes, so finding the n-th character means walking the string. Swift makes that cost visible.

## Looping over characters

```swift
for char in "hello" {
    print(char)
}
for (index, char) in "hello".enumerated() {
    print(index, char)
}
```

## Substrings

Slicing returns a `Substring`, which shares memory with the original. Convert to `String` to keep it long-term:

```swift
let full = "Hello, World"
let hello = full.prefix(5)        // Substring
let saved = String(hello)         // String
```

## Comparing

```swift
"apple" == "apple"                                  // true
"apple" < "banana"                                  // true
a.lowercased() == b.lowercased()                    // case-insensitive
a.caseInsensitiveCompare(b) == .orderedSame         // Foundation
```

## Numbers to strings and back

```swift
String(42)                          // "42"
Int("42")                           // Optional(42)
Int("abc")                          // nil
String(format: "%.2f", 3.14159)     // "3.14" (Foundation)
price.formatted(.currency(code: "GBP"))   // "£9.99"
```

## Quick recap

- Interpolation `"\(x)"`; `"""` multi-line; `#"..."#` raw strings.
- `count`, `isEmpty`, `contains`, `hasPrefix`, `split`, `joined`.
- No integer subscripts — use `String.Index`, `prefix`/`suffix`, or `Array(string)`.
- Slices are `Substring`; wrap in `String(...)` to store.
