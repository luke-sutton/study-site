# Asynchronous Programming

> **Remember:** `async def` creates a **coroutine**; `await` pauses it while waiting for I/O so other coroutines can run. Use **asyncio** for lots of I/O, **threads** for blocking I/O libraries, and **processes** for CPU-heavy work.

## async / await

```python
import asyncio

async def fetch(n: int) -> int:
    await asyncio.sleep(1)      # pretend this is a network call
    return n * 2

async def main():
    result = await fetch(1)                              # one at a time
    results = await asyncio.gather(fetch(1), fetch(2), fetch(3))   # concurrently (~1s total)
    print(result, results)

asyncio.run(main())             # start the event loop
```

- Calling an `async` function returns a coroutine object — nothing runs until it's awaited or scheduled.
- `await` only works inside `async def`.
- Never call blocking functions like `time.sleep` or `requests.get` inside async code — they freeze the event loop. Use `asyncio.sleep` and async libraries like **httpx** or **aiohttp**.

## Tasks

```python
async def main():
    task = asyncio.create_task(fetch(5))   # starts running in the background
    ...                                     # do other work
    value = await task

    async with asyncio.TaskGroup() as tg:  # 3.11+: structured concurrency
        t1 = tg.create_task(fetch(1))
        t2 = tg.create_task(fetch(2))
    print(t1.result(), t2.result())

    try:
        await asyncio.wait_for(fetch(9), timeout=0.5)
    except TimeoutError:
        print("Too slow")
```

## The GIL

Standard CPython has a **Global Interpreter Lock**: only one thread executes Python bytecode at a time.

| Work type | Best tool | Why |
|---|---|---|
| Lots of network/disk I/O | `asyncio` | One thread, thousands of waiting tasks |
| Blocking I/O libraries | `threading` / `ThreadPoolExecutor` | Threads release the GIL while waiting |
| CPU-heavy calculations | `multiprocessing` / `ProcessPoolExecutor` | Separate processes, separate GILs |

(Python 3.13 added an experimental "free-threaded" build without the GIL.)

## concurrent.futures

```python
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor
import requests

urls = ["https://example.com"] * 5
with ThreadPoolExecutor(max_workers=5) as pool:
    pages = list(pool.map(requests.get, urls))       # I/O in threads

with ProcessPoolExecutor() as pool:
    results = list(pool.map(crunch_numbers, data))   # CPU work in processes
```

## Running blocking code from async code

```python
result = await asyncio.to_thread(blocking_function, arg)
```

## Quick recap

- `async def` + `await`; start with `asyncio.run(main())`.
- `asyncio.gather` / `TaskGroup` run coroutines concurrently.
- Don't block the event loop — use async libraries or `to_thread`.
- The GIL: asyncio/threads for I/O, processes for CPU work.
