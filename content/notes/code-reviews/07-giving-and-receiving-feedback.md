# Giving & Receiving Feedback

> **Remember:** Review the **code**, not the person. Good comments are **specific**, explain **why**, suggest a **way forward**, and say **how much it matters** (a blocker, a suggestion or a nit). Ask questions when you're unsure, and say what's **good** too. When receiving a review, assume good intent, don't take it personally, explain your reasoning, and reply to every comment.

## Why the words matter

A review is a conversation between people, written in short comments with no tone of voice. "Why did you do this?" can read as curious or as an accusation. The same technical point, worded badly, can make someone defensive, slow the team down, and put people off asking for reviews at all.

Good review culture means people **want** their code reviewed, because they come out of it with better code and having learned something.

## Principles for reviewers

| Principle | Instead of | Try |
|---|---|---|
| **About the code, not the person** | "You always forget null checks." | "This could throw if `user` is null. Could we guard against that?" |
| **Specific** | "This is confusing." | "I lost track of which branch handles refunds. Could the nested `if`s become guard clauses?" |
| **Explain why** | "Use a constant." | "A `VAT_RATE` constant would explain `0.2` and keep it in one place when it changes." |
| **Suggest, don't command** | "Change this to a map." | "What do you think about a lookup object here? It would remove the `switch`." |
| **Ask when unsure** | "This is wrong." | "Should this be `<=`? I think an order of exactly £100 should qualify, but I might be wrong." |
| **Say how much it matters** | (Every comment looks equally important) | Label it: **blocking**, **suggestion**, **nit** (see below) |
| **Praise good work** | (Only ever pointing out problems) | "Nice: the tests for the edge cases make this really easy to trust." |
| **"We", not "you"** | "You need to fix this." | "We should handle the timeout here." |

## Label your comments

Labels tell the author what **must** change before merging and what's optional. Many teams use **Conventional Comments**:

| Label | Means | Example |
|---|---|---|
| **issue (blocking)** | Must be fixed before merging | "**issue (blocking):** this query joins user input into SQL, so it's open to SQL injection. Could we use a parameter?" |
| **suggestion** | A recommended improvement; the author can decide | "**suggestion:** extract the shipping rules into `calculateShipping()`?" |
| **question** | You want to understand, not necessarily change | "**question:** why do we retry three times here?" |
| **nit** | Tiny, personal or cosmetic; fine to ignore | "**nit:** `userList` → `users`?" |
| **thought** | An idea for later, not for this PR | "**thought:** we could cache this if it gets slow." |
| **praise** | Something done well | "**praise:** great test names!" |

> **Tip:** If you have more than a handful of nits, you're probably commenting on things a formatter or linter should handle. Add the rule to the tools instead.

## Approve, comment or request changes

| Decision | When |
|---|---|
| **Approve** | It's good to merge, perhaps with small optional suggestions |
| **Approve with comments** | A few small fixes you trust the author to make without another look |
| **Comment** | You've left questions but haven't decided yet |
| **Request changes** | Something must change first: a bug, a security problem, a design issue |

Don't block a pull request over personal preference. "I'd have written it differently" isn't a reason to request changes if the code is correct, clear and consistent.

## When text isn't working

If a thread passes **three or four** replies without agreement, stop typing and **talk** (a quick call or a chat at a desk). Then write a short summary back in the PR so others can see the decision. Long comment arguments waste time and harden positions.

## Being a responsive reviewer

- Review **soon**: a PR waiting days blocks the author and invites painful merge conflicts.
- If you can't review properly, say so ("I'll look this afternoon") or hand it to someone else.
- Review in **one pass** where possible, so the author gets all your feedback at once rather than a new batch every round.
- When the author has replied, **re-review promptly** and resolve threads that are done.

## Receiving feedback well

| Do | Avoid |
|---|---|
| Assume good intent: they're helping the code, not attacking you | Treating comments as personal criticism |
| Thank people for catching things | Arguing to "win" |
| Explain your reasoning if you disagree, with evidence | Silently ignoring comments |
| Reply to **every** comment: "Done", "Good catch", or why not | Marking threads resolved without a reply |
| Ask what they mean if a comment is unclear | Guessing, then redoing it twice |
| Push back politely on things you think are wrong | Accepting every suggestion even when you disagree |
| Learn the patterns: if the same comment keeps coming up, fix your habit | Making the same mistake in the next PR |

It's fine to disagree. A good reply explains **why**:

> Thanks! I kept the `switch` because each case does more than return a value (they log and update different counters), so a lookup table would need functions in it. Happy to change it if you still think it's clearer.

## Reviews for learning

- **Juniors** should review too. Reading other people's code is one of the fastest ways to learn, and their "I don't understand this" comments show where code isn't clear.
- **Explain** the reasoning in comments, with links to docs or team guidelines, so the review teaches, not just corrects.
- **Pair review** a tricky PR on a call, talking through it together.
- Keep a short **team checklist** or style guide so reviews are consistent, rather than depending on who reviews (see [A Review Checklist & Worked Example](/notes/code-reviews/a-review-checklist-and-worked-example)).

## Quick recap

- Review the code, not the person: specific, explain why, suggest a way forward, use "we".
- Label comments: blocking issue, suggestion, question, nit, thought, praise.
- Request changes for real problems, not preferences; move long debates to a conversation.
- Review soon and in one pass.
- Receiving: assume good intent, reply to every comment, explain disagreements, and learn the patterns.
- Everyone, including juniors, should review; it's how teams learn.
