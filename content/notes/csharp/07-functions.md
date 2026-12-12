# Functions

> **Remember:** In C#, functions are called **methods**. They live inside a class (or struct/record). Every parameter and return value has a type; `void` means "returns nothing".

## Defining methods

```csharp
public class Calculator
{
    public int Add(int a, int b)            // access modifier, return type, name, parameters
    {
        return a + b;
    }

    public int Square(int x) => x * x;      // expression-bodied method

    public void Log(string message)         // returns nothing
    {
        Console.WriteLine(message);
    }

    public static double Average(params int[] numbers)   // static + variable number of args
        => numbers.Average();
}

var calc = new Calculator();
calc.Add(2, 3);                 // instance method
Calculator.Average(1, 2, 3);    // static method — called on the class
```

With top-level statements you can also write **local functions** directly in `Program.cs`.

## Parameters

```csharp
void Greet(string name, string greeting = "Hello")     // optional parameter
    => Console.WriteLine($"{greeting}, {name}!");

Greet("Ann");
Greet("Ann", "Hi");
Greet(greeting: "Hey", name: "Bo");                    // named arguments
```

### ref, out and in

| Modifier | Meaning |
|---|---|
| (none) | Pass a **copy** of the value (or of the reference, for classes) |
| `ref` | Pass by reference — must be initialised; the method can change it |
| `out` | Method **must** assign it — used to return extra values |
| `in` | Pass by reference, **read-only** (performance for big structs) |

```csharp
if (int.TryParse("42", out int number)) { }   // out: TryParse pattern

void Double(ref int x) => x *= 2;
int n = 5;
Double(ref n);     // n is now 10
```

## Returning multiple values

```csharp
(int Min, int Max) MinMax(int[] nums) => (nums.Min(), nums.Max());   // tuple

var (min, max) = MinMax(new[] { 3, 1, 4 });                          // deconstruct
```

## Overloading

Same name, different parameter lists:

```csharp
int Area(int side) => side * side;
int Area(int width, int height) => width * height;
```

## Lambdas and delegates

Methods can be stored in variables and passed around:

```csharp
Func<int, int, int> add = (a, b) => a + b;       // takes 2 ints, returns int
Action<string> log = msg => Console.WriteLine(msg);  // returns void
Predicate<int> isEven = n => n % 2 == 0;          // returns bool

int Apply(Func<int, int> f, int value) => f(value);
Apply(x => x * 10, 5);                            // 50
```

(See *Generics & Delegates*.)

## Local functions

```csharp
int Factorial(int n)
{
    return Calc(n);

    static int Calc(int x) => x <= 1 ? 1 : x * Calc(x - 1);   // only visible inside Factorial
}
```

## Scope and captured variables

A local variable only exists inside the `{ }` block where it's declared (**block scope**). Parameters live for the whole method.

```csharp
int total = 0;                     // visible for the rest of this method
for (int i = 0; i < 3; i++)        // i only exists inside the loop
{
    int doubled = i * 2;           // only exists inside this block
    total += doubled;
}
// Console.WriteLine(i);           // compile error: i doesn't exist here
Console.WriteLine(total);          // 6
```

Unlike JavaScript and Python, C# won't let an inner block declare a local with the same name as one that's still in scope (compile error CS0136).

Lambdas and local functions can use variables from the method around them. They **capture the variable itself**, not a copy of its value, and keep it alive for as long as they exist:

```csharp
int factor = 2;
Func<int, int> scale = x => x * factor;
factor = 10;
Console.WriteLine(scale(3));       // 30: reads factor when it runs

Func<int> MakeCounter()
{
    int count = 0;
    return () => ++count;          // count lives on after MakeCounter returns
}

var next = MakeCounter();
Console.WriteLine(next());         // 1
Console.WriteLine(next());         // 2
```

> **Gotcha:** A `for` loop has **one** loop variable shared by every pass, so lambdas created inside it all see its final value. `foreach` creates a new variable for each pass. In a `for` loop, copy `i` into a local (`int copy = i;`) and capture that instead.

## Extension methods

Add methods to existing types without modifying them:

```csharp
public static class StringExtensions
{
    public static bool IsBlank(this string? s) => string.IsNullOrWhiteSpace(s);
}

"   ".IsBlank();     // true
```

LINQ (`Where`, `Select`) is built entirely from extension methods.

## Recursion

```csharp
int Fib(int n) => n < 2 ? n : Fib(n - 1) + Fib(n - 2);
```

## Quick recap

- Methods live in types; `void` for no return; `=>` for one-liners.
- Optional and named parameters; `params` for variable arguments.
- `out` for extra results (TryParse), `ref` to modify the caller's variable.
- Tuples return several values; overloads share a name.
- Locals live inside their `{ }` block; lambdas capture variables, not values.
- `Func`/`Action` + lambdas; extension methods add to existing types.
