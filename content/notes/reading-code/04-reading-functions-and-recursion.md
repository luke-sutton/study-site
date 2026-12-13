# Reading Functions & Recursion

> **Remember:** When code calls a function, **jump into it** with the argument values, run it to the end, then **come back** with the return value. Recursion is the same thing many times over: keep track of each call on a **call stack** until you reach the base case, then work back up.

## Arguments become parameters

When a function is called, each **argument** (the value passed in) is copied into the matching **parameter** (the name inside the function). To read the call, substitute the values in.

```js
function price(cost, quantity, discount = 0) {
  return cost * quantity - discount
}

console.log(price(4, 3))      // 12
console.log(price(4, 3, 2))   // 10
```

```python
def price(cost, quantity, discount=0):
    return cost * quantity - discount

print(price(4, 3))      # 12
print(price(4, 3, 2))   # 10
```

```csharp
int Price(int cost, int quantity, int discount = 0)
{
    return cost * quantity - discount;
}

Console.WriteLine(Price(4, 3));      // 12
Console.WriteLine(Price(4, 3, 2));   // 10
```

In the first call, `cost` is 4, `quantity` is 3, and `discount` uses its **default** of 0: 4 × 3 − 0 = 12.

## Returning is not printing

A function **returns** a value to the code that called it. **Printing** just shows text on the screen. A function that prints but doesn't return gives back nothing (`undefined` in JavaScript, `None` in Python).

```js
function shout(word) {
  console.log(word.toUpperCase())   // prints, but returns nothing
}

const result = shout('hi')   // prints HI
console.log(result)          // undefined
```

```python
def shout(word):
    print(word.upper())     # prints, but returns nothing

result = shout("hi")        # prints HI
print(result)               # None
```

When you read `const x = something()`, the only thing that ends up in `x` is what `something` **returns**.

## Can a function change what you pass in?

It depends on **what** you pass:

- **Simple values** (numbers, booleans, and strings in these languages) are copied. The function gets its own copy, so changing it inside doesn't affect the caller.
- **Objects and lists** are passed as a **reference** to the same object. If the function **changes the object** (adds an item, sets a property), the caller sees the change. If it **reassigns** the parameter to a new object, the caller doesn't.

```js
function addItem(list) {
  list.push('milk')        // changes the same array the caller has
}
function replace(list) {
  list = ['tea']           // only changes the local name
}

const shopping = ['bread']
addItem(shopping)
replace(shopping)
console.log(shopping)      // [ 'bread', 'milk' ]
```

```python
def add_item(items):
    items.append("milk")     # changes the same list the caller has

def replace(items):
    items = ["tea"]          # only changes the local name

shopping = ["bread"]
add_item(shopping)
replace(shopping)
print(shopping)              # ['bread', 'milk']
```

```csharp
void AddItem(List<string> list)
{
    list.Add("milk");                 // changes the same list the caller has
}
void Replace(List<string> list)
{
    list = new List<string> { "tea" }; // only changes the local name
}

var shopping = new List<string> { "bread" };
AddItem(shopping);
Replace(shopping);
Console.WriteLine(string.Join(", ", shopping));   // bread, milk
```

> **Gotcha:** C# `struct`s are different: they're **values**, so a function gets a copy unless the parameter is marked `ref`. Lists, arrays and classes are shared by reference.

## Default lists are shared in Python

Python works out a default value **once**, when the function is defined, not on every call. So a default list (or dictionary) is **one shared object** that keeps everything earlier calls put in it:

```python
def add(item, bag=[]):
    bag.append(item)
    return bag

print(add(1))   # [1]
print(add(2))   # [1, 2]: the same list as last time
```

**Fix:** default to `None` and create a fresh list inside the function:

```python
def add(item, bag=None):
    if bag is None:
        bag = []
    bag.append(item)
    return bag

print(add(1))   # [1]
print(add(2))   # [2]
```

JavaScript and C# don't have this trap: JavaScript re-creates a default like `bag = []` on every call, and C# only allows constant defaults. More in [The mutable default argument trap](/notes/python/functions#the-mutable-default-argument-trap).

## Following a chain of calls

When one function calls another, the first one **pauses** and waits. Read it like a stack of sticky notes: put a new note on top for each call, and take it off when that call returns.

```python
def double(n):
    return n * 2

def add_one(n):
    return n + 1

def process(n):
    return add_one(double(n))

print(process(5))   # 11
```

`process(5)` pauses to call `double(5)`, which returns 10. Then it calls `add_one(10)`, which returns 11. **Inner calls run first**: in `add_one(double(n))`, `double` runs before `add_one`.

## Scope: which variable does a name mean?

