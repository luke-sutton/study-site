---
difficulty: Easy
pattern: Two pointers
summary: Return a string with its characters in reverse order, without using a built-in reverse.
---
# Reverse a String

## The task

Write a function `reverseString(s)` that returns the characters of `s` in **reverse order**. The interviewer asks you **not** to use the language's built-in reverse helper.

- **Input:** `s`, a string (it may be empty)
- **Output:** a new string with the same characters, last to first

## Examples

**Example 1**

```text
Input:  s = "hello"
Output: "olleh"
```

**Example 2**

```text
Input:  s = "ab"
Output: "ba"
```

**Example 3**

```text
Input:  s = ""
Output: ""
```

An empty string reversed is still empty.

## Solving it step by step

### Step 1: Understand

*"The first character becomes the last, the second becomes the second-to-last, and so on."*

### Step 2: Clarify

- Return a **new** string, or change a character array **in place**? *(Return a new string.)*
- Could there be emoji or accented letters? *(Mention it: Swift handles these correctly; JavaScript's `split('')` breaks emoji apart, so use `[...s]`.)*

### Step 3: Brute force

Build a new string by adding characters from the end to the front. That works, but repeatedly adding to a string can copy it every time (**O(n²)** in some languages).

### Step 4: Spot the pattern

Swap the **first and last** characters, then the second and second-to-last, moving inwards. That's **two pointers** meeting in the middle. Strings can't be changed in place in these languages, so copy them into an **array of characters** first.

### Step 5: Pseudocode

```text
1. chars = the string as an array of characters
2. left = 0, right = last index
3. while left < right:
4.     swap chars[left] and chars[right]
5.     move left forward one, right back one
6. return chars joined into a string
```

### Step 6: Code

The numbered comments match the pseudocode lines.

```js
function reverseString(s) {
  const chars = [...s]                  // 1. spread keeps emoji in one piece
  let left = 0                          // 2.
  let right = chars.length - 1
  while (left < right) {                // 3.
    ;[chars[left], chars[right]] = [chars[right], chars[left]]   // 4.
    left++                              // 5.
    right--
  }
  return chars.join('')                 // 6.
}
```

```python
def reverse_string(s: str) -> str:
    chars = list(s)                              # 1.
    left, right = 0, len(chars) - 1              # 2.
    while left < right:                          # 3.
        chars[left], chars[right] = chars[right], chars[left]   # 4.
        left += 1                                # 5.
        right -= 1
    return "".join(chars)                        # 6.
```

```swift
func reverseString(_ s: String) -> String {
    var chars = Array(s)                     // 1.
    var left = 0, right = chars.count - 1    // 2.
    while left < right {                     // 3.
        chars.swapAt(left, right)            // 4.
        left += 1                            // 5.
        right -= 1
    }
    return String(chars)                     // 6.
}
```

```csharp
public string ReverseString(string s)
{
    var chars = s.ToCharArray();                                  // 1.
    int left = 0, right = chars.Length - 1;                       // 2.
    while (left < right)                                          // 3.
    {
        (chars[left], chars[right]) = (chars[right], chars[left]); // 4.
        left++;                                                   // 5.
        right--;
    }
    return new string(chars);                                     // 6.
}
```

### Step 7: Walk through

`s = "hello"` → `chars = [h, e, l, l, o]`

| left | right | Swap | chars after |
|---|---|---|---|
| 0 | 4 | h ↔ o | `o e l l h` |
| 1 | 3 | e ↔ l | `o l l e h` |
| 2 | 2 | stop: `left < right` is false | `o l l e h` |

Result: `"olleh"` ✅. The middle character never needs to move.

### Step 8: Complexity & pitfalls

- **Time O(n)**: each swap handles two characters. **Space O(n)** for the character array (strings are immutable in all four languages, so a copy is needed).
- **Pitfall:** `while left <= right` also works, but it swaps the middle character with itself for no reason.
- **Built-ins (mention them after):** JS `[...s].reverse().join('')`, Python `s[::-1]`, Swift `String(s.reversed())`, C# `Array.Reverse(chars)`.

## Quick recap

- Copy the string to a character array, then swap from both ends towards the middle.
- Stop when the pointers meet.
- Say the built-in version too, so the interviewer knows you know it.
