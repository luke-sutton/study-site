# Interview Questions

> **Remember:** Interviewers want to see a **calm, methodical process**: reproduce, read the error, narrow down, form and test a theory, fix the cause, and add a test. Tell a short real story about a bug you fixed if you can.

## Process

### How do you approach a bug you've never seen before?
Reproduce it reliably, read the full error and stack trace, then narrow down where it happens (check the middle of the code path, shrink the input). Form a theory, test it with a print or a breakpoint, fix the **cause**, and add a test so it can't come back. → [Getting Started](/notes/debugging/getting-started)

### Describe a difficult bug you fixed.
Use a short story: the **symptom**, how you **narrowed it down**, the **cause**, the **fix**, and what you **learned** (often "I added a test" or "I added logging"). Pick one where your process mattered, such as an intermittent bug you made reproducible.

### What do you do when a bug only happens sometimes?
Look for what varies between runs: timing and ordering, particular data, the environment, dates and time zones, or randomness. Add logging to capture the failing case, then make that condition happen on purpose so it's reproducible. → [Narrowing It Down](/notes/debugging/narrowing-it-down)

### What's a minimal reproduction, and why make one?
The smallest code and input that still shows the bug, with everything else removed. Making one often reveals the cause, and it's what you need to ask for help or file a bug report.

### How would you find which commit introduced a bug?
`git bisect`: mark a known good and a known bad commit, and git binary-searches the history, asking you to test each middle commit. 1,000 commits take about 10 steps. → [Narrowing It Down](/notes/debugging/narrowing-it-down)

## Tools

### How do you read a stack trace?
Read the error type and message, then find the first line that's in **your** code (skip framework lines). JavaScript and C# list the most recent call **first**; Python lists it **last**. Then follow the bad value back up the stack. → [Reading Error Messages](/notes/debugging/reading-error-messages)

### Print debugging or a debugger: which is better?
Both have a place. Prints are quick, work anywhere (including servers and CI logs) and show values over time. A debugger shows **everything** at one moment, lets you step through and change values, and needs no code edits. Conditional breakpoints and logpoints combine the two. → [Using a Debugger](/notes/debugging/using-a-debugger)

### What's the difference between step over, step into and step out?
Step **over** runs the current line in one go. Step **into** goes inside a function called on that line. Step **out** finishes the current function and returns to its caller.

### What are log levels for?
To control how much is logged: **debug** for detail while developing, **info** for normal events, **warning** for odd but recoverable situations, **error** for failures. Production usually logs info and above. Never log passwords, tokens or personal data. → [Logging & Print Debugging](/notes/debugging/logging-and-print-debugging)

## Web apps

### A button on a web page doesn't work. Where do you start?
Open DevTools. Check the **Console** for JavaScript errors, then the **Network** tab to see whether a request was sent and what status came back. 4xx means the request is wrong; 5xx means check the server logs. → [Debugging Web Apps](/notes/debugging/debugging-web-apps)

### What does a CORS error mean, and how do you fix it?
The browser blocked a response from an API on a different origin because the API didn't allow your origin. Fix it on the **server** by sending `Access-Control-Allow-Origin` for your site, or use a dev-server proxy during development.

### "It works on my machine." What do you check?
Differences between the environments: environment variables and secrets, versions (runtime, packages, database), data, file paths and case sensitivity, time zones, and whether the deployed code is actually the latest build.

## Quick recap

- Describe a clear process, and back it up with a real example.
- Stack traces: error first, then your first line, then follow the value back.
- Know when to print and when to use a debugger.
- Web: Console, Network tab, then server logs.
