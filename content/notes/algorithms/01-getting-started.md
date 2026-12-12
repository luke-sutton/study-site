# Getting Started

> **Remember:** An **algorithm** is a step-by-step recipe for solving a problem; a **data structure** is a way of organising data so the steps are fast. Learning a handful of each, plus **Big O** to compare them, is what coding interviews and efficient code rely on.

## What an algorithm is

An algorithm takes an **input**, follows clear steps, and produces an **output**. Finding the largest number in a list is an algorithm:

```js
function largest(numbers) {
  let best = numbers[0]               // 1. start with the first number
  for (const n of numbers) {          // 2. look at every number
    if (n > best) best = n            // 3. keep the bigger one
  }
  return best                         // 4. the answer
}

largest([3, 9, 2, 7])   // 9
```

## What a data structure is

A data structure stores data in a particular shape. The shape decides which operations are quick:

| Structure | Quick at | Everyday example |
|---|---|---|
| Array / list | Getting item number *i* | A numbered list of songs |
| Hash map / dictionary | Looking up a value by key | A phone book |
| Stack | Taking the most recent item | A pile of plates |
| Queue | Taking the oldest item | A queue at a shop |
| Tree | Keeping things sorted and searchable | A family tree, folders |
| Graph | Modelling connections | A road map, social network |

## Why it matters

The same problem can be solved in ways that differ hugely in speed. Checking a list for duplicates by comparing every pair takes about **n²** steps; using a set takes about **n**. For a million items that's a trillion steps versus a million. [Big O](/notes/algorithms/big-o) is how we describe that difference.

## How to study this topic

1. Learn **Big O** first: you'll use it on every page.
2. Learn the basic structures one at a time: arrays, linked lists, stacks and queues, hash tables.
3. Learn **recursion**, then searching and sorting.
4. Move on to trees, graphs, common problem-solving patterns and dynamic programming.
5. Practise on real problems in [Coding Challenges](/challenges), which are grouped by pattern.

> **Tip:** Draw things. Boxes and arrows on paper make linked lists, trees and recursion far easier to follow. See also [Tracing Code by Hand](/notes/reading-code/tracing-code-by-hand).

## Quick recap

- Algorithm = steps from input to output; data structure = how the data is organised.
- The right structure makes the important operations fast.
- Big O compares how approaches scale.
- Study in order: Big O → basic structures → recursion → search/sort → trees and graphs → patterns → DP.
