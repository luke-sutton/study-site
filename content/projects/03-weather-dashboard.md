---
level: 1
time: 1–2 weekends
stack: JavaScript, Fetch API, CSS Grid, public API
summary: Search for a city and see current weather and a 5-day forecast from a real API, with loading and error states.
---
# Weather Dashboard

> **Remember:** Working with a real API means handling the **four UI states** every time: **loading**, **error**, **empty** and **success**. That habit matters more than the weather itself.

## Overview

A dashboard where users search for a city and see the current conditions and a 5-day forecast. Recent searches are saved, and the user can use their current location.

Use a free API that doesn't need a key, such as **Open-Meteo** (`api.open-meteo.com`) with its geocoding API to turn city names into coordinates.

**User stories**

- As a user, I can search for a city and see the current temperature, conditions and wind.
- As a user, I can see a 5-day forecast.
- As a user, I see a clear message if the city isn't found or the network fails.
- As a user, I can click a recent search to load it again.

## What you'll learn

- `fetch`, `async/await` and error handling — [Asynchronous Programming](/notes/javascript/asynchronous-programming)
- Handling errors — [Error Handling](/notes/javascript/error-handling)
- HTTP basics: status codes, query strings — [HTTP in Depth](/notes/web-fundamentals/http-in-depth)
- CSS Grid layouts — [Flexbox & Grid](/notes/css/flexbox-and-grid)

## Core features

- [ ] City search form
- [ ] Current weather card (temperature, description, icon, wind, humidity)
- [ ] 5-day forecast cards
- [ ] Loading indicator while fetching
- [ ] Friendly errors: city not found, network error
- [ ] Recent searches saved in `localStorage`
- [ ] Celsius / Fahrenheit toggle
- [ ] "Use my location" button (Geolocation API)

## Step-by-step plan

### Step 1 — Explore the API first

Call the API in your browser or with a tool like Bruno/Postman before writing UI code. Note the URL, the query parameters and the **shape of the JSON**.

### Step 2 — Write an API module

```js
// api.js
export async function findCity(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Search failed (${res.status})`)
  const data = await res.json()
  if (!data.results?.length) throw new Error(`No city called "${name}"`)
  return data.results[0]          // { name, country, latitude, longitude }
}

export async function getForecast(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
    `&current=temperature_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,weather_code&timezone=auto`
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Forecast failed (${res.status})`)
  return res.json()
}
```

Keeping API calls in one file means the UI code never deals with URLs.

### Step 3 — Model the UI states

```js
let status = 'idle'   // 'idle' | 'loading' | 'error' | 'success'
```

`render()` shows a different section for each status.

### Step 4 — Wire up the search

On submit: set `loading` → `await findCity` → `await getForecast` → `success`; `catch` sets `error` with the message. Disable the button while loading.

### Step 5 — Display the data

Map weather codes to descriptions and icons, format dates with `toLocaleDateString(undefined, { weekday: 'short' })`, and lay out the forecast with CSS Grid.

### Step 6 — Recent searches and location

Save the last five cities (no duplicates) to `localStorage`; render them as buttons. Use `navigator.geolocation.getCurrentPosition` for "Use my location" and handle permission being denied.

## Tips & gotchas

> **Gotcha:** `fetch` only rejects on **network** errors. A 404 or 500 still resolves — always check `res.ok`.

> **Tip:** Fast typing can fire overlapping requests. Use an `AbortController` to cancel the previous request so an old, slow response can't overwrite a newer one.

- `encodeURIComponent` city names (spaces, accents).
- If you use an API that needs a key, remember a key in front-end code is **public**.

## Stretch goals

- Hourly temperature chart (Chart.js or an SVG you draw yourself).
- Debounced search suggestions as you type.
- Rebuild with Vue: a `useWeather` composable returning `data`, `loading` and `error`.

## Show it off

- Talking points: separating API code from UI, handling all four UI states, `res.ok`, cancelling stale requests.
