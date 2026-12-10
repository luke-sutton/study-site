# How to Read Code

> **Remember:** Read code **from the outside in**: the name, the inputs and the output first, then the body. Read with a **question** in mind, and when you're not sure what a line does, **trace it by hand** or **run it** and look.

## Why reading code matters

Developers spend far more time **reading** code than writing it: fixing bugs, reviewing a teammate's pull request, using a library, or joining a project that already has thousands of lines. Interviews test it too: "What does this function return?" and "Walk me through this code" are common questions.

Reading code is a skill you can practise, like reading a map. You don't read a map by staring at every road; you find where you are, where you're going, and the main routes between. Code is the same.

## Read from the outside in

Before reading any line of a function's body, answer these questions from the outside:

1. **What's it called?** A good name tells you the purpose: `countVowels`, `isValid`, `findUser`.
2. **What goes in?** Look at the parameters and their types.
3. **What comes out?** Look for `return` statements and the return type.
4. **What's the shape?** Skim for the structure: a loop? An `if` chain? A call to another function?
5. **Only now, the details.** Read the body line by line.

Try it on this function before reading the explanation below:

```js
function countVowels(text) {
  let count = 0
  for (const ch of text.toLowerCase()) {
    if ('aeiou'.includes(ch)) count++
  }
  return count
}

console.log(countVowels('Reading Code'))   // 5
```

```python
def count_vowels(text):
    count = 0
    for ch in text.lower():
        if ch in "aeiou":
            count += 1
    return count

print(count_vowels("Reading Code"))   # 5
```

```swift
func countVowels(_ text: String) -> Int {
    var count = 0
    for ch in text.lowercased() {
        if "aeiou".contains(ch) { count += 1 }
    }
    return count
}

print(countVowels("Reading Code"))   // 5
```

```csharp
int CountVowels(string text)
{
    int count = 0;
    foreach (char ch in text.ToLower())
    {
        if ("aeiou".Contains(ch)) count++;
    }
    return count;
}

Console.WriteLine(CountVowels("Reading Code"));   // 5
```

From the outside: it's called `countVowels`, takes some text and returns a number. The shape is a loop with an `if` inside. So before reading the details you can already guess: *"it goes through each character and counts the vowels"*. The details confirm it, and also tell you something the name doesn't: it lowercases the text first, so capital vowels count too.

## Read with a question in mind

You rarely need to understand **every** line. Decide what you're trying to find out, and read just enough to answer it:

| Your question | Where to look |
|---|---|
| What does this function give back? | The `return` statements |
| Why is this value wrong? | Every line that **changes** that variable |
| When does this code run? | Who **calls** it (use "find references" in your editor) |
| What happens with empty input? | The first few lines, for checks like `if (list.length === 0)` |
| Can this crash? | Indexing (`a[i]`), unwrapping (`!`), division, `null` values |

## Run it, change it, print it

You don't have to work everything out in your head. Code is an experiment you can run:

- **Run it** with a small input and see what comes out.
- **Print values** in the middle (`console.log`, `print`, `Console.WriteLine`) to see what a variable holds at each step.
- **Change one thing** (an input, a condition) and predict the result before running it again. If your prediction was wrong, you've found the part you don't understand yet.
- **Use a debugger** to pause on a line and step through. See [Tracing Code by Hand](/notes/reading-code/tracing-code-by-hand).

## What's in this topic

| Page | What you'll practise |
|---|---|
| [Tracing Code by Hand](/notes/reading-code/tracing-code-by-hand) | Following values line by line with a trace table |
| [Following Control Flow](/notes/reading-code/following-control-flow) | Which lines run, in what order, and how many times |
| [Reading Functions & Recursion](/notes/reading-code/reading-functions-and-recursion) | Following calls, return values and the call stack |
| [Common Patterns at a Glance](/notes/reading-code/common-patterns-at-a-glance) | Recognising running totals, counters, searches and more |
| [Spotting Bugs](/notes/reading-code/spotting-bugs) | The usual suspects when code gives the wrong answer |
| [Reading an Unfamiliar Codebase](/notes/reading-code/reading-an-unfamiliar-codebase) | Finding your way round a whole project |

> **Tip:** Test yourself with the [Reading Code quiz](/quiz?topics=reading-code). Every language quiz also has "What does this print?" questions. They're the best way to practise what this topic teaches: [JavaScript](/quiz?topics=javascript), [TypeScript](/quiz?topics=typescript), [Python](/quiz?topics=python), [C#](/quiz?topics=csharp), [Swift](/quiz?topics=swift).

## Quick recap

- Outside in: name → inputs → output → shape → details.
- Read with a specific question, and only as much as you need to answer it.
- Unsure? Trace it by hand, print values, or run it in a debugger.