A variable created **inside** a function is **local**: it exists only while that call runs, and code outside can't see it. If a local variable has the same name as one outside, the inner one **shadows** (hides) the outer one inside the function. They're two separate variables.

```js
let total = 10
function add(n) {
  let total = 0      // a new, local total: shadows the outer one
  total += n
  return total
}
console.log(add(5))  // 5
console.log(total)   // 10: the outer total never changed
```

```python
total = 10
def add(n):
    total = 0        # assigning creates a new, local total
    total += n
    return total

print(add(5))   # 5
print(total)    # 10
```

```csharp
int total = 10;
int Add(int n)
{
    int total = 0;   // a new, local total: shadows the outer one
    total += n;
    return total;
}
Console.WriteLine(Add(5));   // 5
Console.WriteLine(total);    // 10
```

When you trace, give each scope its **own columns** in the trace table, so the two `total`s can't get mixed up. A function **without** its own variable of that name uses the outer one. JavaScript and C# let it change the outer variable too; Python needs `global` or `nonlocal` for that.

## Closures: functions that remember

A function created inside another function can still use the outer function's variables **after the outer one has returned**. This is a **closure**. Each call of the outer function makes a **fresh** set of variables:

```js
function makeCounter() {
  let count = 0
  return () => ++count
}

const a = makeCounter()
const b = makeCounter()
a(); a()
console.log(a(), b())   // 3 1: a and b each have their own count
```

```python
def make_counter():
    count = 0
    def increment():
        nonlocal count
        count += 1
        return count
    return increment

a = make_counter()
b = make_counter()
a(); a()
print(a(), b())   # 3 1
```

```csharp
Func<int> MakeCounter()
{
    int count = 0;
    return () => ++count;
}

var a = MakeCounter();
var b = MakeCounter();
a(); a();
Console.WriteLine($"{a()} {b()}");   // 3 1
```

A closure keeps the **variable itself**, not a copy of its value at the time. That matters in loops:

```js
const fns = []
for (var i = 0; i < 3; i++) {
  fns.push(() => i)
}
console.log(fns.map(f => f()))   // [ 3, 3, 3 ]
```

`var` makes **one** `i` shared by the whole loop, and every function reads it after the loop has finished, when it's 3. With `let`, each pass gets its own `i`, and the result is `[ 0, 1, 2 ]`.

> **Gotcha:** Python has the same trap: `[lambda: i for i in range(3)]` gives three functions that all return 2. In C#, `foreach` gives each pass its own variable, but a `for (int i = …)` loop shares one, just like `var`. See [Closures](/notes/javascript/scope-and-closures#closures) for more.

## Reading recursion

A **recursive** function calls itself. To read one, find two things:

1. The **base case**: the input it answers directly, without calling itself.
2. The **recursive step**: how each call makes the problem **smaller**, so it eventually reaches the base case.

```js
function sumTo(n) {
  if (n === 0) return 0          // base case
  return n + sumTo(n - 1)        // smaller problem
}

console.log(sumTo(4))   // 10
```

```python
def sum_to(n):
    if n == 0:                  # base case
        return 0
    return n + sum_to(n - 1)    # smaller problem

print(sum_to(4))   # 10
```

```csharp
int SumTo(int n)
{
    if (n == 0) return 0;        // base case
    return n + SumTo(n - 1);     // smaller problem
}

Console.WriteLine(SumTo(4));   // 10
```

Trace it by writing each call underneath the one that made it. Go **down** until the base case, then **back up**, filling in each answer:

```text
sumTo(4) = 4 + sumTo(3)                    ↓ going down
           sumTo(3) = 3 + sumTo(2)
                      sumTo(2) = 2 + sumTo(1)
                                 sumTo(1) = 1 + sumTo(0)
                                            sumTo(0) = 0        ← base case
                                 sumTo(1) = 1 + 0 = 1           ↑ coming back up
                      sumTo(2) = 2 + 1 = 3
           sumTo(3) = 3 + 3 = 6
sumTo(4) = 4 + 6 = 10
```

> **Warning:** If the recursive step doesn't make the problem smaller, or there's no base case, the calls never stop and the program crashes with a **stack overflow**. When reading recursion, check that every path eventually reaches the base case.

There's more on recursion in [Recursion](/notes/algorithms/recursion).

## Quick recap

- Substitute the arguments into the parameters, then read the body.
- Only what's **returned** comes back; printing isn't returning.
- Changing an object or list inside a function is visible to the caller; reassigning the parameter isn't (C# structs are copied).
- A Python default list is created once and shared between calls: default to `None` instead.
- A local variable with the same name **shadows** the outer one; they're separate.
- A closure remembers the outer function's **variables** (not their values at the time); `var` in a loop shares one variable.
- Inner calls run first. For recursion, go down to the base case, then build the answers back up.
